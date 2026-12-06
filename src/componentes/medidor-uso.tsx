import { connection } from 'next/server'
import { obterBanco } from '@/db/cliente'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { usoDoDia } from '@/servicos/painel'

/**
 * Medidor do cabeçalho: "hoje: n de N". Lê o uso do dia pelo mesmo serviço do painel (nenhuma regra nova);
 * consulta ao SQLite na requisição, não no build.
 */
export async function MedidorUso() {
  await connection()
  const banco = obterBanco()
  const uso = usoDoDia(banco, obterAssinanteAtual(banco).id)
  return (
    <p className="medidor-uso" aria-label={`Envios de hoje: ${uso.enviados} de ${uso.limite}`}>
      hoje: {uso.enviados} de {uso.limite}
    </p>
  )
}
