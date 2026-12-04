import { describe, expect, it } from 'vitest'
import { STATUS_AGENDAMENTO, STATUS_ENVIO } from '@/db/schema'
import {
  consultaDaUrl,
  descreverResumoFila,
  formatarDataHora,
  formatarHora,
  interpretarHorarioLocal,
  lerFiltroAgendamentos,
  lerFiltroHistorico,
  paginar,
  percentualDeUso,
  STATUS_AGENDAMENTO_PAINEL,
  STATUS_ENVIO_PAINEL,
} from '@/dominio/painel'

describe('listas do painel', () => {
  it('têm os mesmos status do schema', () => {
    expect([...STATUS_AGENDAMENTO_PAINEL]).toEqual([...STATUS_AGENDAMENTO])
    expect([...STATUS_ENVIO_PAINEL]).toEqual([...STATUS_ENVIO])
  })
})

describe('formatarDataHora e formatarHora', () => {
  it('mostram no horário de Brasília, independentemente do fuso do servidor', () => {
    expect(formatarDataHora('2026-12-04T12:00:00.000Z')).toBe('04/12/2026 09:00')
    expect(formatarDataHora('2026-12-05T01:30:00.000Z')).toBe('04/12/2026 22:30')
    expect(formatarHora(new Date('2026-12-05T00:00:00.000Z'))).toBe('21:00')
  })
})

describe('interpretarHorarioLocal', () => {
  it('lê "AAAA-MM-DDTHH:mm" como horário de Brasília (UTC-3)', () => {
    expect(interpretarHorarioLocal('2026-12-05T14:30')?.toISOString()).toBe('2026-12-05T17:30:00.000Z')
    expect(interpretarHorarioLocal('2026-12-05T22:30')?.toISOString()).toBe('2026-12-06T01:30:00.000Z')
  })

  it('aceita segundos', () => {
    expect(interpretarHorarioLocal('2026-12-05T14:30:15')?.toISOString()).toBe('2026-12-05T17:30:15.000Z')
  })

  it.each(['', '   ', 'amanhã', '2026-12-05', '2026-12-05 14:30', '2026-02-30T10:00', '2026-13-01T10:00', '2026-12-05T25:00', '2026-12-05T10:60', '2026-12-05T14:30Z', '2026-12-05T14:30+02:00'])(
    'recusa %j',
    (texto) => {
      expect(interpretarHorarioLocal(texto)).toBeNull()
    },
  )
})

describe('percentualDeUso', () => {
  it.each([
    [0, 500, 0],
    [2, 500, 0],
    [5, 20, 25],
    [20, 20, 100],
    [25, 20, 100],
    [3, 0, 100],
    [0, 0, 0],
  ])('%d de %d → %d%%', (enviados, limite, esperado) => {
    expect(percentualDeUso(enviados, limite)).toBe(esperado)
  })
})

describe('paginar', () => {
  it('calcula páginas e desloca', () => {
    expect(paginar(0, 1, 10)).toEqual({ pagina: 1, totalPaginas: 1, deslocamento: 0 })
    expect(paginar(10, 1, 10)).toEqual({ pagina: 1, totalPaginas: 1, deslocamento: 0 })
    expect(paginar(11, 2, 10)).toEqual({ pagina: 2, totalPaginas: 2, deslocamento: 10 })
  })

  it('página além do fim vira a última', () => {
    expect(paginar(25, 99, 10)).toEqual({ pagina: 3, totalPaginas: 3, deslocamento: 20 })
  })
})

describe('lerFiltroHistorico', () => {
  it('sem parâmetros: tudo, página 1', () => {
    expect(lerFiltroHistorico({})).toEqual({ canalId: undefined, status: undefined, pagina: 1 })
  })

  it('lê canal, status e página válidos', () => {
    expect(lerFiltroHistorico({ canal: '7', status: 'erro', pagina: '3' })).toEqual({ canalId: 7, status: 'erro', pagina: 3 })
  })

  it.each([
    [{ canal: 'abc' }],
    [{ canal: '-1' }],
    [{ canal: '0' }],
    [{ canal: '1.5' }],
    [{ canal: '99999999999999999999' }],
    [{ status: 'qualquer' }],
    [{ pagina: '0' }],
    [{ pagina: '-2' }],
    [{ pagina: 'x' }],
  ])('ignora valor inválido %j sem quebrar', (params) => {
    expect(lerFiltroHistorico(params)).toEqual({ canalId: undefined, status: undefined, pagina: 1 })
  })

  it('parâmetro repetido (lista) usa o primeiro', () => {
    expect(lerFiltroHistorico({ status: ['sucesso', 'erro'], canal: ['3', '4'] })).toMatchObject({ status: 'sucesso', canalId: 3 })
  })
})

describe('lerFiltroAgendamentos', () => {
  it('lê o status ou ignora o inválido', () => {
    expect(lerFiltroAgendamentos({ status: 'pendente' })).toEqual({ status: 'pendente' })
    expect(lerFiltroAgendamentos({ status: 'nada' })).toEqual({ status: undefined })
    expect(lerFiltroAgendamentos({})).toEqual({ status: undefined })
  })
})

describe('descreverResumoFila', () => {
  const zero = { vencidos: 0, enviados: 0, falhasComNovaTentativa: 0, falhasFinais: 0, adiadosPorIntervalo: 0, adiadosPorLimite: 0, ignorados: 0, interrompidos: 0 }

  it('fila sem nada vencido', () => {
    expect(descreverResumoFila(zero)).toBe('Nenhum agendamento vencido na fila.')
  })

  it('conta cada desfecho, no singular e no plural', () => {
    expect(descreverResumoFila({ ...zero, vencidos: 1, enviados: 1 })).toBe('1 envio concluído.')
    expect(descreverResumoFila({ ...zero, vencidos: 3, enviados: 2, adiadosPorIntervalo: 1 })).toBe('2 envios concluídos. 1 adiado pelo intervalo mínimo do plano.')
    expect(descreverResumoFila({ ...zero, vencidos: 4, enviados: 1, adiadosPorLimite: 2, falhasFinais: 1 })).toBe(
      '1 envio concluído. 2 adiados pelo limite diário do plano. 1 falhou de vez.',
    )
    expect(descreverResumoFila({ ...zero, vencidos: 2, falhasComNovaTentativa: 2 })).toBe('2 falharam e terão nova tentativa.')
    expect(descreverResumoFila({ ...zero, vencidos: 1, interrompidos: 1 })).toBe('1 envio interrompido antes de ser registrado; confira no canal.')
  })

  it('itens que outra passada pegou primeiro não somem', () => {
    expect(descreverResumoFila({ ...zero, vencidos: 2, enviados: 1, ignorados: 1 })).toBe('1 envio concluído. 1 já estava sendo tratado por outra passada.')
  })
})

describe('consultaDaUrl', () => {
  it('monta só com o que tem valor e escapa', () => {
    expect(consultaDaUrl({})).toBe('')
    expect(consultaDaUrl({ canal: undefined, status: '' })).toBe('')
    expect(consultaDaUrl({ canal: 3, status: 'erro', pagina: 2 })).toBe('?canal=3&status=erro&pagina=2')
    expect(consultaDaUrl({ status: 'a&b=c' })).toBe('?status=a%26b%3Dc')
  })
})
