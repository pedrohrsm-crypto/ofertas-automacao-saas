import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Banco } from '@/db/cliente'
import { agendamentos, canais, envios, ofertas } from '@/db/schema'
import { semear } from '@/db/seed'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { bancoDeTeste } from './apoio'

let banco: Banco

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/db/cliente', async (original) => ({ ...(await original<typeof import('@/db/cliente')>()), obterBanco: () => banco }))

const { agendarOfertaAction, cancelarAgendamentoAction, processarFilaAction } = await import('@/app/agendamentos/acoes')
const { ESTADO_INICIAL_AGENDAR, ESTADO_INICIAL_PROCESSAR } = await import('@/app/agendamentos/estado')

const formulario = (campos: Record<string, string | string[]>) => {
  const f = new FormData()
  for (const [nome, valor] of Object.entries(campos)) for (const v of Array.isArray(valor) ? valor : [valor]) f.append(nome, v)
  return f
}

let ofertaId: number
let canalIds: string[]
const quantos = () => banco.select().from(agendamentos).all().length

beforeEach(() => {
  banco = bancoDeTeste()
  semear(banco, new Date())
  const demoId = obterAssinanteAtual(banco).id
  ofertaId = banco.select({ id: ofertas.id }).from(ofertas).where(eq(ofertas.assinanteId, demoId)).get()!.id
  canalIds = banco.select({ id: canais.id }).from(canais).where(eq(canais.assinanteId, demoId)).all().map((c) => String(c.id))
})

describe('agendarOfertaAction', () => {
  it('"o quanto antes" em dois canais cria dois pendentes vencidos agora e limpa o formulário', async () => {
    const antes = quantos()
    const r = await agendarOfertaAction(ofertaId, ESTADO_INICIAL_AGENDAR, formulario({ canal: canalIds.slice(0, 2), quando: 'agora' }))
    expect(r.erro).toBeNull()
    expect(r.mensagem).toMatch(/^Envio agendado em 2 canais para o quanto antes/)
    expect(r.versao).toBe(ESTADO_INICIAL_AGENDAR.versao + 1)
    expect(quantos()).toBe(antes + 2)
  })

  it('data e hora são lidas como horário de Brasília', async () => {
    const futuro = new Date(Date.now() + 2 * 24 * 3600 * 1000)
    const local = new Date(futuro.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 16) // UTC-3 como relógio de parede
    const r = await agendarOfertaAction(ofertaId, ESTADO_INICIAL_AGENDAR, formulario({ canal: canalIds[0]!, quando: 'data', horario: local }))
    expect(r.erro).toBeNull()
    expect(r.mensagem).toMatch(/^Envio agendado em 1 canal para \d{2}\/\d{2}\/\d{4} \d{2}:\d{2} \(horário de Brasília\)\.$/)
    const ultimo = banco.select().from(agendamentos).orderBy(agendamentos.id).all().at(-1)!
    expect(ultimo.agendadoPara.slice(0, 16)).toBe(futuro.toISOString().slice(0, 16))
  })

  it.each([
    ['sem canal', { quando: 'agora' }, 'Escolha ao menos um canal.'],
    ['data sem horário', { canal: '1', quando: 'data', horario: '' }, 'Informe uma data e hora válidas.'],
    ['horário inventado', { canal: '1', quando: 'data', horario: '30/02/2026 10:00' }, 'Informe uma data e hora válidas.'],
    ['horário no passado', { canal: '1', quando: 'data', horario: '2020-01-01T10:00' }, 'Escolha um horário a partir de agora.'],
    ['id de canal que não é número', { canal: 'abc', quando: 'agora' }, 'Canal inválido.'],
    ['canal de ninguém', { canal: '999999', quando: 'agora' }, 'Canal 999999 não encontrado.'],
  ])('recusa %s, mantém a escolha e não grava nada', async (_nome, campos, mensagem) => {
    const antes = quantos()
    const r = await agendarOfertaAction(ofertaId, ESTADO_INICIAL_AGENDAR, formulario(campos))
    expect(r.erro).toBe(mensagem)
    expect(r.mensagem).toBeNull()
    expect(r.versao).toBe(ESTADO_INICIAL_AGENDAR.versao)
    expect(quantos()).toBe(antes)
  })

  it('oferta que não existe ou id inválido', async () => {
    expect((await agendarOfertaAction(999_999, ESTADO_INICIAL_AGENDAR, formulario({ canal: canalIds[0]!, quando: 'agora' }))).erro).toBe('Oferta 999999 não encontrada.')
    expect((await agendarOfertaAction(-1, ESTADO_INICIAL_AGENDAR, formulario({ canal: canalIds[0]!, quando: 'agora' }))).erro).toBe('Oferta inválida.')
  })
})

describe('cancelarAgendamentoAction', () => {
  const pendente = () => banco.select().from(agendamentos).where(eq(agendamentos.status, 'pendente')).get()!

  it('cancela o pendente', async () => {
    const { id } = pendente()
    expect(await cancelarAgendamentoAction(id)).toEqual({ erro: null })
    expect(banco.select().from(agendamentos).where(eq(agendamentos.id, id)).get()!.status).toBe('cancelado')
  })

  it('recusa o que já foi enviado, o inexistente e o id inválido', async () => {
    const enviado = banco.select().from(agendamentos).where(eq(agendamentos.status, 'enviado')).get()!
    expect((await cancelarAgendamentoAction(enviado.id)).erro).toMatch(/Só agendamentos pendentes/)
    expect((await cancelarAgendamentoAction(999_999)).erro).toBe('Agendamento 999999 não encontrado.')
    for (const id of [0, -3, 1.5, Number.NaN, '2' as unknown as number]) expect((await cancelarAgendamentoAction(id)).erro).toBe('Agendamento inválido.')
  })
})

describe('processarFilaAction', () => {
  it('sem nada vencido diz isso', async () => {
    expect(await processarFilaAction(ESTADO_INICIAL_PROCESSAR)).toEqual({ erro: null, mensagem: 'Nenhum agendamento vencido na fila.', versao: 1 })
  })

  it('envia o que venceu (simulado) e registra no histórico', async () => {
    const antes = banco.select().from(envios).all().length
    await agendarOfertaAction(ofertaId, ESTADO_INICIAL_AGENDAR, formulario({ canal: canalIds[0]!, quando: 'agora' }))
    const r = await processarFilaAction(ESTADO_INICIAL_PROCESSAR)
    expect(r.mensagem).toBe('1 envio concluído.')
    expect(banco.select().from(envios).all().length).toBe(antes + 1)
  })

  it('falha do banco vira mensagem para a tela, sem detalhe interno', async () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    banco.$client.close()
    const r = await processarFilaAction(ESTADO_INICIAL_PROCESSAR)
    expect(r.mensagem).toBeNull()
    expect(r.erro).toBe('Não foi possível processar a fila. Veja o registro do servidor.')
    expect(erro).toHaveBeenCalled()
    erro.mockRestore()
  })
})
