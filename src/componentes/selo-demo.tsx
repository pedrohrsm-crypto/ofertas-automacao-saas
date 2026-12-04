import { connection } from 'next/server'
import { emModoDemonstracao, env } from '@/config/env'

/**
 * Lê o env na requisição (não no build): o selo mostra o modo em que o servidor está rodando.
 * Mesmo padrão vale para consultas ao better-sqlite3 (síncrono): `await connection()` antes.
 */
export async function SeloDemo() {
  await connection()
  if (!emModoDemonstracao(env())) return null
  return (
    <span className="selo-demo" title="IA ou canais em modo simulado: nada é enviado de verdade.">
      Modo demonstração
    </span>
  )
}
