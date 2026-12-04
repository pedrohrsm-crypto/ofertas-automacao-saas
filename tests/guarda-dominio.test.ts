import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

/** Guarda do domínio puro: o ESLint real, com a config do projeto, reprova as variantes de import proibido. */
const eslint = new ESLint({ cwd: import.meta.dirname + '/..' })

async function regrasVioladas(codigo: string, arquivo = 'src/dominio/exemplo.ts'): Promise<string[]> {
  const [resultado] = await eslint.lintText(codigo, { filePath: arquivo })
  return (resultado?.messages ?? []).map((m) => m.ruleId ?? 'erro-de-sintaxe')
}

describe('guarda do domínio puro (eslint)', () => {
  it.each([
    ["import { headers } from 'next/headers'\nexport const a = headers", 'next/*'],
    ["import Link from 'next'\nexport const a = Link", 'next'],
    ["import { obterBanco } from '@/db/cliente'\nexport const a = obterBanco", '@/db/*'],
    ["import { obterBanco } from '../db/cliente'\nexport const a = obterBanco", 'relativo para db'],
    ["import Database from 'better-sqlite3'\nexport const a = Database", 'better-sqlite3'],
    ["import { eq } from 'drizzle-orm'\nexport const a = eq", 'drizzle-orm'],
    ["import { sql } from 'drizzle-orm/sqlite-core'\nexport const a = sql", 'drizzle-orm/*'],
    ["import { x } from '@/adaptadores/ia'\nexport const a = x", '@/adaptadores/*'],
    ["export const a = () => fetch('https://exemplo.com')", 'fetch global'],
  ])('reprova %s (%s)', async (codigo) => {
    const regras = await regrasVioladas(codigo)
    expect(regras.some((r) => r === 'no-restricted-imports' || r === 'no-restricted-globals')).toBe(true)
  })

  it('aceita domínio que só importa zod e outros arquivos do domínio', async () => {
    expect(await regrasVioladas("import { z } from 'zod'\nimport { TONS } from './ofertas'\nexport const a = [z, TONS]")).toEqual([])
  })

  it('não restringe fora de src/dominio (adaptadores podem usar fetch)', async () => {
    expect(await regrasVioladas("export const a = () => fetch('https://exemplo.com')", 'src/adaptadores/ia/exemplo.ts')).toEqual([])
  })
})
