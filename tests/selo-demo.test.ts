import { describe, expect, it } from 'vitest'
import { tiposSimulados } from '@/adaptadores/canais'
import { textoSeloDemo } from '@/componentes/selo-demo-texto'
import { TIPOS_CANAL } from '@/dominio/canais'

const selo = (AI_PROVIDER: 'simulado' | 'openrouter', CANAIS_MODO: 'simulado' | 'real') =>
  textoSeloDemo({
    iaSimulada: AI_PROVIDER === 'simulado',
    canaisSimulados: tiposSimulados({ CANAIS_MODO, TELEGRAM_BOT_TOKEN: CANAIS_MODO === 'real' ? 'token-de-teste' : undefined }),
    totalCanais: TIPOS_CANAL.length,
  })

describe('selo de demonstração', () => {
  it('sem nenhuma chave: IA e canais simulados', () => {
    expect(selo('simulado', 'simulado')).toBe('Modo demonstração: IA e canais simulados')
  })

  it('IA real, canais simulados', () => {
    expect(selo('openrouter', 'simulado')).toBe('Modo demonstração: canais simulados')
  })

  it('canais em modo real: não some, diz que WhatsApp, Instagram e Facebook seguem simulados', () => {
    expect(selo('openrouter', 'real')).toBe('Modo demonstração: WhatsApp, Instagram e Facebook simulados')
    expect(selo('simulado', 'real')).toBe('Modo demonstração: IA, WhatsApp, Instagram e Facebook simulados')
  })

  it('some só quando nada é simulado', () => {
    expect(textoSeloDemo({ iaSimulada: false, canaisSimulados: [], totalCanais: 4 })).toBeNull()
    expect(textoSeloDemo({ iaSimulada: true, canaisSimulados: [], totalCanais: 4 })).toBe('Modo demonstração: IA simulada')
  })
})
