import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { RAIZ, arquivosCss, blocosCss, coresLiterais, ehBlocoDeToken, lerCss } from './apoio-css'

/**
 * Guarda de cor literal: toda cor do app mora em um token de `src/app/globals.css`, nos dois únicos blocos
 * `:root` (escuro, padrão) e `[data-theme="claro"]` no nível de cima. Em qualquer outro lugar de `src/**\/*.css`
 * (inclusive um `:root` dentro de `@media`), só `var(--...)`.
 */

const CAMINHO_GLOBALS = 'src/app/globals.css'

/** Cores literais fora dos blocos de token de `globals.css`, no formato `arquivo › seletor › cor`. */
export function violacoes(arquivo: string, css: string): string[] {
  // Só o caminho exato (relativo à raiz) tem a exceção: um `globals.css` em outra pasta não ganha passe livre.
  const ehGlobals = arquivo.split(path.sep).join('/') === CAMINHO_GLOBALS
  const achadas: string[] = []
  const blocos = blocosCss(css)
  for (const [i, bloco] of blocos.entries()) {
    if (ehGlobals && ehBlocoDeToken(bloco, blocos.slice(0, i))) continue
    for (const cor of coresLiterais(bloco.corpo)) achadas.push(`${arquivo} › ${bloco.seletor} › ${cor}`)
  }
  return achadas
}

describe('guarda de cor literal', () => {
  it('reprova #hex, rgb(, rgba(, hsl( e hsla( fora dos blocos de token', () => {
    const css = '.a { color: #fff; background: rgb(0 0 0); border-color: rgba(0,0,0,.1); fill: hsl(0 0% 0%); stroke: hsla(0,0%,0%,.5) }'
    expect(violacoes('src/app/x.css', css)).toHaveLength(5)
  })

  it('reprova cor em `globals.css` fora de `:root` e `[data-theme="claro"]`, inclusive `:root` dentro de @media', () => {
    expect(violacoes('src/app/globals.css', '.b { color: #fff }')).toHaveLength(1)
    expect(violacoes('src/app/globals.css', '@media (prefers-color-scheme: dark) { :root { --cor-fundo: #000 } }')).toHaveLength(1)
  })

  it('reprova funções de cor modernas, color-mix e palavras de cor', () => {
    const css = '.a { color: white; background: oklch(0.2 0.1 20); border-color: color-mix(in srgb, red 50%, blue); fill: lab(50% 0 0); stroke: hwb(0 0% 0%) }'
    expect(violacoes('src/app/x.css', css).length).toBeGreaterThanOrEqual(6)
  })

  it('não acusa nomes que só contêm uma palavra de cor (ex.: `--cor-marca`, `.vermelho-claro`, `var(--cor-erro)`)', () => {
    expect(violacoes('src/app/x.css', '.red-alert, .bluebird { color: var(--cor-erro); border: 1px solid var(--cor-borda); background: transparent }')).toEqual([])
  })

  it('só o primeiro `:root` e o primeiro `[data-theme="claro"]` de `globals.css` aceitam cor literal', () => {
    const css = ':root { --a: #fff } :root { --b: #000 } [data-theme="claro"] { --a: #000 } [data-theme="claro"] { --b: #fff }'
    expect(violacoes('src/app/globals.css', css)).toHaveLength(2)
  })

  it('aceita cor nos dois blocos de token de `globals.css` e `var()` em qualquer lugar', () => {
    const css = ":root { --cor-fundo: #2b0f17 } [data-theme='claro'] { --cor-fundo: #fff0e8; --sombra: 0 0 1px rgba(0,0,0,.1) } .a { color: var(--cor-texto) }"
    expect(violacoes('src/app/globals.css', css)).toEqual([])
  })

  it('não aceita cor num `:root` de outro arquivo (a exceção é só de `globals.css`)', () => {
    expect(violacoes('src/app/outro.css', ':root { --cor-x: #fff }')).toHaveLength(1)
  })

  it('a exceção vale só para o caminho `src/app/globals.css`: um `globals.css` em outra pasta é acusado', () => {
    const css = ':root { --cor-x: #fff } [data-theme="claro"] { --cor-x: #000 }'
    expect(violacoes('src/app/globals.css', css)).toEqual([])
    expect(violacoes('src/componentes/globals.css', css)).toHaveLength(2)
    expect(violacoes('src/app/ofertas/globals.css', css)).toHaveLength(2)
  })

  it('nenhum `src/**/*.css` do projeto tem cor literal fora dos blocos de token', () => {
    const arquivos = arquivosCss(path.join(RAIZ, 'src'))
    expect(arquivos.length).toBeGreaterThan(0)
    const todas = arquivos.flatMap((a) => violacoes(path.relative(RAIZ, a), lerCss(a)))
    expect(todas).toEqual([])
  })
})
