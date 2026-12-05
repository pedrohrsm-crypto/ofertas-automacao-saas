import { connection } from 'next/server'
import { env } from '@/config/env'
import { partesDoSelo } from './selo-demo-partes'
import { textoSeloDemo } from './selo-demo-texto'

/**
 * Lê o env na requisição (não no build): o selo mostra o modo em que o servidor está rodando
 * e diz quais partes estão simuladas. Mesmo padrão vale para consultas ao better-sqlite3: `await connection()` antes.
 */
export async function SeloDemo() {
  await connection()
  const texto = textoSeloDemo(partesDoSelo(env()))
  if (texto === null) return null
  return (
    <span className="selo-demo" title="O que está simulado não é enviado nem gerado de verdade.">
      {texto}
    </span>
  )
}
