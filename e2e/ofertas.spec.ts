import { expect, test, type Page } from '@playwright/test'

async function semRolagemHorizontal(page: Page) {
  const larguras = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    janela: document.documentElement.clientWidth,
  }))
  expect(larguras.documento, `rolagem horizontal em ${page.url()}`).toBeLessThanOrEqual(larguras.janela)
}

// Os dois projetos (360 px e 1280 px) rodam em paralelo no mesmo banco: o título é único por execução.
const tituloUnico = (nome: string) => `Oferta e2e ${nome} ${Date.now()}`

test('cria oferta, gera o texto (simulado), edita, salva, vê na lista e exclui', async ({ page }, testInfo) => {
  const titulo = tituloUnico(testInfo.project.name)
  const link = `https://loja.example.com/e2e/${Date.now()}?afiliado=demo`

  // Criar
  await page.goto('/ofertas')
  await page.getByRole('link', { name: 'Nova oferta' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Nova oferta' })).toBeVisible()
  await page.getByLabel('Título', { exact: true }).fill(titulo)
  await page.getByLabel('Descrição', { exact: true }).fill('Bluetooth e estojo de carga.')
  await page.getByLabel('Loja', { exact: true }).fill('Loja Exemplo')
  await page.getByLabel('Preço original (R$)').fill('299,90')
  await page.getByLabel('Preço da oferta (R$)').fill('199,90')
  await page.getByLabel('Link de afiliado').fill(link)
  await page.getByLabel('Cupom (opcional)').fill('DEMO10')
  await semRolagemHorizontal(page)
  await page.getByRole('button', { name: 'Cadastrar oferta' }).click()

  // Detalhe da oferta recém-criada
  await expect(page).toHaveURL(/\/ofertas\/\d+$/)
  await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible()
  const campoTexto = page.getByLabel('Texto de divulgação', { exact: true })
  await expect(campoTexto).toHaveValue('')
  await semRolagemHorizontal(page)

  // Gerar com IA (provedor simulado, sem rede)
  await page.getByRole('button', { name: 'Gerar texto com IA' }).click()
  await expect(campoTexto).toHaveValue(/R\$ 199,90/)
  await expect(campoTexto).toHaveValue(new RegExp(link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  await expect(campoTexto).toHaveValue(/33% de desconto/)
  await expect(campoTexto).toHaveValue(/DEMO10/)

  // Editar e salvar
  const gerado = await campoTexto.inputValue()
  await campoTexto.fill(`${gerado}\nEdição feita no teste e2e.`)
  await page.getByRole('button', { name: 'Salvar texto' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Texto salvo.' })).toBeVisible()

  // Persistiu: recarregar mostra o texto editado, e a lista mostra a oferta com texto pronto
  await page.reload()
  await expect(page.getByLabel('Texto de divulgação', { exact: true })).toHaveValue(/Edição feita no teste e2e\./)

  // Texto sem o link: o servidor mantém o link de afiliado e o campo passa a mostrar o texto como foi gravado
  const campoRecarregado = page.getByLabel('Texto de divulgação', { exact: true })
  await campoRecarregado.fill('Texto curto, sem link.')
  await page.getByRole('button', { name: 'Salvar texto' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'link de afiliado da oferta foi mantido' })).toBeVisible()
  await expect(campoRecarregado).toHaveValue(new RegExp(link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))

  await page.goto('/ofertas')
  const item = page.getByRole('listitem').filter({ hasText: titulo })
  await expect(item).toBeVisible()
  await expect(item).toContainText('Texto pronto')
  await expect(item).toContainText('R$ 199,90')
  await expect(item).toContainText('33% de desconto')
  await semRolagemHorizontal(page)

  // Excluir
  await item.getByRole('link', { name: titulo }).click()
  await page.getByText('Excluir oferta', { exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(page).toHaveURL(/\/ofertas$/)
  await expect(page.getByRole('listitem').filter({ hasText: titulo })).toHaveCount(0)
})

test('edita os dados da oferta e mostra o erro de cada campo inválido', async ({ page }, testInfo) => {
  const titulo = tituloUnico(testInfo.project.name)
  await page.goto('/ofertas/nova')
  await page.getByRole('button', { name: 'Cadastrar oferta' }).click()
  await expect(page.locator('main').getByRole('alert')).toContainText('Corrija os campos indicados.')
  await expect(page.getByText('Informe o título.')).toBeVisible()
  await expect(page.getByText('Informe o preço original em reais, por exemplo 199,90.')).toBeVisible()
  await expect(page.getByText('Informe o link de afiliado completo, começando com http:// ou https://.')).toBeVisible()
  await expect(page.getByLabel('Título', { exact: true })).toHaveAttribute('aria-invalid', 'true')

  await page.getByLabel('Título', { exact: true }).fill(titulo)
  await page.getByLabel('Descrição', { exact: true }).fill('Descrição de teste.')
  await page.getByLabel('Loja', { exact: true }).fill('Loja Exemplo')
  await page.getByLabel('Preço original (R$)').fill('100,00')
  await page.getByLabel('Preço da oferta (R$)').fill('150,00')
  await page.getByLabel('Link de afiliado').fill('https://loja.example.com/e2e/erro')
  await page.getByRole('button', { name: 'Cadastrar oferta' }).click()
  await expect(page.getByText('O preço da oferta não pode ser maior que o preço original.')).toBeVisible()
  // O que a pessoa digitou não se perde quando há erro.
  await expect(page.getByLabel('Título', { exact: true })).toHaveValue(titulo)

  await page.getByLabel('Preço da oferta (R$)').fill('80,00')
  await page.getByRole('button', { name: 'Cadastrar oferta' }).click()
  await expect(page).toHaveURL(/\/ofertas\/\d+$/)

  await page.getByLabel('Loja', { exact: true }).fill('Outra Loja')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Oferta atualizada.' })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Loja', { exact: true })).toHaveValue('Outra Loja')
  await expect(page.getByLabel('Preço da oferta (R$)')).toHaveValue('80,00')

  await page.getByText('Excluir oferta', { exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(page).toHaveURL(/\/ofertas$/)
})

test('oferta com agendamento (seed) não pode ser excluída e a mensagem aparece na tela', async ({ page }) => {
  await page.goto('/ofertas')
  await page.getByRole('link', { name: 'Fone de ouvido sem fio' }).click()
  await page.getByText('Excluir oferta', { exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(page.locator('main').getByRole('alert')).toContainText('já tem agendamentos ou histórico')
})

test('oferta inexistente ou id inválido mostra "não encontrada"', async ({ page }) => {
  for (const caminho of ['/ofertas/999999', '/ofertas/abc']) {
    const resposta = await page.goto(caminho)
    expect(resposta?.status()).toBe(404)
  }
})
