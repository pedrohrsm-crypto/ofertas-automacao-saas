import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { textoSeloDemo } from '@/componentes/selo-demo-texto'
import { lerEnv } from '@/config/env'
import { prepararBancoDemo, type Banco } from '@/db/cliente'
import { agendamentos, canais, ofertas } from '@/db/schema'
import { semear } from '@/db/seed'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { MENSAGEM_SOMENTE_LEITURA } from '@/lib/somente-leitura'
import { bancoDeTeste } from './apoio'

// Modo `DEMO_SOMENTE_TELAS=1`: nenhuma ação grava; todas devolvem o aviso e o banco fica idêntico.

let banco: Banco

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('@/db/cliente', async (original) => ({ ...(await original<typeof import('@/db/cliente')>()), obterBanco: () => banco }))
vi.mock('@/lib/somente-leitura', async (original) => ({ ...(await original<typeof import('@/lib/somente-leitura')>()), somenteLeitura: () => true }))

const acoesOfertas = await import('@/app/ofertas/acoes')
const acoesAgendamentos = await import('@/app/agendamentos/acoes')
const acoesCanais = await import('@/app/canais/acoes')
const rotaFila = await import('@/app/api/fila/processar/route')
const { ESTADO_INICIAL_AGENDAR, ESTADO_INICIAL_PROCESSAR } = await import('@/app/agendamentos/estado')
const { ESTADO_INICIAL_CANAL } = await import('@/app/canais/estado')

const formulario = (campos: Record<string, string>) => {
  const f = new FormData()
  for (const [nome, valor] of Object.entries(campos)) f.append(nome, valor)
  return f
}

/** Tudo o que as ações poderiam mexer, numa foto comparável. */
const foto = () => ({
  ofertas: banco.select().from(ofertas).all(),
  canais: banco.select().from(canais).all(),
  agendamentos: banco.select().from(agendamentos).all(),
})

let antes: ReturnType<typeof foto>
let ofertaId: number
let canalId: number
let agendamentoId: number

beforeEach(() => {
  banco = bancoDeTeste()
  semear(banco, new Date())
  const demoId = obterAssinanteAtual(banco).id
  ofertaId = banco.select({ id: ofertas.id }).from(ofertas).where(eq(ofertas.assinanteId, demoId)).get()!.id
  canalId = banco.select({ id: canais.id }).from(canais).where(eq(canais.assinanteId, demoId)).get()!.id
  agendamentoId = banco.select({ id: agendamentos.id }).from(agendamentos).where(eq(agendamentos.status, 'pendente')).get()!.id
  antes = foto()
})

const DADOS_OFERTA = {
  titulo: 'Oferta nova',
  descricao: 'Descrição',
  loja: 'Loja Exemplo',
  precoOriginal: '100,00',
  precoOferta: '80,00',
  linkAfiliado: 'https://loja.example.com/x',
  cupom: '',
  imagemUrl: '',
}

describe('ações em modo somente leitura', () => {
  it('ofertas: criar, atualizar, gerar texto, salvar texto e excluir avisam e não gravam', async () => {
    const criar = await acoesOfertas.criarOfertaAction({ erros: {}, mensagem: null, sucesso: false, valores: DADOS_OFERTA }, formulario(DADOS_OFERTA))
    expect(criar).toMatchObject({ erros: {}, mensagem: MENSAGEM_SOMENTE_LEITURA, sucesso: false, valores: DADOS_OFERTA })

    const atualizar = await acoesOfertas.atualizarOfertaAction(ofertaId, { erros: {}, mensagem: null, sucesso: false, valores: DADOS_OFERTA }, formulario({ ...DADOS_OFERTA, titulo: 'Mudou' }))
    expect(atualizar).toMatchObject({ mensagem: MENSAGEM_SOMENTE_LEITURA, sucesso: false })

    const gerar = await acoesOfertas.gerarTextoAction(ofertaId, { texto: null, provedor: null, erro: null, versao: 0 }, formulario({ tom: 'direto' }))
    expect(gerar.erro).toBe(MENSAGEM_SOMENTE_LEITURA)
    expect(gerar.texto).toBeNull()

    const salvar = await acoesOfertas.salvarTextoAction(ofertaId, { erro: null, mensagem: null, texto: null, versao: 0 }, formulario({ texto: 'Texto', provedor: 'simulado' }))
    expect(salvar.erro).toBe(MENSAGEM_SOMENTE_LEITURA)
    expect(salvar.mensagem).toBeNull()

    expect(await acoesOfertas.excluirOfertaAction(ofertaId)).toEqual({ erro: MENSAGEM_SOMENTE_LEITURA })
    expect(foto()).toEqual(antes)
  })

  it('agendamentos: agendar, cancelar e processar a fila avisam e não gravam', async () => {
    const agendar = await acoesAgendamentos.agendarOfertaAction(ofertaId, ESTADO_INICIAL_AGENDAR, formulario({ canal: String(canalId), quando: 'agora' }))
    expect(agendar.erro).toBe(MENSAGEM_SOMENTE_LEITURA)
    expect(agendar.mensagem).toBeNull()
    expect(agendar.versao).toBe(ESTADO_INICIAL_AGENDAR.versao)

    expect(await acoesAgendamentos.cancelarAgendamentoAction(agendamentoId)).toEqual({ erro: MENSAGEM_SOMENTE_LEITURA })

    const fila = await acoesAgendamentos.processarFilaAction(ESTADO_INICIAL_PROCESSAR)
    expect(fila).toMatchObject({ erro: MENSAGEM_SOMENTE_LEITURA, mensagem: null })
    expect(foto()).toEqual(antes)
  })

  it('canais: criar, ativar/desativar e excluir avisam e não gravam', async () => {
    const criar = await acoesCanais.criarCanalAction(ESTADO_INICIAL_CANAL, formulario({ tipo: 'telegram', nome: 'Outro canal', destino: '@outro_demo' }))
    expect(criar).toMatchObject({ mensagem: MENSAGEM_SOMENTE_LEITURA, sucesso: false, versao: ESTADO_INICIAL_CANAL.versao })
    expect(criar.valores).toMatchObject({ nome: 'Outro canal', destino: '@outro_demo' })

    expect(await acoesCanais.definirCanalAtivoAction(canalId, false)).toEqual({ erro: MENSAGEM_SOMENTE_LEITURA })
    expect(await acoesCanais.excluirCanalAction(canalId)).toEqual({ erro: MENSAGEM_SOMENTE_LEITURA })
    expect(foto()).toEqual(antes)
  })

  it('rota /api/fila/processar recusa com o aviso e não processa a fila', async () => {
    const pedido = new Request('http://localhost/api/fila/processar', { method: 'POST', headers: { origin: 'http://localhost', host: 'localhost' } })
    const resposta = await rotaFila.POST(pedido)
    expect(resposta.status).toBe(403)
    expect(await resposta.json()).toEqual({ erro: MENSAGEM_SOMENTE_LEITURA })
    expect(foto()).toEqual(antes)
  })
})

describe('selo e env do modo somente leitura', () => {
  it('o selo diz que é somente leitura', () => {
    const partes = { iaSimulada: true, canaisSimulados: ['telegram', 'whatsapp', 'instagram', 'facebook'] as const, totalCanais: 4, somenteLeitura: true }
    expect(textoSeloDemo(partes)).toBe('Demonstração somente leitura: nada é gravado e os envios são simulados')
  })

  it('DEMO_SOMENTE_TELAS vale 0 por padrão e aceita só 0 ou 1', () => {
    expect(lerEnv({}).DEMO_SOMENTE_TELAS).toBe('0')
    expect(lerEnv({ DEMO_SOMENTE_TELAS: '' }).DEMO_SOMENTE_TELAS).toBe('0')
    expect(lerEnv({ DEMO_SOMENTE_TELAS: '1' }).DEMO_SOMENTE_TELAS).toBe('1')
    expect(() => lerEnv({ DEMO_SOMENTE_TELAS: 'sim' })).toThrow(/DEMO_SOMENTE_TELAS/)
  })
})

describe('prepararBancoDemo', () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'ofertas-demo-teste-'))
  afterAll(() => fs.rmSync(pasta, { recursive: true, force: true }))

  it('cria o arquivo, aplica as migrations e semeia, sem a pasta data/ existir; reabrir não duplica', () => {
    const arquivo = path.join(pasta, 'sub', 'demo.db')
    const primeiro = prepararBancoDemo(arquivo)
    const total = primeiro.select().from(ofertas).all().length
    expect(total).toBeGreaterThan(0)
    expect(obterAssinanteAtual(primeiro).email).toBe('demo@exemplo.com')
    primeiro.$client.close()

    const segundo = prepararBancoDemo(arquivo)
    expect(segundo.select().from(ofertas).all().length).toBe(total)
    segundo.$client.close()
  })
})
