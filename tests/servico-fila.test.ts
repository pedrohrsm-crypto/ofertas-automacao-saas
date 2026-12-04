import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdaptadorCanal, MensagemCanal, ResultadoEnvio } from '@/adaptadores/canais'
import { criarAdaptadorSimulado } from '@/adaptadores/canais/simulado'
import type { Banco } from '@/db/cliente'
import { semear } from '@/db/seed'
import { agendamentos, assinantes, canais, envios, ofertas, planos } from '@/db/schema'
import type { TipoCanal } from '@/dominio/canais'
import {
  agendarEnvio,
  cancelarAgendamento,
  ErroFila,
  MENSAGEM_CANAL_INATIVO,
  MENSAGEM_ENVIO_INTERROMPIDO,
  MENSAGEM_SEM_TEXTO,
  processarFila,
  type OpcoesProcessamento,
} from '@/servicos/fila'
import { bancoDeTeste } from './apoio'

const AGORA = new Date('2026-12-04T12:00:00.000Z')
const depois = (segundos: number) => new Date(AGORA.getTime() + segundos * 1000)

interface Cenario {
  banco: Banco
  assinanteId: number
  ofertaId: number
  canalId: number
}

function montar(banco: Banco, plano: { limite: number; intervalo: number }, email = 'teste@exemplo.com'): Cenario {
  const [p] = banco
    .insert(planos)
    .values({ nome: email.startsWith('outro') ? 'Grátis' : 'Pro', limiteDiarioEnvios: plano.limite, intervaloMinimoSegundos: plano.intervalo })
    .returning()
    .all()
  const [a] = banco.insert(assinantes).values({ nome: 'Assinante de teste', email, planoId: p!.id }).returning().all()
  const [o] = banco
    .insert(ofertas)
    .values({
      assinanteId: a!.id,
      titulo: 'Oferta de teste',
      descricao: 'Descrição.',
      loja: 'Loja Exemplo',
      precoOriginalCentavos: 1000,
      precoOfertaCentavos: 900,
      linkAfiliado: 'https://loja.example.com/1',
      textoGerado: 'Texto pronto https://loja.example.com/1',
      criadaEm: AGORA.toISOString(),
      atualizadaEm: AGORA.toISOString(),
    })
    .returning()
    .all()
  const [c] = banco.insert(canais).values({ assinanteId: a!.id, tipo: 'telegram', nome: 'Canal', destino: '@canal_demo' }).returning().all()
  return { banco, assinanteId: a!.id, ofertaId: o!.id, canalId: c!.id }
}

function agendar(c: Cenario, segundos: number, canalId = c.canalId) {
  return agendarEnvio(c.banco, c.assinanteId, { ofertaId: c.ofertaId, canalId, agendadoPara: depois(segundos) }, AGORA)
}

const lerAgendamento = (banco: Banco, id: number) => banco.select().from(agendamentos).where(eq(agendamentos.id, id)).get()!
const enviosDe = (banco: Banco, id: number) => banco.select().from(envios).where(eq(envios.agendamentoId, id)).all()

/** Adaptador falso que registra a ordem dos envios. */
function adaptadorQueAnota(ordem: string[], resultado: Partial<ResultadoEnvio> = {}) {
  return (tipo: TipoCanal): AdaptadorCanal => ({
    tipo,
    modo: 'simulado',
    async enviar(m: MensagemCanal) {
      ordem.push(m.destino)
      return { ok: true, idExterno: `falso-${ordem.length}`, modo: 'simulado', ...resultado }
    },
  })
}

let banco: Banco
/** Uma passada com o relógio parado em `agora`. */
const passar = (agora: Date, opcoes: OpcoesProcessamento = {}) => processarFila(banco, { relogio: () => agora, ...opcoes })

beforeEach(() => {
  banco = bancoDeTeste()
})

describe('agendarEnvio e cancelarAgendamento', () => {
  it('agenda como pendente, com 0 tentativas', () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const a = agendar(c, 60)
    expect(a).toMatchObject({ status: 'pendente', tentativas: 0, agendadoPara: depois(60).toISOString(), proximaTentativaEm: null })
  })

  it('sem texto gerado, recusa com a mensagem "gere o texto antes de agendar"', () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    banco.update(ofertas).set({ textoGerado: null }).where(eq(ofertas.id, c.ofertaId)).run()
    expect(() => agendar(c, 60)).toThrow(MENSAGEM_SEM_TEXTO)
    expect(MENSAGEM_SEM_TEXTO.toLowerCase()).toContain('gere o texto')
  })

  it('recusa canal desativado, oferta ou canal de outro assinante e horário no passado', () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const outro = montar(banco, { limite: 10, intervalo: 0 }, 'outro@exemplo.com')
    expect(() => agendarEnvio(banco, c.assinanteId, { ofertaId: outro.ofertaId, canalId: c.canalId, agendadoPara: AGORA }, AGORA)).toThrow(/não encontrada/)
    expect(() => agendarEnvio(banco, c.assinanteId, { ofertaId: c.ofertaId, canalId: outro.canalId, agendadoPara: AGORA }, AGORA)).toThrow(/não encontrado/)
    expect(() => agendar(c, -3600)).toThrow(/a partir de agora/)
    banco.update(canais).set({ ativo: false }).where(eq(canais.id, c.canalId)).run()
    expect(() => agendar(c, 60)).toThrow(/desativado/)
  })

  it('cancela pendente; não cancela de outro assinante nem o que já foi enviado', async () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const outro = montar(banco, { limite: 10, intervalo: 0 }, 'outro@exemplo.com')
    const a = agendar(c, 0)
    const b = agendar(c, 60)

    expect(() => cancelarAgendamento(banco, outro.assinanteId, b.id)).toThrow(ErroFila)
    cancelarAgendamento(banco, c.assinanteId, b.id)
    expect(lerAgendamento(banco, b.id).status).toBe('cancelado')

    await passar(AGORA, { escolherAdaptador: adaptadorQueAnota([]) })
    expect(() => cancelarAgendamento(banco, c.assinanteId, a.id)).toThrow(/pendentes/)
    // Cancelado não volta a ser processado.
    await passar(depois(3600), { escolherAdaptador: adaptadorQueAnota([]) })
    expect(lerAgendamento(banco, b.id).status).toBe('cancelado')
  })
})

describe('processarFila', () => {
  it('envia os vencidos em ordem de vencimento, grava o envio e ignora os futuros', async () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const ordem: string[] = []
    const canal2 = banco.insert(canais).values({ assinanteId: c.assinanteId, tipo: 'whatsapp', nome: 'B', destino: '+55 11 90000-0000' }).returning().all()[0]!
    const tarde = agendar(c, 0, canal2.id)
    banco.update(agendamentos).set({ agendadoPara: depois(-30).toISOString() }).where(eq(agendamentos.id, tarde.id)).run()
    const cedo = agendar(c, 0)
    banco.update(agendamentos).set({ agendadoPara: depois(-60).toISOString() }).where(eq(agendamentos.id, cedo.id)).run()
    const futuro = agendar(c, 600)

    const resumo = await passar(AGORA, { escolherAdaptador: adaptadorQueAnota(ordem) })

    expect(ordem).toEqual(['@canal_demo', '+55 11 90000-0000'])
    expect(resumo).toMatchObject({ vencidos: 2, enviados: 2 })
    expect(lerAgendamento(banco, cedo.id)).toMatchObject({ status: 'enviado', tentativas: 1, enviadoEm: AGORA.toISOString(), idExterno: 'falso-1' })
    expect(enviosDe(banco, cedo.id)).toEqual([expect.objectContaining({ status: 'sucesso', modo: 'simulado', criadoEm: AGORA.toISOString() })])
    expect(lerAgendamento(banco, futuro.id).status).toBe('pendente')
  })

  it('intervalo: empurra o item seguinte do mesmo assinante em vez de disparar junto', async () => {
    const c = montar(banco, { limite: 10, intervalo: 60 })
    const a = agendar(c, 0)
    const b = agendar(c, 0)
    const ordem: string[] = []

    const r1 = await passar(AGORA, { escolherAdaptador: adaptadorQueAnota(ordem) })
    expect(r1).toMatchObject({ enviados: 1, adiadosPorIntervalo: 1 })
    expect(lerAgendamento(banco, a.id).status).toBe('enviado')
    expect(lerAgendamento(banco, b.id)).toMatchObject({ status: 'pendente', tentativas: 0, proximaTentativaEm: depois(60).toISOString() })
    expect(enviosDe(banco, b.id)).toEqual([])

    // Antes do horário empurrado, nada sai; no horário, sai.
    expect((await passar(depois(30), { escolherAdaptador: adaptadorQueAnota(ordem) })).vencidos).toBe(0)
    expect(await passar(depois(60), { escolherAdaptador: adaptadorQueAnota(ordem) })).toMatchObject({ enviados: 1 })
    expect(ordem).toHaveLength(2)
  })

  it('intervalo vale entre assinantes? não: cada assinante tem o seu', async () => {
    const c = montar(banco, { limite: 10, intervalo: 600 })
    const outro = montar(banco, { limite: 10, intervalo: 600 }, 'outro@exemplo.com')
    agendar(c, 0)
    agendar(outro, 0)
    expect(await passar(AGORA, { escolherAdaptador: adaptadorQueAnota([]) })).toMatchObject({ enviados: 2, adiadosPorIntervalo: 0 })
  })

  it('limite diário: no limite, adia para o próximo dia UTC e grava um envio "limite"; no dia seguinte, envia', async () => {
    const c = montar(banco, { limite: 2, intervalo: 0 })
    const ids = [agendar(c, 0), agendar(c, 0), agendar(c, 0)].map((a) => a.id)

    const r = await passar(AGORA, { escolherAdaptador: adaptadorQueAnota([]) })
    expect(r).toMatchObject({ enviados: 2, adiadosPorLimite: 1 })
    expect(lerAgendamento(banco, ids[2]!)).toMatchObject({ status: 'pendente', tentativas: 0, proximaTentativaEm: '2026-12-05T00:00:00.000Z' })
    expect(enviosDe(banco, ids[2]!)).toEqual([expect.objectContaining({ status: 'limite', modo: 'simulado' })])

    // Ainda no mesmo dia: não vence de novo (e não duplica o registro de limite).
    expect((await passar(new Date('2026-12-04T23:59:59.000Z'), { escolherAdaptador: adaptadorQueAnota([]) })).vencidos).toBe(0)
    // Virada do dia UTC: a contagem zera e o item sai.
    const virada = await passar(new Date('2026-12-05T00:00:00.000Z'), { escolherAdaptador: adaptadorQueAnota([]) })
    expect(virada).toMatchObject({ enviados: 1, adiadosPorLimite: 0 })
    expect(enviosDe(banco, ids[2]!).map((e) => e.status)).toEqual(['limite', 'sucesso'])
  })

  it('o limite conta só sucessos: erros não gastam a cota do dia', async () => {
    const c = montar(banco, { limite: 1, intervalo: 0 })
    const falha = banco.insert(canais).values({ assinanteId: c.assinanteId, tipo: 'telegram', nome: 'F', destino: '@canal_falha' }).returning().all()[0]!
    agendar(c, 0, falha.id)
    const ok = agendar(c, 0)
    const simulado = (tipo: TipoCanal) => criarAdaptadorSimulado(tipo)
    const r = await passar(AGORA, { escolherAdaptador: simulado })
    expect(r).toMatchObject({ enviados: 1, falhasComNovaTentativa: 1, adiadosPorLimite: 0 })
    expect(lerAgendamento(banco, ok.id).status).toBe('enviado')
  })

  it('nova tentativa com espera exponencial e falha final na 3ª tentativa', async () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    banco.update(canais).set({ destino: '@canal_falha' }).where(eq(canais.id, c.canalId)).run()
    const a = agendar(c, 0)
    const simulado = { escolherAdaptador: (tipo: TipoCanal) => criarAdaptadorSimulado(tipo) }

    expect(await passar(AGORA, simulado)).toMatchObject({ falhasComNovaTentativa: 1 })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'pendente', tentativas: 1, proximaTentativaEm: depois(60).toISOString() })
    expect(lerAgendamento(banco, a.id).erro).toContain('Falha simulada')

    expect(await passar(depois(60), simulado)).toMatchObject({ falhasComNovaTentativa: 1 })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'pendente', tentativas: 2, proximaTentativaEm: depois(180).toISOString() })

    expect(await passar(depois(180), simulado)).toMatchObject({ falhasFinais: 1 })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'falhou', tentativas: 3, proximaTentativaEm: null })
    expect(enviosDe(banco, a.id).map((e) => e.status)).toEqual(['erro', 'erro', 'erro'])

    // Falhou de vez: não volta para a fila.
    expect((await passar(depois(10_000), simulado)).vencidos).toBe(0)
  })

  it('usa a espera pedida pelo canal (429) quando é maior que a exponencial', async () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const a = agendar(c, 0)
    await passar(AGORA, { escolherAdaptador: adaptadorQueAnota([], { ok: false, erro: 'HTTP 429', esperarSegundos: 300, idExterno: undefined }) })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'pendente', proximaTentativaEm: depois(300).toISOString() })
  })

  it('canal desativado ou oferta sem texto na hora do envio: falha com mensagem, sem chamar o canal', async () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const a = agendar(c, 0)
    banco.update(canais).set({ ativo: false }).where(eq(canais.id, c.canalId)).run()
    const ordem: string[] = []
    expect(await passar(AGORA, { escolherAdaptador: adaptadorQueAnota(ordem) })).toMatchObject({ falhasFinais: 1 })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'falhou', erro: MENSAGEM_CANAL_INATIVO })

    banco.update(canais).set({ ativo: true }).where(eq(canais.id, c.canalId)).run()
    const b = agendar(c, 0)
    banco.update(ofertas).set({ textoGerado: null }).where(eq(ofertas.id, c.ofertaId)).run()
    await passar(AGORA, { escolherAdaptador: adaptadorQueAnota(ordem) })
    expect(lerAgendamento(banco, b.id)).toMatchObject({ status: 'falhou', erro: MENSAGEM_SEM_TEXTO })
    expect(ordem).toEqual([])
  })

  it('exceção do adaptador vira tentativa com erro, sem travar o item em "enviando"', async () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const a = agendar(c, 0)
    const erroConsole = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const quebrado = (tipo: TipoCanal): AdaptadorCanal => ({
      tipo,
      modo: 'real',
      enviar: async () => {
        throw new Error('defeito')
      },
    })
    await passar(AGORA, { escolherAdaptador: quebrado })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'pendente', tentativas: 1, erro: 'Falha inesperada no adaptador do canal.' })
    expect(erroConsole).toHaveBeenCalledTimes(1)
    erroConsole.mockRestore()
  })

  it('sem duplicar: duas passadas simultâneas enviam cada item uma vez só', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    const ids = Array.from({ length: 5 }, () => agendar(c, 0).id)
    const ordem: string[] = []
    const opcoes = { escolherAdaptador: adaptadorQueAnota(ordem) }

    const [r1, r2] = await Promise.all([passar(AGORA, opcoes), passar(AGORA, opcoes)])

    expect(ordem).toHaveLength(5)
    expect(r1.enviados + r2.enviados).toBe(5)
    for (const id of ids) expect(enviosDe(banco, id)).toHaveLength(1)
  })

  it('passadas simultâneas no mesmo processo respeitam o intervalo (uma de cada vez)', async () => {
    const c = montar(banco, { limite: 100, intervalo: 60 })
    agendar(c, 0)
    agendar(c, 0)
    const ordem: string[] = []
    const opcoes = { escolherAdaptador: adaptadorQueAnota(ordem) }

    const [r1, r2] = await Promise.all([passar(AGORA, opcoes), passar(AGORA, opcoes)])

    expect(ordem).toHaveLength(1)
    expect(r1.enviados + r2.enviados).toBe(1)
  })

  it('falha definitiva do canal (token recusado): falha já na 1ª tentativa', async () => {
    const c = montar(banco, { limite: 10, intervalo: 0 })
    const a = agendar(c, 0)
    await passar(AGORA, { escolherAdaptador: adaptadorQueAnota([], { ok: false, erro: 'HTTP 401', definitivo: true, idExterno: undefined }) })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'falhou', tentativas: 1, erro: 'HTTP 401' })
  })

  it('item em envio por outro processo conta para o assinante: o seguinte espera o intervalo', async () => {
    const c = montar(banco, { limite: 100, intervalo: 60 })
    const emOutroProcesso = agendar(c, 0)
    banco
      .update(agendamentos)
      .set({ status: 'enviando', proximaTentativaEm: depois(300).toISOString() })
      .where(eq(agendamentos.id, emOutroProcesso.id))
      .run()
    const b = agendar(c, 0)
    const ordem: string[] = []
    expect(await passar(AGORA, { escolherAdaptador: adaptadorQueAnota(ordem) })).toMatchObject({ enviados: 0, adiadosPorIntervalo: 1, interrompidos: 0 })
    expect(lerAgendamento(banco, b.id).proximaTentativaEm).toBe(depois(60).toISOString())
    expect(ordem).toEqual([])
  })

  it('trava vencida (processo parou no meio do envio): vira "falhou" sem reenviar', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    const a = agendar(c, 0)
    banco.update(agendamentos).set({ status: 'enviando', proximaTentativaEm: depois(-1).toISOString() }).where(eq(agendamentos.id, a.id)).run()
    const ordem: string[] = []
    expect(await passar(AGORA, { escolherAdaptador: adaptadorQueAnota(ordem) })).toMatchObject({ interrompidos: 1, enviados: 0 })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'falhou', erro: MENSAGEM_ENVIO_INTERROMPIDO, proximaTentativaEm: null })
    expect(ordem).toEqual([])
  })

  it('o item travado guarda o prazo da trava e o envio registrado o limpa', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    const a = agendar(c, 0)
    let prazoDuranteEnvio: string | null = null
    const espiao = (tipo: TipoCanal): AdaptadorCanal => ({
      tipo,
      modo: 'simulado',
      async enviar() {
        prazoDuranteEnvio = lerAgendamento(banco, a.id).proximaTentativaEm
        return { ok: true, idExterno: 'x', modo: 'simulado' }
      },
    })
    await passar(AGORA, { escolherAdaptador: espiao })
    expect(prazoDuranteEnvio).toBe(depois(300).toISOString())
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'enviado', proximaTentativaEm: null })
  })

  it('sem relógio injetado, registra a hora real de cada envio (envio lento não antecipa o seguinte)', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    const a = agendar(c, 0)
    const lento = (tipo: TipoCanal): AdaptadorCanal => ({
      tipo,
      modo: 'simulado',
      enviar: () => new Promise((resolver) => setTimeout(() => resolver({ ok: true, idExterno: 'x', modo: 'simulado' }), 30)),
    })
    const antes = Date.now()
    await processarFila(banco, { escolherAdaptador: lento })
    const [envio] = enviosDe(banco, a.id)
    expect(new Date(envio!.criadoEm).getTime()).toBeGreaterThanOrEqual(antes + 25)
  })

  it('adaptador indisponível: o item volta para a fila sem contar tentativa e o erro sobe', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    const a = agendar(c, 0)
    const registro = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const semAdaptador = () => {
      throw new Error('configuração inválida')
    }
    await expect(passar(AGORA, { escolherAdaptador: semAdaptador })).rejects.toThrow('configuração inválida')
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'pendente', tentativas: 0, proximaTentativaEm: null })
    registro.mockRestore()
  })

  it('trava: item já em "enviando" dentro do prazo (pego por outro processo) não é enviado de novo', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    const a = agendar(c, 0)
    banco.update(agendamentos).set({ status: 'enviando', proximaTentativaEm: depois(300).toISOString() }).where(eq(agendamentos.id, a.id)).run()
    const ordem: string[] = []
    expect(await passar(AGORA, { escolherAdaptador: adaptadorQueAnota(ordem) })).toMatchObject({ vencidos: 0, enviados: 0, interrompidos: 0 })
    expect(lerAgendamento(banco, a.id).status).toBe('enviando')
    expect(ordem).toEqual([])
  })

  it('trava sem prazo (linha antiga) é tratada como interrompida, não fica presa para sempre', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    const a = agendar(c, 0)
    banco.update(agendamentos).set({ status: 'enviando', proximaTentativaEm: null }).where(eq(agendamentos.id, a.id)).run()
    expect(await passar(AGORA, { escolherAdaptador: adaptadorQueAnota([]) })).toMatchObject({ interrompidos: 1 })
    expect(lerAgendamento(banco, a.id)).toMatchObject({ status: 'falhou', erro: MENSAGEM_ENVIO_INTERROMPIDO })
  })

  it('desempenho: 20 envios simulados em menos de 2 s', async () => {
    const c = montar(banco, { limite: 100, intervalo: 0 })
    for (let i = 0; i < 20; i++) agendar(c, 0)
    const simulado = { escolherAdaptador: (tipo: TipoCanal) => criarAdaptadorSimulado(tipo) }

    const inicio = performance.now()
    const resumo = await passar(AGORA, simulado)
    const ms = performance.now() - inicio

    expect(resumo.enviados).toBe(20)
    expect(ms).toBeLessThan(2000)
    console.info(`processarFila: 20 envios simulados em ${ms.toFixed(1)} ms`)
  })
})

describe('fila do seed', () => {
  it('as ofertas agendadas do seed têm texto e os pendentes saem respeitando o intervalo do plano Pro (10 s)', async () => {
    semear(banco, AGORA)
    const simulado = { escolherAdaptador: (tipo: TipoCanal) => criarAdaptadorSimulado(tipo) }
    const tresHoras = depois(3 * 3600)

    expect(await passar(tresHoras, simulado)).toMatchObject({ vencidos: 2, enviados: 1, adiadosPorIntervalo: 1 })
    expect(await passar(new Date(tresHoras.getTime() + 10_000), simulado)).toMatchObject({ vencidos: 1, enviados: 1 })
    const status = banco.select({ s: agendamentos.status }).from(agendamentos).all().map((a) => a.s)
    expect(status.filter((s) => s === 'pendente')).toEqual([])
    expect(status.filter((s) => s === 'cancelado')).toHaveLength(1)
  })
})
