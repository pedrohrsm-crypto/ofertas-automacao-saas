import { and, asc, eq, gte, inArray, lte, sql } from 'drizzle-orm'
import { obterAdaptadorCanal, type AdaptadorCanal, type ResultadoEnvio } from '@/adaptadores/canais'
import type { Banco } from '@/db/cliente'
import { conferirLinhas } from '@/db/conferir'
import { agendamentos, assinantes, canais, envios, ofertas, planos, type Agendamento } from '@/db/schema'
import type { TipoCanal } from '@/dominio/canais'
import { aposFalha, decidirEnvio, inicioDoDiaUTC } from '@/dominio/fila'

/** Erro com mensagem própria para a tela (sem texto, canal desativado, cancelamento recusado...). */
export class ErroFila extends Error {
  constructor(mensagem: string) {
    super(mensagem)
    this.name = 'ErroFila'
  }
}

export const MENSAGEM_SEM_TEXTO = 'Gere o texto da oferta antes de agendar.'
export const MENSAGEM_CANAL_INATIVO = 'O canal está desativado. Ative o canal ou cancele o agendamento.'
/** Tolerância para "agora" no formulário (o relógio do navegador e o do servidor diferem um pouco). */
const TOLERANCIA_PASSADO_MS = 60_000

export interface NovoAgendamento {
  ofertaId: number
  canalId: number
  agendadoPara: Date
}

/** Agenda o envio de uma oferta (com texto gerado) para um canal ativo do assinante. */
export function agendarEnvio(banco: Banco, assinanteId: number, dados: NovoAgendamento, agora: Date = new Date()): Agendamento {
  if (Number.isNaN(dados.agendadoPara.getTime())) throw new ErroFila('Informe uma data e hora válidas.')
  if (dados.agendadoPara.getTime() < agora.getTime() - TOLERANCIA_PASSADO_MS) {
    throw new ErroFila('Escolha um horário a partir de agora.')
  }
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
  /** Itens que outro processo pegou primeiro (trava). */
  ignorados: number
}

export interface OpcoesProcessamento {
  /** Injetável nos testes; o padrão escolhe pelo `CANAIS_MODO` do ambiente. */
  escolherAdaptador?: (tipo: TipoCanal) => AdaptadorCanal
  /** Máximo de agendamentos por passada. */
  lote?: number
}

const STATUS_TENTATIVA_REAL = ['sucesso', 'erro'] as const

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
      const hoje = doAssinante(eq(envios.status, 'sucesso'), gte(envios.criadoEm, inicioDoDiaUTC(agora).toISOString()))
      const tentativas = doAssinante(inArray(envios.status, [...STATUS_TENTATIVA_REAL]))

      const decisao = decidirEnvio({
        agora,
        sucessosHoje: hoje?.n ?? 0,
        limiteDiario: item.limiteDiario,
        ultimaTentativaEm: tentativas?.ultima ? new Date(tentativas.ultima) : null,
        intervaloMinimoSegundos: item.intervalo,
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
        .set({ status: 'enviando' })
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
      const depois = aposFalha(tentativas, agora, resultado.esperarSegundos)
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

async function processar(banco: Banco, agora: Date, opcoes: OpcoesProcessamento): Promise<ResumoProcessamento> {
  const escolher = opcoes.escolherAdaptador ?? obterAdaptadorCanal
  const vence = sql<string>`coalesce(${agendamentos.proximaTentativaEm}, ${agendamentos.agendadoPara})`
  const vencidos = banco
    .select({ id: agendamentos.id })
    .from(agendamentos)
    .where(and(eq(agendamentos.status, 'pendente'), lte(vence, agora.toISOString())))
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
  }

  for (const { id } of vencidos) {
    const preparo = preparar(banco, id, agora, escolher)
    if (preparo.tipo === 'adiado-intervalo') resumo.adiadosPorIntervalo += 1
    else if (preparo.tipo === 'adiado-limite') resumo.adiadosPorLimite += 1
    else if (preparo.tipo === 'falha-final') resumo.falhasFinais += 1
    else if (preparo.tipo === 'ignorado') resumo.ignorados += 1
    if (preparo.tipo !== 'enviar') continue

    const adaptador = escolher(preparo.tipoCanal)
    let resultado: ResultadoEnvio
    try {
      resultado = await adaptador.enviar({ destino: preparo.destino, texto: preparo.texto, imagemUrl: preparo.imagemUrl })
    } catch (erro) {
      // O adaptador devolve falhas como resultado; exceção aqui é defeito. Registra (sem dados do canal) e conta como tentativa.
      console.error(`processarFila: adaptador ${preparo.tipoCanal} lançou exceção no agendamento ${id}:`, erro instanceof Error ? erro.name : typeof erro)
      resultado = { ok: false, erro: 'Falha inesperada no adaptador do canal.', modo: adaptador.modo }
    }

    const desfecho = registrar(banco, id, preparo.tentativas, resultado, agora)
    if (desfecho === 'enviado') resumo.enviados += 1
    else if (desfecho === 'nova-tentativa') resumo.falhasComNovaTentativa += 1
    else resumo.falhasFinais += 1
  }
  return resumo
}

/** Passadas no mesmo processo rodam uma de cada vez (o worker e a rota não se atropelam). */
let passadaAnterior: Promise<unknown> = Promise.resolve()

/**
 * Processa uma vez os agendamentos vencidos, em ordem de vencimento: aplica o limite diário e o
 * intervalo do plano, chama o adaptador do canal, grava `envios` e atualiza `agendamentos`.
 */
export function processarFila(banco: Banco, agora: Date = new Date(), opcoes: OpcoesProcessamento = {}): Promise<ResumoProcessamento> {
  const passada = passadaAnterior.then(() => processar(banco, agora, opcoes))
  // A corrente só espera a passada terminar; o erro dela chega a quem chamou pela própria `passada`.
  passadaAnterior = passada.then(
    () => undefined,
    () => undefined,
  )
  return passada
}
