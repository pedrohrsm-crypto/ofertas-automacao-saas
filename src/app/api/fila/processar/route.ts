import { obterBanco } from '@/db/cliente'
import { pedidoDaPropriaOrigem } from '@/lib/mesma-origem'
import { MENSAGEM_SOMENTE_LEITURA, somenteLeitura } from '@/lib/somente-leitura'
import { processarFila } from '@/servicos/fila'

/**
 * Processa a fila uma vez (gatilho "processar fila agora" do painel). Só aceita pedido do próprio app.
 * O processamento contínuo roda fora da requisição, em `npm run worker`.
 */
export async function POST(request: Request) {
  if (!pedidoDaPropriaOrigem(request.headers)) {
    return Response.json({ erro: 'Pedido recusado: use o botão do próprio app.' }, { status: 403 })
  }
  if (somenteLeitura()) return Response.json({ erro: MENSAGEM_SOMENTE_LEITURA }, { status: 403 })
  try {
    const resumo = await processarFila(obterBanco())
    return Response.json(resumo)
  } catch (erro) {
    console.error('Falha ao processar a fila:', erro)
    return Response.json({ erro: 'Falha ao processar a fila. Veja o registro do servidor.' }, { status: 500 })
  }
}
