import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { emModoDemonstracao, esquemaEnv, lerEnv } from '@/config/env'

const RAIZ = path.resolve(import.meta.dirname, '..')

/** Variáveis da própria plataforma (CI, Node), que não são configuração do app. */
const VARIAVEIS_DA_PLATAFORMA = new Set(['CI', 'NODE_ENV'])

const PASTAS_DE_CODIGO = ['src', 'scripts', 'tests', 'e2e']
const ARQUIVOS_NA_RAIZ = /\.(config\.(ts|mts|mjs|js))$/

function variaveisDoEnvExample(): Set<string> {
  const texto = fs.readFileSync(path.join(RAIZ, '.env.example'), 'utf8')
  const nomes = texto
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#'))
    .map((l) => l.split('=')[0]!.trim())
  return new Set(nomes)
}

function arquivosDeCodigo(): string[] {
  const lista: string[] = []
  const andar = (pasta: string) => {
    for (const item of fs.readdirSync(pasta, { withFileTypes: true })) {
      const caminho = path.join(pasta, item.name)
      if (item.isDirectory()) andar(caminho)
      else if (/\.(ts|tsx|mts|mjs|js)$/.test(item.name)) lista.push(caminho)
    }
  }
  for (const p of PASTAS_DE_CODIGO) andar(path.join(RAIZ, p))
  for (const nome of fs.readdirSync(RAIZ)) if (ARQUIVOS_NA_RAIZ.test(nome)) lista.push(path.join(RAIZ, nome))
  return lista
}

/** Acha `process.env.X`, `process.env['X']` e desestruturação `const { X } = process.env`. */
function variaveisLidas(codigo: string): string[] {
  const achadas = new Set<string>()
  for (const m of codigo.matchAll(/process\.env\.([A-Za-z_][A-Za-z0-9_]*)/g)) achadas.add(m[1]!)
  for (const m of codigo.matchAll(/process\.env\[\s*['"`]([A-Za-z_][A-Za-z0-9_]*)['"`]\s*\]/g)) achadas.add(m[1]!)
  for (const m of codigo.matchAll(/\{([^}]*)\}\s*=\s*process\.env\b/g)) {
    for (const parte of m[1]!.split(',')) {
      const nome = parte.split(':')[0]!.split('=')[0]!.trim()
      if (nome) achadas.add(nome)
    }
  }
  return [...achadas]
}

describe('.env.example', () => {
  const declaradas = variaveisDoEnvExample()

  it('o detector acha as três formas de ler uma variável', () => {
    const codigo = "process.env.A_1; process.env['B']; const { C, D: d } = process.env"
    expect(variaveisLidas(codigo).sort()).toEqual(['A_1', 'B', 'C', 'D'])
  })

  it('declara toda variável que o código lê', () => {
    const faltando: string[] = []
    for (const arquivo of arquivosDeCodigo()) {
      if (arquivo === path.join(RAIZ, 'tests', 'env-example.test.ts')) continue
      const codigo = fs.readFileSync(arquivo, 'utf8')
      for (const nome of variaveisLidas(codigo)) {
        if (!declaradas.has(nome) && !VARIAVEIS_DA_PLATAFORMA.has(nome)) {
          faltando.push(`${path.relative(RAIZ, arquivo)}: ${nome}`)
        }
      }
    }
    expect(faltando).toEqual([])
  })

  it('tem exatamente as variáveis do esquema de env (nem a mais, nem a menos)', () => {
    expect([...declaradas].sort()).toEqual(Object.keys(esquemaEnv.shape).sort())
  })

  it('process.env só é lido em src/config/env.ts dentro de src/', () => {
    const fora = arquivosDeCodigo()
      .filter((a) => a.startsWith(path.join(RAIZ, 'src') + path.sep))
      .filter((a) => a !== path.join(RAIZ, 'src', 'config', 'env.ts'))
      .filter((a) => /process\.env\b/.test(fs.readFileSync(a, 'utf8')))
      .map((a) => path.relative(RAIZ, a))
    expect(fora).toEqual([])
  })
})

describe('lerEnv', () => {
  it('sem nenhuma variável, roda em modo simulado com o banco padrão', () => {
    const e = lerEnv({})
    expect(e).toMatchObject({ DATABASE_URL: 'data/ofertas.db', AI_PROVIDER: 'simulado', CANAIS_MODO: 'simulado' })
    expect(emModoDemonstracao(e)).toBe(true)
  })

  it('trata valor vazio como ausente (o .env.example copiado funciona)', () => {
    expect(lerEnv({ DATABASE_URL: '', AI_PROVIDER: '' })).toMatchObject({ DATABASE_URL: 'data/ofertas.db', AI_PROVIDER: 'simulado' })
  })

  it('recusa provedor desconhecido com mensagem clara', () => {
    expect(() => lerEnv({ AI_PROVIDER: 'outro' })).toThrow(/AI_PROVIDER/)
  })

  it('recusa modo real sem a credencial correspondente', () => {
    expect(() => lerEnv({ AI_PROVIDER: 'openrouter' })).toThrow(/OPENROUTER_API_KEY/)
    expect(() => lerEnv({ AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: '' })).toThrow(/OPENROUTER_API_KEY/)
    expect(() => lerEnv({ CANAIS_MODO: 'real' })).toThrow(/TELEGRAM_BOT_TOKEN/)
    expect(lerEnv({ AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'chave-de-teste' }).AI_PROVIDER).toBe('openrouter')
    expect(lerEnv({ CANAIS_MODO: 'real', TELEGRAM_BOT_TOKEN: 'token-de-teste' }).CANAIS_MODO).toBe('real')
  })

  it('aceita DATABASE_URL com prefixo file: e recusa URL de servidor', () => {
    expect(lerEnv({ DATABASE_URL: 'file:./data/outro.db' }).DATABASE_URL).toBe('./data/outro.db')
    expect(() => lerEnv({ DATABASE_URL: 'postgres://servidor/banco' })).toThrow(/DATABASE_URL/)
  })

  it('sai do modo demonstração só quando IA e canais são reais', () => {
    expect(emModoDemonstracao({ AI_PROVIDER: 'openrouter', CANAIS_MODO: 'simulado' })).toBe(true)
    expect(emModoDemonstracao({ AI_PROVIDER: 'openrouter', CANAIS_MODO: 'real' })).toBe(false)
  })
})
