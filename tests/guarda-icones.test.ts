import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { RAIZ } from './apoio-css'

/**
 * Guarda de ícones (A12 do guia visual): tamanho em `rem`, por CSS, nunca pela prop `size` (que é em px) do `lucide-react`.
 * Veio da revisão da V0 (PR #34); a guarda impede que o px volte.
 */

function arquivosTsx(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = path.join(pasta, nome)
    if (statSync(caminho).isDirectory()) return arquivosTsx(caminho)
    return caminho.endsWith('.tsx') ? [caminho] : []
  })
}

/** Elementos JSX com prop `size={...}` ou `size="..."`, no formato `arquivo › <Elemento`. */
export function usosDePropSize(arquivo: string, fonte: string): string[] {
  const achados: string[] = []
  // `=>` tem um `>` que encerraria o elemento antes da hora: sai da busca.
  for (const m of fonte.replaceAll('=>', '').matchAll(/<([A-Z][A-Za-z0-9]*)\s[^>]*?\bsize=/g)) achados.push(`${arquivo} › <${m[1]}`)
  return achados
}

describe('guarda de ícones: nada de `size` em px', () => {
  it('acusa a prop `size` em um elemento JSX', () => {
    expect(usosDePropSize('x.tsx', '<Tag size={32} strokeWidth={1.75} aria-hidden="true" />')).toEqual(['x.tsx › <Tag'])
    expect(usosDePropSize('x.tsx', '<Moon size="20" />')).toEqual(['x.tsx › <Moon'])
  })

  it('acusa `size` mesmo depois de uma prop com arrow function (o `>` de `=>` não encerra o elemento)', () => {
    expect(usosDePropSize('x.tsx', '<Moon onClick={() => alternar()} size={20} />')).toEqual(['x.tsx › <Moon'])
  })

  it('não acusa ícone sem `size` nem outras props que terminam em "size"', () => {
    expect(usosDePropSize('x.tsx', '<Tag strokeWidth={1.75} aria-hidden="true" />')).toEqual([])
    expect(usosDePropSize('x.tsx', '<Campo fontsize={2} />')).toEqual([])
  })

  it('nenhum `src/**/*.tsx` do projeto usa a prop `size`', () => {
    const arquivos = arquivosTsx(path.join(RAIZ, 'src'))
    expect(arquivos.length).toBeGreaterThan(0)
    const todos = arquivos.flatMap((a) => usosDePropSize(path.relative(RAIZ, a), readFileSync(a, 'utf8')))
    expect(todos).toEqual([])
  })
})
