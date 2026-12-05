'use server'

import { revalidatePath } from 'next/cache'
import { obterBanco } from '@/db/cliente'
import { descreverResumoFila, formatarDataHora, interpretarHorarioLocal } from '@/dominio/painel'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { MENSAGEM_SOMENTE_LEITURA, somenteLeitura } from '@/lib/somente-leitura'
import { agendarEmCanais } from '@/servicos/agendar'
import { cancelarAgendamento, ErroFila, processarFila } from '@/servicos/fila'
import type { EstadoAcaoAgendamento, EstadoAgendar, EstadoProcessarFila, QuandoEnviar } from './estado'

// Toda entrada vem da rede e é validada aqui antes de chegar ao serviço.
// O assinante vem de `obterAssinanteAtual()`, nunca do formulário.
// O Next compara o `Origin` do pedido com o host antes de rodar uma server action (proteção anti-CSRF).

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroFila) return erro.message
  console.error('Falha inesperada nos agendamentos:', erro)
  return 'Algo deu errado. Tente de novo.'
}

const ID = /^[1-9]\d{0,9}$/

const idValido = (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0

function revalidarPainel() {
  revalidatePath('/')
  revalidatePath('/agendamentos')
  revalidatePath('/historico')
}

export async function agendarOfertaAction(ofertaId: number, anterior: EstadoAgendar, formData: FormData): Promise<EstadoAgendar> {
  const canais = formData
    .getAll('canal')
    .filter((valor): valor is string => typeof valor === 'string')
  const quando: QuandoEnviar = formData.get('quando') === 'data' ? 'data' : 'agora'
  const horarioDigitado = formData.get('horario')
  const horario = quando === 'data' && typeof horarioDigitado === 'string' ? horarioDigitado : ''
  const valores = { canais, quando, horario }
  const falha = (erro: string): EstadoAgendar => ({ ...anterior, erro, mensagem: null, valores })

  if (somenteLeitura()) return falha(MENSAGEM_SOMENTE_LEITURA)
  if (!idValido(ofertaId)) return falha('Oferta inválida.')
  if (canais.some((c) => !ID.test(c))) return falha('Canal inválido.')

  const agora = new Date()
  let agendadoPara = agora
  if (quando === 'data') {
    const lido = interpretarHorarioLocal(horario)
    if (!lido) return falha('Informe uma data e hora válidas.')
    agendadoPara = lido
  }

  let quantos: number
  try {
    quantos = agendarEmCanais(obterBanco(), obterAssinanteAtual().id, { ofertaId, canalIds: canais.map(Number), agendadoPara }, agora).length
  } catch (erro) {
    return falha(mensagemDeErro(erro))
  }
  revalidarPainel()
  revalidatePath(`/ofertas/${ofertaId}`)
  const ondeQuando =
    quando === 'agora'
      ? 'para o quanto antes. Ele sai na próxima passada da fila: use "Processar fila agora" em Agendamentos.'
      : `para ${formatarDataHora(agendadoPara.toISOString())} (horário de Brasília).`
  return {
    erro: null,
    mensagem: `${quantos === 1 ? 'Envio agendado em 1 canal' : `Envio agendado em ${quantos} canais`} ${ondeQuando}`,
    valores: { canais: [], quando: 'agora', horario: '' },
    versao: anterior.versao + 1,
  }
}

export async function cancelarAgendamentoAction(id: number): Promise<EstadoAcaoAgendamento> {
  if (somenteLeitura()) return { erro: MENSAGEM_SOMENTE_LEITURA }
  if (!idValido(id)) return { erro: 'Agendamento inválido.' }
  try {
    cancelarAgendamento(obterBanco(), obterAssinanteAtual().id, id)
  } catch (erro) {
    return { erro: mensagemDeErro(erro) }
  }
  revalidarPainel()
  return { erro: null }
}

/** "Processar fila agora": uma passada explícita (o contínuo é o `npm run worker`). Não bloqueia a navegação dos outros pedidos. */
export async function processarFilaAction(anterior: EstadoProcessarFila): Promise<EstadoProcessarFila> {
  if (somenteLeitura()) return { erro: MENSAGEM_SOMENTE_LEITURA, mensagem: null, versao: anterior.versao + 1 }
  try {
    const resumo = await processarFila(obterBanco())
    revalidarPainel()
    return { erro: null, mensagem: descreverResumoFila(resumo), versao: anterior.versao + 1 }
  } catch (erro) {
    console.error('Falha ao processar a fila:', erro)
    return { erro: 'Não foi possível processar a fila. Veja o registro do servidor.', mensagem: null, versao: anterior.versao + 1 }
  }
}
