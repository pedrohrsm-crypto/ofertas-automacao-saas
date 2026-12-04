import { describe, expect, it } from 'vitest'
import {
  aposFalha,
  decidirEnvio,
  esperaAposFalhaSegundos,
  inicioDoDiaUTC,
  inicioDoProximoDiaUTC,
  MAX_TENTATIVAS,
  proximoHorarioPermitido,
  venceEm,
  type SituacaoAssinante,
} from '@/dominio/fila'

const em = (iso: string) => new Date(iso)

const base: SituacaoAssinante = {
  agora: em('2026-12-04T12:00:00.000Z'),
  sucessosHoje: 0,
  limiteDiario: 20,
  ultimaTentativaEm: null,
  intervaloMinimoSegundos: 60,
}

describe('dia UTC', () => {
  it('início do dia e do próximo dia em UTC, independente do fuso local', () => {
    expect(inicioDoDiaUTC(em('2026-12-04T23:59:59.999Z')).toISOString()).toBe('2026-12-04T00:00:00.000Z')
    expect(inicioDoDiaUTC(em('2026-12-05T00:00:00.000Z')).toISOString()).toBe('2026-12-05T00:00:00.000Z')
    expect(inicioDoProximoDiaUTC(em('2026-12-31T22:00:00.000Z')).toISOString()).toBe('2027-01-01T00:00:00.000Z')
    // 21h em São Paulo (UTC-3) já é o dia seguinte em UTC.
    expect(inicioDoDiaUTC(em('2026-12-04T21:00:00.000-03:00')).toISOString()).toBe('2026-12-05T00:00:00.000Z')
  })
})

describe('intervalo mínimo entre envios', () => {
  it('sem envio anterior, não há espera', () => {
    expect(proximoHorarioPermitido(null, 60)).toBeNull()
    expect(decidirEnvio(base)).toEqual({ acao: 'enviar' })
  })

  it('antes do intervalo, aguarda até o próximo horário permitido', () => {
    const decisao = decidirEnvio({ ...base, ultimaTentativaEm: em('2026-12-04T11:59:30.000Z') })
    expect(decisao).toEqual({ acao: 'aguardar', proximaTentativaEm: em('2026-12-04T12:00:30.000Z') })
  })

  it('exatamente no fim do intervalo, já pode enviar', () => {
    expect(decidirEnvio({ ...base, ultimaTentativaEm: em('2026-12-04T11:59:00.000Z') })).toEqual({ acao: 'enviar' })
  })

  it('intervalo zero nunca espera', () => {
    expect(decidirEnvio({ ...base, intervaloMinimoSegundos: 0, ultimaTentativaEm: base.agora })).toEqual({ acao: 'enviar' })
  })
})

describe('limite diário', () => {
  it('abaixo do limite, envia', () => {
    expect(decidirEnvio({ ...base, sucessosHoje: 19 })).toEqual({ acao: 'enviar' })
  })

  it('no limite, volta no início do próximo dia UTC', () => {
    expect(decidirEnvio({ ...base, sucessosHoje: 20 })).toEqual({ acao: 'limite', proximaTentativaEm: em('2026-12-05T00:00:00.000Z') })
  })

  it('o limite vem antes do intervalo', () => {
    const decisao = decidirEnvio({ ...base, sucessosHoje: 20, ultimaTentativaEm: em('2026-12-04T11:59:59.000Z') })
    expect(decisao.acao).toBe('limite')
  })

  it('na virada do dia UTC, a mesma conta volta a enviar (o serviço passa a contar zero)', () => {
    const quaseMeiaNoite = decidirEnvio({ ...base, agora: em('2026-12-04T23:59:59.999Z'), sucessosHoje: 20 })
    expect(quaseMeiaNoite).toEqual({ acao: 'limite', proximaTentativaEm: em('2026-12-05T00:00:00.000Z') })
    expect(decidirEnvio({ ...base, agora: em('2026-12-05T00:00:00.000Z'), sucessosHoje: 0 })).toEqual({ acao: 'enviar' })
  })
})

describe('nova tentativa com espera exponencial', () => {
  it('espera 60 s, 120 s, 240 s', () => {
    expect([1, 2, 3].map(esperaAposFalhaSegundos)).toEqual([60, 120, 240])
  })

  it('volta a pendente com a espera certa enquanto há tentativas', () => {
    expect(aposFalha(1, base.agora)).toEqual({ status: 'pendente', proximaTentativaEm: em('2026-12-04T12:01:00.000Z') })
    expect(aposFalha(2, base.agora)).toEqual({ status: 'pendente', proximaTentativaEm: em('2026-12-04T12:02:00.000Z') })
  })

  it('respeita a espera pedida pelo canal quando é maior', () => {
    expect(aposFalha(1, base.agora, 300)).toEqual({ status: 'pendente', proximaTentativaEm: em('2026-12-04T12:05:00.000Z') })
    expect(aposFalha(1, base.agora, 5)).toEqual({ status: 'pendente', proximaTentativaEm: em('2026-12-04T12:01:00.000Z') })
  })

  it(`falha de vez na ${MAX_TENTATIVAS}ª tentativa`, () => {
    expect(MAX_TENTATIVAS).toBe(3)
    expect(aposFalha(3, base.agora)).toEqual({ status: 'falhou' })
    expect(aposFalha(4, base.agora)).toEqual({ status: 'falhou' })
  })
})

describe('vencimento', () => {
  it('usa a nova tentativa quando existe', () => {
    expect(venceEm('2026-12-04T10:00:00.000Z', null)).toBe('2026-12-04T10:00:00.000Z')
    expect(venceEm('2026-12-04T10:00:00.000Z', '2026-12-04T11:00:00.000Z')).toBe('2026-12-04T11:00:00.000Z')
  })
})
