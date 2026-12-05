import { describe, expect, it } from 'vitest'
import {
  converterPrecoParaCentavos,
  descontoPercentual,
  esquemaOferta,
  esquemaTexto,
  formatarPrecoBRL,
  garantirLinkAfiliado,
  TEXTO_MAXIMO,
  textoComLink,
  textoPossivelmenteDesatualizado,
} from '@/dominio/ofertas'

const LINK = 'https://loja.example.com/oferta/1?afiliado=demo'

const FORMULARIO_VALIDO = {
  titulo: 'Fone de ouvido sem fio',
  descricao: 'Bluetooth e estojo de carga.',
  loja: 'Loja Exemplo',
  precoOriginal: '299,90',
  precoOferta: '199,90',
  linkAfiliado: LINK,
  cupom: '',
  imagemUrl: '',
}

describe('converterPrecoParaCentavos', () => {
  it.each([
    ['199,90', 19990],
    ['R$ 199,90', 19990],
    ['1.999,90', 199990],
    ['1.234.567,89', 123456789],
    ['199.90', 19990],
    ['200', 20000],
    ['1.999', 199900],
    ['0,5', 50],
    ['10,05', 1005],
  ])('lê %s como %d centavos', (texto, centavos) => {
    expect(converterPrecoParaCentavos(texto)).toBe(centavos)
  })

  it.each(['', '  ', 'abc', '-10,00', '10,999', '1,2,3', '12.34.56', '10,', ',50', 'R$'])('recusa "%s"', (texto) => {
    expect(converterPrecoParaCentavos(texto)).toBeNull()
  })
})

describe('formatarPrecoBRL', () => {
  it.each([
    [0, 'R$ 0,00'],
    [5, 'R$ 0,05'],
    [19990, 'R$ 199,90'],
    [100000, 'R$ 1.000,00'],
    [123456789, 'R$ 1.234.567,89'],
  ])('%d centavos → %s', (centavos, texto) => {
    expect(formatarPrecoBRL(centavos)).toBe(texto)
  })

  it('recusa valor negativo ou fracionário', () => {
    expect(() => formatarPrecoBRL(-1)).toThrow(RangeError)
    expect(() => formatarPrecoBRL(10.5)).toThrow(RangeError)
  })
})

describe('descontoPercentual', () => {
  it('calcula o desconto arredondado para baixo', () => {
    expect(descontoPercentual(29990, 19990)).toBe(33) // 33,34 %
    expect(descontoPercentual(10000, 5000)).toBe(50)
    expect(descontoPercentual(30000, 20001)).toBe(33) // 33,33 %
  })

  it('é 0 quando não há desconto ou o original é inválido', () => {
    expect(descontoPercentual(10000, 10000)).toBe(0)
    expect(descontoPercentual(10000, 12000)).toBe(0)
    expect(descontoPercentual(0, 0)).toBe(0)
  })
})

describe('esquemaOferta', () => {
  it('converte o formulário em dados com centavos e opcionais nulos', () => {
    expect(esquemaOferta.parse(FORMULARIO_VALIDO)).toEqual({
      titulo: 'Fone de ouvido sem fio',
      descricao: 'Bluetooth e estojo de carga.',
      loja: 'Loja Exemplo',
      precoOriginalCentavos: 29990,
      precoOfertaCentavos: 19990,
      linkAfiliado: LINK,
      cupom: null,
      imagemUrl: null,
    })
  })

  it('mantém cupom e imagem quando informados, sem espaços nas pontas', () => {
    const dados = esquemaOferta.parse({ ...FORMULARIO_VALIDO, titulo: '  Fone  ', cupom: ' DEMO10 ', imagemUrl: 'https://img.example.com/a.png' })
    expect(dados).toMatchObject({ titulo: 'Fone', cupom: 'DEMO10', imagemUrl: 'https://img.example.com/a.png' })
  })

  function erros(entrada: Record<string, unknown>): Record<string, string> {
    const r = esquemaOferta.safeParse(entrada)
    if (r.success) return {}
    return Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))
  }

  it('aponta um erro por campo, em pt-BR', () => {
    const e = erros({ ...FORMULARIO_VALIDO, titulo: ' ', precoOferta: 'abc', linkAfiliado: 'loja.com/x' })
    expect(Object.keys(e).sort()).toEqual(['linkAfiliado', 'precoOferta', 'titulo'])
    expect(e.titulo).toBe('Informe o título.')
    expect(e.precoOferta).toMatch(/em reais/)
    expect(e.linkAfiliado).toMatch(/https:\/\//)
  })

  it('recusa preço da oferta maior que o original e preço zero', () => {
    expect(erros({ ...FORMULARIO_VALIDO, precoOferta: '399,90' }).precoOferta).toMatch(/não pode ser maior/)
    expect(erros({ ...FORMULARIO_VALIDO, precoOferta: '0' }).precoOferta).toMatch(/em reais/)
  })

  it('aceita preço da oferta igual ao original (sem desconto)', () => {
    expect(erros({ ...FORMULARIO_VALIDO, precoOferta: '299,90' })).toEqual({})
  })

  it('recusa link que não é http(s), inclusive javascript:', () => {
    expect(erros({ ...FORMULARIO_VALIDO, linkAfiliado: 'javascript:alert(1)' }).linkAfiliado).toBeDefined()
    expect(erros({ ...FORMULARIO_VALIDO, linkAfiliado: 'ftp://x.example.com/a' }).linkAfiliado).toBeDefined()
    expect(erros({ ...FORMULARIO_VALIDO, imagemUrl: 'data:text/html,x' }).imagemUrl).toBeDefined()
  })

  it('recusa título e descrição acima do limite e preço acima de R$ 1.000.000,00', () => {
    expect(erros({ ...FORMULARIO_VALIDO, titulo: 'a'.repeat(121) }).titulo).toMatch(/120/)
    expect(erros({ ...FORMULARIO_VALIDO, descricao: 'a'.repeat(501) }).descricao).toMatch(/500/)
    expect(erros({ ...FORMULARIO_VALIDO, precoOriginal: '1.000.000,01', precoOferta: '10' }).precoOriginal).toMatch(/máximo/)
  })
})

describe('esquemaTexto', () => {
  it('aceita texto e recusa vazio ou longo demais', () => {
    expect(esquemaTexto.parse('  Oferta boa  ')).toBe('Oferta boa')
    expect(esquemaTexto.safeParse('   ').success).toBe(false)
    expect(esquemaTexto.safeParse('a'.repeat(2001)).success).toBe(false)
  })
})

describe('garantirLinkAfiliado', () => {
  it('não mexe no texto que já tem o link correto', () => {
    const texto = `Fone por R$ 199,90\nCompre: ${LINK}`
    expect(garantirLinkAfiliado(texto, LINK)).toBe(texto)
  })

  it('anexa o link quando a IA omite', () => {
    expect(garantirLinkAfiliado('Fone por R$ 199,90', LINK)).toBe(`Fone por R$ 199,90\n\n${LINK}`)
  })

  it('troca o link que a IA inventou pelo correto, no mesmo lugar', () => {
    expect(garantirLinkAfiliado('Compre em https://outra.example.org/x agora', LINK)).toBe(`Compre em ${LINK} agora`)
  })

  it('remove links extras e fica com um só link correto', () => {
    const r = garantirLinkAfiliado('A https://a.example.org/1 e B https://b.example.org/2', LINK)
    expect(r.split(LINK)).toHaveLength(2)
    expect(r).not.toMatch(/example\.org/)
  })

  it('não conta pontuação final como parte do link', () => {
    expect(garantirLinkAfiliado(`Compre em ${LINK}.`, LINK)).toBe(`Compre em ${LINK}.`)
  })

  it('anexa o link correto quando o texto só tem uma versão mais longa dele', () => {
    const r = garantirLinkAfiliado(`Veja ${LINK}&utm=x`, LINK)
    expect(r.endsWith(LINK)).toBe(true)
    expect(r).not.toContain('utm=x')
  })
})

describe('garantirLinkAfiliado: links com caracteres especiais e endereços parecidos', () => {
  it('mantém intacto um link com parênteses, que a regex genérica cortaria', () => {
    const link = 'https://loja.example.com/p(1)?ref=x'
    const texto = `Compre: ${link}`
    expect(garantirLinkAfiliado(texto, link)).toBe(texto)
    expect(garantirLinkAfiliado(`Veja (${link}).`, link)).toBe(`Veja (${link}).`)
  })

  it('link com aspas e colchetes também fica inteiro, sem duplicar', () => {
    const link = "https://loja.example.com/a?x=[1]&y='2'"
    const r = garantirLinkAfiliado(`Oferta ${link}`, link)
    expect(r).toBe(`Oferta ${link}`)
  })

  it('um endereço que só começa igual ao link não conta como o link', () => {
    const link = 'https://loja.example.com/produto'
    const r = garantirLinkAfiliado('Veja https://loja.example.com/produto.html agora', link)
    expect(r).toBe(`Veja ${link} agora`)
  })

  it('o link no fim do texto, com ponto final, é reconhecido', () => {
    expect(garantirLinkAfiliado(`Compre em ${LINK}!`, LINK)).toBe(`Compre em ${LINK}!`)
  })

  it('ignora o caractere de marca interna vindo de fora', () => {
    expect(garantirLinkAfiliado('Oferta\u0000 boa', LINK)).toBe(`Oferta boa\n\n${LINK}`)
  })
})

describe('textoPossivelmenteDesatualizado', () => {
  const base = { precoOfertaCentavos: 14990, cupom: null as string | null, textoGerado: 'Fone por R$ 149,90' }

  it('não avisa sem texto salvo, nem quando o texto traz preço e cupom atuais', () => {
    expect(textoPossivelmenteDesatualizado({ ...base, textoGerado: null })).toBe(false)
    expect(textoPossivelmenteDesatualizado(base)).toBe(false)
    expect(textoPossivelmenteDesatualizado({ ...base, cupom: 'DEMO10', textoGerado: 'Fone por R$ 149,90, cupom DEMO10' })).toBe(false)
  })

  it('avisa quando o preço atual ou o cupom atual não aparecem no texto', () => {
    expect(textoPossivelmenteDesatualizado({ ...base, precoOfertaCentavos: 12990 })).toBe(true)
    expect(textoPossivelmenteDesatualizado({ ...base, cupom: 'NOVO5' })).toBe(true)
  })
})

describe('textoComLink', () => {
  it('anexa o link de afiliado e devolve o texto pronto', () => {
    expect(textoComLink('Promoção do dia', LINK)).toEqual({ ok: true, texto: `Promoção do dia\n\n${LINK}` })
  })

  it('não repete o link que o texto já tem', () => {
    expect(textoComLink(`Promoção ${LINK}`, LINK)).toEqual({ ok: true, texto: `Promoção ${LINK}` })
  })

  it('aceita o texto que, com o link, fica exatamente no limite', () => {
    const corpo = 'a'.repeat(TEXTO_MAXIMO - LINK.length - 1)
    const r = textoComLink(`${corpo} ${LINK}`, LINK)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.texto).toHaveLength(TEXTO_MAXIMO)
  })

  it('recusa, com a mesma mensagem, o texto que passa do limite depois de anexar o link', () => {
    const r = textoComLink('a'.repeat(TEXTO_MAXIMO - 10), LINK)
    expect(r).toEqual({ ok: false, mensagem: `Com o link de afiliado da oferta, o texto passa de ${TEXTO_MAXIMO} caracteres. Encurte o texto.` })
  })
})
