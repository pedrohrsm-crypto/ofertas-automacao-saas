import { and, desc, eq, sql } from 'drizzle-orm'
import { ErroProvedorIA, type ProvedorIA } from '@/adaptadores/ia'
import type { NomeProvedor } from '@/adaptadores/ia'
import type { Banco } from '@/db/cliente'
import { conferirLinhas } from '@/db/conferir'
import { agendamentos, ofertas, type Oferta } from '@/db/schema'
import { garantirLinkAfiliado, TEXTO_MAXIMO, type DadosOferta, type Tom } from '@/dominio/ofertas'

/** Erro com mensagem própria para a tela (oferta inexistente, exclusão bloqueada...). */
export class ErroOferta extends Error {
  constructor(mensagem: string) {
    super(mensagem)
    this.name = 'ErroOferta'
  }
}

const naoEncontrada = (id: number) => new ErroOferta(`Oferta ${id} não encontrada.`)

/** Toda consulta filtra pelo assinante: uma oferta de outro assinante é "não encontrada". */
const daOferta = (assinanteId: number, id: number) => and(eq(ofertas.id, id), eq(ofertas.assinanteId, assinanteId))

export function listarOfertas(banco: Banco, assinanteId: number): Oferta[] {
  return banco.select().from(ofertas).where(eq(ofertas.assinanteId, assinanteId)).orderBy(desc(ofertas.criadaEm), desc(ofertas.id)).all()
}

export function obterOferta(banco: Banco, assinanteId: number, id: number): Oferta | undefined {
  return banco.select().from(ofertas).where(daOferta(assinanteId, id)).get()
}

function exigirOferta(banco: Banco, assinanteId: number, id: number): Oferta {
  const oferta = obterOferta(banco, assinanteId, id)
  if (!oferta) throw naoEncontrada(id)
  return oferta
}

export function criarOferta(banco: Banco, assinanteId: number, dados: DadosOferta, agora: Date = new Date()): Oferta {
  const criada = agora.toISOString()
  const [oferta] = banco
    .insert(ofertas)
    .values({ ...dados, assinanteId, criadaEm: criada, atualizadaEm: criada })
    .returning()
    .all()
  if (!oferta) throw new Error('criarOferta: a oferta não foi gravada.')
  return oferta
}

export function atualizarOferta(banco: Banco, assinanteId: number, id: number, dados: DadosOferta, agora: Date = new Date()): Oferta {
  const atual = exigirOferta(banco, assinanteId, id)
  // O texto salvo nunca fica com o link de afiliado antigo: ao trocar o link da oferta, o texto acompanha.
  const textoGerado = atual.textoGerado !== null && atual.linkAfiliado !== dados.linkAfiliado ? garantirLinkAfiliado(atual.textoGerado, dados.linkAfiliado) : atual.textoGerado
  if (textoGerado !== null && textoGerado.length > TEXTO_MAXIMO) {
    throw new ErroOferta(`Com o novo link de afiliado, o texto salvo passa de ${TEXTO_MAXIMO} caracteres. Encurte o texto antes de trocar o link.`)
  }
  const resultado = banco
    .update(ofertas)
    .set({ ...dados, textoGerado, atualizadaEm: agora.toISOString() })
    .where(daOferta(assinanteId, id))
    .run()
  conferirLinhas(resultado.changes, 1, `atualizarOferta ${id}`)
  return exigirOferta(banco, assinanteId, id)
}

/**
 * Oferta com agendamento (mesmo cancelado) tem histórico e não é apagada: o schema usa `restrict`.
 * Aqui a regra vira mensagem clara em vez de erro de chave estrangeira.
 */
export function excluirOferta(banco: Banco, assinanteId: number, id: number): void {
  exigirOferta(banco, assinanteId, id)
  const [contagem] = banco.select({ n: sql<number>`count(*)` }).from(agendamentos).where(eq(agendamentos.ofertaId, id)).all()
  if ((contagem?.n ?? 0) > 0) {
    throw new ErroOferta('Esta oferta já tem agendamentos ou histórico de envio e não pode ser excluída.')
  }
  const resultado = banco.delete(ofertas).where(daOferta(assinanteId, id)).run()
  conferirLinhas(resultado.changes, 1, `excluirOferta ${id}`)
}

export interface TextoGerado {
  texto: string
  provedor: NomeProvedor
}

/**
 * Gera o texto pelo provedor e garante que o link de afiliado é o da oferta (a IA pode omitir ou trocar).
 * Não grava: o assinante revisa e salva com `salvarTexto`. Falha do provedor sobe como `ErroProvedorIA`.
 */
export async function gerarTextoDaOferta(
  banco: Banco,
  assinanteId: number,
  id: number,
  opcoes: { tom: Tom },
  provedor: ProvedorIA,
): Promise<TextoGerado> {
  const oferta = exigirOferta(banco, assinanteId, id)
  const bruto = await provedor.gerarTexto(oferta, opcoes)
  if (bruto.trim() === '') throw new ErroProvedorIA('O provedor devolveu um texto vazio.')
  return { texto: garantirLinkAfiliado(bruto, oferta.linkAfiliado), provedor: provedor.nome }
}

/** Grava o texto revisado pelo assinante; o link de afiliado da oferta continua obrigatório no texto. */
export function salvarTexto(
  banco: Banco,
  assinanteId: number,
  id: number,
  texto: string,
  provedor: NomeProvedor,
  agora: Date = new Date(),
): Oferta {
  const oferta = exigirOferta(banco, assinanteId, id)
  const final = garantirLinkAfiliado(texto, oferta.linkAfiliado)
  if (final.length > TEXTO_MAXIMO) {
    throw new ErroOferta(`Com o link de afiliado da oferta, o texto passa de ${TEXTO_MAXIMO} caracteres. Encurte o texto.`)
  }
  const resultado = banco
    .update(ofertas)
    .set({ textoGerado: final, textoProvedor: provedor, atualizadaEm: agora.toISOString() })
    .where(daOferta(assinanteId, id))
    .run()
  conferirLinhas(resultado.changes, 1, `salvarTexto ${id}`)
  return exigirOferta(banco, assinanteId, id)
}
