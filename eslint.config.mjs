import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Regra inegociável: nunca descartar erro (`catch {}` vazio é proibido).
      'no-empty': ['error', { allowEmptyCatch: false }],
      // `no-empty` aceita bloco só com comentário (`catch { /* ignora */ }`); este seletor não aceita.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CatchClause > BlockStatement[body.length=0]',
          message: 'Nunca descartar erro: trate, registre ou relance (CLAUDE.md, regras inegociáveis).',
        },
      ],
    },
  },
  {
    // Guarda do domínio puro (CLAUDE.md): `src/dominio/` não importa Next, banco, adaptadores nem `fetch`.
    files: ['src/dominio/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'next', message: 'Domínio puro não importa Next.' },
            { name: 'better-sqlite3', message: 'Domínio puro não importa o banco.' },
            { name: 'drizzle-orm', message: 'Domínio puro não importa o banco.' },
          ],
          patterns: [
            { group: ['next/*'], message: 'Domínio puro não importa Next.' },
            { group: ['drizzle-orm/*'], message: 'Domínio puro não importa o banco.' },
            { group: ['@/db', '@/db/*', '**/db', '**/db/*'], message: 'Domínio puro não importa o banco (src/db).' },
            { group: ['@/adaptadores', '@/adaptadores/*', '**/adaptadores', '**/adaptadores/*'], message: 'Domínio puro não importa adaptadores.' },
          ],
        },
      ],
      'no-restricted-globals': ['error', { name: 'fetch', message: 'Domínio puro não faz rede: use um adaptador.' }],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'playwright-report/**',
    'test-results/**',
    'coverage/**',
  ]),
])
