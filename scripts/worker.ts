/**
 * Worker da fila: processa os agendamentos vencidos a cada N segundos, fora das requisições do app.
 * Uso:
 *   npm run worker                                   → laço a cada 5 s (Ctrl+C encerra)
 *   npm run worker -- --intervalo=10                 → laço a cada 10 s
 *   npm run worker -- --uma-vez                      → uma passada e sai
 *   npm run worker -- --uma-vez --agora=2026-12-05T12:00:00Z → uma passada com o relógio simulado (demonstração)
 */
import fs from 'node:fs'
import { tiposSimulados } from '@/adaptadores/canais'
import { env } from '@/config/env'
import { abrirBanco } from '@/db/cliente'
import { processarFila, type ResumoProcessamento } from '@/servicos/fila'

// Mesmos arquivos e mesma prioridade do Next (`.env.local` vence `.env`), como em scripts/setup.ts.
for (const arquivo of ['.env.local', '.env']) {
  if (fs.existsSync(arquivo)) process.loadEnvFile(arquivo)
}

function argumento(nome: string): string | undefined {
  const achado = process.argv.slice(2).find((a) => a === `--${nome}` || a.startsWith(`--${nome}=`))
  if (achado === undefined) return undefined
  return achado.includes('=') ? achado.slice(achado.indexOf('=') + 1) : ''
}

function sair(mensagem: string): never {
  console.error(mensagem)
  process.exit(1)
}

const intervaloSegundos = Number(argumento('intervalo') ?? '5')
if (!Number.isFinite(intervaloSegundos) || intervaloSegundos < 1) sair('--intervalo precisa ser um número de segundos (>= 1).')
const umaVez = argumento('uma-vez') !== undefined
const agoraTexto = argumento('agora')
const agoraSimulado = agoraTexto === undefined ? undefined : new Date(agoraTexto)
if (agoraSimulado && Number.isNaN(agoraSimulado.getTime())) sair(`--agora inválido: "${agoraTexto}". Use ISO 8601, ex.: 2026-12-05T12:00:00Z.`)
if (agoraSimulado && !umaVez) sair('--agora só vale com --uma-vez (o laço usa o relógio real).')

const config = env()
const banco = abrirBanco(config.DATABASE_URL)
// Nunca registra o token: só o modo de cada canal.
console.log(`Worker da fila · banco ${config.DATABASE_URL} · canais simulados: ${tiposSimulados(config).join(', ') || 'nenhum'}`)

function registrar(agora: Date, r: ResumoProcessamento): void {
  console.log(
    `[${agora.toISOString()}] vencidos ${r.vencidos} · enviados ${r.enviados} · nova tentativa ${r.falhasComNovaTentativa} · ` +
      `falhas finais ${r.falhasFinais} · adiados (intervalo) ${r.adiadosPorIntervalo} · adiados (limite) ${r.adiadosPorLimite} · ignorados ${r.ignorados}`,
  )
}

async function passada(agora: Date): Promise<void> {
  registrar(agora, await processarFila(banco, agora))
}

async function principal(): Promise<void> {
  if (umaVez) {
    await passada(agoraSimulado ?? new Date())
    banco.$client.close()
    return
  }
  let parar = false
  const encerrar = () => {
    parar = true
    console.log('Encerrando depois da passada atual…')
  }
  process.on('SIGINT', encerrar)
  process.on('SIGTERM', encerrar)
  console.log(`Processando a cada ${intervaloSegundos} s. Ctrl+C encerra.`)
  while (!parar) {
    try {
      await passada(new Date())
    } catch (erro) {
      // Uma passada com erro não derruba o worker: registra e tenta na próxima.
      console.error('Falha na passada da fila:', erro)
    }
    for (let espera = 0; espera < intervaloSegundos * 10 && !parar; espera++) {
      await new Promise((resolver) => setTimeout(resolver, 100))
    }
  }
  banco.$client.close()
}

principal().catch((erro: unknown) => {
  console.error('Falha no worker da fila:', erro)
  process.exit(1)
})
