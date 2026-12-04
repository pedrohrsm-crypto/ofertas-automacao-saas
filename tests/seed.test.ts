import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { agendamentos, canais, envios, ofertas, planos } from '@/db/schema'
import { semear } from '@/db/seed'
import { bancoDeTeste } from './apoio'

const AGORA = new Date('2026-12-03T12:00:00.000Z')
const CONTAGENS = { planos: 2, assinantes: 1, ofertas: 6, canais: 4, agendamentos: 8, envios: 8 }

describe('seed de demonstração', () => {
  it('cria as contagens esperadas', () => {
    const resumo = semear(bancoDeTeste(), AGORA)
    expect(resumo).toEqual({ semeouDadosDemo: true, ...CONTAGENS })
  })

  it('é idempotente: rodar de novo não duplica nada', () => {
    const banco = bancoDeTeste()
    semear(banco, AGORA)
    const segunda = semear(banco, AGORA)
    expect(segunda).toEqual({ semeouDadosDemo: false, ...CONTAGENS })
  })

  it('tem os planos Grátis (20/dia, 60 s) e Pro (500/dia, 10 s)', () => {
    const banco = bancoDeTeste()
    semear(banco, AGORA)
    const lista = banco.select().from(planos).orderBy(planos.nome).all()
    expect(lista.map(({ nome, limiteDiarioEnvios, intervaloMinimoSegundos }) => ({ nome, limiteDiarioEnvios, intervaloMinimoSegundos }))).toEqual([
      { nome: 'Grátis', limiteDiarioEnvios: 20, intervaloMinimoSegundos: 60 },
      { nome: 'Pro', limiteDiarioEnvios: 500, intervaloMinimoSegundos: 10 },
    ])
  })

  it('tem um canal de cada tipo, com destinos evidentemente fictícios', () => {
    const banco = bancoDeTeste()
    semear(banco, AGORA)
    const lista = banco.select().from(canais).all()
    expect(lista.map((c) => c.tipo).sort()).toEqual(['facebook', 'instagram', 'telegram', 'whatsapp'])
    for (const c of lista) expect(c.destino).toMatch(/demo|90000-0000/)
  })

  it('preserva o histórico: não apaga canal, oferta nem agendamento que já têm envios', () => {
    const banco = bancoDeTeste()
    semear(banco, AGORA)
    const comHistorico = banco.select().from(envios).innerJoin(agendamentos, eq(agendamentos.id, envios.agendamentoId)).get()
    if (!comHistorico) throw new Error('o seed deveria ter envios')
    const { ofertaId, canalId, id } = comHistorico.agendamentos
    expect(() => banco.delete(canais).where(eq(canais.id, canalId)).run()).toThrow(/FOREIGN KEY/)
    expect(() => banco.delete(ofertas).where(eq(ofertas.id, ofertaId)).run()).toThrow(/FOREIGN KEY/)
    expect(() => banco.delete(agendamentos).where(eq(agendamentos.id, id)).run()).toThrow(/FOREIGN KEY/)
    expect(banco.select().from(envios).all()).toHaveLength(CONTAGENS.envios)
  })

  it('deixa histórico no passado e fila no futuro', () => {
    const banco = bancoDeTeste()
    semear(banco, AGORA)
    const pendentes = banco.select().from(agendamentos).where(eq(agendamentos.status, 'pendente')).all()
    expect(pendentes.length).toBeGreaterThan(0)
    for (const p of pendentes) expect(p.agendadoPara > AGORA.toISOString()).toBe(true)
    const historico = banco.select().from(envios).all()
    for (const e of historico) expect(e.criadoEm < AGORA.toISOString()).toBe(true)
  })
})
