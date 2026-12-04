import { describe, expect, it } from 'vitest'
import { semear } from '@/db/seed'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { bancoDeTeste } from './apoio'

describe('obterAssinanteAtual', () => {
  it('devolve o assinante demo no plano Pro', () => {
    const banco = bancoDeTeste()
    semear(banco)
    const assinante = obterAssinanteAtual(banco)
    expect(assinante.nome).toBe('Assinante Demo')
    expect(assinante.email).toBe('demo@exemplo.com')
    expect(assinante.plano.nome).toBe('Pro')
    expect(assinante.plano.limiteDiarioEnvios).toBe(500)
  })

  it('explica o que fazer quando o banco ainda não tem seed', () => {
    expect(() => obterAssinanteAtual(bancoDeTeste())).toThrow(/npm run setup/)
  })
})
