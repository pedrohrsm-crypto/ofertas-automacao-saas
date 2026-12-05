import { env } from '@/config/env'

/** Aviso único das ações que gravam quando o app roda como demonstração só de telas. */
export const MENSAGEM_SOMENTE_LEITURA = 'Demonstração somente leitura: nada é gravado aqui. Rode o projeto na sua máquina para usar esta função (veja o README).'

/** `DEMO_SOMENTE_TELAS=1`: o app mostra as telas com o seed, mas nenhuma ação grava, gera texto nem envia. */
export function somenteLeitura(): boolean {
  return env().DEMO_SOMENTE_TELAS === '1'
}
