import { describe, expect, it } from 'vitest'
import { provedorSimulado } from '@/adaptadores/ia/simulado'
import { TONS, type OfertaParaTexto } from '@/dominio/ofertas'

const OFERTA: OfertaParaTexto = {
  titulo: 'Fone de ouvido sem fio',
  descricao: 'Bluetooth, estojo de carga e cancelamento de ruído.',
  loja: 'Loja Exemplo',
  precoOriginalCentavos: 29990,
  precoOfertaCentavos: 19990,
  linkAfiliado: 'https://loja.example.com/oferta/1?afiliado=demo',
  cupom: 'DEMO10',
}

describe('provedor simulado', () => {
  it('identifica-se como simulado', () => {
    expect(provedorSimulado.nome).toBe('simulado')
  })

  it.each(TONS)('tom %s: contém título, preço de/por, desconto, cupom e o link', async (tom) => {
    const texto = await provedorSimulado.gerarTexto(OFERTA, { tom })
    expect(texto).toContain('Fone de ouvido sem fio')
    expect(texto).toContain('R$ 299,90')
    expect(texto).toContain('R$ 199,90')
    expect(texto).toContain('33%')
    expect(texto).toContain('DEMO10')
    expect(texto).toContain(OFERTA.linkAfiliado)
  })

  it('é determinístico: mesma entrada, mesmo texto', async () => {
    for (const tom of TONS) {
      expect(await provedorSimulado.gerarTexto(OFERTA, { tom })).toBe(await provedorSimulado.gerarTexto({ ...OFERTA }, { tom }))
    }
  })

  it('os três tons dão textos diferentes', async () => {
    const textos = await Promise.all(TONS.map((tom) => provedorSimulado.gerarTexto(OFERTA, { tom })))
    expect(new Set(textos).size).toBe(3)
  })

  it('sem cupom não fala de cupom; sem desconto não promete desconto', async () => {
    for (const tom of TONS) {
      const texto = await provedorSimulado.gerarTexto({ ...OFERTA, cupom: null, precoOfertaCentavos: 29990 }, { tom })
      expect(texto.toLowerCase()).not.toContain('cupom')
      expect(texto).not.toContain('%')
      expect(texto).toContain(OFERTA.linkAfiliado)
    }
  })
})
