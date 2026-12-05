import { z } from 'zod'

/**
 * Regras de oferta em domínio puro (sem Next, banco nem rede): validação, desconto, preço em BRL
 * e a garantia do link de afiliado no texto. Valores em centavos (inteiro).
 */

export const TONS = ['direto', 'animado', 'informativo'] as const
export type Tom = (typeof TONS)[number]
export const TOM_PADRAO: Tom = 'direto'

export const ROTULOS_TOM: Record<Tom, string> = {
  direto: 'Direto',
  animado: 'Animado',
  informativo: 'Informativo',
}

export const PRECO_MAXIMO_CENTAVOS = 100_000_000 // R$ 1.000.000,00
export const TEXTO_MAXIMO = 2000

/** Campos que a IA e o template usam para escrever o texto de divulgação. */
export interface OfertaParaTexto {
  titulo: string
  descricao: string
  loja: string
  precoOriginalCentavos: number
  precoOfertaCentavos: number
  linkAfiliado: string
  cupom: string | null
}

export interface DadosOferta extends OfertaParaTexto {
  imagemUrl: string | null
}

/**
 * Converte "199,90", "1.999,90", "R$ 199,90", "199.90" ou "200" em centavos.
 * Devolve `null` para texto que não é um preço válido (negativo, letras, 3 casas decimais...).
 */
export function converterPrecoParaCentavos(texto: string): number | null {
  const limpo = texto.replace(/R\$/gi, '').replace(/\s+/g, '')
  if (limpo === '') return null

  let inteiro: string
  let fracao: string
  if (limpo.includes(',')) {
    // Formato brasileiro: ponto separa milhar, vírgula separa os centavos.
    const partes = limpo.split(',')
    if (partes.length !== 2) return null
    inteiro = partes[0]!
    fracao = partes[1]!
    if (!/^\d{1,2}$/.test(fracao)) return null
    if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(inteiro)) return null
    inteiro = inteiro.replaceAll('.', '')
  } else if (/^\d+\.\d{1,2}$/.test(limpo)) {
    // "199.90": ponto decimal (1 ou 2 casas), como vem de planilhas e de lojas.
    const [parteInteira = '', parteFracao = ''] = limpo.split('.')
    inteiro = parteInteira
    fracao = parteFracao
  } else {
    // Só dígitos, ou milhar com ponto ("1.999").
    if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(limpo)) return null
    inteiro = limpo.replaceAll('.', '')
    fracao = ''
  }
  if (!/^\d{0,2}$/.test(fracao) || inteiro === '') return null
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'))
  return Number.isSafeInteger(centavos) ? centavos : null
}

/** 19990 → "R$ 199,90"; 123456789 → "R$ 1.234.567,89". Sempre com espaço comum, para o texto ser estável. */
export function formatarPrecoBRL(centavos: number): string {
  if (!Number.isInteger(centavos) || centavos < 0) throw new RangeError(`Preço inválido: ${centavos}`)
  const reais = Math.floor(centavos / 100)
  const resto = String(centavos % 100).padStart(2, '0')
  const comMilhar = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `R$ ${comMilhar},${resto}`
}

/** Desconto inteiro em %, arredondado para baixo (não promete mais do que a oferta dá). 0 se não há desconto. */
export function descontoPercentual(precoOriginalCentavos: number, precoOfertaCentavos: number): number {
  if (precoOriginalCentavos <= 0 || precoOfertaCentavos >= precoOriginalCentavos) return 0
  return Math.floor(((precoOriginalCentavos - precoOfertaCentavos) * 100) / precoOriginalCentavos)
}

// Não inclui pontuação final ("compre em https://x.com/a." → o ponto fica fora do link).
const REGEX_URL = /https?:\/\/[^\s<>"')\]]*[^\s<>"')\].,;:!?]/gi

function urlHttpValida(valor: string): boolean {
  try {
    const url = new URL(valor)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

const textoObrigatorio = (rotulo: string, maximo: number) =>
  z
    .string({ error: `Informe ${rotulo}.` })
    .trim()
    .min(1, `Informe ${rotulo}.`)
    .max(maximo, `Use no máximo ${maximo} caracteres em ${rotulo}.`)

const preco = (rotulo: string) =>
  z.string({ error: `Informe ${rotulo}.` }).transform((valor, ctx) => {
    const centavos = converterPrecoParaCentavos(valor)
    if (centavos === null || centavos <= 0) {
      ctx.addIssue({ code: 'custom', message: `Informe ${rotulo} em reais, por exemplo 199,90.` })
      return z.NEVER
    }
    if (centavos > PRECO_MAXIMO_CENTAVOS) {
      ctx.addIssue({ code: 'custom', message: `${rotulo[0]!.toUpperCase()}${rotulo.slice(1)} passa do máximo de R$ 1.000.000,00.` })
      return z.NEVER
    }
    return centavos
  })

const urlHttp = (mensagem: string) => z.string().trim().refine(urlHttpValida, mensagem)

const opcional = (esquema: z.ZodType<string, string>) =>
  z
    .string()
    .trim()
    .transform((valor) => (valor === '' ? null : valor))
    .pipe(z.union([z.null(), esquema]))

/**
 * Entrada do formulário (tudo texto) → `DadosOferta` (preço em centavos, opcionais `null`).
 * Mensagens em pt-BR, uma por campo.
 */
export const esquemaOferta = z
  .object({
    titulo: textoObrigatorio('o título', 120),
    descricao: textoObrigatorio('a descrição', 500),
    loja: textoObrigatorio('a loja', 60),
    precoOriginal: preco('o preço original'),
    precoOferta: preco('o preço da oferta'),
    linkAfiliado: urlHttp('Informe o link de afiliado completo, começando com http:// ou https://.').pipe(
      z.string().max(2000, 'Use no máximo 2000 caracteres no link.'),
    ),
    cupom: opcional(z.string().max(40, 'Use no máximo 40 caracteres no cupom.')),
    imagemUrl: opcional(urlHttp('Informe o endereço da imagem completo, começando com http:// ou https://.')),
  })
  .superRefine((dados, ctx) => {
    if (dados.precoOferta > dados.precoOriginal) {
      ctx.addIssue({ code: 'custom', path: ['precoOferta'], message: 'O preço da oferta não pode ser maior que o preço original.' })
    }
  })
  .transform(
    (d): DadosOferta => ({
      titulo: d.titulo,
      descricao: d.descricao,
      loja: d.loja,
      precoOriginalCentavos: d.precoOriginal,
      precoOfertaCentavos: d.precoOferta,
      linkAfiliado: d.linkAfiliado,
      cupom: d.cupom,
      imagemUrl: d.imagemUrl,
    }),
  )

export const esquemaTexto = z
  .string({ error: 'Escreva o texto de divulgação.' })
  .trim()
  .min(1, 'Escreva o texto de divulgação.')
  .max(TEXTO_MAXIMO, `Use no máximo ${TEXTO_MAXIMO} caracteres no texto.`)

const MARCA_LINK = '\u0000'
const escaparRegex = (valor: string) => valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * O link de afiliado do texto é sempre o da oferta: o primeiro link diferente é trocado pelo correto,
 * os demais links estranhos saem, e se o link correto não aparece ele é anexado no fim.
 * O link correto é reconhecido pelo texto literal (funciona mesmo com `(`, `)` ou aspas nele), desde que
 * não seja só o começo de outro endereço.
 */
export function garantirLinkAfiliado(textoOriginal: string, linkAfiliado: string): string {
  const texto = textoOriginal.replaceAll(MARCA_LINK, '') // a marca é de uso interno
  const literal = new RegExp(`${escaparRegex(linkAfiliado)}(?=[.,;:!?]*(?:[\\s<>"')\\]]|$))`, 'g')
  let temLink = false
  const comMarca = texto.replace(literal, () => {
    temLink = true
    return MARCA_LINK
  })
  const semEstranhos = comMarca.replace(REGEX_URL, () => {
    if (temLink) return ''
    temLink = true
    return MARCA_LINK
  })
  const base = semEstranhos
    .split('\n')
    .map((linha) => linha.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return (base.includes(MARCA_LINK) ? base : `${base}\n\n${MARCA_LINK}`.trim()).replaceAll(MARCA_LINK, linkAfiliado)
}

export type TextoComLink = { ok: true; texto: string } | { ok: false; mensagem: string }

/**
 * Texto final com o link de afiliado da oferta (ver `garantirLinkAfiliado`) e dentro de `TEXTO_MAXIMO`.
 * É o único lugar que confere o limite depois de anexar o link: salvar o texto e trocar o link da oferta usam esta função.
 */
export function textoComLink(texto: string, linkAfiliado: string): TextoComLink {
  const final = garantirLinkAfiliado(texto, linkAfiliado)
  if (final.length > TEXTO_MAXIMO) {
    return { ok: false, mensagem: `Com o link de afiliado da oferta, o texto passa de ${TEXTO_MAXIMO} caracteres. Encurte o texto.` }
  }
  return { ok: true, texto: final }
}

/**
 * Dica (não regra): o texto salvo não menciona o preço ou o cupom atuais da oferta, o que costuma
 * acontecer quando os dados mudaram depois que o texto foi escrito. Sem texto salvo, não há o que conferir.
 */
export function textoPossivelmenteDesatualizado(oferta: Pick<OfertaParaTexto, 'precoOfertaCentavos' | 'cupom'> & { textoGerado: string | null }): boolean {
  if (!oferta.textoGerado) return false
  if (!oferta.textoGerado.includes(formatarPrecoBRL(oferta.precoOfertaCentavos))) return true
  return oferta.cupom !== null && !oferta.textoGerado.includes(oferta.cupom)
}
