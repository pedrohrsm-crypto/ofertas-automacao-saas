import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Banco } from '@/db/cliente'
import { canais } from '@/db/schema'
import { semear } from '@/db/seed'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { bancoDeTeste } from './apoio'

let banco: Banco

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/db/cliente', async (original) => ({ ...(await original<typeof import('@/db/cliente')>()), obterBanco: () => banco }))

const { definirCanalAtivoAction } = await import('@/app/canais/acoes')

beforeEach(() => {
  banco = bancoDeTeste()
  semear(banco, new Date('2026-12-04T12:00:00.000Z'))
})

describe('definirCanalAtivoAction', () => {
  const ativoDe = (id: number) => banco.select({ ativo: canais.ativo }).from(canais).where(eq(canais.id, id)).get()?.ativo
  const primeiroCanal = () => banco.select({ id: canais.id }).from(canais).where(eq(canais.assinanteId, obterAssinanteAtual(banco).id)).get()!.id

  it('desativa e reativa com um boolean de verdade', async () => {
    const id = primeiroCanal()
    expect(await definirCanalAtivoAction(id, false)).toEqual({ erro: null })
    expect(ativoDe(id)).toBe(false)
    expect(await definirCanalAtivoAction(id, true)).toEqual({ erro: null })
    expect(ativoDe(id)).toBe(true)
  })

  it.each([['false'], ['true'], [0], [1], [null], [undefined]])('recusa %j (a action é chamada pela rede, o tipo não vale em execução)', async (valor) => {
    const id = primeiroCanal()
    const resposta = await definirCanalAtivoAction(id, valor as unknown as boolean)
    expect(resposta.erro).toMatch(/inválid/i)
    expect(ativoDe(id)).toBe(true) // não gravou nada
  })
})
