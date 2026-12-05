import { describe, expect, it } from 'vitest'
import { partesDoSelo } from '@/componentes/selo-demo-partes'
import { TIPOS_CANAL } from '@/dominio/canais'

const base = { CANAIS_MODO: 'simulado', TELEGRAM_BOT_TOKEN: undefined } as const

describe('partesDoSelo', () => {
  it('IA simulada quando é o provedor escolhido', () => {
    expect(partesDoSelo({ ...base, AI_PROVIDER: 'simulado' }).iaSimulada).toBe(true)
  })

  it('openrouter sem o modelo: o provedor que roda é o simulado, então o selo diz IA simulada', () => {
    const partes = partesDoSelo({ ...base, AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'chave-de-teste', OPENROUTER_MODEL: undefined })
    expect(partes.iaSimulada).toBe(true)
  })

  it('openrouter sem a chave: também cai para o simulado', () => {
    expect(partesDoSelo({ ...base, AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: undefined, OPENROUTER_MODEL: 'modelo-de-teste' }).iaSimulada).toBe(true)
  })

  it('openrouter completo: a IA é real e o selo não a cita', () => {
    const partes = partesDoSelo({ ...base, AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'chave-de-teste', OPENROUTER_MODEL: 'modelo-de-teste' })
    expect(partes.iaSimulada).toBe(false)
    expect(partes.totalCanais).toBe(TIPOS_CANAL.length)
    expect(partes.canaisSimulados).toEqual(TIPOS_CANAL)
  })
})
