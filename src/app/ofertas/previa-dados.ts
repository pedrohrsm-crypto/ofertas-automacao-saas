import { converterPrecoParaCentavos, descontoPercentual, TEXTO_MAXIMO } from '@/dominio/ofertas'

/**
 * Apresentação da prévia da oferta. Nenhuma regra de negócio mora aqui: o limite do texto vem de `TEXTO_MAXIMO`,
 * o preço de `converterPrecoParaCentavos` e o desconto de `descontoPercentual` (todos de `src/dominio/ofertas.ts`).
 */

export interface ContadorTexto {
  usados: number
  maximo: number
  /** "n / 2000", pronto para a tela (em fonte mono). */
  rotulo: string
  /** O campo não aceita mais caracteres (`maxLength` = `TEXTO_MAXIMO`). */
  cheio: boolean
}

/** Mesma contagem do esquema do domínio e do `maxLength` do campo: unidades de UTF-16 (`string.length`). */
export function contadorDoTexto(texto: string): ContadorTexto {
  const usados = texto.length
  return { usados, maximo: TEXTO_MAXIMO, rotulo: `${usados} / ${TEXTO_MAXIMO}`, cheio: usados >= TEXTO_MAXIMO }
}

export interface ParteDaMensagem {
  texto: string
  /** É o link de afiliado da oferta: a tela o destaca. */
  destaque: boolean
}

/** Parte o texto em trechos comuns e ocorrências do link de afiliado, na ordem; juntas, as partes refazem o texto. */
export function partesDaMensagem(texto: string, linkAfiliado: string): ParteDaMensagem[] {
  if (texto === '') return []
  if (linkAfiliado === '') return [{ texto, destaque: false }]
  const partes: ParteDaMensagem[] = []
  texto.split(linkAfiliado).forEach((trecho, indice) => {
    if (indice > 0) partes.push({ texto: linkAfiliado, destaque: true })
    if (trecho !== '') partes.push({ texto: trecho, destaque: false })
  })
  return partes
}

export interface ResumoPreco {
  originalCentavos: number
  ofertaCentavos: number
  desconto: number
}

/** Desconto ao vivo a partir do que está digitado nos dois campos de preço; `null` enquanto algum estiver vazio ou inválido. */
export function resumoDePreco(precoOriginal: string, precoOferta: string): ResumoPreco | null {
  const originalCentavos = converterPrecoParaCentavos(precoOriginal)
  const ofertaCentavos = converterPrecoParaCentavos(precoOferta)
  if (originalCentavos === null || ofertaCentavos === null) return null
  return { originalCentavos, ofertaCentavos, desconto: descontoPercentual(originalCentavos, ofertaCentavos) }
}
