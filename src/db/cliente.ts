import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import Database from 'better-sqlite3'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { env } from '@/config/env'
import { semear } from './seed'
import * as schema from './schema'

export type Banco = BetterSQLite3Database<typeof schema> & { $client: Database.Database }

export const PASTA_MIGRATIONS = path.resolve(process.cwd(), 'drizzle')

/** Abre um banco SQLite (arquivo ou `:memory:`) com chaves estrangeiras ligadas. */
export function abrirBanco(caminho: string): Banco {
  if (caminho !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(caminho)), { recursive: true })
  }
  const conexao = new Database(caminho)
  conexao.pragma('foreign_keys = ON')
  if (caminho !== ':memory:') conexao.pragma('journal_mode = WAL')
  return drizzle(conexao, { schema })
}

/** Aplica as migrations versionadas em `drizzle/` (as mesmas no app, nos scripts e nos testes). */
export function aplicarMigrations(banco: Banco): void {
  migrate(banco, { migrationsFolder: PASTA_MIGRATIONS })
}

/** Arquivo do banco da demonstração só de telas: `/tmp` é o único lugar gravável numa função serverless. */
export const CAMINHO_BANCO_DEMO = path.join(os.tmpdir(), 'ofertas-demo.db')

/** Abre o banco da demonstração: cria o arquivo (e a pasta), aplica as migrations e semeia; reabrir não duplica o seed. */
export function prepararBancoDemo(caminho: string = CAMINHO_BANCO_DEMO): Banco {
  const banco = abrirBanco(caminho)
  aplicarMigrations(banco)
  semear(banco)
  return banco
}

const global = globalThis as typeof globalThis & { __bancoOfertas?: Banco }

/** Banco do app (um por processo; sobrevive ao recarregamento do `next dev`). */
export function obterBanco(): Banco {
  global.__bancoOfertas ??= env().DEMO_SOMENTE_TELAS === '1' ? prepararBancoDemo() : abrirBanco(env().DATABASE_URL)
  return global.__bancoOfertas
}
