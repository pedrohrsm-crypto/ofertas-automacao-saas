import { connection } from 'next/server'
import { tiposSimulados } from '@/adaptadores/canais'
import { env } from '@/config/env'
import { TIPOS_CANAL } from '@/dominio/canais'
import { textoSeloDemo } from './selo-demo-texto'

/**
 * Lê o env na requisição (não no build): o selo mostra o modo em que o servidor está rodando
 * e diz quais partes estão simuladas. Mesmo padrão vale para consultas ao better-sqlite3: `await connection()` antes.
 */
export async function SeloDemo() {
  await connection()
  const e = env()
  const texto = textoSeloDemo({ iaSimulada: e.AI_PROVIDER === 'simulado', canaisSimulados: tiposSimulados(e), totalCanais: TIPOS_CANAL.length })
  if (texto === null) return null
  return (
    <span className="selo-demo" title="O que está simulado não é enviado nem gerado de verdade.">
      {texto}
    </span>
  )
}
