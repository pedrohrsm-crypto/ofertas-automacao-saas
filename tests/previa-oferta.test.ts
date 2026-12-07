import { describe, expect, it } from 'vitest'
import { contadorDoTexto, mensagemFinal, partesDaMensagem, resumoDePreco } from '@/app/ofertas/previa-dados'
import { TEXTO_MAXIMO } from '@/dominio/ofertas'

describe('contadorDoTexto: "n / máximo" lido do domínio', () => {
  it('mostra os caracteres usados e o máximo do domínio, sem número fixo na tela', () => {
    expect(contadorDoTexto('Olá')).toEqual({ usados: 3, maximo: TEXTO_MAXIMO, rotulo: `3 / ${TEXTO_MAXIMO}`, cheio: false })
  })

  it('texto vazio é 0 e não está cheio', () => {
    expect(contadorDoTexto('')).toMatchObject({ usados: 0, rotulo: `0 / ${TEXTO_MAXIMO}`, cheio: false })
  })

  it('no limite exato fica cheio (o campo não aceita mais); um a menos não', () => {
    expect(contadorDoTexto('a'.repeat(TEXTO_MAXIMO - 1)).cheio).toBe(false)
    expect(contadorDoTexto('a'.repeat(TEXTO_MAXIMO)).cheio).toBe(true)
  })

  it('conta como o esquema do domínio (unidades de UTF-16, as mesmas do `maxLength` do campo)', () => {
    expect(contadorDoTexto('🔥').usados).toBe('🔥'.length)
  })
})

describe('partesDaMensagem: destaca o link de afiliado da oferta', () => {
  const link = 'https://loja.example.com/p/1?afiliado=demo'

  it('separa o texto em partes e marca só o link', () => {
    expect(partesDaMensagem(`Compre aqui: ${link} agora`, link)).toEqual([
      { texto: 'Compre aqui: ', destaque: false },
      { texto: link, destaque: true },
      { texto: ' agora', destaque: false },
    ])
  })

  it('marca o link quando ele aparece mais de uma vez e quando está no começo ou no fim', () => {
    expect(partesDaMensagem(`${link} e ${link}`, link)).toEqual([
      { texto: link, destaque: true },
      { texto: ' e ', destaque: false },
      { texto: link, destaque: true },
    ])
  })

  it('sem o link no texto, devolve uma parte só, sem destaque', () => {
    expect(partesDaMensagem('Sem link', link)).toEqual([{ texto: 'Sem link', destaque: false }])
  })

  it('texto vazio devolve lista vazia; link vazio não destaca nada (não entra em laço)', () => {
    expect(partesDaMensagem('', link)).toEqual([])
    expect(partesDaMensagem('Olá', '')).toEqual([{ texto: 'Olá', destaque: false }])
  })

  it('as partes juntas reconstroem o texto original, com quebras de linha', () => {
    const texto = `Linha 1\n${link}\nLinha 3`
    expect(partesDaMensagem(texto, link).map((p) => p.texto).join('')).toBe(texto)
  })
})

describe('resumoDePreco: desconto ao vivo pelo domínio', () => {
  it('usa o desconto do domínio (299,90 → 199,90 = 33%)', () => {
    expect(resumoDePreco('299,90', '199,90')).toEqual({ originalCentavos: 29990, ofertaCentavos: 19990, desconto: 33 })
  })

  it('aceita os formatos que o domínio aceita ("R$ 1.999,90", "199.90")', () => {
    expect(resumoDePreco('R$ 1.999,90', '199.90')).toMatchObject({ originalCentavos: 199990, ofertaCentavos: 19990, desconto: 90 })
  })

  it('preço igual ou maior que o original dá desconto 0', () => {
    expect(resumoDePreco('100,00', '100,00')).toMatchObject({ desconto: 0 })
    expect(resumoDePreco('100,00', '150,00')).toMatchObject({ desconto: 0 })
  })

  it('devolve null enquanto um dos campos está vazio ou inválido', () => {
    expect(resumoDePreco('', '199,90')).toBeNull()
    expect(resumoDePreco('299,90', '')).toBeNull()
    expect(resumoDePreco('abc', '199,90')).toBeNull()
    expect(resumoDePreco('299,90', '1,999')).toBeNull()
  })
})

describe('mensagemFinal: a prévia mostra o texto que o domínio vai gravar', () => {
  const link = 'https://loja.example.com/p/1?afiliado=demo'

  it('sem texto não há mensagem nem aviso', () => {
    expect(mensagemFinal('   ', link)).toMatchObject({ texto: '', partes: [], avisoLimite: null, contador: { usados: 0 } })
  })

  it('anexa o link da oferta quando o texto não o tem, e o contador conta o texto final', () => {
    const r = mensagemFinal('Oferta boa', link)
    expect(r.texto).toBe(`Oferta boa\n\n${link}`)
    expect(r.partes.at(-1)).toEqual({ texto: link, destaque: true })
    expect(r.contador.usados).toBe(r.texto.length)
  })

  it('troca um link estranho pelo da oferta (o que o servidor faz ao salvar)', () => {
    const r = mensagemFinal('Veja https://outro.example.com/x agora', link)
    expect(r.texto).not.toContain('outro.example.com')
    expect(r.texto).toContain(link)
  })

  it('avisa com a mensagem do domínio quando, com o link, o texto passa do limite', () => {
    const r = mensagemFinal('a'.repeat(TEXTO_MAXIMO - 5), link)
    expect(r.avisoLimite).toBe(`Com o link de afiliado da oferta, o texto passa de ${TEXTO_MAXIMO} caracteres. Encurte o texto.`)
    expect(r.contador.cheio).toBe(true)
  })

  it('texto que já tem o link e cabe não muda e não avisa', () => {
    const r = mensagemFinal(`Oi ${link}`, link)
    expect(r).toMatchObject({ texto: `Oi ${link}`, avisoLimite: null })
  })
})
