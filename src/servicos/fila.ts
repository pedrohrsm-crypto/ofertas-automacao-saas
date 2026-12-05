import { and, asc, eq, gte, inArray, isNull, lt, lte, ne, or, sql } from 'drizzle-orm'
import { obterAdaptadorCanal, type AdaptadorCanal, type ResultadoEnvio } from '@/adaptadores/canais'
import type { Banco } from '@/db/cliente'
import { conferirLinhas } from '@/db/conferir'
import { agendamentos, assinantes, canais, envios, ofertas, planos, type Agendamento } from '@/db/schema'
import type { TipoCanal } from '@/dominio/canais'
import { aposFalha, decidirEnvio, inicioDoDiaUTC, travaValeAte, validarHorarioAgendado } from '@/dominio/fila'

/** Erro com mensagem própria para a tela (sem texto, canal desativado, cancelamento recusado...). */
export class ErroFila extends Error {
  constructor(mensagem: string) {
    super(mensagem)
    this.name = 'ErroFila'
  }
}

export const MENSAGEM_SEM_TEXTO = 'Gere o texto da oferta antes de agendar.'
export const MENSAGEM_CANAL_INATIVO = 'O canal está desativado. Ative o canal ou cancele o agendamento.'
export const MENSAGEM_ENVIO_INTERROMPIDO =
  'O envio foi interrompido antes de ser registrado (o processo parou). Confira no canal se a mensagem saiu e agende de novo se preciso.'

export interface NovoAgendamento {
  ofertaId: number
  canalId: number
  agendadoPara: Date
}

/** Agenda o envio de uma oferta (com texto gerado) para um canal ativo do assinante. */
export function agendarEnvio(banco: Banco, assinanteId: number, dados: NovoAgendamento, agora: Date = new Date()): Agendamento {
  const horarioInvalido = validarHorarioAgendado(dados.agendadoPara, agora)
  if (horarioInvalido) throw new ErroFila(horarioInvalido)
  const oferta = banco
    .select({ textoGerado: ofertas.textoGerado })
    .from(ofertas)
    .where(and(eq(ofertas.id, dados.ofertaId), eq(ofertas.assinanteId, assinanteId)))
    .get()
  if (!oferta) throw new ErroFila(`Oferta ${dados.ofertaId} não encontrada.`)
  if (!oferta.textoGerado) throw new ErroFila(MENSAGEM_SEM_TEXTO)

  const canal = banco
    .select({ ativo: canais.ativo })
    .from(canais)
    .where(and(eq(canais.id, dados.canalId), eq(canais.assinanteId, assinanteId)))
    .get()
  if (!canal) throw new ErroFila(`Canal ${dados.canalId} não encontrado.`)
  if (!canal.ativo) throw new ErroFila('O canal está desativado. Ative o canal antes de agendar.')

  const [criado] = banco
    .insert(agendamentos)
    .values({
      ofertaId: dados.ofertaId,
      canalId: dados.canalId,
      agendadoPara: dados.agendadoPara.toISOString(),
      status: 'pendente',
      tentativas: 0,
      criadoEm: agora.toISOString(),
    })
    .returning()
    .all()
  if (!criado) throw new Error('agendarEnvio: o agendamento não foi gravado.')
  return criado
}

/** Cancela um agendamento pendente do assinante. Enviado, falho ou em envio não se cancela. */
export function cancelarAgendamento(banco: Banco, assinanteId: number, id: number): void {
  const atual = banco
    .select({ status: agendamentos.status })
    .from(agendamentos)
    .innerJoin(canais, eq(canais.id, agendamentos.canalId))
    .where(and(eq(agendamentos.id, id), eq(canais.assinanteId, assinanteId)))
    .get()
  if (!atual) throw new ErroFila(`Agendamento ${id} não encontrado.`)
  if (atual.status !== 'pendente') {
    throw new ErroFila(`Só agendamentos pendentes podem ser cancelados (este está "${atual.status}").`)
  }
  const resultado = banco
    .update(agendamentos)
    .set({ status: 'cancelado', proximaTentativaEm: null })
    .where(and(eq(agendamentos.id, id), eq(agendamentos.status, 'pendente')))
    .run()
  conferirLinhas(resultado.changes, 1, `cancelarAgendamento ${id}`)
}

export interface ResumoProcessamento {
  /** Agendamentos vencidos encontrados nesta passada. */
  vencidos: number
  enviados: number
  /** Falhas que ainda terão nova tentativa. */
  falhasComNovaTentativa: number
  /** Falhas na última tentativa, sem texto ou com canal desativado (status `falhou`). */
  falhasFinais: number
  adiadosPorIntervalo: number
  adiadosPorLimite: number
  /** Itens que outra passada pegou primeiro (trava). */
  ignorados: number
  /** Itens travados em `enviando` além do prazo (processo interrompido), marcados como `falhou`. */
  interrompidos: number
}

export interface OpcoesProcessamento {
  /**
   * Relógio da passada. Sem ele, cada item usa a hora real do momento (um envio lento não "atrasa" os
   * registros seguintes). Com ele (testes, simulação), o tempo é o que ele devolver.
   */
  relogio?: () => Date
  /** Injetável nos testes; o padrão escolhe pelo `CANAIS_MODO` do ambiente. */
  escolherAdaptador?: (tipo: TipoCanal) => AdaptadorCanal
  /** Máximo de agendamentos por passada. */
  lote?: number
}

const STATUS_TENTATIVA_REAL = ['sucesso', 'erro'] as const

/** Envios que contam para o limite diário: `sucesso` desde a meia-noite UTC de `agora`. A fila e o painel (`usoDoDia`) usam esta mesma condição. */
export const sucessoDoDia = (agora: Date) => and(eq(envios.status, 'sucesso'), gte(envios.criadoEm, inicioDoDiaUTC(agora).toISOString()))

type Preparo =
  | { tipo: 'enviar'; destino: string; texto: string; imagemUrl: string | null; tipoCanal: TipoCanal; tentativas: number }
  | { tipo: 'adiado-intervalo' | 'adiado-limite' | 'falha-final' | 'ignorado' }

/**
 * Lê o agendamento e o assinante, decide pelo domínio e, se for enviar, trava o item (`enviando`).
 * Tudo numa transação síncrona: dois processos não pegam o mesmo item.
 */
function preparar(banco: Banco, id: number, agora: Date, escolher: (tipo: TipoCanal) => AdaptadorCanal): Preparo {
  return banco.transaction(
    (tx) => {
      const item = tx
        .select({
          status: agendamentos.status,
          tentativas: agendamentos.tentativas,
          venceEm: sql<string>`coalesce(${agendamentos.proximaTentativaEm}, ${agendamentos.agendadoPara})`,
          texto: ofertas.textoGerado,
          imagemUrl: ofertas.imagemUrl,
          tipoCanal: canais.tipo,
          destino: canais.destino,
          canalAtivo: canais.ativo,
          assinanteId: canais.assinanteId,
          limiteDiario: planos.limiteDiarioEnvios,
          intervalo: planos.intervaloMinimoSegundos,
        })
        .from(agendamentos)
        .innerJoin(ofertas, eq(ofertas.id, agendamentos.ofertaId))
        .innerJoin(canais, eq(canais.id, agendamentos.canalId))
        .innerJoin(assinantes, eq(assinantes.id, canais.assinanteId))
        .innerJoin(planos, eq(planos.id, assinantes.planoId))
        .where(eq(agendamentos.id, id))
        .get()
      if (!item || item.status !== 'pendente' || item.venceEm > agora.toISOString()) return { tipo: 'ignorado' }

      const falharDeVez = (erro: string): Preparo => {
        const r = tx
          .update(agendamentos)
          .set({ status: 'falhou', erro, proximaTentativaEm: null })
          .where(and(eq(agendamentos.id, id), eq(agendamentos.status, 'pendente')))
          .run()
        conferirLinhas(r.changes, 1, `processarFila: falha do agendamento ${id}`)
        return { tipo: 'falha-final' }
      }
      if (!item.canalAtivo) return falharDeVez(MENSAGEM_CANAL_INATIVO)
      if (!item.texto) return falharDeVez(MENSAGEM_SEM_TEXTO)

      const doAssinante = (...condicoes: Parameters<typeof and>) =>
        tx
          .select({ n: sql<number>`count(*)`, ultima: sql<string | null>`max(${envios.criadoEm})` })
          .from(envios)
          .innerJoin(agendamentos, eq(agendamentos.id, envios.agendamentoId))
          .innerJoin(canais, eq(canais.id, agendamentos.canalId))
          .where(and(eq(canais.assinanteId, item.assinanteId), ...condicoes))
          .get()
      const hoje = doAssinante(sucessoDoDia(agora))
      const tentativas = doAssinante(inArray(envios.status, [...STATUS_TENTATIVA_REAL]))
      // Itens do assinante travados por outra passada (talvez em outro processo) e ainda sem registro.
      const emAndamento = tx
        .select({ n: sql<number>`count(*)` })
        .from(agendamentos)
        .innerJoin(canais, eq(canais.id, agendamentos.canalId))
        .where(and(eq(canais.assinanteId, item.assinanteId), eq(agendamentos.status, 'enviando'), ne(agendamentos.id, id)))
        .get()

      const decisao = decidirEnvio({
        agora,
        sucessosHoje: hoje?.n ?? 0,
        limiteDiario: item.limiteDiario,
        ultimaTentativaEm: tentativas?.ultima ? new Date(tentativas.ultima) : null,
        intervaloMinimoSegundos: item.intervalo,
        emAndamento: emAndamento?.n ?? 0,
      })

      if (decisao.acao === 'aguardar' || decisao.acao === 'limite') {
        const r = tx
          .update(agendamentos)
          .set({ proximaTentativaEm: decisao.proximaTentativaEm.toISOString() })
          .where(and(eq(agendamentos.id, id), eq(agendamentos.status, 'pendente')))
          .run()
        conferirLinhas(r.changes, 1, `processarFila: adiar agendamento ${id}`)
        if (decisao.acao === 'aguardar') return { tipo: 'adiado-intervalo' }

        const e = tx
          .insert(envios)
          .values({
            agendamentoId: id,
            status: 'limite',
            modo: escolher(item.tipoCanal).modo,
            detalhe: `Limite diário do plano atingido (${item.limiteDiario} envios). Nova tentativa em ${decisao.proximaTentativaEm.toISOString()}.`,
            criadoEm: agora.toISOString(),
          })
          .run()
        conferirLinhas(e.changes, 1, `processarFila: registrar limite do agendamento ${id}`)
        return { tipo: 'adiado-limite' }
      }

      const trava = tx
        .update(agendamentos)
        // Enquanto `enviando`, `proxima_tentativa_em` guarda o prazo da trava (ver `recuperarInterrompidos`).
        .set({ status: 'enviando', proximaTentativaEm: travaValeAte(agora).toISOString() })
        .where(and(eq(agendamentos.id, id), eq(agendamentos.status, 'pendente')))
        .run()
      if (trava.changes === 0) return { tipo: 'ignorado' }
      conferirLinhas(trava.changes, 1, `processarFila: travar agendamento ${id}`)
      return { tipo: 'enviar', destino: item.destino, texto: item.texto, imagemUrl: item.imagemUrl, tipoCanal: item.tipoCanal, tentativas: item.tentativas }
    },
    { behavior: 'immediate' },
  )
}

/** Grava a tentativa (`envios`) e o novo status do agendamento travado. */
function registrar(banco: Banco, id: number, tentativasAntes: number, resultado: ResultadoEnvio, agora: Date): 'enviado' | 'nova-tentativa' | 'falhou' {
  return banco.transaction((tx) => {
    const tentativas = tentativasAntes + 1
    const detalhe = resultado.ok
      ? resultado.modo === 'simulado'
        ? 'Envio simulado concluído.'
        : `Enviado (id ${resultado.idExterno ?? 'não informado'}).`
      : (resultado.erro ?? 'Falha sem mensagem do canal.')

    const e = tx
      .insert(envios)
      .values({ agendamentoId: id, status: resultado.ok ? 'sucesso' : 'erro', modo: resultado.modo, detalhe, criadoEm: agora.toISOString() })
      .run()
    conferirLinhas(e.changes, 1, `processarFila: registrar envio do agendamento ${id}`)

    let desfecho: 'enviado' | 'nova-tentativa' | 'falhou'
    let mudanca: Partial<Agendamento>
    if (resultado.ok) {
      desfecho = 'enviado'
      mudanca = { status: 'enviado', tentativas, enviadoEm: agora.toISOString(), idExterno: resultado.idExterno ?? null, erro: null, proximaTentativaEm: null }
    } else {
      const depois = aposFalha(tentativas, agora, { esperaPedidaSegundos: resultado.esperarSegundos, definitiva: resultado.definitivo })
      desfecho = depois.status === 'falhou' ? 'falhou' : 'nova-tentativa'
      mudanca =
        depois.status === 'falhou'
          ? { status: 'falhou', tentativas, erro: detalhe, proximaTentativaEm: null }
          : { status: 'pendente', tentativas, erro: detalhe, proximaTentativaEm: depois.proximaTentativaEm.toISOString() }
    }
    const r = tx
      .update(agendamentos)
      .set(mudanca)
      .where(and(eq(agendamentos.id, id), eq(agendamentos.status, 'enviando')))
      .run()
    conferirLinhas(r.changes, 1, `processarFila: concluir agendamento ${id}`)
    return desfecho
  })
}

/**
 * Item travado em `enviando` além do prazo: o processo parou entre o envio e o registro.
 * Vira `falhou` (não volta para a fila): reenviar poderia duplicar uma mensagem que já saiu.
 */
function recuperarInterrompidos(banco: Banco, agora: Date): number {
  const r = banco
    .update(agendamentos)
    .set({ status: 'falhou', erro: MENSAGEM_ENVIO_INTERROMPIDO, proximaTentativaEm: null })
    // Sem prazo (travado antes de existir o prazo, ou gravado à mão) também conta como interrompido.
    .where(and(eq(agendamentos.status, 'enviando'), or(isNull(agendamentos.proximaTentativaEm), lt(agendamentos.proximaTentativaEm, agora.toISOString()))))
    .run()
  return r.changes
}

async function processar(banco: Banco, opcoes: OpcoesProcessamento): Promise<ResumoProcessamento> {
  const relogio = opcoes.relogio ?? (() => new Date())
  const escolher = opcoes.escolherAdaptador ?? obterAdaptadorCanal
  const inicio = relogio()
  const interrompidos = recuperarInterrompidos(banco, inicio)
  const vence = sql<string>`coalesce(${agendamentos.proximaTentativaEm}, ${agendamentos.agendadoPara})`
  const vencidos = banco
    .select({ id: agendamentos.id })
    .from(agendamentos)
    .where(and(eq(agendamentos.status, 'pendente'), lte(vence, inicio.toISOString())))
    .orderBy(asc(vence), asc(agendamentos.id))
    .limit(opcoes.lote ?? 100)
    .all()

  const resumo: ResumoProcessamento = {
    vencidos: vencidos.length,
    enviados: 0,
    falhasComNovaTentativa: 0,
    falhasFinais: 0,
    adiadosPorIntervalo: 0,
    adiadosPorLimite: 0,
    ignorados: 0,
    interrompidos,
  }

  for (const { id } of vencidos) {
    const preparo = preparar(banco, id, relogio(), escolher)
    if (preparo.tipo === 'adiado-intervalo') resumo.adiadosPorIntervalo += 1
    else if (preparo.tipo === 'adiado-limite') resumo.adiadosPorLimite += 1
    else if (preparo.tipo === 'falha-final') resumo.falhasFinais += 1
    else if (preparo.tipo === 'ignorado') resumo.ignorados += 1
    if (preparo.tipo !== 'enviar') continue

    let resultado: ResultadoEnvio
    try {
      const adaptador = escolher(preparo.tipoCanal)
      try {
        resultado = await adaptador.enviar({ destino: preparo.destino, texto: preparo.texto, imagemUrl: preparo.imagemUrl })
      } catch (erro) {
        // O adaptador devolve falhas como resultado; exceção aqui é defeito. Registra (sem dados do canal) e conta como tentativa.
        console.error(`processarFila: adaptador ${preparo.tipoCanal} lançou exceção no agendamento ${id}:`, erro instanceof Error ? `${erro.name}: ${erro.message}` : typeof erro)
        resultado = { ok: false, erro: 'Falha inesperada no adaptador do canal.', modo: adaptador.modo }
      }
    } catch (erro) {
      // Nem chegou a enviar (adaptador indisponível): devolve o item à fila, sem contar tentativa, e segue.
      console.error(`processarFila: sem adaptador para ${preparo.tipoCanal} no agendamento ${id}:`, erro)
      const r = banco
        .update(agendamentos)
        .set({ status: 'pendente', proximaTentativaEm: null })
        .where(and(eq(agendamentos.id, id), eq(agendamentos.status, 'enviando')))
        .run()
      conferirLinhas(r.changes, 1, `processarFila: destravar agendamento ${id}`)
      throw erro
    }

    const desfecho = registrar(banco, id, preparo.tentativas, resultado, relogio())
    if (desfecho === 'enviado') resumo.enviados += 1
    else if (desfecho === 'nova-tentativa') resumo.falhasComNovaTentativa += 1
    else resumo.falhasFinais += 1
  }
  return resumo
}

/**
 * Processa uma vez os agendamentos vencidos, em ordem de vencimento: aplica o limite diário e o
 * intervalo do plano, chama o adaptador do canal, grava `envios` e atualiza `agendamentos`.
 * Passadas simultâneas (worker e rota, mesmo em processos diferentes) não duplicam envio nem furam o
 * intervalo: cada item é travado numa transação e os itens em envio contam para o assinante.
 */
export function processarFila(banco: Banco, opcoes: OpcoesProcessamento = {}): Promise<ResumoProcessamento> {
  return processar(banco, opcoes)
}
