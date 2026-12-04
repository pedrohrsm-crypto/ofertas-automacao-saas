import { eq } from 'drizzle-orm'
import { obterBanco, type Banco } from '@/db/cliente'
import { assinantes, planos, type Assinante, type Plano } from '@/db/schema'
import { EMAIL_ASSINANTE_DEMO } from '@/db/demo'

export interface AssinanteAtual extends Assinante {
  plano: Plano
}

/**
 * Sem login real (decisão D4): o assinante atual é sempre o assinante demo do seed.
 * Todo serviço filtra pelo `id` devolvido aqui.
 */
export function obterAssinanteAtual(banco: Banco = obterBanco()): AssinanteAtual {
  const linha = banco
    .select({ assinante: assinantes, plano: planos })
    .from(assinantes)
    .innerJoin(planos, eq(planos.id, assinantes.planoId))
    .where(eq(assinantes.email, EMAIL_ASSINANTE_DEMO))
    .get()
  if (!linha) {
    throw new Error('Assinante demo não encontrado. Rode `npm run setup` para criar o banco e o seed.')
  }
  return { ...linha.assinante, plano: linha.plano }
}
