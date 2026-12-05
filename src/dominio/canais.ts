import { z } from 'zod'

/**
 * Regras de canal em domínio puro: tipos, rótulos, validação do destino por tipo e máscara do destino.
 * Os nomes dos canais aparecem só como texto (sem logo nem marca).
 */

/** Mesma lista de `TIPOS_CANAL` do schema; há teste que confere as duas (o domínio não importa o banco). */
export const TIPOS_CANAL = ['telegram', 'whatsapp', 'instagram', 'facebook'] as const
export type TipoCanal = (typeof TIPOS_CANAL)[number]

export const ROTULOS_CANAL: Record<TipoCanal, string> = {
  telegram: 'Telegram',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  facebook: 'Facebook',
}

export const NOME_CANAL_MAXIMO = 60

/** Exemplo e ajuda do campo destino, por tipo (dados fictícios). */
export const AJUDA_DESTINO: Record<TipoCanal, string> = {
  telegram: 'O @ do canal ou grupo (ex.: @canal_demo) ou o id numérico do chat (ex.: -1001234567890).',
  whatsapp: 'O número com DDI e DDD (ex.: +55 11 90000-0000).',
  instagram: 'O @ do perfil (ex.: @perfil_demo).',
  facebook: 'O nome de usuário ou o id da página (ex.: pagina_demo).',
}

const REGRAS_DESTINO: Record<TipoCanal, { teste: (d: string) => boolean; mensagem: string }> = {
  telegram: {
    teste: (d) => /^@[A-Za-z][A-Za-z0-9_]{4,31}$/.test(d) || /^-?\d{5,20}$/.test(d),
    mensagem: 'Use o @ do canal (5 a 32 letras, números ou _) ou o id numérico do chat.',
  },
  whatsapp: {
    teste: (d) => /^\+?[\d\s().-]+$/.test(d) && contarDigitos(d) >= 10 && contarDigitos(d) <= 15,
    mensagem: 'Use o número com DDI e DDD, de 10 a 15 dígitos (ex.: +55 11 90000-0000).',
  },
  instagram: {
    teste: (d) => /^@[A-Za-z0-9._]{1,30}$/.test(d),
    mensagem: 'Use o @ do perfil (até 30 letras, números, . ou _).',
  },
  facebook: {
    teste: (d) => /^[A-Za-z0-9._-]{3,80}$/.test(d),
    mensagem: 'Use o nome de usuário ou o id da página (3 a 80 letras, números, ., _ ou -).',
  },
}

function contarDigitos(texto: string): number {
  return texto.replace(/\D/g, '').length
}

export const esquemaCanal = z
  .object({
    tipo: z.enum(TIPOS_CANAL, { error: 'Escolha o tipo do canal.' }),
    nome: z
      .string()
      .trim()
      .min(1, 'Informe o nome do canal.')
      .max(NOME_CANAL_MAXIMO, `Use até ${NOME_CANAL_MAXIMO} caracteres.`),
    destino: z.string().trim().min(1, 'Informe o destino.'),
  })
  .superRefine((c, ctx) => {
    if (c.destino === '') return
    const regra = REGRAS_DESTINO[c.tipo]
    if (!regra.teste(c.destino)) ctx.addIssue({ code: 'custom', path: ['destino'], message: regra.mensagem })
  })

export type DadosCanal = z.infer<typeof esquemaCanal>

/**
 * Mascara o destino para a interface e o histórico:
 * `+55 11 90000-0000` → `+55 11 9****-0000`, `@canal_demo` → `@can***emo`, `@abcdefg` → `@ab***fg`.
 */
export function mascararDestino(destino: string): string {
  const total = contarDigitos(destino)
  if (/^[+\-\d\s().]+$/.test(destino) && total > 0) {
    // Número (telefone ou id de chat): mantém o começo (DDI, DDD) e os 4 últimos dígitos.
    const inicio = Math.min(5, Math.max(0, total - 8))
    let indice = 0
    return destino.replace(/\d/g, (digito) => {
      const manter = indice < inicio || indice >= total - 4
      indice += 1
      return manter ? digito : '*'
    })
  }
  const arroba = destino.startsWith('@') ? '@' : ''
  const corpo = destino.slice(arroba.length)
  if (corpo.length <= 6) return `${arroba}${corpo.slice(0, 1)}***`
  // Corpo curto (menos de 10 caracteres) mostra no máximo 2 em cada ponta: 3 de 7 já entregaria quase tudo.
  const pontas = corpo.length < 10 ? 2 : 3
  return `${arroba}${corpo.slice(0, pontas)}***${corpo.slice(-pontas)}`
}

/** Aviso exibido na tela de canais e no comentário dos adaptadores simulados. */
export const AVISOS_CANAL: Partial<Record<TipoCanal, string>> = {
  whatsapp:
    'WhatsApp fica só em modo simulado. Integração por API não oficial arrisca o banimento do número e viola os termos do serviço; a versão completa usaria a API oficial (Cloud API).',
  instagram: 'Instagram fica só em modo simulado; a versão completa publicaria pela Graph API oficial.',
  facebook: 'Facebook fica só em modo simulado; a versão completa publicaria pela Graph API oficial.',
}
