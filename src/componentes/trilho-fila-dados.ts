import { MAX_TENTATIVAS } from '@/dominio/fila'
import { formatarDataHora, ROTULOS_STATUS_AGENDAMENTO, type StatusAgendamentoPainel } from '@/dominio/painel'
import { ROTULOS_CANAL } from '@/dominio/canais'
import type { ItemAgendamento } from '@/servicos/painel'

/**
 * Dados do trilho da fila (componente-assinatura do guia visual). Só apresentação: o horário, o status, as tentativas e o
 * intervalo vêm do item e das constantes de `src/dominio/fila.ts`; nada aqui decide se um envio sai, espera ou falha.
 */

export interface EtapaTrilho {
  id: number
  ofertaId: number
  titulo: string
  /** "Telegram · Canal de ofertas (demo)". */
  canal: string
  status: StatusAgendamentoPainel
  rotuloStatus: string
  /** Horário que dá lugar à etapa no trilho: envio, próxima tentativa ou horário agendado. ISO e texto de Brasília. */
  horarioIso: string
  horario: string
  agendadoPara: string
  /** Quando o envio está adiado para uma nova tentativa (texto de Brasília); `null` se não está. */
  proximaTentativa: string | null
  enviadoEm: string | null
  /** "tentativa 2 de 3" quando há nova tentativa; `null` caso contrário. */
  tentativa: string | null
  erro: string | null
  /** Legenda do intervalo mínimo do plano, antes das etapas que ainda vão sair (exceto a primeira). */
  intervalo: string | null
}

/** "intervalo mínimo do plano: 1 min 30 s" (o número é o do plano do assinante; a regra da fila é do plano, não um espaço garantido entre dois cartões). */
export function legendaIntervalo(segundos: number): string {
  if (segundos <= 0) return 'sem intervalo mínimo no plano'
  const minutos = Math.floor(segundos / 60)
  const resto = segundos % 60
  const partes = [minutos > 0 ? `${minutos} min` : '', resto > 0 ? `${resto} s` : ''].filter(Boolean)
  return `intervalo mínimo do plano: ${partes.join(' ')}`
}

/**
 * "tentativa n de N". Para quem ainda vai sair é a próxima (depois de 1 falha, a 2ª); para quem já saiu é a que valeu.
 * O primeiro envio que deu certo, sem falha antes, não ganha etiqueta.
 */
export function rotuloTentativa(status: StatusAgendamentoPainel, tentativas: number): string | null {
  if (tentativas <= 0) return null
  if (status === 'pendente' || status === 'enviando') return `tentativa ${tentativas + 1} de ${MAX_TENTATIVAS}`
  if (status === 'enviado') return tentativas > 1 ? `tentativa ${tentativas} de ${MAX_TENTATIVAS}` : null
  if (status === 'falhou') return `tentativa ${tentativas} de ${MAX_TENTATIVAS}`
  return null
}

const AINDA_VAI_SAIR: readonly StatusAgendamentoPainel[] = ['pendente', 'enviando']

export function montarEtapas(itens: readonly ItemAgendamento[], intervaloMinimoSegundos: number): EtapaTrilho[] {
  return itens.map((item, indice) => {
    const aSair = AINDA_VAI_SAIR.includes(item.status)
    const horarioIso = aSair ? item.venceEm : (item.enviadoEm ?? item.agendadoPara)
    const adiado = item.status === 'pendente' && item.venceEm !== item.agendadoPara
    return {
      id: item.id,
      ofertaId: item.ofertaId,
      titulo: item.ofertaTitulo,
      canal: `${ROTULOS_CANAL[item.canalTipo]} · ${item.canalNome}`,
      status: item.status,
      rotuloStatus: ROTULOS_STATUS_AGENDAMENTO[item.status],
      horarioIso,
      horario: formatarDataHora(horarioIso),
      agendadoPara: formatarDataHora(item.agendadoPara),
      proximaTentativa: adiado ? formatarDataHora(item.venceEm) : null,
      enviadoEm: item.enviadoEm ? formatarDataHora(item.enviadoEm) : null,
      tentativa: rotuloTentativa(item.status, item.tentativas),
      erro: item.erro,
      intervalo: indice > 0 && aSair ? legendaIntervalo(intervaloMinimoSegundos) : null,
    }
  })
}
