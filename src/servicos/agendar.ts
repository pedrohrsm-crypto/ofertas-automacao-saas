import type { Banco } from '@/db/cliente'
import type { Agendamento } from '@/db/schema'
import { agendarEnvio, ErroFila } from './fila'

export const MENSAGEM_SEM_CANAL = 'Escolha ao menos um canal.'

export interface PedidoAgendamento {
  ofertaId: number
  canalIds: number[]
  agendadoPara: Date
}

/**
 * Agenda a mesma oferta em um ou mais canais, tudo ou nada: se um canal recusa (desativado, de outro
 * assinante, oferta sem texto), nenhum agendamento do pedido fica gravado. As regras de cada agendamento
 * (horário, texto pronto, canal ativo) são as de `agendarEnvio`; aqui só se repete a chamada, numa transação.
 */
export function agendarEmCanais(banco: Banco, assinanteId: number, pedido: PedidoAgendamento, agora: Date = new Date()): Agendamento[] {
  const canalIds = [...new Set(pedido.canalIds)]
  if (canalIds.length === 0) throw new ErroFila(MENSAGEM_SEM_CANAL)
  // A transação é do SQLite (conexão do banco): um `throw` dentro dela desfaz os agendamentos já gravados.
  // `immediate`, como na fila: `agendarEnvio` lê antes de gravar, e o worker pode gravar no meio (em WAL, subir de leitura para escrita falharia com SQLITE_BUSY_SNAPSHOT).
  return banco.$client
    .transaction(() => canalIds.map((canalId) => agendarEnvio(banco, assinanteId, { ofertaId: pedido.ofertaId, canalId, agendadoPara: pedido.agendadoPara }, agora)))
    .immediate()
}
