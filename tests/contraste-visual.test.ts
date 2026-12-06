import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { RAIZ, blocosCss, declaracoes, lerCss } from './apoio-css'

/**
 * Contraste AA dos tokens de `src/app/globals.css`, nos dois temas (A10 do guia visual), pela fórmula WCAG 2.x.
 * Lê os tokens do arquivo real: trocar uma cor para um tom que reprova derruba este teste.
 */

type Tema = 'escuro' | 'claro'
type Tokens = Map<string, string>

function lerTokens(): Record<Tema, Tokens> {
  const blocos = blocosCss(lerCss(path.join(RAIZ, 'src/app/globals.css')))
  const corpo = (seletor: string) => blocos.filter((b) => b.contexto.length === 0 && b.seletor === seletor).map((b) => b.corpo).join(';')
  return { escuro: declaracoes(corpo(':root')), claro: new Map([...declaracoes(corpo(':root')), ...declaracoes(corpo('[data-theme="claro"]'))]) }
}

/** Resolve `var(--x)` (aliases) até chegar a uma cor `#rrggbb`. */
function cor(tokens: Tokens, nome: string, profundidade = 0): string {
  const valor = tokens.get(nome)
  if (valor === undefined) throw new Error(`token ausente: ${nome}`)
  const ref = /^var\((--[a-z0-9-]+)\)$/.exec(valor)
  if (ref) {
    if (profundidade > 5) throw new Error(`alias circular em ${nome}`)
    return cor(tokens, ref[1]!, profundidade + 1)
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(valor)) throw new Error(`${nome} não é #rrggbb: "${valor}"`)
  return valor.toLowerCase()
}

function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(0) + 0.7152 * canal(1) + 0.0722 * canal(2)
}

export function razao(a: string, b: string): number {
  const [maior, menor] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number]
  return (maior + 0.05) / (menor + 0.05)
}

const temas = lerTokens()
const NOMES: Tema[] = ['escuro', 'claro']

// [texto/elemento, fundo, mínimo, descrição]
const PARES: ReadonlyArray<readonly [string, string, number, string]> = [
  // Texto sobre fundo e superfície: ≥ 4,5:1
  ['--cor-texto', '--cor-fundo', 4.5, 'texto principal sobre o fundo'],
  ['--cor-texto', '--cor-superficie', 4.5, 'texto principal sobre a superfície'],
  ['--cor-texto-suave', '--cor-fundo', 4.5, 'texto de apoio sobre o fundo'],
  ['--cor-texto-suave', '--cor-superficie', 4.5, 'texto de apoio sobre a superfície'],
  ['--cor-marca', '--cor-fundo', 4.5, 'marca (link, ação) sobre o fundo'],
  ['--cor-marca', '--cor-superficie', 4.5, 'marca sobre a superfície'],
  ['--cor-sucesso', '--cor-fundo', 4.5, 'sucesso (texto) sobre o fundo'],
  ['--cor-sucesso', '--cor-superficie', 4.5, 'sucesso sobre a superfície'],
  ['--cor-atencao', '--cor-fundo', 4.5, 'atenção (texto) sobre o fundo'],
  ['--cor-atencao', '--cor-superficie', 4.5, 'atenção sobre a superfície'],
  ['--cor-erro', '--cor-fundo', 4.5, 'erro (texto) sobre o fundo'],
  ['--cor-erro', '--cor-superficie', 4.5, 'erro sobre a superfície'],
  ['--cor-texto', '--cor-nav-ativo', 4.5, 'texto sobre o item ativo da navegação'],
  // Hover dos botões secundário e de perigo: o fundo vira `--cor-nav-ativo` e o texto fica na cor da marca ou do erro
  ['--cor-erro', '--cor-nav-ativo', 4.5, 'botão de perigo em hover (erro sobre o item ativo)'],
  ['--cor-marca', '--cor-nav-ativo', 4.5, 'botão secundário em hover (marca sobre o item ativo)'],
  // Botão e chips cheios: texto sobre o preenchimento ≥ 4,5:1
  ['--cor-marca-texto', '--cor-marca', 4.5, 'botão primário (texto sobre a marca)'],
  ['--cor-chip-texto', '--cor-chip-marca', 4.5, 'chip cheio de marca'],
  ['--cor-chip-texto', '--cor-chip-ok', 4.5, 'chip cheio de sucesso'],
  ['--cor-chip-texto', '--cor-chip-atencao', 4.5, 'chip cheio de atenção'],
  // Aliases antigos que as telas ainda usam (até a V2): mesma exigência de texto
  ['--cor-destaque-texto', '--cor-destaque', 4.5, 'alias: destaque'],
  ['--cor-erro-texto', '--cor-erro-fundo', 4.5, 'alias: aviso de erro'],
  ['--cor-sucesso-texto', '--cor-sucesso-fundo', 4.5, 'alias: aviso de sucesso'],
  ['--cor-atencao-texto', '--cor-atencao-fundo', 4.5, 'alias: aviso de atenção'],
  ['--cor-selo-texto', '--cor-selo-fundo', 4.5, 'alias: selo'],
  ['--cor-perigo-texto', '--cor-perigo', 4.5, 'alias: botão de perigo'],
  // Componentes de interface: ≥ 3:1
  ['--cor-borda-controle', '--cor-superficie', 3, 'borda de campo sobre a superfície'],
  ['--cor-borda-controle', '--cor-fundo', 3, 'borda de campo sobre o fundo'],
  ['--cor-foco', '--cor-fundo', 3, 'anel de foco sobre o fundo'],
  ['--cor-foco', '--cor-superficie', 3, 'anel de foco sobre a superfície'],
  ['--cor-foco', '--cor-nav-ativo', 3, 'anel de foco sobre o item ativo da navegação'],
]

describe.each(NOMES)('contraste AA, tema %s', (tema) => {
  it.each(PARES)('%s sobre %s ≥ %s:1 (%s)', (primeiro, segundo, minimo) => {
    const tokens = temas[tema]
    expect(razao(cor(tokens, primeiro), cor(tokens, segundo))).toBeGreaterThanOrEqual(minimo)
  })
})

describe('contraste: a própria fórmula', () => {
  it('preto sobre branco é 21:1 e cor igual é 1:1', () => {
    expect(razao('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(razao('#2b0f17', '#2b0f17')).toBeCloseTo(1, 5)
  })

  it('reproduz um número do guia: texto #fff0e8 sobre #2b0f17 ≈ 15,95:1', () => {
    expect(razao('#fff0e8', '#2b0f17')).toBeCloseTo(15.95, 1)
  })

  it('o tema claro troca de verdade os tokens (o claro não herda o escuro às cegas)', () => {
    expect(cor(temas.claro, '--cor-fundo')).not.toBe(cor(temas.escuro, '--cor-fundo'))
  })
})
