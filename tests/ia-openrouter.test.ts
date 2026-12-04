import { describe, expect, it, vi } from 'vitest'
import { criarProvedorOpenRouter, URL_OPENROUTER } from '@/adaptadores/ia/openrouter'
import { ErroProvedorIA } from '@/adaptadores/ia/tipos'
import type { OfertaParaTexto } from '@/dominio/ofertas'

const OFERTA: OfertaParaTexto = {
  titulo: 'Fritadeira elétrica 4 L',
  descricao: 'Sem óleo, cesto antiaderente.',
  loja: 'Loja Exemplo',
  precoOriginalCentavos: 49990,
  precoOfertaCentavos: 34990,
  linkAfiliado: 'https://loja.example.com/oferta/2?afiliado=demo',
  cupom: null,
}

const CHAVE = 'chave-de-teste-nao-real'
const MODELO = 'modelo-de-teste'

const respostaJson = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })

const comTexto = (content: string | null) => respostaJson({ choices: [{ message: { content } }] })

/** `fetch` falso que nunca responde, mas obedece ao `AbortSignal` (como o fetch real). */
const fetchQueNuncaResponde: typeof fetch = (_url, init) =>
  new Promise((_resolve, rejeitar) => {
    init?.signal?.addEventListener('abort', () => rejeitar(new DOMException('abortado', 'AbortError')))
  })

function provedor(fetchImpl: typeof fetch, timeoutMs?: number) {
  return criarProvedorOpenRouter({ apiKey: CHAVE, modelo: MODELO, fetchImpl, timeoutMs })
}

describe('provedor OpenRouter (fetch falso, sem rede)', () => {
  it('envia o pedido no formato de chat completions e devolve o texto', async () => {
    const fetchFalso = vi.fn<typeof fetch>(async () => comTexto('  Fritadeira por R$ 349,90  '))
    const texto = await provedor(fetchFalso).gerarTexto(OFERTA, { tom: 'animado' })

    expect(texto).toBe('Fritadeira por R$ 349,90')
    expect(fetchFalso).toHaveBeenCalledTimes(1)
    const [url, init] = fetchFalso.mock.calls[0]!
    expect(url).toBe(URL_OPENROUTER)
    expect(init?.method).toBe('POST')
    expect((init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${CHAVE}`)
    const corpo = JSON.parse(String(init?.body)) as { model: string; messages: { role: string; content: string }[] }
    expect(corpo.model).toBe(MODELO)
    expect(corpo.messages.map((m) => m.role)).toEqual(['system', 'user'])
    const pedido = corpo.messages[1]!.content
    expect(pedido).toContain('Fritadeira elétrica 4 L')
    expect(pedido).toContain('R$ 499,90')
    expect(pedido).toContain('R$ 349,90')
    expect(pedido).toContain('30%')
    expect(pedido).toContain(OFERTA.linkAfiliado)
    expect(pedido).toContain('animado')
  })

  it('erro HTTP vira ErroProvedorIA com o status, sem vazar a chave', async () => {
    const falha = provedor(async () => respostaJson({ error: { message: `chave ${CHAVE} inválida` } }, 401)).gerarTexto(OFERTA, { tom: 'direto' })
    await expect(falha).rejects.toBeInstanceOf(ErroProvedorIA)
    await expect(falha).rejects.toThrow(/HTTP 401/)
    await expect(falha).rejects.not.toThrow(new RegExp(CHAVE))
  })

  it('erro HTTP 500 também é tratado', async () => {
    await expect(provedor(async () => respostaJson({}, 500)).gerarTexto(OFERTA, { tom: 'direto' })).rejects.toThrow(/HTTP 500/)
  })

  it('estoura o timeout e avisa em segundos', async () => {
    const inicio = Date.now()
    const falha = provedor(fetchQueNuncaResponde, 30).gerarTexto(OFERTA, { tom: 'direto' })
    await expect(falha).rejects.toBeInstanceOf(ErroProvedorIA)
    await expect(falha).rejects.toThrow(/não respondeu/)
    expect(Date.now() - inicio).toBeLessThan(2000)
  })

  it('usa 20 s de timeout por padrão', async () => {
    vi.useFakeTimers()
    try {
      const falha = provedor(fetchQueNuncaResponde).gerarTexto(OFERTA, { tom: 'direto' })
      const verificada = expect(falha).rejects.toThrow(/20 s/)
      await vi.advanceTimersByTimeAsync(19_999)
      await vi.advanceTimersByTimeAsync(1)
      await verificada
    } finally {
      vi.useRealTimers()
    }
  })

  it('falha de rede vira ErroProvedorIA', async () => {
    const falha = provedor(async () => {
      throw new TypeError('fetch failed')
    }).gerarTexto(OFERTA, { tom: 'direto' })
    await expect(falha).rejects.toBeInstanceOf(ErroProvedorIA)
    await expect(falha).rejects.toThrow(/falha de rede/)
  })

  it.each([
    ['conteúdo vazio', () => comTexto('   ')],
    ['conteúdo nulo', () => comTexto(null)],
    ['sem choices', () => respostaJson({ choices: [] })],
    ['formato inesperado', () => respostaJson({ ok: true })],
  ])('resposta inválida (%s) é erro', async (_nome, resposta) => {
    await expect(provedor(async () => resposta()).gerarTexto(OFERTA, { tom: 'direto' })).rejects.toBeInstanceOf(ErroProvedorIA)
  })

  it('corpo que não é JSON é erro', async () => {
    const falha = provedor(async () => new Response('<html>', { status: 200 })).gerarTexto(OFERTA, { tom: 'direto' })
    await expect(falha).rejects.toThrow(/não é JSON/)
  })
})
