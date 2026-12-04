import { z } from 'zod'
import { criarAdaptadorSimulado } from './simulado'
import type { AdaptadorCanal, MensagemCanal, ResultadoEnvio } from './tipos'

export const URL_API_TELEGRAM = 'https://api.telegram.org'
export const TIMEOUT_TELEGRAM_MS = 15_000

export interface ConfigTelegram {
  /** `TELEGRAM_BOT_TOKEN`. Vai só na URL do pedido: nunca em log, erro ou histórico. */
  token: string
  timeoutMs?: number
  /** Injetável para os testes (sem rede). */
  fetchImpl?: typeof fetch
}

const esquemaResposta = z.object({
  ok: z.boolean(),
  result: z.object({ message_id: z.number() }).optional(),
  description: z.string().optional(),
  parameters: z.object({ retry_after: z.number().optional() }).optional(),
})

/** Descrição devolvida pela Bot API, curta e sem quebra de linha (nunca contém o token). */
function descricao(texto: string | undefined): string {
  return texto ? ` ${texto.replace(/\s+/g, ' ').slice(0, 160)}` : ''
}

/** Envio real pela Bot API (`sendMessage`). */
export function criarAdaptadorTelegram(config: ConfigTelegram): AdaptadorCanal {
  const timeoutMs = config.timeoutMs ?? TIMEOUT_TELEGRAM_MS
  const chamar = config.fetchImpl ?? fetch
  const falha = (erro: string, extra: Pick<ResultadoEnvio, 'esperarSegundos' | 'definitivo'> = {}): ResultadoEnvio => ({ ok: false, erro, ...extra, modo: 'real' })

  return {
    tipo: 'telegram',
    modo: 'real',
    async enviar(mensagem: MensagemCanal): Promise<ResultadoEnvio> {
      const controle = new AbortController()
      const relogio = setTimeout(() => controle.abort(), timeoutMs)
      try {
        const resposta = await chamar(`${URL_API_TELEGRAM}/bot${config.token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: mensagem.destino, text: mensagem.texto }),
          signal: controle.signal,
        })
        // O status manda; o corpo pode nem ser JSON (página de erro de um proxy, por exemplo).
        const corpo = lerCorpo(await resposta.text())

        if (resposta.ok && corpo?.ok && corpo.result) {
          return { ok: true, idExterno: String(corpo.result.message_id), modo: 'real' }
        }
        if (resposta.status === 401 || resposta.status === 404) {
          return falha(`O Telegram recusou o token do bot (HTTP ${resposta.status}). Confira o TELEGRAM_BOT_TOKEN.`, { definitivo: true })
        }
        if (resposta.status === 429) {
          const espera = corpo?.parameters?.retry_after
          return falha(`O Telegram pediu para esperar antes de enviar de novo (HTTP 429${espera ? `, ${espera} s` : ''}).`, { esperarSegundos: espera })
        }
        if (resposta.status === 400 || resposta.status === 403) {
          // Chat inexistente, bot fora do canal ou sem permissão: tentar de novo não resolve.
          return falha(`O Telegram recusou o envio (HTTP ${resposta.status}).${descricao(corpo?.description)}`, { definitivo: true })
        }
        if (resposta.ok) return falha('O Telegram devolveu uma resposta fora do formato esperado.')
        return falha(`O Telegram recusou o envio (HTTP ${resposta.status}).${descricao(corpo?.description)}`)
      } catch (erro) {
        if (controle.signal.aborted) return falha(`O Telegram não respondeu em ${Math.round(timeoutMs / 1000)} s.`)
        // A mensagem original pode citar a URL (que tem o token): registra só o tipo e o código da causa.
        const causa = erro instanceof Error && erro.cause instanceof Error ? ` (${(erro.cause as Error & { code?: string }).code ?? erro.cause.name})` : ''
        console.error(`Telegram: falha de rede ao enviar: ${erro instanceof Error ? erro.name : typeof erro}${causa}`)
        return falha('Não foi possível falar com o Telegram (falha de rede).')
      } finally {
        clearTimeout(relogio)
      }
    },
  }
}

/** Corpo da Bot API, ou `undefined` quando não é JSON no formato esperado. */
function lerCorpo(texto: string): z.infer<typeof esquemaResposta> | undefined {
  let json: unknown
  try {
    json = JSON.parse(texto)
  } catch (erro) {
    if (erro instanceof SyntaxError) return undefined
    throw erro
  }
  const lido = esquemaResposta.safeParse(json)
  return lido.success ? lido.data : undefined
}

/** Telegram sem token: simulado, como os demais canais. */
export const adaptadorTelegramSimulado = criarAdaptadorSimulado('telegram')
