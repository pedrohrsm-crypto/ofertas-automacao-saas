import { expect, test, type Page } from '@playwright/test'

const TELAS = [
  { rotulo: 'Painel', caminho: '/', titulo: 'Painel' },
  { rotulo: 'Ofertas', caminho: '/ofertas', titulo: 'Ofertas' },
  { rotulo: 'Canais', caminho: '/canais', titulo: 'Canais' },
  { rotulo: 'Agendamentos', caminho: '/agendamentos', titulo: 'Agendamentos' },
  { rotulo: 'Histórico', caminho: '/historico', titulo: 'Histórico' },
] as const

async function semRolagemHorizontal(page: Page) {
  const larguras = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    janela: document.documentElement.clientWidth,
  }))
  expect(larguras.documento, `rolagem horizontal em ${page.url()}`).toBeLessThanOrEqual(larguras.janela)
}

test('abre o painel com o nome do produto e o selo de demonstração', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Ofertas Automação' })).toBeVisible()
  await expect(page.getByText('Modo demonstração: IA e canais simulados')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Painel' })).toBeVisible()
})

test('navega pelas 5 telas pelo menu, sem rolagem horizontal', async ({ page }) => {
  await page.goto('/')
  const menu = page.getByRole('navigation', { name: 'Navegação principal' })
  for (const tela of TELAS) {
    await menu.getByRole('link', { name: tela.rotulo, exact: true }).click()
    await expect(page).toHaveURL(tela.caminho)
    await expect(page.getByRole('heading', { level: 1, name: tela.titulo })).toBeVisible()
    await expect(menu.getByRole('link', { name: tela.rotulo, exact: true })).toHaveAttribute('aria-current', 'page')
    // Nenhuma tela ficou "em construção": o seed enche todas.
    await expect(page.getByText('em construção')).toHaveCount(0)
    await semRolagemHorizontal(page)
  }
})
