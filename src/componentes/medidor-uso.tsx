import { connection } from 'next/server'
import { obterBanco } from '@/db/cliente'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { usoDoDia } from '@/servicos/painel'

/**
 * Medidor do cabeçalho: "hoje: n de N". Lê o uso do dia pelo mesmo serviço do painel (nenhuma regra nova);
 * consulta ao SQLite na requisição, não no build.
 *
 * Fica no layout raiz, então uma falha do banco aqui derrubaria TODAS as telas, inclusive a de erro. Por isso a falha
 * é registrada e o medidor mostra "hoje: —"; a tela que depende do dado (o painel) continua mostrando o erro dela.
 */
export async function MedidorUso() {
  await connection()
  let texto = 'hoje: —'
  try {
    const banco = obterBanco()
    const uso = usoDoDia(banco, obterAssinanteAtual(banco).id)
    texto = `hoje: ${uso.enviados} de ${uso.limite}`
  } catch (erro) {
    console.error('Medidor do cabeçalho: não foi possível ler o uso do dia:', erro)
  }
  return (
    <p className="medidor-uso" title="Envios de hoje em relação ao limite do plano">
      {texto}
    </p>
  )
}
