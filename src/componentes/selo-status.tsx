import { Check, Clock, Minus, X, type LucideIcon } from 'lucide-react'
import type { StatusAgendamentoPainel, StatusEnvioPainel } from '@/dominio/painel'
import { ROTULOS_STATUS_AGENDAMENTO, ROTULOS_STATUS_ENVIO } from '@/dominio/painel'

type Tom = 'ok' | 'atencao' | 'erro' | 'neutro'

const CLASSE: Record<Tom, string> = { ok: 'chip chip-ok', atencao: 'chip chip-atencao', erro: 'chip chip-erro', neutro: 'chip chip-neutro' }
const ICONE: Record<Tom, LucideIcon> = { ok: Check, atencao: Clock, erro: X, neutro: Minus }

const TOM_AGENDAMENTO: Record<StatusAgendamentoPainel, Tom> = { pendente: 'atencao', enviando: 'atencao', enviado: 'ok', falhou: 'erro', cancelado: 'neutro' }
const TOM_ENVIO: Record<StatusEnvioPainel, Tom> = { sucesso: 'ok', erro: 'erro', limite: 'atencao' }

/** O status é sempre dito em ícone + palavra; a cor só reforça (o coral é a cor da marca, não basta como sinal de erro). */
function Chip({ tom, texto }: { tom: Tom; texto: string }) {
  const Icone = ICONE[tom]
  return (
    <span className={CLASSE[tom]}>
      <Icone size={16} strokeWidth={1.75} aria-hidden="true" />
      {texto}
    </span>
  )
}

export function SeloStatusAgendamento({ status }: { status: StatusAgendamentoPainel }) {
  return <Chip tom={TOM_AGENDAMENTO[status]} texto={ROTULOS_STATUS_AGENDAMENTO[status]} />
}

export function SeloStatusEnvio({ status }: { status: StatusEnvioPainel }) {
  return <Chip tom={TOM_ENVIO[status]} texto={ROTULOS_STATUS_ENVIO[status]} />
}
