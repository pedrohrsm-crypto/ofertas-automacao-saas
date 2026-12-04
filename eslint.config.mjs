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
