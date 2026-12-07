import { expect, test, type Page } from '@playwright/test'

async function semRolagemHorizontal(page: Page) {
  const larguras = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    janela: document.documentElement.clientWidth,
  }))
  expect(larguras.documento, `rolagem horizontal em ${page.url()}`).toBeLessThanOrEqual(larguras.janela)
}

test('cadastra canal, aparece mascarado na lista, desativa, reativa e exclui', async ({ page }, testInfo) => {
  // Os dois projetos (360 px e 1280 px) rodam em paralelo no mesmo banco: nome e destino únicos por execução.
  const sufixo = `${testInfo.project.name.replace(/\W/g, '')}${Date.now()}`
  const nome = `Canal e2e ${sufixo}`
  const destino = `@e2e_${sufixo}`

  await page.goto('/canais')
  await expect(page.getByRole('heading', { level: 1, name: 'Canais' })).toBeVisible()
  await expect(page.getByText('Todos os canais estão em modo simulado')).toBeVisible()
  await semRolagemHorizontal(page)

  // Erros de validação por campo
  await page.getByRole('button', { name: 'Cadastrar canal' }).click()
  await expect(page.locator('main').getByRole('alert')).toContainText('Corrija os campos indicados.')
  await expect(page.getByText('Informe o nome do canal.')).toBeVisible()

  // Aviso do WhatsApp ao escolher o tipo
  await page.getByLabel('Tipo').selectOption('whatsapp')
  await expect(page.getByRole('main').getByText('arrisca o banimento do número').first()).toBeVisible()
  await page.getByLabel('Tipo').selectOption('telegram')

  await page.getByLabel('Nome').fill(nome)
  await page.getByLabel('Destino').fill(destino)
  await page.getByRole('button', { name: 'Cadastrar canal' }).click()
  await expect(page.getByRole('status').filter({ hasText: `Canal "${nome}" cadastrado.` })).toBeVisible()

  const item = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: nome }) })
  await expect(item).toBeVisible()
  await expect(item).toContainText(`Destino: ${destino.slice(0, 4)}***${destino.slice(-3)}`)
  await expect(item).not.toContainText(destino)
  await expect(item).toContainText('Telegram')
  await expect(item).toContainText('Simulado')
  await expect(item).toContainText('Ativo')
  await semRolagemHorizontal(page)

  // Desativar persiste
  await item.getByRole('button', { name: `Desativar ${nome}` }).click()
  await expect(item).toContainText('Desativado')
  await page.reload()
  await expect(item).toContainText('Desativado')
  await expect(item.getByRole('button', { name: `Ativar ${nome}` })).toBeVisible()

  // Reativar e excluir (canal novo, sem histórico)
  await item.getByRole('button', { name: `Ativar ${nome}` }).click()
  await expect(item).toContainText('Ativo')
  await item.getByText('Excluir', { exact: true }).click()
  await item.getByRole('button', { name: `Confirmar exclusão de ${nome}` }).click()
  await expect(page.getByRole('heading', { name: nome })).toHaveCount(0)
})

test('canal do seed com histórico não pode ser excluído e a mensagem aparece', async ({ page }) => {
  await page.goto('/canais')
  const item = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Canal de ofertas (demo)' }) })
  await expect(item).toContainText('@can***emo')
  await item.getByText('Excluir', { exact: true }).click()
  await item.getByRole('button', { name: /Confirmar exclusão/ }).click()
  await expect(item.getByRole('alert')).toContainText('não pode ser excluído')
})

test('POST /api/fila/processar recusa pedido de fora do app', async ({ request, baseURL }) => {
  const semOrigem = await request.post('/api/fila/processar')
  expect(semOrigem.status()).toBe(403)
  const deFora = await request.post('/api/fila/processar', { headers: { Origin: 'https://outro.exemplo.com' } })
  expect(deFora.status()).toBe(403)
  const doApp = await request.post('/api/fila/processar', { headers: { Origin: baseURL! } })
  expect(doApp.status()).toBe(200)
  expect(await doApp.json()).toMatchObject({ vencidos: expect.any(Number), enviados: expect.any(Number) })
})
