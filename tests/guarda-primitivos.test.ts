import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { RAIZ, arquivosCss, blocosCss, lerCss, propriedades } from './apoio-css'

/**
 * Guarda dos primitivos (V2, #31; fechada em #38): botão, aviso, campo e selo existem uma vez só, em
 * `src/app/primitivos.css`. Foi a 2ª+ ocorrência de duplicação (`pn-*`, `of-*` e `ca-*` repetiam os quatro): daqui em
 * diante uma tela que precisar de outra variação pede o primitivo, não define o seu.
 *
 * Regra 1 (nome): reprova um seletor cujo PRIMEIRO componente com classe é um primitivo ou variante, com zero ou mais
 * segmentos de prefixo de qualquer tamanho (`.botao`, `.botao-perigo`, `.of-botao`, `.oferta-botao`, `.x-campo`,
 * `.of-quando-campo-x`). Não casa palavra maior (`avisos-lista`, `campos`). Um falso positivo vai para `PERMITIDAS`, com motivo.
 *
 * Regra 2 (contexto): um primitivo que NÃO é o primeiro componente (`.of-cartao .botao-perigo`, `.painel-atalhos .botao`,
 * `.trilho-corpo .aviso svg`) só pode ser posicionado: o bloco só declara propriedades de layout (`PROPRIEDADES_DE_LAYOUT`,
 * lista fechada). Cor, borda, fundo, tipografia, espaçamento interno etc. pedem uma variante no primitivo.
 */

const CAMINHO_PRIMITIVOS = 'src/app/primitivos.css'

/** `botao`, `aviso`, `campo`, `selo`, com zero ou mais segmentos de prefixo e sufixo de variante opcional. */
const NOME_DE_PRIMITIVO = /^(?:[a-z0-9_]+-)*(?:botao|aviso|campo|selo)(?:-[a-z0-9_-]+)?$/i

/** Classes que só parecem primitivo pelo nome; cada uma com o motivo de existir fora de `primitivos.css`. */
export const PERMITIDAS: ReadonlyMap<string, string> = new Map([
  ['selo-demo', 'selo "Modo demonstração" da casca (V0): é um componente, não o primitivo de selo'],
  ['of-quando-campo', 'contêiner de layout do campo de data (ofertas.css): organiza dois `.campo`, não é o primitivo de campo'],
])

/** Propriedades de layout que um primitivo em contexto pode receber (lista fechada, #38). */
const PROPRIEDADES_DE_LAYOUT =
  /^(?:margin(?:-.+)?|width|min-width|max-width|height|min-height|max-height|inline-size|block-size|flex|flex-grow|flex-shrink|flex-basis|order|align-self|justify-self|place-self|grid-area|grid-column|grid-column-start|grid-column-end|grid-row|grid-row-start|grid-row-end)$/

/** Componentes do seletor (separados por combinador) que têm classe, na ordem; ignora `[data-theme='claro']`, `:root`, `html`. */
function componentesComClasse(seletor: string): string[] {
  const semAtributos = seletor.replace(/\[[^\]]*\]/g, '') // `[href$=".pdf"]` tem ponto mas não é classe
  return semAtributos.trim().split(/[\s>+~]+/).filter((parte) => parte.includes('.'))
}

function classesDe(componente: string): string[] {
  return [...componente.matchAll(/\.([A-Za-z_][\w-]*)/g)].map(([, nome = '']) => nome)
}

const ehPrimitivo = (nome: string) => NOME_DE_PRIMITIVO.test(nome) && !PERMITIDAS.has(nome)

/** Violações fora de `primitivos.css`: `arquivo › seletor › .classe` e, em contexto, `› propriedade proibida: x`. */
export function violacoes(arquivo: string, css: string): string[] {
  if (arquivo.split(path.sep).join('/') === CAMINHO_PRIMITIVOS) return []
  const achadas: string[] = []
  for (const bloco of blocosCss(css)) {
    const proibidas = propriedades(bloco.corpo).filter((nome) => !PROPRIEDADES_DE_LAYOUT.test(nome))
    for (const seletor of bloco.seletor.split(',')) {
      const [primeiro = '', ...contexto] = componentesComClasse(seletor)
      for (const nome of classesDe(primeiro)) {
        if (ehPrimitivo(nome)) achadas.push(`${arquivo} › ${seletor.trim()} › .${nome}`)
      }
      for (const nome of contexto.flatMap(classesDe)) {
        if (!ehPrimitivo(nome)) continue
        for (const propriedade of proibidas) achadas.push(`${arquivo} › ${seletor.trim()} › .${nome} › propriedade proibida em contexto: ${propriedade}`)
      }
    }
  }
  return achadas
}

describe('guarda dos primitivos: botão, aviso, campo e selo só em primitivos.css', () => {
  it('reprova o primitivo e a variante com prefixo de tela', () => {
    for (const seletor of ['.botao', '.botao-perigo', '.of-botao', '.ca-campo', '.pn-aviso-erro', '.of-selo', '.campo-erro']) {
      expect(violacoes('src/app/x.css', `${seletor} { color: var(--cor-texto) }`), seletor).toHaveLength(1)
    }
  })

  it('reprova quando o primitivo abre o seletor, mesmo com descendente, lista de seletores ou tema na frente', () => {
    expect(violacoes('src/app/x.css', '.of-campo input, .of-campo select { width: 100% }')).toHaveLength(2)
    expect(violacoes('src/app/x.css', ".ca-campo [aria-invalid='true'] { border-color: red }")).toHaveLength(1)
    expect(violacoes('src/app/x.css', "[data-theme='claro'] .of-botao { color: var(--cor-marca) }")).toHaveLength(1)
    expect(violacoes('src/app/x.css', '@media (min-width: 40rem) { .of-aviso { margin: 0 } }')).toHaveLength(1)
  })

  it('não reprova o primitivo usado como contexto dentro de outro componente', () => {
    expect(violacoes('src/app/x.css', '.painel-atalhos .botao { width: 100% }')).toEqual([])
    expect(violacoes('src/app/x.css', '.trilho-corpo .aviso svg { flex: none }')).toEqual([])
    expect(violacoes('src/app/x.css', '.painel-filtro .campo { margin: 0 }')).toEqual([])
  })

  it('não reprova classe de tela que só contém a palavra no meio ou no fim, nem a permitida com motivo', () => {
    expect(violacoes('src/app/x.css', '.of-lista, .of-resumo, .avisos-lista, .campos, .of-quando-campo { gap: var(--espaco-3) }')).toEqual([])
    expect(violacoes('src/app/x.css', '.selo-demo { display: inline-flex }')).toEqual([])
  })

  it.each(['.oferta-botao', '.historico-selo', '.x-campo', '.of-opcao-campo', '.painel-x-aviso-erro', '.of-quando-botao-perigo'])(
    'reprova primitivo com prefixo de tela de qualquer tamanho: %s',
    (seletor) => {
      expect(violacoes('src/app/x.css', `${seletor} { color: var(--cor-texto) }`)).toHaveLength(1)
    },
  )

  it('reprova prefixo de qualquer tamanho dentro de @media', () => {
    expect(violacoes('src/app/x.css', '@media (min-width: 40rem) { .oferta-botao { margin: 0 } }')).toHaveLength(1)
  })

  it.each<[string, string]>([
    ['.of-cartao .botao-perigo { background: var(--cor-erro) }', 'background'],
    ['.lista .selo { color: var(--cor-texto) }', 'color'],
    ['.lista > .aviso { border: 0 }', 'border'],
    ['.trilho-corpo .aviso svg { width: 1rem; fill: var(--cor-texto) }', 'fill'],
    ['.painel .campo { margin: 0; --cor-borda: var(--cor-erro) }', '--cor-borda'],
  ])('reprova primitivo em contexto com algo além de layout, dizendo arquivo, seletor e propriedade: %s', (css, propriedade) => {
    const achadas = violacoes('src/app/x.css', css)
    expect(achadas).toHaveLength(1)
    expect(achadas[0]).toContain('src/app/x.css')
    expect(achadas[0]).toContain(css.slice(0, css.indexOf('{')).trim())
    expect(achadas[0]).toContain(propriedade)
  })

  it('reprova primitivo em contexto dentro de @media e conta uma violação por propriedade proibida', () => {
    expect(violacoes('src/app/x.css', '@media (min-width: 40rem) { .of-cartao .botao-perigo { background: var(--cor-erro) } }')).toHaveLength(1)
    expect(violacoes('src/app/x.css', '.lista .selo { margin: 0; color: var(--cor-texto); border: 0 }')).toHaveLength(2)
  })

  it.each([
    '.of-formulario > .campo { margin-block: var(--espaco-3); margin-inline: 0 }',
    '.painel-atalhos .botao { width: 100% }',
    '.of-linha-gerar > .campo { flex: 1 1 12rem; max-width: 20rem; margin: 0 }',
    '.of-formulario > .botao { justify-self: start }',
    '.trilho-corpo .aviso svg { width: 1rem; height: 1rem }',
    '.of-quando-campo > .campo { margin: 0; max-width: 14rem }',
    '@media (min-width: 40rem) { .painel-atalhos .botao { width: auto; order: 2; align-self: end; grid-column: 1 / -1 } }',
  ])('aceita primitivo em contexto só com layout: %s', (css) => {
    expect(violacoes('src/app/x.css', css)).toEqual([])
  })

  it.each(['padding: 0', 'display: none', 'gap: 0', 'position: absolute', 'min-inline-size: 0', 'font-size: 1rem', 'marginal: 0'])(
    'a lista de layout é fechada: %s reprova em contexto',
    (propriedade) => {
      expect(violacoes('src/app/x.css', `.lista .botao { ${propriedade} }`)).toHaveLength(1)
    },
  )

  it.each(['flex-direction: column', 'flex-wrap: wrap', 'flex-flow: row wrap', 'grid-column-gap: 1rem', 'grid-row-gap: 1rem'])(
    'propriedade de contêiner não é layout de item e reprova em contexto (#41): %s',
    (propriedade) => {
      expect(violacoes('src/app/x.css', `.lista .botao { ${propriedade} }`)).toHaveLength(1)
    },
  )

  it.each([
    'flex: 1 1 12rem',
    'flex-grow: 1',
    'flex-shrink: 0',
    'flex-basis: 10rem',
    'grid-column: 1 / -1',
    'grid-column-start: 2',
    'grid-column-end: 4',
    'grid-row: 2',
    'grid-row-start: 1',
    'grid-row-end: span 2',
  ])('os nomes exatos de item de flex e grid seguem aceitos em contexto (#41): %s', (propriedade) => {
    expect(violacoes('src/app/x.css', `.lista .botao { ${propriedade} }`)).toEqual([])
  })

  it('atributo com ponto na frente do primitivo não o rebaixa a contexto', () => {
    expect(violacoes('src/app/x.css', '[href$=".pdf"] .botao { width: 100% }')).toHaveLength(1)
    expect(violacoes('src/app/x.css', '.lista [data-x=".a b"] .botao { width: 100% }')).toEqual([])
  })

  it('propriedade proibida com `;` dentro de url() ainda é achada', () => {
    expect(violacoes('src/app/x.css', '.lista .botao { width: 100%; background: url("data:image/svg+xml;utf8,<svg/>") }')).toHaveLength(1)
  })

  it('o leitor de propriedades vale para qualquer propriedade (não só `--*`) e respeita url() e aspas', () => {
    expect(propriedades('margin: 0; Max-Width : 20rem;color:red;')).toEqual(['margin', 'max-width', 'color'])
    expect(propriedades('width: 1rem; background: url("data:image/png;base64,AAAA"); content: "a;b"')).toEqual(['width', 'background', 'content'])
    expect(propriedades('')).toEqual([])
  })

  it('o leitor de propriedades respeita aspas escapadas e nomeia a regra aninhada pelo seletor, não pelo primeiro `:`', () => {
    expect(propriedades('margin: 0; content: "\\""; color: red')).toEqual(['margin', 'content', 'color'])
    expect(propriedades('width: 1rem; @media (min-width: 40rem) { width: auto }; color: red')).toEqual(['width', '@media (min-width: 40rem)', 'color'])
    expect(propriedades('&:hover { color: red }')).toEqual(['&:hover'])
  })

  it('só o caminho exato de `primitivos.css` tem a exceção', () => {
    expect(violacoes('src/app/primitivos.css', '.botao { color: var(--cor-texto) }')).toEqual([])
    expect(violacoes('src/app/ofertas/primitivos.css', '.botao { color: var(--cor-texto) }')).toHaveLength(1)
  })

  it('o projeto inteiro: nenhum CSS fora de primitivos.css define botão, aviso, campo ou selo', () => {
    const achadas = arquivosCss(path.join(RAIZ, 'src')).flatMap((caminho) => violacoes(path.relative(RAIZ, caminho), lerCss(caminho)))
    expect(achadas).toEqual([])
  })
})
