/**
 * Toda escrita no banco confere as linhas afetadas (regra inegociável).
 * Lança erro com contexto quando o número não bate, em vez de seguir em silêncio.
 */
export function conferirLinhas(afetadas: number, esperadas: number, contexto: string): void {
  if (afetadas !== esperadas) {
    throw new Error(`${contexto}: esperava ${esperadas} linha(s) afetada(s), vieram ${afetadas}.`)
  }
}
