import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

/** Apoio dos testes visuais: lê o CSS do projeto sem depender de biblioteca de CSS. */

export const RAIZ = path.resolve(import.meta.dirname, '..')

export interface BlocoCss {
  /** Seletor com espaços e aspas normalizados (aspas simples viram duplas). */
  seletor: string
  corpo: string
  /** At-rules que envolvem o bloco (ex.: `@media (prefers-color-scheme: dark)`); vazio no nível de cima. */
  contexto: string[]
}

export function semComentarios(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function normalizarSeletor(s: string): string {
  return s.replace(/\s+/g, ' ').replace(/'/g, '"').trim()
}

/** Quebra o CSS em blocos de regra (entra nas at-rules como `@media`). */
export function blocosCss(css: string, contexto: string[] = []): BlocoCss[] {
  const texto = semComentarios(css)
  const blocos: BlocoCss[] = []
  let i = 0
  while (i < texto.length) {
    const abre = texto.indexOf('{', i)
    if (abre === -1) break
    const prefixo = texto.slice(i, abre)
    // O seletor/at-rule é o que vem depois do último `;` ou `}` solto.
    const seletor = normalizarSeletor(prefixo.slice(Math.max(prefixo.lastIndexOf(';'), prefixo.lastIndexOf('}')) + 1))
    let nivel = 1
    let j = abre + 1
    while (j < texto.length && nivel > 0) {
      if (texto[j] === '{') nivel += 1
      else if (texto[j] === '}') nivel -= 1
      j += 1
    }
    if (nivel !== 0) throw new Error(`CSS com chaves desbalanceadas perto de "${seletor}".`)
    const corpo = texto.slice(abre + 1, j - 1)
    if (seletor.startsWith('@media') || seletor.startsWith('@supports')) {
      blocos.push(...blocosCss(corpo, [...contexto, seletor]))
    } else {
      blocos.push({ seletor, corpo, contexto })
    }
    i = j
  }
  return blocos
}

/** Seletores onde a cor literal é permitida: os dois blocos de token de `globals.css`. */
export const SELETORES_DE_TOKEN = [':root', '[data-theme="claro"]'] as const

/** É o bloco de token? Só vale o PRIMEIRO `:root` e o PRIMEIRO `[data-theme="claro"]` do nível de cima (`anteriores`). */
export function ehBlocoDeToken(bloco: BlocoCss, anteriores: readonly BlocoCss[] = []): boolean {
  if (bloco.contexto.length !== 0 || !(SELETORES_DE_TOKEN as readonly string[]).includes(bloco.seletor)) return false
  return !anteriores.some((outro) => outro.contexto.length === 0 && outro.seletor === bloco.seletor)
}

export function declaracoes(corpo: string): Map<string, string> {
  const mapa = new Map<string, string>()
  for (const parte of corpo.split(';')) {
    const dois = parte.indexOf(':')
    if (dois === -1) continue
    const nome = parte.slice(0, dois).trim()
    if (nome.startsWith('--')) mapa.set(nome, parte.slice(dois + 1).replace(/\s+/g, ' ').trim())
  }
  return mapa
}

const PALAVRAS_DE_COR = 'white|black|red|green|blue|yellow|orange|purple|pink|brown|gray|grey|cyan|magenta|silver|gold|maroon|navy|teal|olive|lime|aqua|fuchsia|coral|salmon|tomato|crimson|indigo|violet|beige|ivory'
const COR_LITERAL = new RegExp(`#[0-9a-fA-F]{3,8}\\b|\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\\(|(?<=[:\\s(,])(?:${PALAVRAS_DE_COR})(?=[\\s;,)]|$)`, 'gi')

/** Cores literais (`#hex`, funções de cor, `color-mix(` e palavras de cor como `white`) em um trecho de CSS. */
export function coresLiterais(trecho: string): string[] {
  return semComentarios(trecho).match(COR_LITERAL) ?? []
}

/** Lista os `.css` de um diretório, recursivamente. */
export function arquivosCss(dir: string): string[] {
  const achados: string[] = []
  for (const nome of readdirSync(dir)) {
    const caminho = path.join(dir, nome)
    if (statSync(caminho).isDirectory()) achados.push(...arquivosCss(caminho))
    else if (nome.endsWith('.css')) achados.push(caminho)
  }
  return achados.sort()
}

export function lerCss(caminho: string): string {
  return readFileSync(caminho, 'utf8')
}
