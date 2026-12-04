import { abrirBanco, aplicarMigrations, type Banco } from '@/db/cliente'

/** Banco SQLite em memória com as mesmas migrations do app. */
export function bancoDeTeste(): Banco {
  const banco = abrirBanco(':memory:')
  aplicarMigrations(banco)
  return banco
}
