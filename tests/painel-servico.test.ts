import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { criarAdaptadorSimulado } from '@/adaptadores/canais/simulado'
import type { Banco } from '@/db/cliente'
import { agendamentos, assinantes, canais, envios, ofertas, planos } from '@/db/schema'
import { semear } from '@/db/seed'
import { AGENDAMENTOS_MAXIMO } from '@/dominio/painel'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { agendarEnvio, processarFila } from '@/servicos/fila'
import { listarAgendamentos, listarHistorico, proximosEnvios, ultimosEnvios, usoDoDia } from '@/servicos/painel'
import { bancoDeTeste } from './apoio'

// O seed é relativo a esta data: pendentes em +1 h e +2 h, cancelado em +3 h, envios de 48 h, 24 h e 6 h atrás.
const AGORA = new Date('2026-12-04T12:00:00.000Z')

let banco: Banco
let demoId: number
let outroId: number

/** Assinante de outro dono, com um envio de sucesso hoje e um agendamento pendente: nunca deve aparecer para o demo. */
function criarOutroAssinante(): number {
  const plano = banco.select({ id: planos.id }).from(planos).where(eq(planos.nome, 'Pro')).get()!
  const [a] = banco.insert(assinantes).values({ nome: 'Outro assinante (teste)', email: 'outro@exemplo.com', planoId: plano.id }).returning().all()
  const [o] = banco
    .insert(ofertas)
    .values({
      assinanteId: a!.id,
      titulo: 'Oferta do outro',
      descricao: 'x',
      loja: 'Loja',
      precoOriginalCentavos: 100,
      precoOfertaCentavos: 90,
      linkAfiliado: 'https://loja.example.com/outro',
      textoGerado: 'Texto https://loja.example.com/outro',
      criadaEm: AGORA.toISOString(),
      atualizadaEm: AGORA.toISOString(),
    })
    .returning()
    .all()
  const [c] = banco.insert(canais).values({ assinanteId: a!.id, tipo: 'telegram', nome: 'Canal do outro', destino: '@canal_outro_segredo' }).returning().all()
  const [ag] = banco
    .insert(agendamentos)
    .values({ ofertaId: o!.id, canalId: c!.id, agendadoPara: AGORA.toISOString(), status: 'enviado', tentativas: 1, criadoEm: AGORA.toISOString() })
    .returning()
    .all()
  banco.insert(envios).values({ agendamentoId: ag!.id, status: 'sucesso', modo: 'simulado', detalhe: 'ok', criadoEm: AGORA.toISOString() }).run()
  banco.insert(agendamentos).values({ ofertaId: o!.id, canalId: c!.id, agendadoPara: new Date(AGORA.getTime() + 60_000).toISOString(), criadoEm: AGORA.toISOString() }).run()
  return a!.id
}

beforeEach(() => {
  banco = bancoDeTeste()
  semear(banco, AGORA)
  demoId = obterAssinanteAtual(banco).id
  outroId = criarOutroAssinante()
})

describe('usoDoDia', () => {
  it('conta só os sucessos de hoje (dia UTC) do assinante, contra o limite do plano', () => {
    // Seed: 1 sucesso hoje (6 h atrás), 1 erro hoje, 3 sucessos e 3 erros em dias anteriores. O envio do outro assinante não entra.
    const uso = usoDoDia(banco, demoId, AGORA)
    expect(uso).toMatchObject({ plano: 'Pro', enviados: 1, limite: 500, restantes: 499, percentual: 0 })
    expect(uso.reiniciaEm.toISOString()).toBe('2026-12-05T00:00:00.000Z')
  })

  it('o dia vira à meia-noite UTC: logo depois dela a contagem recomeça', () => {
    expect(usoDoDia(banco, demoId, new Date('2026-12-04T23:59:59.999Z')).enviados).toBe(1)
    expect(usoDoDia(banco, demoId, new Date('2026-12-05T00:00:00.000Z')).enviados).toBe(0)
  })

  it('o outro assinante tem a própria contagem', () => {
    expect(usoDoDia(banco, outroId, AGORA)).toMatchObject({ enviados: 1, limite: 500 })
  })

  it('mesma contagem que a fila usa: com limite 1 e dois agendamentos, sai um e o outro espera o limite', async () => {
    banco.update(planos).set({ limiteDiarioEnvios: 2 }).where(eq(planos.nome, 'Pro')).run() // já há 1 sucesso hoje
    const ofertaId = banco.select({ id: ofertas.id }).from(ofertas).where(eq(ofertas.assinanteId, demoId)).get()!.id
    const canalId = banco.select({ id: canais.id }).from(canais).where(eq(canais.assinanteId, demoId)).get()!.id
    for (let i = 0; i < 2; i++) agendarEnvio(banco, demoId, { ofertaId, canalId, agendadoPara: AGORA }, AGORA)

    const resumo = await processarFila(banco, { relogio: () => AGORA, escolherAdaptador: (tipo) => criarAdaptadorSimulado(tipo) })
    expect(resumo).toMatchObject({ enviados: 1, adiadosPorLimite: 1 })
    expect(usoDoDia(banco, demoId, AGORA)).toMatchObject({ enviados: 2, limite: 2, restantes: 0, percentual: 100 })
  })

  it('assinante inexistente é erro, não zero', () => {
    expect(() => usoDoDia(banco, 999_999, AGORA)).toThrow(/não encontrado/)
  })
})

describe('proximosEnvios', () => {
  it('lista os pendentes do que vence primeiro ao que vence depois, sem cancelados nem enviados', () => {
    const proximos = proximosEnvios(banco, demoId)
    expect(proximos.map((p) => [p.ofertaTitulo, p.canalNome, p.status])).toEqual([
      ['Mochila para notebook 15,6"', 'Grupo de ofertas (demo)', 'pendente'],
      ['Fone de ouvido sem fio', 'Perfil de ofertas (demo)', 'pendente'],
    ])
    expect(proximos[0]!.venceEm).toBe('2026-12-04T13:00:00.000Z')
  })

  it('respeita a quantidade e a nova tentativa (vence na tentativa, não no horário original)', () => {
    expect(proximosEnvios(banco, demoId, 1)).toHaveLength(1)
    const primeiro = proximosEnvios(banco, demoId)[0]!
    banco.update(agendamentos).set({ proximaTentativaEm: '2026-12-04T20:00:00.000Z' }).where(eq(agendamentos.id, primeiro.id)).run()
    expect(proximosEnvios(banco, demoId).map((p) => p.id)[0]).not.toBe(primeiro.id)
  })

  it('não mostra o agendamento do outro assinante', () => {
    expect(proximosEnvios(banco, demoId, 50).map((p) => p.ofertaTitulo)).not.toContain('Oferta do outro')
    expect(proximosEnvios(banco, outroId)).toHaveLength(1)
  })
})

describe('listarAgendamentos', () => {
  it('traz pendentes primeiro (por horário) e depois os resolvidos, do mais recente ao mais antigo', () => {
    const { itens, cortada } = listarAgendamentos(banco, demoId)
    expect(cortada).toBe(false)
    expect(itens.map((i) => i.status)).toEqual(['pendente', 'pendente', 'cancelado', 'enviado', 'falhou', 'enviado', 'enviado', 'enviado'])
    expect(itens.slice(0, 2).map((i) => i.venceEm)).toEqual(['2026-12-04T13:00:00.000Z', '2026-12-04T14:00:00.000Z'])
  })

  it('filtra por status', () => {
    expect(listarAgendamentos(banco, demoId, { status: 'cancelado' }).itens).toHaveLength(1)
    expect(listarAgendamentos(banco, demoId, { status: 'falhou' }).itens[0]).toMatchObject({ tentativas: 3, erro: expect.stringContaining('Falha simulada') })
    expect(listarAgendamentos(banco, demoId, { status: 'enviando' }).itens).toEqual([])
  })

  it('não vaza agendamento de outro assinante', () => {
    expect(listarAgendamentos(banco, demoId).itens.map((i) => i.ofertaTitulo)).not.toContain('Oferta do outro')
  })

  it('corta no máximo e avisa que cortou', () => {
    const ofertaId = banco.select({ id: ofertas.id }).from(ofertas).where(eq(ofertas.assinanteId, demoId)).get()!.id
    const canalId = banco.select({ id: canais.id }).from(canais).where(eq(canais.assinanteId, demoId)).get()!.id
    const total = banco.select().from(agendamentos).all().length
    const extras = AGENDAMENTOS_MAXIMO + 1 - total + 2
    for (let i = 0; i < extras; i++) {
      banco.insert(agendamentos).values({ ofertaId, canalId, agendadoPara: AGORA.toISOString(), criadoEm: AGORA.toISOString() }).run()
    }
    const lista = listarAgendamentos(banco, demoId)
    expect(lista.itens).toHaveLength(AGENDAMENTOS_MAXIMO)
    expect(lista.cortada).toBe(true)
  })
})

describe('listarHistorico', () => {
  it('lista as 8 tentativas do seed, da mais recente para a mais antiga', () => {
    const pagina = listarHistorico(banco, demoId)
    expect(pagina).toMatchObject({ total: 8, pagina: 1, totalPaginas: 1 })
    const datas = pagina.itens.map((i) => i.criadoEm)
    expect([...datas].sort().reverse()).toEqual(datas)
    expect(pagina.itens[0]).toMatchObject({ status: 'sucesso', modo: 'simulado' })
  })

  it('devolve o destino só mascarado, nunca o cadastrado', () => {
    const pagina = listarHistorico(banco, demoId)
    const texto = JSON.stringify(pagina)
    for (const destino of ['@canal_demo', '+55 11 90000-0000', '@perfil_demo', 'pagina_demo']) expect(texto).not.toContain(destino)
    expect(pagina.itens.some((i) => i.destinoMascarado === '@can***emo')).toBe(true)
    expect(Object.keys(pagina.itens[0]!)).not.toContain('destino')
  })

  it('filtra por canal e por status', () => {
    const telegram = banco.select({ id: canais.id }).from(canais).where(eq(canais.tipo, 'telegram')).get()!.id
    const doCanal = listarHistorico(banco, demoId, { canalId: telegram, status: undefined, pagina: 1 })
    expect(doCanal.total).toBe(3) // 1 sucesso a 48 h + 1 erro e 1 sucesso a 6 h
    expect(doCanal.itens.every((i) => i.canalTipo === 'telegram')).toBe(true)
    const erros = listarHistorico(banco, demoId, { canalId: undefined, status: 'erro', pagina: 1 })
    expect(erros.total).toBe(4)
    expect(listarHistorico(banco, demoId, { canalId: telegram, status: 'erro', pagina: 1 }).total).toBe(1)
    expect(listarHistorico(banco, demoId, { canalId: undefined, status: 'limite', pagina: 1 })).toMatchObject({ total: 0, itens: [], pagina: 1, totalPaginas: 1 })
  })

  it('pagina, e página além do fim vira a última', () => {
    const p1 = listarHistorico(banco, demoId, { canalId: undefined, status: undefined, pagina: 1 }, 3)
    const p3 = listarHistorico(banco, demoId, { canalId: undefined, status: undefined, pagina: 3 }, 3)
    const alem = listarHistorico(banco, demoId, { canalId: undefined, status: undefined, pagina: 99 }, 3)
    expect([p1.itens.length, p3.itens.length, p1.totalPaginas]).toEqual([3, 2, 3])
    expect(alem.pagina).toBe(3)
    expect(alem.itens.map((i) => i.id)).toEqual(p3.itens.map((i) => i.id))
    const todos = [1, 2, 3].flatMap((pagina) => listarHistorico(banco, demoId, { canalId: undefined, status: undefined, pagina }, 3).itens.map((i) => i.id))
    expect(new Set(todos).size).toBe(8)
  })

  it('canal de outro assinante no filtro não devolve nada (e não vaza)', () => {
    const canalDoOutro = banco.select({ id: canais.id }).from(canais).where(eq(canais.assinanteId, outroId)).get()!.id
    const pagina = listarHistorico(banco, demoId, { canalId: canalDoOutro, status: undefined, pagina: 1 })
    expect(pagina.total).toBe(0)
    expect(JSON.stringify(listarHistorico(banco, demoId))).not.toContain('Oferta do outro')
  })
})

describe('ultimosEnvios', () => {
  it('devolve os 5 mais recentes por padrão', () => {
    const ultimos = ultimosEnvios(banco, demoId)
    expect(ultimos).toHaveLength(5)
    expect(ultimos.map((u) => u.id)).toEqual(listarHistorico(banco, demoId).itens.slice(0, 5).map((i) => i.id))
    expect(ultimosEnvios(banco, demoId, 2)).toHaveLength(2)
  })
})
