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
  const falha = (erro: string, esperarSegundos?: number): ResultadoEnvio => ({ ok: false, erro, esperarSegundos, modo: 'real' })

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
        const lido = esquemaResposta.safeParse(await resposta.json())
        const corpo = lido.success ? lido.data : undefined

        if (resposta.ok && corpo?.ok && corpo.result) {
          return { ok: true, idExterno: String(corpo.result.message_id), modo: 'real' }
        }
        if (resposta.status === 401 || resposta.status === 404) {
          return falha(`O Telegram recusou o token do bot (HTTP ${resposta.status}). Confira o TELEGRAM_BOT_TOKEN.`)
        }
        if (resposta.status === 429) {
          const espera = corpo?.parameters?.retry_after
          return falha(`O Telegram pediu para esperar antes de enviar de novo (HTTP 429${espera ? `, ${espera} s` : ''}).`, espera)
        }
        return falha(`O Telegram recusou o envio (HTTP ${resposta.status}).${descricao(corpo?.description)}`)
      } catch (erro) {
        if (controle.signal.aborted) return falha(`O Telegram não respondeu em ${Math.round(timeoutMs / 1000)} s.`)
        if (erro instanceof SyntaxError) return falha('O Telegram devolveu uma resposta que não é JSON.')
        // A mensagem original pode citar a URL (que tem o token): fica de fora.
        return falha('Não foi possível falar com o Telegram (falha de rede).')
      } finally {
        clearTimeout(relogio)
      }
    },
  }
}

/** Telegram sem token: simulado, como os demais canais. */
export const adaptadorTelegramSimulado = criarAdaptadorSimulado('telegram')
