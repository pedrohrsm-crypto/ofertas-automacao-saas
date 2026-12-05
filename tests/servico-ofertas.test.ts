import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErroProvedorIA, type ProvedorIA } from '@/adaptadores/ia'
import { provedorSimulado } from '@/adaptadores/ia/simulado'
import type { Banco } from '@/db/cliente'
import { agendamentos, assinantes, planos } from '@/db/schema'
import { semear } from '@/db/seed'
import type { DadosOferta } from '@/dominio/ofertas'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import {
  atualizarOferta,
  criarOferta,
  ErroOferta,
  excluirOferta,
  gerarTextoDaOferta,
  listarOfertas,
  obterOferta,
  salvarTexto,
} from '@/servicos/ofertas'
import { bancoDeTeste } from './apoio'

const AGORA = new Date('2026-12-04T12:00:00.000Z')
const LINK = 'https://loja.example.com/oferta/novo?afiliado=demo'
// A regra do limite mora em `textoComLink`: os dois pontos do serviço dão a mesma mensagem.
const MENSAGEM_TEXTO_LONGO = 'Com o link de afiliado da oferta, o texto passa de 2000 caracteres. Encurte o texto.'

const DADOS: DadosOferta = {
  titulo: 'Teclado mecânico',
  descricao: 'Switch azul e iluminação.',
  loja: 'Loja Exemplo',
  precoOriginalCentavos: 24990,
  precoOfertaCentavos: 17990,
  linkAfiliado: LINK,
  cupom: null,
  imagemUrl: null,
}

let banco: Banco
let demoId: number
let outroId: number

beforeEach(() => {
  banco = bancoDeTeste()
  semear(banco, AGORA)
  demoId = obterAssinanteAtual(banco).id
  const plano = banco.select().from(planos).get()!
  const [outro] = banco.insert(assinantes).values({ nome: 'Outro Assinante', email: 'outro@exemplo.com', planoId: plano.id }).returning().all()
  outroId = outro!.id
})

describe('serviço de ofertas: leitura filtrada por assinante', () => {
  it('lista só as ofertas do assinante (seed: 6 do demo, 0 do outro)', () => {
    expect(listarOfertas(banco, demoId)).toHaveLength(6)
    expect(listarOfertas(banco, outroId)).toHaveLength(0)
  })

  it('a oferta de um assinante não aparece para outro, nem por id', () => {
    const doOutro = criarOferta(banco, outroId, DADOS, AGORA)
    expect(listarOfertas(banco, outroId).map((o) => o.id)).toEqual([doOutro.id])
    expect(listarOfertas(banco, demoId).map((o) => o.id)).not.toContain(doOutro.id)
    expect(obterOferta(banco, demoId, doOutro.id)).toBeUndefined()
    expect(obterOferta(banco, outroId, doOutro.id)?.titulo).toBe('Teclado mecânico')
  })

  it('lista da mais nova para a mais antiga', () => {
    const a = criarOferta(banco, outroId, { ...DADOS, titulo: 'A' }, new Date('2026-12-04T10:00:00.000Z'))
    const b = criarOferta(banco, outroId, { ...DADOS, titulo: 'B' }, new Date('2026-12-04T11:00:00.000Z'))
    expect(listarOfertas(banco, outroId).map((o) => o.id)).toEqual([b.id, a.id])
  })
})

describe('serviço de ofertas: escrita', () => {
  it('cria com datas ISO e sem texto gerado', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    expect(oferta).toMatchObject({ ...DADOS, assinanteId: demoId, criadaEm: AGORA.toISOString(), atualizadaEm: AGORA.toISOString(), textoGerado: null, textoProvedor: null })
    expect(listarOfertas(banco, demoId)).toHaveLength(7)
  })

  it('atualiza os dados e a data de atualização', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    const depois = new Date('2026-12-05T08:00:00.000Z')
    const nova = atualizarOferta(banco, demoId, oferta.id, { ...DADOS, titulo: 'Teclado sem fio', precoOfertaCentavos: 15990 }, depois)
    expect(nova).toMatchObject({ titulo: 'Teclado sem fio', precoOfertaCentavos: 15990, criadaEm: AGORA.toISOString(), atualizadaEm: depois.toISOString() })
  })

  it('não atualiza nem exclui a oferta de outro assinante (e nada muda)', () => {
    const doOutro = criarOferta(banco, outroId, DADOS, AGORA)
    expect(() => atualizarOferta(banco, demoId, doOutro.id, { ...DADOS, titulo: 'Invadida' })).toThrow(ErroOferta)
    expect(() => excluirOferta(banco, demoId, doOutro.id)).toThrow(ErroOferta)
    expect(() => salvarTexto(banco, demoId, doOutro.id, 'texto', 'simulado')).toThrow(ErroOferta)
    expect(obterOferta(banco, outroId, doOutro.id)).toMatchObject({ titulo: 'Teclado mecânico', textoGerado: null })
  })

  it('ao trocar o link da oferta, o texto salvo passa a ter o link novo e nenhum rastro do antigo', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    salvarTexto(banco, demoId, oferta.id, `Teclado por R$ 179,90\nCompre: ${LINK}`, 'simulado')
    const novoLink = 'https://loja.example.com/oferta/novo-link?afiliado=outro'
    const nova = atualizarOferta(banco, demoId, oferta.id, { ...DADOS, linkAfiliado: novoLink })
    expect(nova.textoGerado).toContain(novoLink)
    expect(nova.textoGerado).not.toContain(LINK)
  })

  it('recusa trocar o link quando o texto salvo passaria de 2000 caracteres com o link novo, sem gravar nada', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    const salvo = salvarTexto(banco, demoId, oferta.id, `${'a'.repeat(1990 - LINK.length)} ${LINK}`, 'simulado')
    expect(salvo.textoGerado!.length).toBeLessThanOrEqual(2000)
    const novoLink = `https://loja.example.com/${'x'.repeat(300)}`
    expect(() => atualizarOferta(banco, demoId, oferta.id, { ...DADOS, titulo: 'Mudou', linkAfiliado: novoLink })).toThrow(`${MENSAGEM_TEXTO_LONGO} O novo link de afiliado não cabe no texto salvo: encurte o texto antes de trocar o link.`)
    expect(obterOferta(banco, demoId, oferta.id)).toMatchObject({ titulo: 'Teclado mecânico', linkAfiliado: LINK, textoGerado: salvo.textoGerado })
  })

  it('atualizar sem trocar o link não mexe no texto salvo, e sem texto salvo continua sem texto', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    expect(atualizarOferta(banco, demoId, oferta.id, { ...DADOS, titulo: 'Outro' }).textoGerado).toBeNull()
    const comTexto = salvarTexto(banco, demoId, oferta.id, 'Meu texto', 'simulado')
    expect(atualizarOferta(banco, demoId, oferta.id, { ...DADOS, titulo: 'Outro 2' }).textoGerado).toBe(comTexto.textoGerado)
  })

  it('exclui oferta sem agendamentos', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    excluirOferta(banco, demoId, oferta.id)
    expect(obterOferta(banco, demoId, oferta.id)).toBeUndefined()
  })

  it('recusa excluir oferta com agendamento (histórico preservado), com mensagem clara', () => {
    const comHistorico = listarOfertas(banco, demoId).find((o) => banco.select().from(agendamentos).where(eq(agendamentos.ofertaId, o.id)).get())!
    expect(() => excluirOferta(banco, demoId, comHistorico.id)).toThrow(/agendamentos ou histórico/)
    expect(obterOferta(banco, demoId, comHistorico.id)).toBeDefined()
  })

  it('excluir oferta inexistente é erro, não silêncio', () => {
    expect(() => excluirOferta(banco, demoId, 9999)).toThrow(ErroOferta)
  })
})

describe('serviço de ofertas: texto com IA', () => {
  it('gera pelo provedor simulado com o link da oferta, sem gravar', async () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    const gerado = await gerarTextoDaOferta(banco, demoId, oferta.id, { tom: 'animado' }, provedorSimulado)
    expect(gerado.provedor).toBe('simulado')
    expect(gerado.texto).toContain(LINK)
    expect(gerado.texto).toContain('R$ 179,90')
    expect(obterOferta(banco, demoId, oferta.id)?.textoGerado).toBeNull()
  })

  it('anexa o link correto quando a IA omite e troca quando a IA inventa', async () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    const omite: ProvedorIA = { nome: 'openrouter', gerarTexto: async () => 'Teclado por R$ 179,90' }
    const troca: ProvedorIA = { nome: 'openrouter', gerarTexto: async () => 'Teclado por R$ 179,90 em https://falso.example.org/x' }

    const a = await gerarTextoDaOferta(banco, demoId, oferta.id, { tom: 'direto' }, omite)
    const b = await gerarTextoDaOferta(banco, demoId, oferta.id, { tom: 'direto' }, troca)
    expect(a).toEqual({ texto: `Teclado por R$ 179,90\n\n${LINK}`, provedor: 'openrouter' })
    expect(b.texto).toBe(`Teclado por R$ 179,90 em ${LINK}`)
  })

  it('não gera para oferta de outro assinante e não chama o provedor', async () => {
    const doOutro = criarOferta(banco, outroId, DADOS, AGORA)
    const gerarTexto = vi.fn(async () => 'x')
    await expect(gerarTextoDaOferta(banco, demoId, doOutro.id, { tom: 'direto' }, { nome: 'simulado', gerarTexto })).rejects.toThrow(ErroOferta)
    expect(gerarTexto).not.toHaveBeenCalled()
  })

  it('deixa subir a falha do provedor e recusa texto vazio', async () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    const quebrado: ProvedorIA = {
      nome: 'openrouter',
      gerarTexto: async () => {
        throw new ErroProvedorIA('A IA recusou o pedido (HTTP 500).')
      },
    }
    await expect(gerarTextoDaOferta(banco, demoId, oferta.id, { tom: 'direto' }, quebrado)).rejects.toThrow(/HTTP 500/)
    const vazio: ProvedorIA = { nome: 'simulado', gerarTexto: async () => '  \n ' }
    await expect(gerarTextoDaOferta(banco, demoId, oferta.id, { tom: 'direto' }, vazio)).rejects.toBeInstanceOf(ErroProvedorIA)
  })

  it('recusa salvar quando o link anexado faz o texto passar de 2000 caracteres, sem gravar nada', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    expect(() => salvarTexto(banco, demoId, oferta.id, 'a'.repeat(1990), 'simulado')).toThrow(MENSAGEM_TEXTO_LONGO)
    expect(obterOferta(banco, demoId, oferta.id)?.textoGerado).toBeNull()
  })

  it('salva o texto editado com o provedor de origem e mantém o link da oferta', () => {
    const oferta = criarOferta(banco, demoId, DADOS, AGORA)
    const salva = salvarTexto(banco, demoId, oferta.id, 'Texto que eu mesmo escrevi', 'simulado', new Date('2026-12-04T13:00:00.000Z'))
    expect(salva.textoGerado).toBe(`Texto que eu mesmo escrevi\n\n${LINK}`)
    expect(salva.textoProvedor).toBe('simulado')
    expect(salva.atualizadaEm).toBe('2026-12-04T13:00:00.000Z')
  })
})
