import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Banco } from '@/db/cliente'
import { agendamentos, canais, ofertas } from '@/db/schema'
import { semear } from '@/db/seed'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { ErroFila } from '@/servicos/fila'
import { agendarEmCanais, MENSAGEM_SEM_CANAL } from '@/servicos/agendar'
import { bancoDeTeste } from './apoio'

const AGORA = new Date('2026-12-04T12:00:00.000Z')
const DEPOIS = new Date('2026-12-04T15:00:00.000Z')

let banco: Banco
let demoId: number
let ofertaId: number
let canalIds: number[]

const quantos = () => banco.select().from(agendamentos).all().length

beforeEach(() => {
  banco = bancoDeTeste()
  semear(banco, AGORA)
  demoId = obterAssinanteAtual(banco).id
  ofertaId = banco.select({ id: ofertas.id }).from(ofertas).where(eq(ofertas.assinanteId, demoId)).get()!.id
  canalIds = banco.select({ id: canais.id }).from(canais).where(eq(canais.assinanteId, demoId)).all().map((c) => c.id)
})

describe('agendarEmCanais', () => {
  it('cria um agendamento pendente por canal, todos no mesmo horário', () => {
    const antes = quantos()
    const criados = agendarEmCanais(banco, demoId, { ofertaId, canalIds: canalIds.slice(0, 2), agendadoPara: DEPOIS }, AGORA)
    expect(criados.map((c) => [c.canalId, c.status, c.agendadoPara])).toEqual(canalIds.slice(0, 2).map((id) => [id, 'pendente', DEPOIS.toISOString()]))
    expect(quantos()).toBe(antes + 2)
  })

  it('canal repetido na lista agenda uma vez só', () => {
    const antes = quantos()
    const criados = agendarEmCanais(banco, demoId, { ofertaId, canalIds: [canalIds[0]!, canalIds[0]!], agendadoPara: DEPOIS }, AGORA)
    expect(criados).toHaveLength(1)
    expect(quantos()).toBe(antes + 1)
  })

  it('sem canal escolhido é erro com mensagem para a tela', () => {
    expect(() => agendarEmCanais(banco, demoId, { ofertaId, canalIds: [], agendadoPara: DEPOIS }, AGORA)).toThrow(MENSAGEM_SEM_CANAL)
  })

  it('tudo ou nada: um canal desativado no meio desfaz os agendamentos já feitos', () => {
    banco.update(canais).set({ ativo: false }).where(eq(canais.id, canalIds[1]!)).run()
    const antes = quantos()
    expect(() => agendarEmCanais(banco, demoId, { ofertaId, canalIds: [canalIds[0]!, canalIds[1]!], agendadoPara: DEPOIS }, AGORA)).toThrow(/desativado/)
    expect(quantos()).toBe(antes)
  })

  it('canal que não é do assinante é "não encontrado", e nada é gravado', () => {
    const antes = quantos()
    const erro = (() => {
      try {
        agendarEmCanais(banco, demoId, { ofertaId, canalIds: [canalIds[0]!, 999_999], agendadoPara: DEPOIS }, AGORA)
      } catch (e) {
        return e
      }
    })()
    expect(erro).toBeInstanceOf(ErroFila)
    expect((erro as ErroFila).message).toMatch(/não encontrado/)
    expect(quantos()).toBe(antes)
  })

  it('oferta sem texto gerado não agenda em canal nenhum', () => {
    banco.update(ofertas).set({ textoGerado: null }).where(eq(ofertas.id, ofertaId)).run()
    const antes = quantos()
    expect(() => agendarEmCanais(banco, demoId, { ofertaId, canalIds, agendadoPara: DEPOIS }, AGORA)).toThrow(/Gere o texto/)
    expect(quantos()).toBe(antes)
  })

  it('horário no passado é recusado pela regra da fila', () => {
    expect(() => agendarEmCanais(banco, demoId, { ofertaId, canalIds, agendadoPara: new Date('2026-12-03T12:00:00.000Z') }, AGORA)).toThrow(/a partir de agora/)
  })
})
