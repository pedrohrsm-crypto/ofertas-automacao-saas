import { z } from 'zod'
import type { OfertaParaTexto } from '@/dominio/ofertas'
import { montarMensagens } from './prompt'
import { ErroProvedorIA, type OpcoesTexto, type ProvedorIA } from './tipos'

export const URL_OPENROUTER = 'https://openrouter.ai/api/v1/chat/completions'
export const TIMEOUT_PADRAO_MS = 20_000

export interface ConfigOpenRouter {
  apiKey: string
  /** Vem de `OPENROUTER_MODEL`; nenhum modelo fica fixo no código. */
  modelo: string
  timeoutMs?: number
  /** Injetável para os testes (sem rede). */
  fetchImpl?: typeof fetch
}

const esquemaResposta = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
})

/** Chat completions compatível com a API da OpenRouter. Nunca registra nem devolve a chave. */
export function criarProvedorOpenRouter(config: ConfigOpenRouter): ProvedorIA {
  const timeoutMs = config.timeoutMs ?? TIMEOUT_PADRAO_MS
  const chamar = config.fetchImpl ?? fetch

  return {
    nome: 'openrouter',
    async gerarTexto(oferta: OfertaParaTexto, opcoes: OpcoesTexto): Promise<string> {
      const controle = new AbortController()
      const relogio = setTimeout(() => controle.abort(), timeoutMs)
      // O relógio vale até o corpo da resposta ser lido: um corpo que trava também estoura o timeout.
      try {
        const resposta = await chamar(URL_OPENROUTER, {
          method: 'POST',
          headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: config.modelo, messages: montarMensagens(oferta, opcoes.tom), max_tokens: 500 }),
          signal: controle.signal,
        })
        if (!resposta.ok) {
          const dica = resposta.status === 401 || resposta.status === 403 ? ' Confira a OPENROUTER_API_KEY.' : ''
          throw new ErroProvedorIA(`A IA recusou o pedido (HTTP ${resposta.status}).${dica}`)
        }
        const lido = esquemaResposta.safeParse(await resposta.json())
        const texto = lido.success ? lido.data.choices[0]!.message.content?.trim() : undefined
        if (!texto) throw new ErroProvedorIA('A IA devolveu uma resposta vazia.')
        return texto
      } catch (erro) {
        if (erro instanceof ErroProvedorIA) throw erro
        if (controle.signal.aborted) {
          throw new ErroProvedorIA(`A IA não respondeu em ${Math.round(timeoutMs / 1000)} s. Tente de novo.`, { cause: erro })
        }
        if (erro instanceof SyntaxError) {
          throw new ErroProvedorIA('A IA devolveu uma resposta que não é JSON.', { cause: erro })
        }
        throw new ErroProvedorIA('Não foi possível falar com a IA (falha de rede). Tente de novo.', { cause: erro })
      } finally {
        clearTimeout(relogio)
      }
    },
  }
}
