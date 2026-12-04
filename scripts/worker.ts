/**
 * Worker da fila: processa os agendamentos vencidos a cada N segundos, fora das requisições do app.
 * Uso:
 *   npm run worker                                   → laço a cada 5 s (Ctrl+C encerra)
 *   npm run worker -- --intervalo=10                 → laço a cada 10 s
 *   npm run worker -- --uma-vez                      → uma passada e sai
 *   npm run worker -- --uma-vez --agora=2026-12-05T12:00:00Z → simulação: uma passada com o relógio em outra hora,
 *                                                     numa cópia do banco em memória (o arquivo não muda)
 */
import fs from 'node:fs'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { tiposSimulados } from '@/adaptadores/canais'
import { env } from '@/config/env'
import { abrirBanco, type Banco } from '@/db/cliente'
import * as schema from '@/db/schema'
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

/**
 * Cópia do banco em memória: a simulação grava horários "do futuro" que, no arquivo real, fariam a fila
 * esperar até lá (o intervalo conta a partir do último envio registrado).
 */
function copiaEmMemoria(caminho: string): Banco {
  const origem = new Database(caminho, { readonly: true, fileMustExist: true })
  const imagem = origem.serialize()
  // O arquivo do app usa WAL; a cópia em memória não tem arquivo de WAL: cabeçalho volta ao modo rollback (bytes 18 e 19).
  imagem[18] = 1
  imagem[19] = 1
  const copia = new Database(imagem)
  origem.close()
  copia.pragma('foreign_keys = ON')
  return drizzle(copia, { schema })
}

const config = env()
const banco = agoraSimulado ? copiaEmMemoria(config.DATABASE_URL) : abrirBanco(config.DATABASE_URL)
// Nunca registra o token: só o modo de cada canal.
console.log(
  `Worker da fila · banco ${config.DATABASE_URL}${agoraSimulado ? ' (simulação numa cópia em memória; o arquivo não muda)' : ''} · ` +
    `canais simulados: ${tiposSimulados(config).join(', ') || 'nenhum'}`,
)

function registrar(agora: Date, r: ResumoProcessamento): void {
  console.log(
    `[${agora.toISOString()}] vencidos ${r.vencidos} · enviados ${r.enviados} · nova tentativa ${r.falhasComNovaTentativa} · ` +
      `falhas finais ${r.falhasFinais} · adiados (intervalo) ${r.adiadosPorIntervalo} · adiados (limite) ${r.adiadosPorLimite} · ` +
      `ignorados ${r.ignorados} · interrompidos ${r.interrompidos}`,
  )
}

/** Uma passada; com `agora`, o relógio fica parado nessa hora (simulação). */
async function passada(agora?: Date): Promise<void> {
  const inicio = agora ?? new Date()
  registrar(inicio, await processarFila(banco, agora ? { relogio: () => agora } : {}))
}

async function principal(): Promise<void> {
  if (umaVez) {
    await passada(agoraSimulado)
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
      await passada()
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
