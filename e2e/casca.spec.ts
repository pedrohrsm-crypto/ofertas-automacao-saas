import { expect, test, type Page } from '@playwright/test'

const ITENS = ['Painel', 'Ofertas', 'Canais', 'Agendamentos', 'Histórico'] as const

/** Cor computada de um token (ex.: `--cor-foco`) em `rgb(r, g, b)`, resolvendo o `var()` no tema atual. */
async function corDoToken(page: Page, token: string): Promise<string> {
  return page.evaluate((nome) => {
    const sonda = document.createElement('span')
    sonda.style.color = `var(${nome})`
    document.body.appendChild(sonda)
    const cor = getComputedStyle(sonda).color
    sonda.remove()
    return cor
  }, token)
}

/** Navega com Tab até o elemento ficar focado (foco por teclado, que é o que mostra o anel). */
async function focarPorTeclado(page: Page, alvo: ReturnType<Page['locator']>) {
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab')
    if (await alvo.evaluate((el) => el === document.activeElement)) return
  }
  throw new Error('O elemento não recebeu o foco por teclado em 12 tabs.')
}

async function anelDeFoco(alvo: ReturnType<Page['locator']>) {
  return alvo.evaluate((el) => {
    const estilo = getComputedStyle(el)
    return { estilo: estilo.outlineStyle, largura: parseFloat(estilo.outlineWidth), cor: estilo.outlineColor }
  })
}

test.describe('tema', () => {
  test('sem escolha salva o tema é o escuro', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
    await expect(page.getByRole('button', { name: 'Tema claro' })).toHaveAttribute('aria-pressed', 'false')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(await corDoToken(page, '--cor-fundo'))
    expect(await corDoToken(page, '--cor-fundo')).toBe('rgb(43, 15, 23)')
  })

  test('o alternador troca o tema e a escolha sobrevive ao recarregar', async ({ page }) => {
    await page.goto('/')
    const alternador = page.getByRole('button', { name: 'Tema claro' })
    await alternador.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro')
    await expect(alternador).toHaveAttribute('aria-pressed', 'true')
    expect(await corDoToken(page, '--cor-fundo')).toBe('rgb(255, 240, 232)')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro')
    await expect(page.getByRole('button', { name: 'Tema claro' })).toHaveAttribute('aria-pressed', 'true')

    await page.goto('/canais')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro')

    await page.getByRole('button', { name: 'Tema claro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
  })

  test('um valor salvo desconhecido cai no escuro', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('tema', 'roxo'))
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
  })
})

test.describe('tema sem JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('sem JS vale o escuro', async ({ page }) => {
    await page.goto('/')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(43, 15, 23)')
  })
})

test.describe('foco visível', () => {
  test('o primeiro link do menu e o alternador mostram o anel de foco (≥ 2 px, na cor do token)', async ({ page }) => {
    await page.goto('/')
    const esperada = await corDoToken(page, '--cor-foco')

    const primeiroLink = page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link').first()
    await focarPorTeclado(page, primeiroLink)
    expect(await anelDeFoco(primeiroLink)).toEqual({ estilo: 'solid', largura: 2, cor: esperada })

    const alternador = page.getByRole('button', { name: 'Tema claro' })
    await alternador.focus()
    await page.keyboard.press('Shift+Tab')
    await focarPorTeclado(page, alternador)
    expect(await anelDeFoco(alternador)).toEqual({ estilo: 'solid', largura: 2, cor: esperada })
  })

  test('no tema claro o anel de foco usa a cor da marca (e não o amarelo, que some no fundo claro)', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('tema', 'claro'))
    await page.goto('/')
    const esperada = await corDoToken(page, '--cor-foco')
    expect(esperada).toBe('rgb(180, 35, 47)')
    const primeiroLink = page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link').first()
    await focarPorTeclado(page, primeiroLink)
    expect((await anelDeFoco(primeiroLink)).cor).toBe(esperada)
  })
})

test.describe('casca e navegação', () => {
  test('os 5 itens do menu ficam visíveis (inferior em 360 px, lateral em 1280 px), com alvo de 44 px e aria-current certo', async ({ page }) => {
    await page.goto('/ofertas')
    const largura = page.viewportSize()!.width
    const altura = page.viewportSize()!.height
    const menu = page.getByRole('navigation', { name: 'Navegação principal' })
    await expect(menu.getByRole('link')).toHaveCount(5)

    for (const rotulo of ITENS) {
      const link = menu.getByRole('link', { name: rotulo, exact: true })
      await expect(link).toBeVisible()
      if (rotulo === 'Ofertas') await expect(link).toHaveAttribute('aria-current', 'page')
      else await expect(link).not.toHaveAttribute('aria-current')
      const caixa = (await link.boundingBox())!
      expect(caixa.height, `altura do alvo de ${rotulo}`).toBeGreaterThanOrEqual(44)
      expect(caixa.width, `largura do alvo de ${rotulo}`).toBeGreaterThanOrEqual(44)
      expect(caixa.x, `${rotulo} dentro da janela (esquerda)`).toBeGreaterThanOrEqual(0)
      expect(caixa.x + caixa.width, `${rotulo} dentro da janela (direita)`).toBeLessThanOrEqual(largura)
    }

    const caixaMenu = (await menu.boundingBox())!
    if (largura < 1024) {
      // Celular: menu inferior, encostado no pé da janela, de ponta a ponta.
      expect(caixaMenu.y + caixaMenu.height).toBeCloseTo(altura, 0)
      expect(caixaMenu.width).toBeCloseTo(largura, 0)
    } else {
      // Desktop: barra lateral à esquerda, abaixo do cabeçalho.
      expect(caixaMenu.x).toBe(0)
      expect(caixaMenu.width).toBeLessThan(320)
    }
  })

  test('o menu inferior não cobre o fim do conteúdo (a página rola até o último elemento)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'celular-360', 'o menu inferior só existe no celular; no desktop o menu é lateral')
    await page.goto('/historico')
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const ultimo = (await page.locator('main > *:last-child').boundingBox())!
    const menu = (await page.getByRole('navigation', { name: 'Navegação principal' }).boundingBox())!
    expect(ultimo.y + ultimo.height).toBeLessThanOrEqual(menu.y)
  })

  test('o cabeçalho mostra o logotipo, o medidor "hoje: n de N" em mono, o selo de demonstração e o alternador', async ({ page }) => {
    await page.goto('/')
    const cabecalho = page.getByRole('banner')
    await expect(cabecalho.getByRole('link', { name: 'Ofertas Automação' })).toBeVisible()
    await expect(cabecalho.getByText(/^hoje: \d+ de \d+$/)).toBeVisible()
    await expect(cabecalho.getByText('Modo demonstração: IA e canais simulados')).toBeVisible()
    await expect(cabecalho.getByRole('button', { name: 'Tema claro' })).toBeVisible()
    const familia = await cabecalho.getByText(/^hoje: \d+ de \d+$/).evaluate((el) => getComputedStyle(el).fontFamily)
    expect(familia).toMatch(/mono/i)
  })

  test.describe('cabeçalho no celular de 390 × 844 (#41)', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('ocupa no máximo 12% da altura da janela, com selo e medidor visíveis e alvos de 44 px', async ({ page }) => {
      await page.goto('/')
      const cabecalho = page.getByRole('banner')
      const selo = cabecalho.getByText('Modo demonstração: IA e canais simulados')
      const medidor = cabecalho.getByText(/^hoje: \d+ de \d+$/)
      await expect(selo).toBeVisible()
      await expect(medidor).toBeVisible()
      expect((await medidor.evaluate((el) => getComputedStyle(el).fontFamily))).toMatch(/mono/i)
      const caixa = (await cabecalho.boundingBox())!
      expect(caixa.height, 'altura do cabeçalho').toBeLessThanOrEqual(0.12 * 844)
      for (const alvo of [cabecalho.getByRole('link', { name: 'Ofertas Automação' }), cabecalho.getByRole('button', { name: 'Tema claro' })]) {
        expect((await alvo.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      }
      for (const texto of [selo, medidor, cabecalho.getByRole('button', { name: 'Tema claro' })]) {
        expect(await texto.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14)
      }
    })
  })

  for (const [largura, altura] of [[360, 740], [390, 844]] as const) {
    test.describe(`alvos de toque do cabeçalho no celular de ${largura} × ${altura} (#41)`, () => {
      test.use({ viewport: { width: largura, height: altura } })

      test('marca e alternador têm a caixa inteira na janela e nenhum vizinho cobre o centro nem as bordas', async ({ page }) => {
        await page.goto('/')
        const cabecalho = page.getByRole('banner')
        for (const [nome, alvo] of [
          ['marca', cabecalho.getByRole('link', { name: 'Ofertas Automação' })],
          ['alternador', cabecalho.getByRole('button', { name: 'Tema claro' })],
        ] as const) {
          await expect(alvo).toBeVisible()
          const caixa = (await alvo.boundingBox())!
          expect(caixa.y, `${nome}: topo da caixa dentro da janela`).toBeGreaterThanOrEqual(0)
          expect(caixa.x, `${nome}: esquerda da caixa dentro da janela`).toBeGreaterThanOrEqual(0)
          expect(caixa.x + caixa.width, `${nome}: direita da caixa dentro da janela`).toBeLessThanOrEqual(largura)
          expect(caixa.height, `${nome}: altura do alvo`).toBeGreaterThanOrEqual(44)
          // Centro e o meio de cada borda, 2 px para dentro (os cantos de um botão arredondado não contam).
          const pontos = [
            ['centro', caixa.x + caixa.width / 2, caixa.y + caixa.height / 2],
            ['borda de cima', caixa.x + caixa.width / 2, caixa.y + 2],
            ['borda de baixo', caixa.x + caixa.width / 2, caixa.y + caixa.height - 2],
            ['borda da esquerda', caixa.x + 2, caixa.y + caixa.height / 2],
            ['borda da direita', caixa.x + caixa.width - 2, caixa.y + caixa.height / 2],
          ] as const
          for (const [ponto, x, y] of pontos) {
            const quem = await alvo.evaluate(
              (el, [px, py]: [number, number]) => {
                const achado = document.elementFromPoint(px, py)
                return achado !== null && (achado === el || el.contains(achado)) ? 'o próprio alvo' : `${achado?.tagName}.${achado?.className}`
              },
              [x, y] as [number, number],
            )
            expect(quem, `${nome}: o que está em ${ponto} (${x.toFixed(0)}, ${y.toFixed(0)})`).toBe('o próprio alvo')
          }
        }
      })

      test('o anel de foco da marca e do alternador cabe na janela e não cobre o texto vizinho', async ({ page }) => {
        await page.goto('/')
        const cabecalho = page.getByRole('banner')
        const texto = [cabecalho.getByText(/^hoje: \d+ de \d+$/), cabecalho.getByText('Modo demonstração: IA e canais simulados')]
        for (const alvo of [cabecalho.getByRole('link', { name: 'Ofertas Automação' }), cabecalho.getByRole('button', { name: 'Tema claro' })]) {
          await alvo.focus()
          const anel = await alvo.evaluate((el) => {
            const estilo = getComputedStyle(el)
            const caixa = el.getBoundingClientRect()
            const fora = parseFloat(estilo.outlineWidth) + parseFloat(estilo.outlineOffset)
            return { topo: caixa.top - fora, esquerda: caixa.left - fora, direita: caixa.right + fora, base: caixa.bottom + fora }
          })
          expect(anel.topo, 'anel: topo na janela').toBeGreaterThanOrEqual(0)
          expect(anel.esquerda, 'anel: esquerda na janela').toBeGreaterThanOrEqual(0)
          expect(anel.direita, 'anel: direita na janela').toBeLessThanOrEqual(largura)
          for (const vizinho of texto) {
            const t = (await vizinho.boundingBox())!
            const cruza = anel.esquerda < t.x + t.width && anel.direita > t.x && anel.topo < t.y + t.height && anel.base > t.y
            expect(cruza, 'o anel não pode riscar o texto do medidor nem do selo').toBe(false)
          }
        }
      })
    })
  }

  test('o título da tela usa a fonte de títulos e o corpo usa a de interface (fontes do próprio site)', async ({ page }) => {
    const pedidosExternos: string[] = []
    page.on('request', (pedido) => {
      const host = new URL(pedido.url()).hostname
      if (host !== 'localhost' && host !== '127.0.0.1') pedidosExternos.push(pedido.url())
    })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const [titulo, corpo] = await Promise.all([
      page.getByRole('heading', { level: 1 }).evaluate((el) => getComputedStyle(el).fontFamily),
      page.locator('body').evaluate((el) => getComputedStyle(el).fontFamily),
    ])
    expect(titulo).toMatch(/Space Grotesk/i)
    expect(corpo).toMatch(/Inter/i)
    expect(pedidosExternos, 'nenhum pedido a domínio externo (fontes incluídas)').toEqual([])
  })

  test('ao trocar de tela o servidor é consultado de novo, para o medidor do cabeçalho não ficar velho', async ({ page }) => {
    const pedidos: string[] = []
    page.on('request', (pedido) => {
      const cabecalhos = pedido.headers()
      const ehRsc = cabecalhos['rsc'] === '1' && cabecalhos['next-router-prefetch'] === undefined
      if (ehRsc && new URL(pedido.url()).pathname === '/canais') pedidos.push(pedido.url())
    })
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Canais', exact: true }).click()
    await expect(page).toHaveURL('/canais')
    // Um pedido para trocar de tela e outro (`router.refresh`) para renderizar o layout, onde mora o medidor.
    await expect.poll(() => pedidos.length).toBeGreaterThanOrEqual(2)
    await expect(page.getByRole('banner').getByText(/^hoje: \d+ de \d+$/)).toBeVisible()
  })

  for (const tema of ['escuro', 'claro'] as const) {
    test(`sem rolagem horizontal em todas as telas, tema ${tema}`, async ({ page }) => {
      await page.addInitScript((t) => window.localStorage.setItem('tema', t), tema)
      for (const caminho of ['/', '/ofertas', '/ofertas/nova', '/canais', '/agendamentos', '/historico']) {
        await page.goto(caminho)
        await expect(page.locator('html'), `tema aplicado em ${caminho}`).toHaveAttribute('data-theme', tema)
        const larguras = await page.evaluate(() => ({ documento: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }))
        expect(larguras.documento, `rolagem horizontal em ${caminho} (${tema})`).toBeLessThanOrEqual(larguras.janela)
      }
    })
  }
})
