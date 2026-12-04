import { defineConfig } from 'drizzle-kit'

// Só o `db:generate` usa este arquivo (gera SQL a partir do schema; não abre o banco).
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
})
