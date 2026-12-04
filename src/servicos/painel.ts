import { and, asc, desc, eq, gte, sql, type SQL } from 'drizzle-orm'
import type { Banco } from '@/db/cliente'
import { agendamentos, assinantes, canais, envios, ofertas, planos } from '@/db/schema'
import { mascararDestino, type TipoCanal } from '@/dominio/canais'
import { inicioDoDiaUTC, inicioDoProximoDiaUTC } from '@/dominio/fila'
import {
  AGENDAMENTOS_MAXIMO,
  ENVIOS_POR_PAGINA,
  paginar,
  percentualDeUso,
  PROXIMOS_NO_PAINEL,
  ULTIMOS_NO_PAINEL,
  type FiltroAgendamentos,
  type FiltroHistorico,
  type StatusAgendamentoPainel,
  type StatusEnvioPainel,
} from '@/dominio/painel'

/**
 * Consultas de leitura do painel. Toda consulta parte do assinante (pelo canal): dado de outro assinante
 * nunca aparece. Quem decide limite, intervalo e tentativas é a fila (`servicos/fila.ts`); aqui só se lê.
 */

export interface UsoDoDia {
  plano: string
  /** Envios com status `sucesso` no dia UTC corrente: a mesma contagem que a fila usa para o limite. */
  enviados: number
  limite: number
  restantes: number
  percentual: number
  /** Quando a contagem do dia volta a zero (meia-noite UTC). */
  reiniciaEm: Date
}

export function usoDoDia(banco: Banco, assinanteId: number, agora: Date = new Date()): UsoDoDia {
  const plano = banco
    .select({ nome: planos.nome, limite: planos.limiteDiarioEnvios })
    .from(assinantes)
    .innerJoin(planos, eq(planos.id, assinantes.planoId))
    .where(eq(assinantes.id, assinanteId))
    .get()
  if (!plano) throw new Error(`usoDoDia: assinante ${assinanteId} não encontrado.`)

  const contagem = banco
    .select({ n: sql<number>`count(*)` })
    .from(envios)
    .innerJoin(agendamentos, eq(agendamentos.id, envios.agendamentoId))
    .innerJoin(canais, eq(canais.id, agendamentos.canalId))
    .where(and(eq(canais.assinanteId, assinanteId), eq(envios.status, 'sucesso'), gte(envios.criadoEm, inicioDoDiaUTC(agora).toISOString())))
    .get()
  const enviados = contagem?.n ?? 0

  return {
    plano: plano.nome,
    enviados,
    limite: plano.limite,
    restantes: Math.max(0, plano.limite - enviados),
    percentual: percentualDeUso(enviados, plano.limite),
    reiniciaEm: inicioDoProximoDiaUTC(agora),
  }
}

export interface ItemAgendamento {
  id: number
  ofertaId: number
  ofertaTitulo: string
  canalNome: string
  canalTipo: TipoCanal
  status: StatusAgendamentoPainel
  agendadoPara: string
  /** Quando volta a ser tentado: a nova tentativa, se houver, senão o horário agendado. */
  venceEm: string
  tentativas: number
  erro: string | null
  enviadoEm: string | null
}

const vence = sql<string>`coalesce(${agendamentos.proximaTentativaEm}, ${agendamentos.agendadoPara})`

function selecionarAgendamentos(banco: Banco, assinanteId: number, ...condicoes: (SQL | undefined)[]) {
  return banco
    .select({
      id: agendamentos.id,
      ofertaId: agendamentos.ofertaId,
      ofertaTitulo: ofertas.titulo,
      canalNome: canais.nome,
      canalTipo: canais.tipo,
      status: agendamentos.status,
      agendadoPara: agendamentos.agendadoPara,
      venceEm: vence,
      tentativas: agendamentos.tentativas,
      erro: agendamentos.erro,
      enviadoEm: agendamentos.enviadoEm,
    })
    .from(agendamentos)
    .innerJoin(canais, eq(canais.id, agendamentos.canalId))
    .innerJoin(ofertas, eq(ofertas.id, agendamentos.ofertaId))
    .where(and(eq(canais.assinanteId, assinanteId), ...condicoes))
}

/** Os próximos envios: pendentes, do que vence primeiro para o que vence depois. */
export function proximosEnvios(banco: Banco, assinanteId: number, quantidade: number = PROXIMOS_NO_PAINEL): ItemAgendamento[] {
  return selecionarAgendamentos(banco, assinanteId, eq(agendamentos.status, 'pendente')).orderBy(asc(vence), asc(agendamentos.id)).limit(quantidade).all()
}

export interface ListaAgendamentos {
  itens: ItemAgendamento[]
  /** Há mais agendamentos do que os `AGENDAMENTOS_MAXIMO` mostrados. */
  cortada: boolean
}

/** Agendamentos do assinante (pendentes primeiro, por horário; depois os já resolvidos, do mais recente ao mais antigo). */
export function listarAgendamentos(banco: Banco, assinanteId: number, filtro: FiltroAgendamentos = { status: undefined }): ListaAgendamentos {
  const linhas = selecionarAgendamentos(banco, assinanteId, filtro.status ? eq(agendamentos.status, filtro.status) : undefined)
    .orderBy(
      sql`case when ${agendamentos.status} in ('pendente', 'enviando') then 0 else 1 end`,
      sql`case when ${agendamentos.status} in ('pendente', 'enviando') then ${vence} end asc`,
      desc(agendamentos.agendadoPara),
      desc(agendamentos.id),
    )
    .limit(AGENDAMENTOS_MAXIMO + 1)
    .all()
  return { itens: linhas.slice(0, AGENDAMENTOS_MAXIMO), cortada: linhas.length > AGENDAMENTOS_MAXIMO }
}

export interface ItemHistorico {
  id: number
  agendamentoId: number
  criadoEm: string
  status: StatusEnvioPainel
  modo: 'real' | 'simulado'
  detalhe: string
  ofertaId: number
  ofertaTitulo: string
  canalNome: string
  canalTipo: TipoCanal
  /** O destino cru nunca sai deste serviço: a interface só recebe a versão mascarada. */
  destinoMascarado: string
}

export interface PaginaHistorico {
  itens: ItemHistorico[]
  total: number
  pagina: number
  totalPaginas: number
}

/** Tentativas de envio (tabela `envios`) do assinante, da mais recente para a mais antiga, com filtro e paginação. */
export function listarHistorico(
  banco: Banco,
  assinanteId: number,
  filtro: FiltroHistorico = { canalId: undefined, status: undefined, pagina: 1 },
  porPagina: number = ENVIOS_POR_PAGINA,
): PaginaHistorico {
  const condicoes = and(
    eq(canais.assinanteId, assinanteId),
    filtro.canalId === undefined ? undefined : eq(canais.id, filtro.canalId),
    filtro.status === undefined ? undefined : eq(envios.status, filtro.status),
  )
  const base = () =>
    banco
      .select({
        id: envios.id,
        agendamentoId: envios.agendamentoId,
        criadoEm: envios.criadoEm,
        status: envios.status,
        modo: envios.modo,
        detalhe: envios.detalhe,
        ofertaId: ofertas.id,
        ofertaTitulo: ofertas.titulo,
        canalNome: canais.nome,
        canalTipo: canais.tipo,
        destino: canais.destino,
      })
      .from(envios)
      .innerJoin(agendamentos, eq(agendamentos.id, envios.agendamentoId))
      .innerJoin(canais, eq(canais.id, agendamentos.canalId))
      .innerJoin(ofertas, eq(ofertas.id, agendamentos.ofertaId))
      .where(condicoes)

  const total =
    banco
      .select({ n: sql<number>`count(*)` })
      .from(envios)
      .innerJoin(agendamentos, eq(agendamentos.id, envios.agendamentoId))
      .innerJoin(canais, eq(canais.id, agendamentos.canalId))
      .where(condicoes)
      .get()?.n ?? 0
  const { pagina, totalPaginas, deslocamento } = paginar(total, filtro.pagina, porPagina)

  const itens = base()
    .orderBy(desc(envios.criadoEm), desc(envios.id))
    .limit(porPagina)
    .offset(deslocamento)
    .all()
    .map(({ destino, ...resto }) => ({ ...resto, destinoMascarado: mascararDestino(destino) }))
  return { itens, total, pagina, totalPaginas }
}

/** Os últimos envios registrados (a primeira página do histórico, menor). */
export function ultimosEnvios(banco: Banco, assinanteId: number, quantidade: number = ULTIMOS_NO_PAINEL): ItemHistorico[] {
  return listarHistorico(banco, assinanteId, { canalId: undefined, status: undefined, pagina: 1 }, quantidade).itens
}
