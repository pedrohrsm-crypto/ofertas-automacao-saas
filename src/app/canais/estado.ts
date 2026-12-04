/** Estado devolvido pelas ações de formulário (useActionState). Sem `'use server'`: tipos e constantes. */
export const CAMPOS_CANAL = ['tipo', 'nome', 'destino'] as const
export type CampoCanal = (typeof CAMPOS_CANAL)[number]

export interface EstadoFormularioCanal {
  erros: Partial<Record<CampoCanal, string>>
  mensagem: string | null
  sucesso: boolean
  valores: Record<CampoCanal, string>
  /** Muda a cada cadastro bem-sucedido, para o formulário voltar vazio. */
  versao: number
}

export const ESTADO_INICIAL_CANAL: EstadoFormularioCanal = {
  erros: {},
  mensagem: null,
  sucesso: false,
  valores: { tipo: 'telegram', nome: '', destino: '' },
  versao: 0,
}

export interface EstadoAcaoCanal {
  erro: string | null
}
