import type { StatusAgendamentoPainel, StatusEnvioPainel } from '@/dominio/painel'
import { ROTULOS_STATUS_AGENDAMENTO, ROTULOS_STATUS_ENVIO } from '@/dominio/painel'

type Tom = 'ok' | 'atencao' | 'erro' | 'neutro'

const CLASSE: Record<Tom, string> = { ok: 'pn-selo pn-selo-ok', atencao: 'pn-selo pn-selo-atencao', erro: 'pn-selo pn-selo-erro', neutro: 'pn-selo' }

const TOM_AGENDAMENTO: Record<StatusAgendamentoPainel, Tom> = { pendente: 'atencao', enviando: 'atencao', enviado: 'ok', falhou: 'erro', cancelado: 'neutro' }
const TOM_ENVIO: Record<StatusEnvioPainel, Tom> = { sucesso: 'ok', erro: 'erro', limite: 'atencao' }

/** O status é sempre dito em texto; a cor só reforça. */
export function SeloStatusAgendamento({ status }: { status: StatusAgendamentoPainel }) {
  return <span className={CLASSE[TOM_AGENDAMENTO[status]]}>{ROTULOS_STATUS_AGENDAMENTO[status]}</span>
}

export function SeloStatusEnvio({ status }: { status: StatusEnvioPainel }) {
  return <span className={CLASSE[TOM_ENVIO[status]]}>{ROTULOS_STATUS_ENVIO[status]}</span>
}
