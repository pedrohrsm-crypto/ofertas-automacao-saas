import { describe, expect, it, vi } from 'vitest'
import { escolherAdaptador, modoDoCanal, tiposSimulados } from '@/adaptadores/canais'
import { criarAdaptadorSimulado } from '@/adaptadores/canais/simulado'
import { criarAdaptadorTelegram, URL_API_TELEGRAM } from '@/adaptadores/canais/telegram'

const TOKEN = 'token-de-teste-nao-real'
const MENSAGEM = { destino: '@canal_demo', texto: 'Fone de ouvido por R$ 199,90 https://loja.example.com/oferta/1' }

const respostaJson = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })

const telegram = (fetchImpl: typeof fetch, timeoutMs?: number) => criarAdaptadorTelegram({ token: TOKEN, fetchImpl, timeoutMs })

/** Nenhum resultado do adaptador pode carregar o token. */
const semToken = (valor: unknown) => expect(JSON.stringify(valor)).not.toContain(TOKEN)

describe('adaptador simulado', () => {
  it('devolve id fictício e modo simulado, sem rede', async () => {
    const fetchEspiao = vi.spyOn(globalThis, 'fetch')
    const r = await criarAdaptadorSimulado('whatsapp').enviar({ destino: '+55 11 90000-0000', texto: 'oi' })
    expect(r).toMatchObject({ ok: true, modo: 'simulado' })
    expect(r.idExterno).toMatch(/^simulado-whatsapp-/)
    expect(fetchEspiao).not.toHaveBeenCalled()
    fetchEspiao.mockRestore()
  })

  it('falha de forma determinística quando o destino contém "falha"', async () => {
    const adaptador = criarAdaptadorSimulado('telegram')
    for (let i = 0; i < 3; i++) {
      expect(await adaptador.enviar({ destino: '@canal_falha', texto: 'oi' })).toEqual({
        ok: false,
        erro: 'Falha simulada: canal indisponível (demonstração).',
        modo: 'simulado',
      })
    }
  })
})

describe('adaptador Telegram (fetch falso, sem rede)', () => {
  it('sucesso: chama sendMessage com chat_id e texto e devolve o message_id', async () => {
    const fetchFalso = vi.fn<typeof fetch>(async () => respostaJson({ ok: true, result: { message_id: 4321 } }))
    const r = await telegram(fetchFalso).enviar(MENSAGEM)

    expect(r).toEqual({ ok: true, idExterno: '4321', modo: 'real' })
    expect(fetchFalso).toHaveBeenCalledTimes(1)
    const [url, init] = fetchFalso.mock.calls[0]!
    expect(url).toBe(`${URL_API_TELEGRAM}/bot${TOKEN}/sendMessage`)
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({ chat_id: '@canal_demo', text: MENSAGEM.texto })
  })

  it('401: erro claro que cita a variável, sem o token, e sem nova tentativa', async () => {
    const r = await telegram(async () => respostaJson({ ok: false, error_code: 401, description: 'Unauthorized' }, 401)).enviar(MENSAGEM)
    expect(r).toMatchObject({ ok: false, modo: 'real', definitivo: true })
    expect(r.erro).toContain('HTTP 401')
    expect(r.erro).toContain('TELEGRAM_BOT_TOKEN')
    semToken(r)
  })

  it('429: devolve a espera pedida (retry_after)', async () => {
    const corpo = { ok: false, error_code: 429, description: 'Too Many Requests: retry after 37', parameters: { retry_after: 37 } }
    const r = await telegram(async () => respostaJson(corpo, 429)).enviar(MENSAGEM)
    expect(r).toMatchObject({ ok: false, modo: 'real', esperarSegundos: 37 })
    expect(r.definitivo).toBeUndefined()
    expect(r.erro).toContain('HTTP 429')
    semToken(r)
  })

  it('400: repassa a descrição curta da Bot API e não tenta de novo', async () => {
    const r = await telegram(async () => respostaJson({ ok: false, error_code: 400, description: 'Bad Request: chat not found' }, 400)).enviar(MENSAGEM)
    expect(r.erro).toBe('O Telegram recusou o envio (HTTP 400). Bad Request: chat not found')
    expect(r.definitivo).toBe(true)
  })

  it('falha de rede: mensagem genérica e registro da causa, sem a URL (que contém o token)', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const causa = Object.assign(new Error(`getaddrinfo ENOTFOUND ${URL_API_TELEGRAM}/bot${TOKEN}`), { code: 'ENOTFOUND' })
    const r = await telegram(async () => {
      throw new TypeError(`fetch failed for ${URL_API_TELEGRAM}/bot${TOKEN}/sendMessage`, { cause: causa })
    }).enviar(MENSAGEM)
    expect(r).toEqual({ ok: false, erro: 'Não foi possível falar com o Telegram (falha de rede).', modo: 'real' })
    semToken(r)
    expect(registro).toHaveBeenCalledTimes(1)
    expect(String(registro.mock.calls[0])).toContain('ENOTFOUND')
    semToken(registro.mock.calls)
    registro.mockRestore()
  })

  it('timeout: aborta o pedido e avisa', async () => {
    const nuncaResponde: typeof fetch = (_url, init) =>
      new Promise((_resolve, rejeitar) => {
        init?.signal?.addEventListener('abort', () => rejeitar(new DOMException('abortado', 'AbortError')))
      })
    const r = await telegram(nuncaResponde, 20).enviar(MENSAGEM)
    expect(r).toMatchObject({ ok: false, modo: 'real' })
    expect(r.erro).toContain('não respondeu')
  })

  it('corpo que não é JSON: o status continua valendo', async () => {
    const html = (status: number) => async () => new Response('<html>erro</html>', { status })
    expect(await telegram(html(502)).enviar(MENSAGEM)).toEqual({ ok: false, erro: 'O Telegram recusou o envio (HTTP 502).', modo: 'real' })
    expect(await telegram(html(401)).enviar(MENSAGEM)).toMatchObject({ definitivo: true, erro: expect.stringContaining('TELEGRAM_BOT_TOKEN') })
    expect(await telegram(html(429)).enviar(MENSAGEM)).toMatchObject({ ok: false, erro: expect.stringContaining('HTTP 429') })
    expect(await telegram(html(200)).enviar(MENSAGEM)).toMatchObject({ ok: false, erro: 'O Telegram devolveu uma resposta fora do formato esperado.' })
  })
})

describe('escolha do adaptador', () => {
  const real = { CANAIS_MODO: 'real' as const, TELEGRAM_BOT_TOKEN: TOKEN }
  const simulado = { CANAIS_MODO: 'simulado' as const, TELEGRAM_BOT_TOKEN: undefined }

  it('sem chave, tudo simulado', () => {
    for (const tipo of ['telegram', 'whatsapp', 'instagram', 'facebook'] as const) {
      expect(escolherAdaptador(tipo, simulado).modo).toBe('simulado')
    }
    expect(tiposSimulados(simulado)).toEqual(['telegram', 'whatsapp', 'instagram', 'facebook'])
  })

  it('token presente mas CANAIS_MODO=simulado: continua simulado', () => {
    expect(modoDoCanal('telegram', { CANAIS_MODO: 'simulado', TELEGRAM_BOT_TOKEN: TOKEN })).toBe('simulado')
  })

  it('modo real: só o Telegram é real; WhatsApp, Instagram e Facebook seguem simulados', () => {
    expect(escolherAdaptador('telegram', real).modo).toBe('real')
    expect(escolherAdaptador('whatsapp', real).modo).toBe('simulado')
    expect(escolherAdaptador('instagram', real).modo).toBe('simulado')
    expect(escolherAdaptador('facebook', real).modo).toBe('simulado')
    expect(tiposSimulados(real)).toEqual(['whatsapp', 'instagram', 'facebook'])
  })
})
