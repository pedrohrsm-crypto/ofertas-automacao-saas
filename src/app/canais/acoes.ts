'use server'

import { revalidatePath } from 'next/cache'
import { obterBanco } from '@/db/cliente'
import { esquemaCanal } from '@/dominio/canais'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { MENSAGEM_SOMENTE_LEITURA, somenteLeitura } from '@/lib/somente-leitura'
import { criarCanal, definirCanalAtivo, ErroCanal, excluirCanal } from '@/servicos/canais'
import { CAMPOS_CANAL, ESTADO_INICIAL_CANAL, type CampoCanal, type EstadoAcaoCanal, type EstadoFormularioCanal } from './estado'

// Toda entrada vem de FormData e é validada com zod antes de chegar ao serviço.
// O assinante vem de `obterAssinanteAtual()`, nunca do formulário.

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroCanal) return erro.message
  console.error('Falha inesperada nos canais:', erro)
  return 'Algo deu errado. Tente de novo.'
}

function idValido(id: number): boolean {
  return Number.isSafeInteger(id) && id > 0
}

export async function criarCanalAction(anterior: EstadoFormularioCanal, formData: FormData): Promise<EstadoFormularioCanal> {
  const valores = { ...ESTADO_INICIAL_CANAL.valores }
  for (const campo of CAMPOS_CANAL) {
    const valor = formData.get(campo)
    valores[campo] = typeof valor === 'string' ? valor : ''
  }
  if (somenteLeitura()) return { erros: {}, mensagem: MENSAGEM_SOMENTE_LEITURA, sucesso: false, valores, versao: anterior.versao }
  const lido = esquemaCanal.safeParse(valores)
  if (!lido.success) {
    const erros: EstadoFormularioCanal['erros'] = {}
    for (const problema of lido.error.issues) {
      const campo = problema.path[0]
      if (typeof campo === 'string' && (CAMPOS_CANAL as readonly string[]).includes(campo)) erros[campo as CampoCanal] ??= problema.message
    }
    return { erros, mensagem: 'Corrija os campos indicados.', sucesso: false, valores, versao: anterior.versao }
  }

  try {
    criarCanal(obterBanco(), obterAssinanteAtual().id, lido.data)
  } catch (erro) {
    return { erros: {}, mensagem: mensagemDeErro(erro), sucesso: false, valores, versao: anterior.versao }
  }
  revalidatePath('/canais')
  return { ...ESTADO_INICIAL_CANAL, mensagem: `Canal "${lido.data.nome}" cadastrado.`, sucesso: true, versao: anterior.versao + 1 }
}

export async function definirCanalAtivoAction(id: number, ativo: boolean): Promise<EstadoAcaoCanal> {
  if (somenteLeitura()) return { erro: MENSAGEM_SOMENTE_LEITURA }
  if (!idValido(id)) return { erro: 'Canal inválido.' }
  // Server action é chamada pela rede: o tipo `boolean` não vale em execução (o banco gravaria "false" como texto).
  if (typeof ativo !== 'boolean') return { erro: 'Valor inválido para ativar ou desativar o canal.' }
  try {
    definirCanalAtivo(obterBanco(), obterAssinanteAtual().id, id, ativo)
  } catch (erro) {
    return { erro: mensagemDeErro(erro) }
  }
  revalidatePath('/canais')
  return { erro: null }
}

export async function excluirCanalAction(id: number): Promise<EstadoAcaoCanal> {
  if (somenteLeitura()) return { erro: MENSAGEM_SOMENTE_LEITURA }
  if (!idValido(id)) return { erro: 'Canal inválido.' }
  try {
    excluirCanal(obterBanco(), obterAssinanteAtual().id, id)
  } catch (erro) {
    return { erro: mensagemDeErro(erro) }
  }
  revalidatePath('/canais')
  return { erro: null }
}
