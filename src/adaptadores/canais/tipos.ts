import type { TipoCanal } from '@/dominio/canais'

export type ModoEnvio = 'real' | 'simulado'

export interface MensagemCanal {
  /** Destino como cadastrado no canal (ex.: `@canal_demo`, `+55 11 90000-0000`). */
  destino: string
  texto: string
  imagemUrl?: string | null
}

export interface ResultadoEnvio {
  ok: boolean
  /** Id da mensagem no canal (fictício no modo simulado). */
  idExterno?: string
  /** Mensagem pronta para a tela e o histórico; nunca contém token. */
  erro?: string
  /** Espera mínima pedida pelo canal antes da próxima tentativa (ex.: HTTP 429 com `retry_after`). */
  esperarSegundos?: number
  /** Falha que não muda tentando de novo (token recusado, chat inexistente): o agendamento falha já. */
  definitivo?: boolean
  modo: ModoEnvio
}

/** Adaptador plugável de canal: todo canal tem modo simulado e o app roda sem nenhuma chave. */
export interface AdaptadorCanal {
  readonly tipo: TipoCanal
  readonly modo: ModoEnvio
  enviar(mensagem: MensagemCanal): Promise<ResultadoEnvio>
}
