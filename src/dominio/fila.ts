/**
 * Regras da fila de envios em domínio puro (sem Next, banco nem rede).
 * O serviço (`src/servicos/fila.ts`) lê os números do banco, pergunta aqui o que fazer e grava a resposta.
 *
 * - Limite diário: envios com status `sucesso` do assinante no dia UTC corrente.
 * - Intervalo: entre duas tentativas reais (sucesso ou erro) do mesmo assinante, pelo menos
 *   `intervaloMinimoSegundos` do plano. Quem chega cedo é empurrado, não disparado junto.
 *   Envios em andamento (travados por outra passada) contam como tentativa agora e como sucesso no limite.
 * - Nova tentativa: espera exponencial (60 s, 120 s...) e no máximo 3 tentativas; o canal pode pedir
 *   uma espera maior (ex.: HTTP 429 com `retry_after`), e vale a maior. Falha definitiva (token recusado)
 *   não tem nova tentativa.
 * - Trava: um item em envio fica travado por 5 minutos; passado o prazo sem registro, o envio foi interrompido.
 */

export const MAX_TENTATIVAS = 3
export const ESPERA_BASE_SEGUNDOS = 60
/** Prazo da trava de um item em envio: passado o prazo sem registro, o envio foi interrompido. */
export const PRAZO_TRAVA_SEGUNDOS = 5 * 60
/** Tolerância para "agora" ao agendar (o relógio do navegador e o do servidor diferem um pouco). */
export const TOLERANCIA_PASSADO_SEGUNDOS = 60

const SEGUNDO = 1000
const DIA = 24 * 60 * 60 * SEGUNDO

/** 00:00:00.000 UTC do dia de `instante`. */
export function inicioDoDiaUTC(instante: Date): Date {
  return new Date(Math.floor(instante.getTime() / DIA) * DIA)
}

/** 00:00:00.000 UTC do dia seguinte ao de `instante`. */
export function inicioDoProximoDiaUTC(instante: Date): Date {
  return new Date(inicioDoDiaUTC(instante).getTime() + DIA)
}

/** Primeiro instante em que o assinante pode enviar de novo; `null` se nunca enviou. */
export function proximoHorarioPermitido(ultimaTentativaEm: Date | null, intervaloMinimoSegundos: number): Date | null {
  if (ultimaTentativaEm === null) return null
  return new Date(ultimaTentativaEm.getTime() + intervaloMinimoSegundos * SEGUNDO)
}

export interface SituacaoAssinante {
  agora: Date
  /** Envios com status `sucesso` do assinante desde `inicioDoDiaUTC(agora)`. */
  sucessosHoje: number
  limiteDiario: number
  /** Última tentativa real (sucesso ou erro) do assinante, em qualquer canal. */
  ultimaTentativaEm: Date | null
  intervaloMinimoSegundos: number
  /**
   * Envios do assinante em andamento agora (travados por outra passada, talvez em outro processo).
   * Contam como tentativa neste instante e como sucesso no limite: ninguém dispara junto.
   */
  emAndamento?: number
}

export type DecisaoEnvio =
  | { acao: 'enviar' }
  /** Limite do dia atingido: volta no início do próximo dia UTC e o histórico registra `limite`. */
  | { acao: 'limite'; proximaTentativaEm: Date }
  /** Cedo demais pelo intervalo do plano: volta no próximo horário permitido. */
  | { acao: 'aguardar'; proximaTentativaEm: Date }

/** Pode enviar agora? O limite diário vem antes do intervalo (esperar o intervalo não adianta se o dia acabou). */
export function decidirEnvio(s: SituacaoAssinante): DecisaoEnvio {
  const emAndamento = s.emAndamento ?? 0
  if (s.sucessosHoje + emAndamento >= s.limiteDiario) {
    return { acao: 'limite', proximaTentativaEm: inicioDoProximoDiaUTC(s.agora) }
  }
  const ultima = emAndamento > 0 ? s.agora : s.ultimaTentativaEm
  const permitido = proximoHorarioPermitido(ultima, s.intervaloMinimoSegundos)
  if (permitido !== null && permitido.getTime() > s.agora.getTime()) {
    return { acao: 'aguardar', proximaTentativaEm: permitido }
  }
  return { acao: 'enviar' }
}

/** Espera antes da tentativa seguinte: 60 s depois da 1ª falha, 120 s depois da 2ª, e assim por diante. */
export function esperaAposFalhaSegundos(tentativasFeitas: number): number {
  return ESPERA_BASE_SEGUNDOS * 2 ** Math.max(0, tentativasFeitas - 1)
}

export type ResultadoFalha =
  | { status: 'falhou' }
  | { status: 'pendente'; proximaTentativaEm: Date }

export interface DetalheFalha {
  /** Espera mínima pedida pelo canal (ex.: HTTP 429 com `retry_after`). */
  esperaPedidaSegundos?: number
  /** Falha que não muda tentando de novo (token recusado, chat inexistente): sem nova tentativa. */
  definitiva?: boolean
}

/**
 * Status do agendamento depois de uma tentativa que falhou.
 * `tentativasFeitas` já conta a tentativa que acabou de falhar.
 */
export function aposFalha(tentativasFeitas: number, agora: Date, detalhe: DetalheFalha = {}): ResultadoFalha {
  if (detalhe.definitiva || tentativasFeitas >= MAX_TENTATIVAS) return { status: 'falhou' }
  const espera = Math.max(esperaAposFalhaSegundos(tentativasFeitas), detalhe.esperaPedidaSegundos ?? 0)
  return { status: 'pendente', proximaTentativaEm: new Date(agora.getTime() + espera * SEGUNDO) }
}

/** Horário em que um agendamento pendente vence: a nova tentativa, se houver, senão o horário agendado. */
export function venceEm(agendadoPara: string, proximaTentativaEm: string | null): string {
  return proximaTentativaEm ?? agendadoPara
}

/** Mensagem de erro do horário pedido ao agendar; `null` quando o horário vale. */
export function validarHorarioAgendado(agendadoPara: Date, agora: Date): string | null {
  if (Number.isNaN(agendadoPara.getTime())) return 'Informe uma data e hora válidas.'
  if (agendadoPara.getTime() < agora.getTime() - TOLERANCIA_PASSADO_SEGUNDOS * SEGUNDO) return 'Escolha um horário a partir de agora.'
  return null
}

/** Até quando vale a trava de um item que começou a ser enviado em `agora`. */
export function travaValeAte(agora: Date): Date {
  return new Date(agora.getTime() + PRAZO_TRAVA_SEGUNDOS * SEGUNDO)
}
