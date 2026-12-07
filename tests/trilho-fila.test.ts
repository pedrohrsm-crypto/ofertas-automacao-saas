import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TrilhoFila } from '@/componentes/trilho-fila'
import { legendaIntervalo, montarEtapas, rotuloTentativa } from '@/componentes/trilho-fila-dados'
import { MAX_TENTATIVAS } from '@/dominio/fila'
import type { ItemAgendamento } from '@/servicos/painel'

/**
 * Trilho da fila (V1): props → etiquetas, ordem e legenda do intervalo. Os números vêm dos dados do item e das constantes de
 * `src/dominio/fila.ts`; o componente não recalcula regra.
 */

function item(parcial: Partial<ItemAgendamento> & Pick<ItemAgendamento, 'id' | 'status'>): ItemAgendamento {
  return {
    ofertaId: 1,
    ofertaTitulo: `Oferta ${parcial.id}`,
    canalNome: 'Canal de ofertas (demo)',
    canalTipo: 'telegram',
    agendadoPara: '2026-12-04T12:00:00.000Z',
    venceEm: parcial.agendadoPara ?? '2026-12-04T12:00:00.000Z',
    tentativas: 0,
    erro: null,
    enviadoEm: null,
    ...parcial,
  }
}

describe('legenda do intervalo mínimo entre envios', () => {
  it('diz segundos, minutos e a combinação, e o caso sem intervalo', () => {
    expect(legendaIntervalo(10)).toBe('intervalo mínimo do plano: 10 s')
    expect(legendaIntervalo(60)).toBe('intervalo mínimo do plano: 1 min')
    expect(legendaIntervalo(90)).toBe('intervalo mínimo do plano: 1 min 30 s')
    expect(legendaIntervalo(0)).toBe('sem intervalo mínimo no plano')
  })
})

describe('"tentativa n de N"', () => {
  it('só aparece quando há nova tentativa, contando a próxima para o pendente e a feita para o resolvido', () => {
    expect(rotuloTentativa('pendente', 0)).toBeNull()
    expect(rotuloTentativa('pendente', 1)).toBe(`tentativa 2 de ${MAX_TENTATIVAS}`)
    expect(rotuloTentativa('enviando', 2)).toBe(`tentativa 3 de ${MAX_TENTATIVAS}`)
    expect(rotuloTentativa('enviado', 1)).toBeNull()
    expect(rotuloTentativa('enviado', 2)).toBe(`tentativa 2 de ${MAX_TENTATIVAS}`)
    expect(rotuloTentativa('falhou', MAX_TENTATIVAS)).toBe(`tentativa ${MAX_TENTATIVAS} de ${MAX_TENTATIVAS}`)
    expect(rotuloTentativa('cancelado', 1)).toBeNull()
  })
})

describe('etapas do trilho', () => {
  const itens = [
    item({ id: 1, status: 'enviado', enviadoEm: '2026-12-04T12:01:00.000Z', tentativas: 2 }),
    item({ id: 2, status: 'falhou', tentativas: MAX_TENTATIVAS, erro: 'Falha simulada: canal indisponível.' }),
    item({ id: 3, status: 'pendente', tentativas: 1, agendadoPara: '2026-12-04T13:00:00.000Z', venceEm: '2026-12-04T13:01:00.000Z' }),
    item({ id: 4, status: 'pendente', agendadoPara: '2026-12-04T14:00:00.000Z' }),
  ]
  const etapas = montarEtapas(itens, 10)

  it('mantém a ordem recebida (a ordenação é do serviço)', () => {
    expect(etapas.map((e) => e.id)).toEqual([1, 2, 3, 4])
  })

  it('traz status, tentativa e erro dos dados', () => {
    expect(etapas[0]).toMatchObject({ rotuloStatus: 'Enviado', tentativa: `tentativa 2 de ${MAX_TENTATIVAS}`, erro: null })
    expect(etapas[1]).toMatchObject({ status: 'falhou', rotuloStatus: 'Falhou', tentativa: `tentativa ${MAX_TENTATIVAS} de ${MAX_TENTATIVAS}`, erro: 'Falha simulada: canal indisponível.' })
    expect(etapas[2]).toMatchObject({ status: 'pendente', tentativa: `tentativa 2 de ${MAX_TENTATIVAS}` })
    expect(etapas[3]!.tentativa).toBeNull()
  })

  it('o horário da etapa é o de envio, o da próxima tentativa ou o agendado, em Brasília', () => {
    expect(etapas[0]!.horario).toBe('04/12/2026 09:01')
    expect(etapas[1]!.horario).toBe('04/12/2026 09:00')
    expect(etapas[2]!.horario).toBe('04/12/2026 10:01')
    expect(etapas[2]!.proximaTentativa).toBe('04/12/2026 10:01')
    expect(etapas[3]!.proximaTentativa).toBeNull()
  })

  it('a legenda do intervalo vem só antes de quem ainda vai sair, e nunca antes da primeira etapa', () => {
    expect(etapas.map((e) => e.intervalo)).toEqual([null, null, 'intervalo mínimo do plano: 10 s', 'intervalo mínimo do plano: 10 s'])
    expect(montarEtapas([itens[2]!, itens[3]!], 10).map((e) => e.intervalo)).toEqual([null, 'intervalo mínimo do plano: 10 s'])
  })

  it('lista vazia não gera etapa', () => {
    expect(montarEtapas([], 10)).toEqual([])
  })
})

describe('componente TrilhoFila', () => {
  const etapas = montarEtapas(
    [
      item({ id: 7, status: 'falhou', tentativas: MAX_TENTATIVAS, erro: 'Token recusado.' }),
      item({ id: 8, status: 'pendente', tentativas: 1, agendadoPara: '2026-12-04T13:00:00.000Z', venceEm: '2026-12-04T13:01:00.000Z' }),
    ],
    60,
  )
  const html = renderToStaticMarkup(createElement(TrilhoFila, { etapas, rotulo: 'Fila de envios', disposicao: 'horizontal' }))

  it('é uma lista nomeada, com uma etiqueta por etapa e o título como cabeçalho com link', () => {
    expect(html).toContain('aria-label="Fila de envios"')
    expect(html.match(/class="trilho-etapa /g)).toHaveLength(2)
    expect(html).toContain('<h3 class="trilho-titulo"><a href="/ofertas/1">Oferta 7</a></h3>')
  })

  it('falhou diz "Falhou" com o ícone ✕ no chip de erro, e o erro vem como texto', () => {
    expect(html).toMatch(/chip chip-erro[^>]*>.*Falhou/)
    expect(html).toMatch(/<span class="chip chip-erro"><svg[^>]*lucide-x/)
    expect(html).toContain('Token recusado.')
  })

  it('mostra a tentativa e a legenda do intervalo entre as etiquetas, e o horário em mono', () => {
    expect(html).toContain(`tentativa 2 de ${MAX_TENTATIVAS}`)
    expect(html).toContain('intervalo mínimo do plano: 1 min')
    expect(html).toMatch(/<time class="mono" dateTime="2026-12-04T13:01:00.000Z">04\/12\/2026 10:01<\/time>/)
  })

  it('a disposição entra como classe para o CSS escolher horizontal ou vertical', () => {
    expect(html).toContain('trilho-horizontal')
    expect(renderToStaticMarkup(createElement(TrilhoFila, { etapas, rotulo: 'x', disposicao: 'vertical' }))).toContain('trilho-vertical')
  })
})
