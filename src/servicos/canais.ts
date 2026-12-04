import { and, asc, eq, sql } from 'drizzle-orm'
import type { Banco } from '@/db/cliente'
import { conferirLinhas } from '@/db/conferir'
import { agendamentos, canais, type Canal } from '@/db/schema'
import type { DadosCanal } from '@/dominio/canais'

/** Erro com mensagem própria para a tela (canal inexistente, exclusão bloqueada...). */
export class ErroCanal extends Error {
  constructor(mensagem: string) {
    super(mensagem)
    this.name = 'ErroCanal'
  }
}

/** Toda consulta filtra pelo assinante: um canal de outro assinante é "não encontrado". */
const doCanal = (assinanteId: number, id: number) => and(eq(canais.id, id), eq(canais.assinanteId, assinanteId))

export function listarCanais(banco: Banco, assinanteId: number): Canal[] {
  return banco.select().from(canais).where(eq(canais.assinanteId, assinanteId)).orderBy(asc(canais.nome), asc(canais.id)).all()
}

export function obterCanal(banco: Banco, assinanteId: number, id: number): Canal | undefined {
  return banco.select().from(canais).where(doCanal(assinanteId, id)).get()
}

function exigirCanal(banco: Banco, assinanteId: number, id: number): Canal {
  const canal = obterCanal(banco, assinanteId, id)
  if (!canal) throw new ErroCanal(`Canal ${id} não encontrado.`)
  return canal
}

export function criarCanal(banco: Banco, assinanteId: number, dados: DadosCanal): Canal {
  const [canal] = banco
    .insert(canais)
    .values({ ...dados, assinanteId, ativo: true })
    .returning()
    .all()
  if (!canal) throw new Error('criarCanal: o canal não foi gravado.')
  return canal
}

/** Ativa ou desativa. Agendamentos pendentes de um canal desativado falham no processamento, com mensagem. */
export function definirCanalAtivo(banco: Banco, assinanteId: number, id: number, ativo: boolean): Canal {
  exigirCanal(banco, assinanteId, id)
  const resultado = banco.update(canais).set({ ativo }).where(doCanal(assinanteId, id)).run()
  conferirLinhas(resultado.changes, 1, `definirCanalAtivo ${id}`)
  return exigirCanal(banco, assinanteId, id)
}

/** Canal com agendamento (mesmo cancelado) tem histórico e não é apagado (`restrict` no schema): desative. */
export function excluirCanal(banco: Banco, assinanteId: number, id: number): void {
  exigirCanal(banco, assinanteId, id)
  const contagem = banco.select({ n: sql<number>`count(*)` }).from(agendamentos).where(eq(agendamentos.canalId, id)).get()
  if ((contagem?.n ?? 0) > 0) {
    throw new ErroCanal('Este canal já tem agendamentos ou histórico de envio e não pode ser excluído. Desative-o.')
  }
  const resultado = banco.delete(canais).where(doCanal(assinanteId, id)).run()
  conferirLinhas(resultado.changes, 1, `excluirCanal ${id}`)
}
