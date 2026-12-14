import { expect, test, type Page } from '@playwright/test'

async function semRolagemHorizontal(page: Page) {
  const larguras = await page.evaluate(() => ({
    documento: document.documentElement.scrollWidth,
    janela: document.documentElement.clientWidth,
  }))
  expect(larguras.documento, `rolagem horizontal em ${page.url()}`).toBeLessThanOrEqual(larguras.janela)
}

async function enviadosHoje(page: Page): Promise<number> {
  await page.goto('/')
  await expect(page.getByRole('progressbar', { name: /Envios de hoje/ })).toBeVisible()
  const texto = await page.getByText(/^\d+ de \d+ envios$/).innerText()
  return Number(/^(\d+) de/.exec(texto)![1])
}

/**
 * O fluxo ponta a ponta mexe na fila do assinante (único) e depende do intervalo entre envios do plano:
 * roda só em um dos dois projetos, para um não atrasar nem contar o envio do outro.
 */
test('fluxo completo: oferta, texto, agendar em 2 canais, processar a fila, histórico, uso do dia e cancelamento', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1280', 'o fluxo roda uma vez só (a fila é única); o 360 px é coberto por "telas do painel em 360 px"')
  test.setTimeout(120_000)
  const titulo = `Oferta e2e painel ${Date.now()}`
  const link = `https://loja.example.com/e2e/painel/${Date.now()}?afiliado=demo`

  const usoAntes = await enviadosHoje(page)

  // 1. Criar a oferta, gerar o texto (simulado) e salvar
  await page.goto('/ofertas/nova')
  await page.getByLabel('Título', { exact: true }).fill(titulo)
  await page.getByLabel('Descrição', { exact: true }).fill('Fluxo ponta a ponta do painel.')
  await page.getByLabel('Loja', { exact: true }).fill('Loja Exemplo')
  await page.getByLabel('Preço original (R$)').fill('299,90')
  await page.getByLabel('Preço da oferta (R$)').fill('199,90')
  await page.getByLabel('Link de afiliado').fill(link)
  await page.getByRole('button', { name: 'Cadastrar oferta' }).click()
  await expect(page).toHaveURL(/\/ofertas\/\d+$/)

  // Sem texto salvo não há o que agendar
  await expect(page.getByRole('heading', { level: 2, name: 'Agendar envio' })).toBeVisible()
  await expect(page.getByText('Gere e salve o texto da oferta antes de agendar o envio.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Agendar envio' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Gerar texto com IA' }).click()
  await expect(page.getByLabel('Texto de divulgação', { exact: true })).toHaveValue(/R\$ 199,90/)
  await page.getByRole('button', { name: 'Salvar texto' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Texto salvo' })).toBeVisible()
  await page.reload()

  // 2. Agendar em 2 canais, o quanto antes
  const previa = page.getByLabel('Pré-visualização do texto')
  await expect(previa).toContainText('R$ 199,90')
  await expect(previa).toContainText(link)
  await semRolagemHorizontal(page)
  await page.getByRole('button', { name: 'Agendar envio' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Escolha ao menos um canal.' })).toBeVisible()
  await page.getByLabel('Canal de ofertas (demo)').check()
  await page.getByLabel('Grupo de ofertas (demo)').check()
  await page.getByRole('button', { name: 'Agendar envio' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Envio agendado em 2 canais para o quanto antes' })).toBeVisible()

  // 3. Os dois aparecem pendentes na fila
  await page.goto('/agendamentos')
  const cartoes = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: titulo }) })
  await expect(cartoes).toHaveCount(2)
  for (const cartao of await cartoes.all()) await expect(cartao).toContainText('Pendente')

  // 4. Processar a fila: o intervalo mínimo do plano espalha os dois envios; repete até saírem os dois.
  // (Sem exigir o texto da primeira passada: o teste de `/api/fila/processar` do canais.spec, em outro projeto, pode ter processado antes.)
  const processar = page.getByRole('button', { name: 'Processar fila agora' })
  await expect(async () => {
    await processar.click()
    // O status descreve a passada (ex.: "2 envios concluídos.", "1 adiado pelo intervalo mínimo do plano." ou "Nenhum agendamento vencido na fila.").
    await expect(page.getByRole('status')).toHaveText(/^(Nenhum agendamento vencido na fila\.|\d+ (envios? concluídos?|envios? interrompidos?|adiados?|falhou|falharam|já))/)
    await page.reload()
    for (const cartao of await cartoes.all()) await expect(cartao.getByText('Enviado', { exact: true })).toBeVisible({ timeout: 1000 })
  }).toPass({ intervals: [2000], timeout: 60_000 })

  // 5. O histórico mostra os 2 envios simulados, com o destino mascarado
  await page.goto('/historico')
  const linhas = page.getByRole('row').filter({ hasText: titulo })
  await expect(linhas).toHaveCount(2)
  for (const linha of await linhas.all()) {
    await expect(linha).toContainText('Enviado')
    await expect(linha).toContainText('Simulado')
  }
  await expect(page.getByText('@can***emo')).not.toHaveCount(0)
  await expect(page.getByText('+55 11 9****-0000')).not.toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('@canal_demo')
  await expect(page.locator('main')).not.toContainText('+55 11 90000-0000')

  // 6. O painel contou os 2 envios e lista o último
  expect(await enviadosHoje(page)).toBe(usoAntes + 2)
  await expect(page.getByRole('list', { name: 'Últimos envios' }).getByRole('listitem').filter({ hasText: titulo })).toHaveCount(2)

  // 7. Agendar de novo, com data e hora, e cancelar o pendente
  const futuro = new Date(Date.now() + 2 * 24 * 3600 * 1000)
  const brasilia = new Date(futuro.getTime() - 3 * 3600 * 1000).toISOString() // relógio de parede em UTC-3
  const campoData = brasilia.slice(0, 16)
  const esperado = `${brasilia.slice(8, 10)}/${brasilia.slice(5, 7)}/${brasilia.slice(0, 4)} ${brasilia.slice(11, 16)}`
  await page.goto('/ofertas')
  await page.getByRole('link', { name: titulo }).click()
  await page.getByLabel('Canal de ofertas (demo)').check()
  await page.getByLabel('Escolher data e hora (horário de Brasília)').check()
  await page.getByLabel('Data e hora do envio').fill(campoData)
  await page.getByRole('button', { name: 'Agendar envio' }).click()
  await expect(page.getByRole('status').filter({ hasText: `Envio agendado em 1 canal para ${esperado} (horário de Brasília).` })).toBeVisible()

  await page.goto('/agendamentos')
  const pendente = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: titulo }), hasText: 'Pendente' })
  await expect(pendente).toHaveCount(1)
  await expect(pendente).toContainText(esperado)
  await pendente.getByText('Cancelar agendamento', { exact: true }).click()
  await pendente.getByRole('button', { name: `Confirmar o cancelamento de ${titulo}` }).click()
  await expect(page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: titulo }), hasText: 'Cancelado' })).toHaveCount(1)
  await expect(page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: titulo }), hasText: 'Pendente' })).toHaveCount(0)

  // Cancelar não gera tentativa de envio nem muda o uso do dia
  await page.goto('/historico')
  await expect(page.getByRole('row').filter({ hasText: titulo })).toHaveCount(2)
  expect(await enviadosHoje(page)).toBe(usoAntes + 2)
})

test('filtros de agendamentos e histórico, com valor inválido na URL e página além do fim', async ({ page }) => {
  // Histórico: filtrar por resultado e canal (dados do seed)
  await page.goto('/historico')
  await page.getByLabel('Resultado').selectOption('erro')
  await page.getByRole('button', { name: 'Filtrar' }).click()
  await expect(page).toHaveURL(/status=erro/)
  const linhas = page.getByRole('row').filter({ has: page.locator('td') })
  await expect(linhas.first()).toContainText('Erro')
  for (const linha of await linhas.all()) await expect(linha).toContainText('Erro')
  await page.getByLabel('Canal').selectOption({ label: 'Página de ofertas (demo) (Facebook)' })
  await page.getByRole('button', { name: 'Filtrar' }).click()
  await expect(page).toHaveURL(/canal=\d+/)
  await expect(page.getByText('Falha simulada: canal indisponível.').first()).toBeVisible()
  await page.getByRole('link', { name: 'Limpar filtros' }).click()
  await expect(page).toHaveURL(/\/historico$/)

  // Filtro sem resultado: estado vazio com saída
  await page.goto('/historico?status=limite')
  await expect(page.getByRole('heading', { name: 'Nenhum envio com esses filtros' })).toBeVisible()

  // Valores inválidos na URL são ignorados, sem erro
  const invalida = await page.goto('/historico?canal=abc&status=qualquer&pagina=-3')
  expect(invalida?.status()).toBe(200)
  await expect(page.getByRole('table')).toBeVisible()

  // Página além do fim mostra a última
  await page.goto('/historico?pagina=999')
  const posicao = await page.getByRole('status').filter({ hasText: /página \d+ de \d+/ }).innerText()
  const [, atual, total] = /página (\d+) de (\d+)/.exec(posicao)!
  expect(atual).toBe(total)

  // Agendamentos: filtrar por situação
  await page.goto('/agendamentos')
  await page.getByLabel('Situação').selectOption('falhou')
  await page.getByRole('button', { name: 'Filtrar' }).click()
  await expect(page).toHaveURL(/status=falhou/)
  const lista = page.getByRole('list', { name: 'Agendamentos' })
  await expect(lista.getByRole('listitem').first()).toContainText('Falhou')
  for (const item of await lista.getByRole('listitem').all()) await expect(item).toContainText('Falhou')
  await page.goto('/agendamentos?status=enviando')
  await expect(page.getByRole('heading', { name: 'Nenhum agendamento com esta situação' })).toBeVisible()
  const ignorado = await page.goto('/agendamentos?status=qualquer')
  expect(ignorado?.status()).toBe(200)
})

test('telas do painel em qualquer largura: sem rolagem horizontal e com o conteúdo do seed', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 2, name: 'Uso do plano hoje' })).toBeVisible()
  await expect(page.getByRole('progressbar', { name: /Envios de hoje/ })).toBeVisible()
  await expect(page.getByText(/\d+ de 500 envios/)).toBeVisible()
  await expect(page.getByRole('list', { name: 'Próximos envios' }).getByRole('listitem').first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Últimos envios' }).getByRole('listitem').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nova oferta' })).toBeVisible()
  await semRolagemHorizontal(page)

  await page.goto('/agendamentos')
  await expect(page.getByRole('button', { name: 'Processar fila agora' })).toBeVisible()
  await semRolagemHorizontal(page)

  await page.goto('/historico')
  await expect(page.getByRole('table')).toBeVisible()
  await semRolagemHorizontal(page)
  // Na tabela (desktop), os cabeçalhos e as colunas Resultado e Modo ficam numa linha só: nada de "Enviad/o" nem "Resultad/o".
  if ((page.viewportSize()?.width ?? 0) > 768) {
    const celulas = page.locator('th, td[data-rotulo="Resultado"], td[data-rotulo="Modo"]')
    await expect(celulas.first()).toBeVisible()
    for (const celula of await celulas.all()) {
      const linhas = await celula.evaluate((el) => {
        // Uma faixa por nó de texto (a caixa do selo tem altura própria e não conta como linha).
        const tops = new Set<number>()
        const andador = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        for (let no = andador.nextNode(); no; no = andador.nextNode()) {
          const faixa = document.createRange()
          faixa.selectNodeContents(no)
          for (const r of faixa.getClientRects()) if (r.width > 0) tops.add(Math.round(r.top))
        }
        return tops.size
      })
      expect(linhas, `"${await celula.innerText()}" quebrou em ${linhas} linhas`).toBe(1)
    }
  }

  // Seção "Agendar envio" de uma oferta do seed (tem texto salvo)
  await page.goto('/ofertas')
  await page.getByRole('link', { name: 'Fone de ouvido sem fio' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Agendar envio' })).toBeVisible()
  await expect(page.getByLabel('Pré-visualização do texto')).toContainText('Fone de ouvido sem fio')
  await expect(page.getByLabel('Canal de ofertas (demo)')).toBeVisible()
  await semRolagemHorizontal(page)
})

test.describe('histórico em 1280 px (#41)', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('o destino mascarado do canal não quebra no meio: ocupa uma linha só em todas as linhas', async ({ page }) => {
    await page.goto('/historico')
    const destinos = page.locator('td[data-rotulo="Canal"] .mono')
    expect(await destinos.count()).toBeGreaterThan(0)
    const trechos = await destinos.evaluateAll((els) => els.map((el) => ({ texto: el.textContent, linhas: el.getClientRects().length })))
    for (const { texto, linhas } of trechos) expect(linhas, `destino "${texto}" em mais de uma linha`).toBe(1)
    // O telefone mascarado do seed é o caso que quebrava ("+55" / "11 9****-0000").
    await expect(page.getByText('+55 11 9****-0000').first()).toBeVisible()
  })
})
