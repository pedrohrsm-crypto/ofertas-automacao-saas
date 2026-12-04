import { describe, expect, it, vi } from 'vitest'
import { escolherProvedor } from '@/adaptadores/ia'

describe('escolherProvedor', () => {
  it('padrão é o simulado, sem aviso', () => {
    const { provedor, aviso } = escolherProvedor({ AI_PROVIDER: 'simulado', OPENROUTER_API_KEY: undefined, OPENROUTER_MODEL: undefined })
    expect(provedor.nome).toBe('simulado')
    expect(aviso).toBeNull()
  })

  it('openrouter com chave e modelo usa o OpenRouter (com o fetch recebido)', async () => {
    const fetchFalso = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] })))
    const { provedor, aviso } = escolherProvedor({ AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'chave-de-teste', OPENROUTER_MODEL: 'modelo-de-teste' }, fetchFalso)
    expect(provedor.nome).toBe('openrouter')
    expect(aviso).toBeNull()
    await provedor.gerarTexto(
      { titulo: 'a', descricao: 'b', loja: 'c', precoOriginalCentavos: 200, precoOfertaCentavos: 100, linkAfiliado: 'https://x.example.com', cupom: null },
      { tom: 'direto' },
    )
    expect(fetchFalso).toHaveBeenCalledTimes(1)
  })

  it('openrouter sem chave cai para o simulado com aviso', () => {
    const { provedor, aviso } = escolherProvedor({ AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: undefined, OPENROUTER_MODEL: 'modelo-de-teste' })
    expect(provedor.nome).toBe('simulado')
    expect(aviso).toMatch(/OPENROUTER_API_KEY/)
  })

  it('openrouter sem modelo cai para o simulado com aviso', () => {
    const { provedor, aviso } = escolherProvedor({ AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'chave-de-teste', OPENROUTER_MODEL: undefined })
    expect(provedor.nome).toBe('simulado')
    expect(aviso).toMatch(/OPENROUTER_MODEL/)
  })
})
