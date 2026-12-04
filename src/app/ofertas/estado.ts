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
  /** Texto gerado a mostrar no campo; `versao` (instante da geração, 0 no início) recria o campo a cada geração. */
  texto: string | null
  provedor: 'simulado' | 'openrouter' | null
  erro: string | null
  versao: number
}

export interface EstadoSalvarTexto {
  erro: string | null
  mensagem: string | null
  /** Texto exatamente como foi gravado; `versao` (instante do salvamento, 0 no início) diz qual dos dois estados é o mais novo. */
  texto: string | null
  versao: number
}
