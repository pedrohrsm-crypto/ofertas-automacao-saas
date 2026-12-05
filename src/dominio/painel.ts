import { inicioDoProximoDiaUTC } from './fila'

/**
 * Regras de apresentação do painel em domínio puro (sem Next, banco nem rede): horário de Brasília,
 * filtros vindos da URL, paginação e o texto do resumo da fila. O que vale para a fila (limite, intervalo,
 * tentativas) continua em `fila.ts`; aqui só se lê e se mostra.
 */

/** Mesmas listas de `STATUS_AGENDAMENTO` e `STATUS_ENVIO` do schema; há teste que confere (o domínio não importa o banco). */
export const STATUS_AGENDAMENTO_PAINEL = ['pendente', 'enviando', 'enviado', 'falhou', 'cancelado'] as const
export type StatusAgendamentoPainel = (typeof STATUS_AGENDAMENTO_PAINEL)[number]
export const STATUS_ENVIO_PAINEL = ['sucesso', 'erro', 'limite'] as const
export type StatusEnvioPainel = (typeof STATUS_ENVIO_PAINEL)[number]

export const ROTULOS_STATUS_AGENDAMENTO: Record<StatusAgendamentoPainel, string> = {
  pendente: 'Pendente',
  enviando: 'Enviando',
  enviado: 'Enviado',
  falhou: 'Falhou',
  cancelado: 'Cancelado',
}

export const ROTULOS_STATUS_ENVIO: Record<StatusEnvioPainel, string> = {
  sucesso: 'Enviado',
  erro: 'Erro',
  limite: 'Limite do plano',
}

export const ROTULOS_MODO_ENVIO = { real: 'Real', simulado: 'Simulado' } as const

export const PROXIMOS_NO_PAINEL = 5
export const ULTIMOS_NO_PAINEL = 5
export const ENVIOS_POR_PAGINA = 10
export const AGENDAMENTOS_MAXIMO = 100

// ---------------------------------------------------------------- horário

/** Brasília não tem horário de verão desde 2019: o fuso é fixo em UTC-3. */
const DESLOCAMENTO_BRASILIA = '-03:00'
const FUSO_BRASILIA = 'America/Sao_Paulo'

const formatoDataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO_BRASILIA,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function partes(instante: Date): Record<string, string> {
  const resultado: Record<string, string> = {}
  for (const p of formatoDataHora.formatToParts(instante)) resultado[p.type] = p.value
  return resultado
}

/** "04/12/2026 09:00", sempre no horário de Brasília (não depende do fuso do servidor). */
export function formatarDataHora(iso: string): string {
  const p = partes(new Date(iso))
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`
}

/** "21:00", no horário de Brasília. */
export function formatarHora(instante: Date): string {
  const p = partes(instante)
  return `${p.hour}:${p.minute}`
}

/** Hora em que o limite diário do plano reinicia (meia-noite UTC), vista em Brasília. */
export function horaDeReinicioDoLimite(agora: Date): string {
  return formatarHora(inicioDoProximoDiaUTC(agora))
}

/**
 * Lê o valor de um `<input type="datetime-local">` ("2026-12-05T14:30") como horário de Brasília.
 * `null` se não for uma data e hora do calendário (30 de fevereiro, 25h, texto livre, fuso explícito...).
 */
export function interpretarHorarioLocal(texto: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(texto.trim())
  if (!m) return null
  const [ano, mes, dia, hora, minuto, segundo] = [m[1]!, m[2]!, m[3]!, m[4]!, m[5]!, m[6] ?? '00']
  const instante = new Date(`${ano}-${mes}-${dia}T${hora}:${minuto}:${segundo}${DESLOCAMENTO_BRASILIA}`)
  if (Number.isNaN(instante.getTime())) return null
  // `new Date` aceita "30 de fevereiro" empurrando para março: conferir que a data lida é a digitada.
  const volta = partes(instante)
  const igual = volta.year === ano && volta.month === mes && volta.day === dia && volta.hour === hora && volta.minute === minuto
  return igual ? instante : null
}

// ---------------------------------------------------------------- uso do plano

/** 0 a 100, para a barra de uso; limite 0 conta como cheio. */
export function percentualDeUso(enviados: number, limite: number): number {
  if (enviados <= 0) return 0
  if (limite <= 0) return 100
  return Math.min(100, Math.floor((enviados * 100) / limite))
}

// ---------------------------------------------------------------- filtros e paginação

type ParametrosUrl = Record<string, string | string[] | undefined>

const primeiro = (valor: string | string[] | undefined): string | undefined => (Array.isArray(valor) ? valor[0] : valor)

const inteiroPositivo = (valor: string | undefined): number | undefined => {
  if (valor === undefined || !/^[1-9]\d{0,9}$/.test(valor)) return undefined
  return Number(valor)
}

const dentroDe = <T extends string>(lista: readonly T[], valor: string | undefined): T | undefined => lista.find((item) => item === valor)

export interface FiltroHistorico {
  canalId: number | undefined
  status: StatusEnvioPainel | undefined
  pagina: number
}

/** Parâmetros da URL do histórico; valor inválido é ignorado (a tela mostra tudo), nunca quebra. */
export function lerFiltroHistorico(params: ParametrosUrl): FiltroHistorico {
  return {
    canalId: inteiroPositivo(primeiro(params.canal)),
    status: dentroDe(STATUS_ENVIO_PAINEL, primeiro(params.status)),
    pagina: inteiroPositivo(primeiro(params.pagina)) ?? 1,
  }
}

export interface FiltroAgendamentos {
  status: StatusAgendamentoPainel | undefined
}

export function lerFiltroAgendamentos(params: ParametrosUrl): FiltroAgendamentos {
  return { status: dentroDe(STATUS_AGENDAMENTO_PAINEL, primeiro(params.status)) }
}

export interface Paginacao {
  pagina: number
  totalPaginas: number
  deslocamento: number
}

/** Página pedida (1 em diante) limitada ao que existe: depois do fim, vale a última. */
export function paginar(total: number, paginaPedida: number, porPagina: number): Paginacao {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
  const pagina = Math.min(Math.max(1, paginaPedida), totalPaginas)
  return { pagina, totalPaginas, deslocamento: (pagina - 1) * porPagina }
}

/** "?canal=3&status=erro" (só o que tem valor); vazio quando não há filtro. Para links de filtro e de página. */
export function consultaDaUrl(params: Record<string, string | number | undefined>): string {
  const busca = new URLSearchParams()
  for (const [chave, valor] of Object.entries(params)) if (valor !== undefined && valor !== '') busca.set(chave, String(valor))
  const texto = busca.toString()
  return texto === '' ? '' : `?${texto}`
}

// ---------------------------------------------------------------- resumo do "Processar fila agora"

/** Mesmos campos de `ResumoProcessamento` (serviço da fila); estrutural para o domínio não importar o serviço. */
export interface ResumoFila {
  vencidos: number
  enviados: number
  falhasComNovaTentativa: number
  falhasFinais: number
  adiadosPorIntervalo: number
  adiadosPorLimite: number
  ignorados: number
  interrompidos: number
}

const plural = (n: number, singular: string, pluralTexto: string) => (n === 1 ? singular : pluralTexto)

/** Frase para a tela depois de processar a fila: o que saiu, o que ficou para depois e por quê. */
export function descreverResumoFila(r: ResumoFila): string {
  if (r.vencidos === 0 && r.interrompidos === 0) return 'Nenhum agendamento vencido na fila.'
  const frases: string[] = []
  if (r.enviados > 0) frases.push(`${r.enviados} ${plural(r.enviados, 'envio concluído', 'envios concluídos')}.`)
  if (r.adiadosPorIntervalo > 0) frases.push(`${r.adiadosPorIntervalo} ${plural(r.adiadosPorIntervalo, 'adiado', 'adiados')} pelo intervalo mínimo do plano.`)
  if (r.adiadosPorLimite > 0) frases.push(`${r.adiadosPorLimite} ${plural(r.adiadosPorLimite, 'adiado', 'adiados')} pelo limite diário do plano.`)
  if (r.falhasComNovaTentativa > 0) frases.push(`${r.falhasComNovaTentativa} ${plural(r.falhasComNovaTentativa, 'falhou e terá', 'falharam e terão')} nova tentativa.`)
  if (r.falhasFinais > 0) frases.push(`${r.falhasFinais} ${plural(r.falhasFinais, 'falhou', 'falharam')} de vez.`)
  if (r.ignorados > 0) frases.push(`${r.ignorados} já ${plural(r.ignorados, 'estava', 'estavam')} sendo ${plural(r.ignorados, 'tratado', 'tratados')} por outra passada.`)
  if (r.interrompidos > 0) {
    frases.push(`${r.interrompidos} ${plural(r.interrompidos, 'envio interrompido', 'envios interrompidos')} antes de ser registrado; confira no canal.`)
  }
  return frases.join(' ')
}
