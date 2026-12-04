import { describe, expect, it } from 'vitest'
import { pedidoDaPropriaOrigem } from '@/lib/mesma-origem'

const h = (valores: Record<string, string>) => new Headers(valores)

describe('pedidoDaPropriaOrigem', () => {
  it('aceita Origin com o mesmo host do pedido', () => {
    expect(pedidoDaPropriaOrigem(h({ origin: 'http://localhost:3000', host: 'localhost:3000' }))).toBe(true)
    expect(pedidoDaPropriaOrigem(h({ origin: 'https://app.exemplo.com', host: 'interno:3000', 'x-forwarded-host': 'app.exemplo.com' }))).toBe(true)
  })

  it('recusa sem Origin, de outro site, com porta diferente ou Origin malformado', () => {
    expect(pedidoDaPropriaOrigem(h({ host: 'localhost:3000' }))).toBe(false)
    expect(pedidoDaPropriaOrigem(h({ origin: 'https://outro.exemplo.com', host: 'localhost:3000' }))).toBe(false)
    expect(pedidoDaPropriaOrigem(h({ origin: 'http://localhost:4000', host: 'localhost:3000' }))).toBe(false)
    expect(pedidoDaPropriaOrigem(h({ origin: 'null', host: 'localhost:3000' }))).toBe(false)
  })
})
