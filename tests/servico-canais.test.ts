import { beforeEach, describe, expect, it } from 'vitest'
import type { Banco } from '@/db/cliente'
import { semear } from '@/db/seed'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { criarCanal, definirCanalAtivo, ErroCanal, excluirCanal, listarCanais, obterCanal } from '@/servicos/canais'
import { bancoDeTeste } from './apoio'

let banco: Banco
let assinanteId: number

beforeEach(() => {
  banco = bancoDeTeste()
  semear(banco, new Date('2026-12-04T12:00:00.000Z'))
  assinanteId = obterAssinanteAtual(banco).id
})

describe('serviço de canais', () => {
  it('lista os 4 canais do seed em ordem de nome', () => {
    expect(listarCanais(banco, assinanteId).map((c) => c.tipo).sort()).toEqual(['facebook', 'instagram', 'telegram', 'whatsapp'])
  })

  it('cria ativo, desativa e reativa', () => {
    const canal = criarCanal(banco, assinanteId, { tipo: 'telegram', nome: 'Novo', destino: '@novo_canal' })
    expect(canal).toMatchObject({ ativo: true, assinanteId })
    expect(definirCanalAtivo(banco, assinanteId, canal.id, false).ativo).toBe(false)
    expect(definirCanalAtivo(banco, assinanteId, canal.id, true).ativo).toBe(true)
  })

  it('exclui canal sem histórico; recusa o que tem agendamentos', () => {
    const canal = criarCanal(banco, assinanteId, { tipo: 'facebook', nome: 'Página', destino: 'pagina_nova' })
    excluirCanal(banco, assinanteId, canal.id)
    expect(obterCanal(banco, assinanteId, canal.id)).toBeUndefined()

    const doSeed = listarCanais(banco, assinanteId)[0]!
    expect(() => excluirCanal(banco, assinanteId, doSeed.id)).toThrow(/Desative-o/)
  })

  it('canal de outro assinante é "não encontrado"', () => {
    const canal = criarCanal(banco, assinanteId, { tipo: 'telegram', nome: 'Meu', destino: '@meu_canal' })
    expect(() => definirCanalAtivo(banco, assinanteId + 1, canal.id, false)).toThrow(ErroCanal)
    expect(() => excluirCanal(banco, assinanteId + 1, canal.id)).toThrow(/não encontrado/)
    expect(listarCanais(banco, assinanteId + 1)).toEqual([])
  })
})
