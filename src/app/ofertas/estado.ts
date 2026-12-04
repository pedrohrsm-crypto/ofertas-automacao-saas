/** Estado devolvido pelas ações de formulário (useActionState). Sem `'use server'`: tipos e constantes. */
export const CAMPOS_OFERTA = ['titulo', 'descricao', 'loja', 'precoOriginal', 'precoOferta', 'linkAfiliado', 'cupom', 'imagemUrl'] as const
export type CampoOferta = (typeof CAMPOS_OFERTA)[number]

export interface EstadoFormularioOferta {
  erros: Partial<Record<CampoOferta, string>>
  /** Mensagem geral (sucesso ou falha que não é de um campo). */
  mensagem: string | null
  sucesso: boolean
  /** Valores digitados, para o formulário não perder o que a pessoa escreveu quando há erro. */
  valores: Record<CampoOferta, string>
}

export const VALORES_VAZIOS: Record<CampoOferta, string> = {
  titulo: '',
  descricao: '',
  loja: '',
  precoOriginal: '',
  precoOferta: '',
  linkAfiliado: '',
  cupom: '',
  imagemUrl: '',
}

export interface EstadoTexto {
  /** Texto gerado a mostrar no campo; muda a cada geração (`versao`) para o campo ser recriado. */
  texto: string | null
  provedor: 'simulado' | 'openrouter' | null
  erro: string | null
  versao: number
}

export interface EstadoSalvarTexto {
  erro: string | null
  mensagem: string | null
}
