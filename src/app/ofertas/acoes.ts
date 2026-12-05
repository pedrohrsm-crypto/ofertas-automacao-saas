'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ErroProvedorIA, NOMES_PROVEDOR, obterProvedorIA } from '@/adaptadores/ia'
import { obterBanco } from '@/db/cliente'
import { esquemaOferta, esquemaTexto, TOM_PADRAO, TONS } from '@/dominio/ofertas'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { MENSAGEM_SOMENTE_LEITURA, somenteLeitura } from '@/lib/somente-leitura'
import { atualizarOferta, criarOferta, ErroOferta, excluirOferta, gerarTextoDaOferta, salvarTexto } from '@/servicos/ofertas'
import { CAMPOS_OFERTA, VALORES_VAZIOS, type CampoOferta, type EstadoFormularioOferta, type EstadoSalvarTexto, type EstadoTexto } from './estado'

// Toda entrada vem de FormData e é validada com zod antes de chegar ao serviço.
// O assinante vem de `obterAssinanteAtual()`, nunca do formulário.

function valoresDoFormulario(formData: FormData): Record<CampoOferta, string> {
  const valores = { ...VALORES_VAZIOS }
  for (const campo of CAMPOS_OFERTA) {
    const valor = formData.get(campo)
    valores[campo] = typeof valor === 'string' ? valor : ''
  }
  return valores
}

function lerOferta(formData: FormData): { valores: Record<CampoOferta, string> } & ({ ok: true; dados: ReturnType<typeof esquemaOferta.parse> } | { ok: false; erros: EstadoFormularioOferta['erros'] }) {
  const valores = valoresDoFormulario(formData)
  const resultado = esquemaOferta.safeParse(valores)
  if (resultado.success) return { valores, ok: true, dados: resultado.data }
  const erros: EstadoFormularioOferta['erros'] = {}
  for (const problema of resultado.error.issues) {
    const campo = problema.path[0]
    if (typeof campo === 'string' && (CAMPOS_OFERTA as readonly string[]).includes(campo)) {
      erros[campo as CampoOferta] ??= problema.message
    }
  }
  return { valores, ok: false, erros }
}

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroOferta || erro instanceof ErroProvedorIA) return erro.message
  console.error('Falha inesperada nas ofertas:', erro)
  return 'Algo deu errado. Tente de novo.'
}

function idValido(id: number): boolean {
  return Number.isSafeInteger(id) && id > 0
}

export async function criarOfertaAction(_anterior: EstadoFormularioOferta, formData: FormData): Promise<EstadoFormularioOferta> {
  if (somenteLeitura()) return { erros: {}, mensagem: MENSAGEM_SOMENTE_LEITURA, sucesso: false, valores: valoresDoFormulario(formData) }
  const lida = lerOferta(formData)
  if (!lida.ok) return { erros: lida.erros, mensagem: 'Corrija os campos indicados.', sucesso: false, valores: lida.valores }

  let idCriado: number
  try {
    idCriado = criarOferta(obterBanco(), obterAssinanteAtual().id, lida.dados).id
  } catch (erro) {
    return { erros: {}, mensagem: mensagemDeErro(erro), sucesso: false, valores: lida.valores }
  }
  revalidatePath('/ofertas')
  redirect(`/ofertas/${idCriado}`)
}

export async function atualizarOfertaAction(id: number, _anterior: EstadoFormularioOferta, formData: FormData): Promise<EstadoFormularioOferta> {
  if (somenteLeitura()) return { erros: {}, mensagem: MENSAGEM_SOMENTE_LEITURA, sucesso: false, valores: valoresDoFormulario(formData) }
  const lida = lerOferta(formData)
  if (!idValido(id)) return { erros: {}, mensagem: 'Oferta inválida.', sucesso: false, valores: lida.valores }
  if (!lida.ok) return { erros: lida.erros, mensagem: 'Corrija os campos indicados.', sucesso: false, valores: lida.valores }

  try {
    atualizarOferta(obterBanco(), obterAssinanteAtual().id, id, lida.dados)
  } catch (erro) {
    return { erros: {}, mensagem: mensagemDeErro(erro), sucesso: false, valores: lida.valores }
  }
  revalidatePath('/ofertas')
  revalidatePath(`/ofertas/${id}`)
  return { erros: {}, mensagem: 'Oferta atualizada.', sucesso: true, valores: lida.valores }
}

export async function gerarTextoAction(id: number, anterior: EstadoTexto, formData: FormData): Promise<EstadoTexto> {
  const tom = TONS.find((t) => t === formData.get('tom')) ?? TOM_PADRAO
  const falha = (erro: string): EstadoTexto => ({ ...anterior, erro, versao: anterior.versao })
  if (somenteLeitura()) return falha(MENSAGEM_SOMENTE_LEITURA)
  if (!idValido(id)) return falha('Oferta inválida.')

  try {
    const { provedor } = obterProvedorIA()
    const gerado = await gerarTextoDaOferta(obterBanco(), obterAssinanteAtual().id, id, { tom }, provedor)
    return { texto: gerado.texto, provedor: gerado.provedor, erro: null, versao: Date.now() }
  } catch (erro) {
    return falha(mensagemDeErro(erro))
  }
}

export async function salvarTextoAction(id: number, anterior: EstadoSalvarTexto, formData: FormData): Promise<EstadoSalvarTexto> {
  const falha = (erro: string): EstadoSalvarTexto => ({ ...anterior, erro, mensagem: null })
  if (somenteLeitura()) return falha(MENSAGEM_SOMENTE_LEITURA)
  if (!idValido(id)) return falha('Oferta inválida.')
  const texto = esquemaTexto.safeParse(formData.get('texto'))
  if (!texto.success) return falha(texto.error.issues[0]?.message ?? 'Texto inválido.')
  const provedor = NOMES_PROVEDOR.find((p) => p === formData.get('provedor')) ?? 'simulado'

  let gravado: string
  try {
    gravado = salvarTexto(obterBanco(), obterAssinanteAtual().id, id, texto.data, provedor).textoGerado ?? texto.data
  } catch (erro) {
    return falha(mensagemDeErro(erro))
  }
  revalidatePath('/ofertas')
  revalidatePath(`/ofertas/${id}`)
  // Devolve o texto como foi gravado (o link de afiliado pode ter sido anexado) para o campo mostrar o mesmo que o banco tem.
  const mensagem = gravado === texto.data ? 'Texto salvo.' : 'Texto salvo. O link de afiliado da oferta foi mantido no texto.'
  return { erro: null, mensagem, texto: gravado, versao: Date.now() }
}

export async function excluirOfertaAction(id: number): Promise<{ erro: string | null }> {
  if (somenteLeitura()) return { erro: MENSAGEM_SOMENTE_LEITURA }
  if (!idValido(id)) return { erro: 'Oferta inválida.' }
  try {
    excluirOferta(obterBanco(), obterAssinanteAtual().id, id)
  } catch (erro) {
    return { erro: mensagemDeErro(erro) }
  }
  revalidatePath('/ofertas')
  redirect('/ofertas')
}
