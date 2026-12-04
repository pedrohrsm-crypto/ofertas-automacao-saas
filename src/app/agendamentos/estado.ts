/** Estados devolvidos pelas ações do painel (useActionState). Sem `'use server'`: tipos e constantes. */

export interface EstadoAcaoAgendamento {
  erro: string | null
}

export interface EstadoProcessarFila {
  erro: string | null
  /** O que a passada fez (ex.: "2 envios concluídos."); `null` antes da primeira. */
  mensagem: string | null
  /** Muda a cada passada, para o leitor de tela anunciar de novo um resultado igual ao anterior. */
  versao: number
}

export const ESTADO_INICIAL_PROCESSAR: EstadoProcessarFila = { erro: null, mensagem: null, versao: 0 }

export type QuandoEnviar = 'agora' | 'data'

export interface EstadoAgendar {
  erro: string | null
  mensagem: string | null
  /** O que a pessoa marcou, para o formulário não perder a escolha quando há erro. */
  valores: { canais: string[]; quando: QuandoEnviar; horario: string }
  /** Muda a cada agendamento feito, para o formulário voltar ao início. */
  versao: number
}

export const ESTADO_INICIAL_AGENDAR: EstadoAgendar = { erro: null, mensagem: null, valores: { canais: [], quando: 'agora', horario: '' }, versao: 0 }
