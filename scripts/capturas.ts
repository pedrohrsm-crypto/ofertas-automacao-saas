/**
 * Gera os prints e o GIF do README em `docs/imagens/` a partir do app de verdade (build de produção + seed).
 *
 * Como rodar (banco novo, para a contagem e as telas saírem sempre iguais):
 *   rm -f data/*.db && npm run setup && npm run build && npm run capturas
 *
 * O script sobe o app numa porta própria, percorre o fluxo (oferta → texto → agendar em 2 canais → fila → histórico)
 * no Chromium do Playwright e monta o GIF com `ffmpeg`. Tudo roda em modo simulado, sem nenhuma chave.
 * Ele grava no banco do app (cria uma oferta e dois agendamentos): rode de novo só depois de recriar o banco.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { chromium, expect, type Browser, type Page } from '@playwright/test'

const PORTA = 3300
const URL_BASE = `http://localhost:${PORTA}`
const SAIDA = path.resolve('docs/imagens')
const QUADROS = fs.mkdtempSync(path.join(os.tmpdir(), 'capturas-quadros-'))

const TITULO = 'Smart TV 50" 4K'
const LINK = 'https://loja.example.com/smart-tv-50?afiliado=demo'

/** Quadros do GIF, em ordem: cada um fica `SEGUNDOS_POR_QUADRO` na tela. */
const SEGUNDOS_POR_QUADRO = 2.2
const quadros: string[] = []

function ffmpeg(args: string[]): void {
  try {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['ignore', 'inherit', 'inherit'] })
  } catch (erro) {
    throw new Error(`Falha ao rodar o ffmpeg (ele precisa estar instalado): ${erro instanceof Error ? erro.message : String(erro)}`)
  }
}

/** Reduz o PNG para uma paleta de 128 cores (telas de interface quase não perdem nada e o arquivo cai muito). */
function otimizarPng(arquivo: string): void {
  const temporario = `${arquivo}.otimizado.png`
  ffmpeg(['-i', arquivo, '-vf', 'split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none', '-frames:v', '1', temporario])
  fs.renameSync(temporario, arquivo)
}

/** `font-size` computado do primeiro item do menu e o do token que o desktop usa (`--texto-corpo`), lidos no mesmo instante. */
async function medirMenu(page: Page): Promise<{ atual: string | null; esperado: string; largura: number }> {
  return page.evaluate(() => {
    const sonda = document.createElement('span')
    sonda.style.fontSize = 'var(--texto-corpo)'
    document.body.appendChild(sonda)
    const esperado = getComputedStyle(sonda).fontSize
    sonda.remove()
    const item = document.querySelector('.navegacao a')
    return { atual: item === null ? null : getComputedStyle(item).fontSize, esperado, largura: window.innerWidth }
  })
}

/**
 * Print de 1280 px com o menu lateral no tamanho do desktop (16 px), nunca no do menu inferior do celular (12 px).
 * Espera o estado estável e FALHA ALTO se o `font-size` de `.navegacao a` não for o do desktop (o par claro/escuro do
 * painel já saiu com o menu em 12 px, #41: a captura sozinha não é confiável, então ela se confere).
 */
async function exigirMenuDesktop(page: Page, nome: string): Promise<void> {
  await page.evaluate(() => document.fonts.ready)
  try {
    await expect.poll(async () => {
      const m = await medirMenu(page)
      return m.atual === m.esperado
    }, { timeout: 5000, intervals: [100, 250, 500] }).toBe(true)
  } catch (erro) {
    const m = await medirMenu(page)
    throw new Error(
      `${nome}: o menu lateral não está no tamanho do desktop (font-size de .navegacao a = ${String(m.atual)}, esperado ${m.esperado}; janela de ${m.largura} px).`,
      { cause: erro },
    )
  }
}

async function print(page: Page, nome: string, opcoes: { paginaInteira?: boolean } = {}): Promise<void> {
  if ((page.viewportSize()?.width ?? 0) >= 1024) await exigirMenuDesktop(page, nome)
  const arquivo = path.join(SAIDA, nome)
  await page.screenshot({ path: arquivo, fullPage: opcoes.paginaInteira ?? true })
  otimizarPng(arquivo)
  console.log(`  ${nome} (${Math.round(fs.statSync(arquivo).size / 1024)} KB)`)
}

async function quadro(page: Page): Promise<void> {
  const arquivo = path.join(QUADROS, `q${String(quadros.length).padStart(2, '0')}.png`)
  await page.screenshot({ path: arquivo, fullPage: false })
  quadros.push(arquivo)
}

async function esperarApp(): Promise<void> {
  const limite = Date.now() + 60_000
  while (Date.now() < limite) {
    try {
      const resposta = await fetch(URL_BASE)
      if (resposta.ok) return
    } catch (erro) {
      // Esperado enquanto o servidor sobe: só tentamos de novo. Outro tipo de erro é bug e sobe.
      if (!(erro instanceof TypeError)) throw erro
    }
    await new Promise((resolver) => setTimeout(resolver, 300))
  }
  throw new Error(`O app não respondeu em ${URL_BASE} em 60 s.`)
}

function subirApp(): ChildProcess {
  if (!fs.existsSync('.next/BUILD_ID')) throw new Error('Sem build: rode `npm run build` antes de `npm run capturas`.')
  if (!fs.existsSync('data/ofertas.db')) throw new Error('Sem banco: rode `rm -f data/*.db && npm run setup` antes de `npm run capturas`.')
  const next = path.resolve('node_modules/next/dist/bin/next')
  return spawn(process.execPath, [next, 'start', '--port', String(PORTA)], {
    env: { ...process.env, AI_PROVIDER: 'simulado', CANAIS_MODO: 'simulado', DEMO_SOMENTE_TELAS: '' },
    stdio: ['ignore', 'inherit', 'inherit'],
  })
}

/** Percorre o fluxo no desktop (1280 px): prints de cada tela e quadros do GIF. */
async function fluxoDesktop(browser: Browser): Promise<void> {
  const contexto = await browser.newContext({ viewport: { width: 1280, height: 760 }, baseURL: URL_BASE, locale: 'pt-BR', reducedMotion: 'reduce' })
  const page = await contexto.newPage()

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Painel' })).toBeVisible()
  await print(page, 'painel-1280.png')
  await quadro(page)
  await printTemaClaro(page) // mesmo estado do seed, antes do fluxo: o par claro/escuro mostra a mesma tela

  await page.goto('/ofertas')
  await expect(page.getByRole('heading', { level: 1, name: 'Ofertas' })).toBeVisible()
  await print(page, 'ofertas-1280.png')
  await quadro(page)

  await page.goto('/ofertas/nova')
  await page.getByLabel('Título', { exact: true }).fill(TITULO)
  await page.getByLabel('Descrição', { exact: true }).fill('Tela de 50 polegadas, HDR e três entradas HDMI.')
  await page.getByLabel('Loja', { exact: true }).fill('Loja Exemplo')
  await page.getByLabel('Preço original (R$)').fill('2.999,90')
  await page.getByLabel('Preço da oferta (R$)').fill('2.199,90')
  await page.getByLabel('Link de afiliado').fill(LINK)
  await page.getByLabel('Cupom (opcional)').fill('TV10')
  await quadro(page)
  await page.getByRole('button', { name: 'Cadastrar oferta' }).click()
  await expect(page).toHaveURL(/\/ofertas\/\d+$/)

  await page.getByRole('button', { name: 'Gerar texto com IA' }).click()
  await expect(page.getByLabel('Texto de divulgação', { exact: true })).toHaveValue(/R\$ 2\.199,90/)
  await quadro(page)
  await page.getByRole('button', { name: 'Salvar texto' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Texto salvo' })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Pré-visualização do texto')).toContainText(LINK)
  await print(page, 'oferta-texto-ia-1280.png')

  await page.getByLabel('Canal de ofertas (demo)').check()
  await page.getByLabel('Grupo de ofertas (demo)').check()
  await page.getByRole('button', { name: 'Agendar envio' }).click()
  const aviso = page.getByRole('status').filter({ hasText: 'Envio agendado em 2 canais para o quanto antes' })
  await expect(aviso).toBeVisible()
  await aviso.scrollIntoViewIfNeeded()
  await quadro(page)

  await page.goto('/agendamentos')
  const cartoes = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: TITULO }) })
  await expect(cartoes).toHaveCount(2)
  await print(page, 'agendamentos-pendentes-1280.png')
  await quadro(page)

  // O intervalo mínimo do plano espalha os dois envios: repete a passada até saírem os dois.
  await expect(async () => {
    await page.getByRole('button', { name: 'Processar fila agora' }).click()
    await expect(page.getByRole('status')).not.toHaveText('')
    await page.reload()
    for (const cartao of await cartoes.all()) await expect(cartao.getByText('Enviado', { exact: true })).toBeVisible({ timeout: 1000 })
  }).toPass({ intervals: [2000], timeout: 90_000 })
  await print(page, 'agendamentos-1280.png')
  await quadro(page)

  await page.goto('/historico')
  await expect(page.getByRole('row').filter({ hasText: TITULO })).toHaveCount(2)
  await print(page, 'historico-1280.png')
  await quadro(page)

  await page.goto('/canais')
  await expect(page.getByRole('heading', { level: 1, name: 'Canais' })).toBeVisible()
  await print(page, 'canais-1280.png')

  await page.goto('/')
  await expect(page.getByText(/^\d+ de \d+ envios$/)).toBeVisible()
  await quadro(page)
  await contexto.close()
}

/** Telas no celular (390 px de largura, escala 2 para o texto ficar nítido). */
async function telasCelular(browser: Browser): Promise<void> {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, baseURL: URL_BASE, locale: 'pt-BR' })
  const page = await contexto.newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Painel' })).toBeVisible()
  // Viewport apenas: em página inteira o menu inferior fixo apareceria no meio da imagem.
  await print(page, 'painel-390.png', { paginaInteira: false })

  await page.goto('/ofertas')
  await page.getByRole('link', { name: TITULO }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: TITULO })).toBeVisible()
  await print(page, 'oferta-texto-ia-390.png', { paginaInteira: false })

  // O histórico é tabela com rolagem própria no celular (a página não rola); o print mostra os cartões da fila.
  await page.goto('/agendamentos')
  await expect(page.getByRole('heading', { level: 1, name: 'Agendamentos' })).toBeVisible()
  await print(page, 'agendamentos-390.png', { paginaInteira: false })
  await contexto.close()
}

/**
 * Tema claro (o padrão é o escuro, A1): troca pelo alternador do cabeçalho, como faz quem usa o app, captura e volta ao escuro.
 * Roda logo depois de `painel-1280.png`, na mesma página e no mesmo estado do banco, para os dois prints do README
 * mostrarem os mesmos números (#41).
 */
async function printTemaClaro(page: Page): Promise<void> {
  const alternador = page.getByRole('button', { name: 'Tema claro' })
  await alternador.click()
  await expect(alternador).toHaveAttribute('aria-pressed', 'true')
  await print(page, 'painel-1280-claro.png')
  await alternador.click()
  await expect(alternador).toHaveAttribute('aria-pressed', 'false')
}

function montarGif(): void {
  const lista = quadros.flatMap((q) => [`file '${q}'`, `duration ${SEGUNDOS_POR_QUADRO}`])
  // O concat do ffmpeg ignora a duração do último arquivo, a menos que ele se repita.
  lista.push(`file '${quadros.at(-1)}'`)
  const arquivoLista = path.join(QUADROS, 'lista.txt')
  fs.writeFileSync(arquivoLista, `${lista.join('\n')}\n`)
  const destino = path.join(SAIDA, 'fluxo.gif')
  ffmpeg([
    '-f', 'concat', '-safe', '0', '-i', arquivoLista,
    '-vf', 'fps=4,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle',
    '-loop', '0', destino,
  ])
  console.log(`  fluxo.gif (${(fs.statSync(destino).size / 1024 / 1024).toFixed(2)} MB, ${quadros.length} quadros)`)
}

async function principal(): Promise<void> {
  fs.mkdirSync(SAIDA, { recursive: true })
  const app = subirApp()
  let browser: Browser | undefined
  try {
    await esperarApp()
    // O campo de data nativo precisa de DUAS coisas para sair em dd/mm/aaaa (medido em 14-Dez-2026, Chromium de
    // /opt/pw-browsers, #41): o idioma do PROCESSO (LANGUAGE/LC_ALL/LANG + `--lang`) e `channel: 'chromium'` (o novo
    // headless, com a interface localizada). Só as variáveis, sem `channel`, dão dd/mm/yyyy; só o `channel`, mm/dd/yyyy.
    browser = await chromium.launch({
      channel: 'chromium',
      args: ['--lang=pt-BR'],
      env: { ...process.env, LANGUAGE: 'pt_BR:pt', LC_ALL: 'pt_BR.UTF-8', LANG: 'pt_BR.UTF-8' },
    })
    console.log('Capturas em docs/imagens/:')
    await fluxoDesktop(browser)
    await telasCelular(browser)
    montarGif()
  } finally {
    await browser?.close()
    app.kill('SIGTERM')
    fs.rmSync(QUADROS, { recursive: true, force: true })
  }
}

principal().catch((erro: unknown) => {
  console.error(erro)
  process.exit(1)
})
