import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { RAIZ, arquivosCss, blocosCss, coresLiterais, ehBlocoDeToken, lerCss } from './apoio-css'

/**
 * Guarda de cor literal: toda cor do app mora em um token de `src/app/globals.css`, nos dois únicos blocos
 * `:root` (escuro, padrão) e `[data-theme="claro"]` no nível de cima. Em qualquer outro lugar de `src/**\/*.css`
 * (inclusive um `:root` dentro de `@media`), só `var(--...)`.
 */

/** Cores literais fora dos blocos de token de `globals.css`, no formato `arquivo › seletor › cor`. */
export function violacoes(arquivo: string, css: string): string[] {
  const ehGlobals = path.basename(arquivo) === 'globals.css'
  const achadas: string[] = []
  for (const bloco of blocosCss(css)) {
    if (ehGlobals && ehBlocoDeToken(bloco)) continue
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

  it('aceita cor nos dois blocos de token de `globals.css` e `var()` em qualquer lugar', () => {
    const css = ":root { --cor-fundo: #2b0f17 } [data-theme='claro'] { --cor-fundo: #fff0e8; --sombra: 0 0 1px rgba(0,0,0,.1) } .a { color: var(--cor-texto) }"
    expect(violacoes('src/app/globals.css', css)).toEqual([])
  })

  it('não aceita cor num `:root` de outro arquivo (a exceção é só de `globals.css`)', () => {
    expect(violacoes('src/app/outro.css', ':root { --cor-x: #fff }')).toHaveLength(1)
  })

  it('nenhum `src/**/*.css` do projeto tem cor literal fora dos blocos de token', () => {
    const arquivos = arquivosCss(path.join(RAIZ, 'src'))
    expect(arquivos.length).toBeGreaterThan(0)
    const todas = arquivos.flatMap((a) => violacoes(path.relative(RAIZ, a), lerCss(a)))
    expect(todas).toEqual([])
  })
})
