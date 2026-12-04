/**
 * Prepara o banco local. Uso:
 *   tsx scripts/setup.ts            → migrations + seed (npm run setup)
 *   tsx scripts/setup.ts migrar     → só migrations      (npm run db:migrate)
 *   tsx scripts/setup.ts semear     → só seed            (npm run db:seed)
 */
import fs from 'node:fs'
import { env } from '@/config/env'
import { abrirBanco, aplicarMigrations } from '@/db/cliente'
import { semear } from '@/db/seed'

// Mesmos arquivos e mesma prioridade do Next (`.env.local` vence `.env`), para o script e o app
// abrirem o mesmo banco. `loadEnvFile` não sobrescreve variável já definida no processo.
for (const arquivo of ['.env.local', '.env']) {
  if (fs.existsSync(arquivo)) process.loadEnvFile(arquivo)
}

const etapa = process.argv[2] ?? 'tudo'
if (!['tudo', 'migrar', 'semear'].includes(etapa)) {
  console.error(`Etapa desconhecida: "${etapa}". Use migrar, semear ou nada (as duas).`)
  process.exit(1)
}

const caminho = env().DATABASE_URL
const banco = abrirBanco(caminho)

if (etapa === 'tudo' || etapa === 'migrar') {
  aplicarMigrations(banco)
  console.log(`Migrations aplicadas em ${caminho}.`)
}
if (etapa === 'tudo' || etapa === 'semear') {
  const resumo = semear(banco)
  console.log(resumo.semeouDadosDemo ? 'Seed de demonstração inserido.' : 'Seed já existia; nada duplicado.')
  console.log(
    `Contagens: planos ${resumo.planos}, assinantes ${resumo.assinantes}, ofertas ${resumo.ofertas}, ` +
      `canais ${resumo.canais}, agendamentos ${resumo.agendamentos}, envios ${resumo.envios}.`,
  )
}
banco.$client.close()
