import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { RAIZ, arquivosCss, blocosCss, lerCss } from './apoio-css'

/**
 * Guarda dos primitivos (V2, #31): botão, aviso, campo e selo existem uma vez só, em `src/app/primitivos.css`.
 * Foi a 2ª+ ocorrência de duplicação (`pn-*`, `of-*` e `ca-*` repetiam os quatro): daqui em diante uma tela que
 * precisar de outra variação pede o primitivo, não define o seu.
 *
 * Reprova um seletor cujo PRIMEIRO componente com classe é um primitivo ou variante com prefixo de tela
 * (`.botao`, `.botao-perigo`, `.of-botao`, `.ca-campo input`, `.pn-aviso-erro`). Não reprova um primitivo usado como
 * contexto dentro de outro componente (`.painel-atalhos .botao`, `.trilho-corpo .aviso svg`): isso só o posiciona.
 */

const CAMINHO_PRIMITIVOS = 'src/app/primitivos.css'

/** `botao`, `aviso`, `campo`, `selo`, com prefixo de tela opcional (2 a 3 letras) e sufixo de variante opcional. */
const NOME_DE_PRIMITIVO = /^(?:[a-z]{2,3}-)?(?:botao|aviso|campo|selo)(?:-[a-z0-9-]+)?$/

/** Classes que só parecem primitivo pelo nome; cada uma com o motivo de existir fora de `primitivos.css`. */
export const PERMITIDAS: ReadonlyMap<string, string> = new Map([['selo-demo', 'selo "Modo demonstração" da casca (V0): é um componente, não o primitivo de selo']])

/** Primeiro componente do seletor que tem classe (ignora `[data-theme='claro']`, `:root`, `html` na frente). */
function primeiroComponenteComClasse(seletor: string): string {
  return seletor.trim().split(/[\s>+~]+/).find((parte) => parte.includes('.')) ?? ''
}

/** Classes de primitivo definidas fora de `primitivos.css`, no formato `arquivo › seletor › .classe`. */
export function violacoes(arquivo: string, css: string): string[] {
  if (arquivo.split(path.sep).join('/') === CAMINHO_PRIMITIVOS) return []
  const achadas: string[] = []
  for (const bloco of blocosCss(css)) {
    for (const seletor of bloco.seletor.split(',')) {
      for (const [, nome = ''] of primeiroComponenteComClasse(seletor).matchAll(/\.([A-Za-z_][\w-]*)/g)) {
        if (NOME_DE_PRIMITIVO.test(nome) && !PERMITIDAS.has(nome)) achadas.push(`${arquivo} › ${seletor.trim()} › .${nome}`)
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
    expect(violacoes('src/app/x.css', '.of-lista, .of-resumo, .of-opcao-campo, .avisos-lista, .campos { gap: var(--espaco-3) }')).toEqual([])
    expect(violacoes('src/app/x.css', '.selo-demo { display: inline-flex }')).toEqual([])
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
