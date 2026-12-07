import { converterPrecoParaCentavos, descontoPercentual, garantirLinkAfiliado, TEXTO_MAXIMO, textoComLink } from '@/dominio/ofertas'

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

export interface MensagemFinal {
  /** O texto como o servidor vai gravar e enviar (link de afiliado da oferta garantido); vazio enquanto não há texto. */
  texto: string
  partes: ParteDaMensagem[]
  contador: ContadorTexto
  /** Mensagem do domínio quando o texto final passa do limite; `null` quando cabe. */
  avisoLimite: string | null
}

/**
 * A prévia mostra o que sai de verdade: o texto digitado depois de `garantirLinkAfiliado`/`textoComLink` (domínio), não o
 * que está no campo. Nenhuma detecção de link ou de limite é refeita aqui.
 */
export function mensagemFinal(textoDigitado: string, linkAfiliado: string): MensagemFinal {
  if (textoDigitado.trim() === '') return { texto: '', partes: [], contador: contadorDoTexto(''), avisoLimite: null }
  const resultado = textoComLink(textoDigitado, linkAfiliado)
  const texto = resultado.ok ? resultado.texto : garantirLinkAfiliado(textoDigitado, linkAfiliado)
  return { texto, partes: partesDaMensagem(texto, linkAfiliado), contador: contadorDoTexto(texto), avisoLimite: resultado.ok ? null : resultado.mensagem }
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
