import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * O medidor do cabeçalho mora no layout raiz: se ele lançasse, TODAS as telas cairiam, inclusive a de erro.
 * Estes testes trocam o banco e o serviço por dublês e leem o elemento devolvido.
 */
vi.mock('next/server', () => ({ connection: async () => undefined }))
vi.mock('@/db/cliente', () => ({ obterBanco: () => ({}) }))
vi.mock('@/lib/assinante-atual', () => ({ obterAssinanteAtual: () => ({ id: 1 }) }))
const usoDoDia = vi.fn()
vi.mock('@/servicos/painel', () => ({ usoDoDia: (...args: unknown[]) => usoDoDia(...args) }))

async function textoDoMedidor(): Promise<string> {
  const { MedidorUso } = await import('@/componentes/medidor-uso')
  const elemento = (await MedidorUso()) as ReactElement<{ children: string }>
  return elemento.props.children
}

afterEach(() => {
  usoDoDia.mockReset()
  vi.restoreAllMocks()
})

describe('medidor do cabeçalho', () => {
  it('mostra "hoje: n de N" com o uso lido pelo serviço do painel', async () => {
    usoDoDia.mockReturnValue({ enviados: 5, limite: 500 })
    expect(await textoDoMedidor()).toBe('hoje: 5 de 500')
    expect(usoDoDia).toHaveBeenCalledWith({}, 1)
  })

  it('se a leitura falhar, registra o erro e mostra "hoje: —" em vez de derrubar o layout', async () => {
    const erro = new Error('banco indisponível')
    usoDoDia.mockImplementation(() => {
      throw erro
    })
    const registro = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(await textoDoMedidor()).toBe('hoje: —')
    expect(registro).toHaveBeenCalledWith(expect.stringContaining('Medidor do cabeçalho'), erro)
  })
})
