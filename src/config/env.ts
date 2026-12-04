import { z } from 'zod'

/**
 * Único lugar do código que lê `process.env`.
 * Toda variável aqui precisa estar no `.env.example` (há teste que confere).
 * Valor vazio (`VAR=`) conta como ausente, para o `.env.example` copiado funcionar sem edição.
 */
const opcional = <T extends z.ZodType>(esquema: T) =>
  z.preprocess((valor) => (valor === '' ? undefined : valor), esquema)

export const CAMINHO_BANCO_PADRAO = 'data/ofertas.db'

/** `DATABASE_URL` é um caminho de arquivo; o prefixo `file:` (convenção comum) é aceito e removido. */
const caminhoBanco = z
  .string()
  .transform((valor) => valor.replace(/^file:/, ''))
  .refine((valor) => !/^[a-z][a-z0-9+.-]*:\/\//i.test(valor), {
    message: 'use um caminho de arquivo SQLite (ex.: data/ofertas.db), não uma URL de servidor',
  })

export const esquemaEnv = z
  .object({
    DATABASE_URL: opcional(caminhoBanco.default(CAMINHO_BANCO_PADRAO)),
    AI_PROVIDER: opcional(z.enum(['simulado', 'openrouter']).default('simulado')),
    OPENROUTER_API_KEY: opcional(z.string().optional()),
    OPENROUTER_MODEL: opcional(z.string().optional()),
    CANAIS_MODO: opcional(z.enum(['simulado', 'real']).default('simulado')),
    TELEGRAM_BOT_TOKEN: opcional(z.string().optional()),
  })
  .superRefine((e, ctx) => {
    // Modo real sem credencial falharia só no primeiro envio; aqui falha na subida, com mensagem clara.
    if (e.AI_PROVIDER === 'openrouter' && !e.OPENROUTER_API_KEY) {
      ctx.addIssue({ code: 'custom', path: ['OPENROUTER_API_KEY'], message: 'obrigatória com AI_PROVIDER=openrouter' })
    }
    if (e.CANAIS_MODO === 'real' && !e.TELEGRAM_BOT_TOKEN) {
      ctx.addIssue({ code: 'custom', path: ['TELEGRAM_BOT_TOKEN'], message: 'obrigatório com CANAIS_MODO=real' })
    }
  })

export type Env = z.infer<typeof esquemaEnv>

/** Valida um conjunto de variáveis; lança erro com a lista do que está inválido. */
export function lerEnv(fonte: Record<string, string | undefined>): Env {
  const resultado = esquemaEnv.safeParse(fonte)
  if (!resultado.success) {
    const problemas = resultado.error.issues.map((p) => `${p.path.join('.')}: ${p.message}`).join('; ')
    throw new Error(`Variáveis de ambiente inválidas: ${problemas}`)
  }
  return resultado.data
}

let envEmCache: Env | undefined

/** Variáveis do processo, validadas uma vez. */
export function env(): Env {
  envEmCache ??= lerEnv({
    DATABASE_URL: process.env.DATABASE_URL,
    AI_PROVIDER: process.env.AI_PROVIDER,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    OPENROUTER_MODEL: process.env.OPENROUTER_MODEL,
    CANAIS_MODO: process.env.CANAIS_MODO,
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  })
  return envEmCache
}

/** O selo "Modo demonstração" aparece quando a IA ou os canais estão simulados. */
export function emModoDemonstracao(e: Pick<Env, 'AI_PROVIDER' | 'CANAIS_MODO'>): boolean {
  return e.AI_PROVIDER === 'simulado' || e.CANAIS_MODO === 'simulado'
}
