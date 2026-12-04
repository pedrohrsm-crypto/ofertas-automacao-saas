import { describe, expect, it } from 'vitest'
import { TIPOS_CANAL as TIPOS_NO_SCHEMA } from '@/db/schema'
import { esquemaCanal, mascararDestino, TIPOS_CANAL } from '@/dominio/canais'

describe('tipos de canal', () => {
  it('o domínio e o schema têm a mesma lista', () => {
    expect([...TIPOS_CANAL]).toEqual([...TIPOS_NO_SCHEMA])
  })
})

describe('mascararDestino', () => {
  it.each([
    ['+55 11 90000-0000', '+55 11 9****-0000'],
    ['5511900000000', '55119****0000'],
    ['@canal_demo', '@can***emo'],
    ['@perfil_demo', '@per***emo'],
    ['pagina_demo', 'pag***emo'],
    ['@abc', '@a***'],
    ['@abcdefg', '@ab***fg'],
    ['abcdefghi', 'ab***hi'],
    ['@abcdefghi', '@ab***hi'],
    ['abcdefghij', 'abc***hij'],
    ['-1001234567890', '-10012****7890'],
  ])('%s → %s', (destino, mascarado) => {
    expect(mascararDestino(destino)).toBe(mascarado)
  })

  it('corpo com menos de 10 caracteres mostra no máximo 2 em cada ponta', () => {
    for (const corpo of ['abcdefg', 'abcdefgh', 'abcdefghi']) {
      const m = mascararDestino(corpo)
      expect(m.match(/^[^*]*/)![0].length).toBeLessThanOrEqual(2)
      expect(m.match(/[^*]*$/)![0].length).toBeLessThanOrEqual(2)
    }
  })

  it('nunca devolve o destino inteiro', () => {
    for (const d of ['+55 11 90000-0000', '@canal_demo', 'pagina_demo', '-1001234567890', '@abcdefg']) {
      expect(mascararDestino(d)).not.toBe(d)
    }
  })
})

describe('esquemaCanal', () => {
  const valido = (tipo: string, destino: string) => esquemaCanal.safeParse({ tipo, nome: 'Canal (demo)', destino }).success

  it('aceita os destinos de exemplo de cada tipo', () => {
    expect(valido('telegram', '@canal_demo')).toBe(true)
    expect(valido('telegram', '-1001234567890')).toBe(true)
    expect(valido('whatsapp', '+55 11 90000-0000')).toBe(true)
    expect(valido('instagram', '@perfil_demo')).toBe(true)
    expect(valido('facebook', 'pagina_demo')).toBe(true)
  })

  it('recusa destino que não combina com o tipo', () => {
    expect(valido('telegram', 'canal_demo')).toBe(false)
    expect(valido('telegram', '@abc')).toBe(false)
    expect(valido('whatsapp', '+55 11 9000')).toBe(false)
    expect(valido('whatsapp', '@canal_demo')).toBe(false)
    expect(valido('instagram', 'perfil demo')).toBe(false)
    expect(valido('facebook', 'a b')).toBe(false)
  })

  it('apara espaços e mostra a mensagem de cada campo', () => {
    const ok = esquemaCanal.parse({ tipo: 'telegram', nome: '  Ofertas  ', destino: ' @canal_demo ' })
    expect(ok).toEqual({ tipo: 'telegram', nome: 'Ofertas', destino: '@canal_demo' })

    const erro = esquemaCanal.safeParse({ tipo: 'pombo', nome: '', destino: '' })
    expect(erro.success).toBe(false)
    const campos = erro.error!.issues.map((p) => p.path[0])
    expect(campos).toEqual(expect.arrayContaining(['tipo', 'nome', 'destino']))
  })
})
