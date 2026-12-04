import type { OfertaParaTexto, Tom } from '@/dominio/ofertas'

export const NOMES_PROVEDOR = ['simulado', 'openrouter'] as const
export type NomeProvedor = (typeof NOMES_PROVEDOR)[number]

export interface OpcoesTexto {
  tom: Tom
}

/** Provedor plugável de texto de divulgação. */
export interface ProvedorIA {
  readonly nome: NomeProvedor
  gerarTexto(oferta: OfertaParaTexto, opcoes: OpcoesTexto): Promise<string>
}

/** Falha do provedor com mensagem pronta para a tela (nunca contém chave nem corpo da resposta). */
export class ErroProvedorIA extends Error {
  constructor(mensagem: string, options?: ErrorOptions) {
    super(mensagem, options)
    this.name = 'ErroProvedorIA'
  }
}
