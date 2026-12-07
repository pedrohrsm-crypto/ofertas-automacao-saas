import { TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { modoDoCanal } from '@/adaptadores/canais'
import { env } from '@/config/env'
import { obterBanco } from '@/db/cliente'
import { ROTULOS_CANAL } from '@/dominio/canais'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { listarCanais } from '@/servicos/canais'
import { FormularioAgendar } from './formulario-agendar'

/** "Agendar envio": escolhe os canais ativos e o horário, e mostra o texto que vai. Só aparece com texto salvo. */
export function SecaoAgendamento({ ofertaId, textoSalvo }: { ofertaId: number; textoSalvo: string | null }) {
  const banco = obterBanco()
  const config = env()
  const todos = listarCanais(banco, obterAssinanteAtual(banco).id)
  const ativos = todos.filter((canal) => canal.ativo)
  const desativados = todos.length - ativos.length

  return (
    <section className="of-secao" aria-labelledby="titulo-agendar">
      <h2 id="titulo-agendar">Agendar envio</h2>
      {!textoSalvo ? (
        <p role="status" className="aviso aviso-atencao">
          <TriangleAlert strokeWidth={1.75} aria-hidden="true" />
          <span>Gere e salve o texto da oferta antes de agendar o envio.</span>
        </p>
      ) : (
        <>
          <h3>Texto que será enviado</h3>
          <blockquote className="of-mensagem of-texto-salvo" aria-label="Pré-visualização do texto">
            {textoSalvo}
          </blockquote>
          <p className="of-meta">
            É o último texto salvo. Se você mexeu no campo acima, salve antes de agendar. O envio usa o texto salvo na hora em que a fila processa: se você salvar outro depois de
            agendar, o novo é que sai.
          </p>

          {ativos.length === 0 ? (
            <p role="status" className="aviso aviso-atencao">
              <TriangleAlert strokeWidth={1.75} aria-hidden="true" />
              <span>
                {todos.length === 0 ? 'Nenhum canal cadastrado.' : 'Todos os canais estão desativados.'} <Link href="/canais">Ir para os canais</Link>
              </span>
            </p>
          ) : (
            <FormularioAgendar
              ofertaId={ofertaId}
              canais={ativos.map((canal) => ({
                id: canal.id,
                nome: canal.nome,
                descricao: `${ROTULOS_CANAL[canal.tipo]} · ${modoDoCanal(canal.tipo, config) === 'real' ? 'envio real' : 'simulado'}`,
              }))}
            />
          )}
          {desativados > 0 && ativos.length > 0 && (
            <p className="of-meta">
              {desativados === 1 ? '1 canal desativado não aparece' : `${desativados} canais desativados não aparecem`}. <Link href="/canais">Gerenciar canais</Link>
            </p>
          )}
        </>
      )}
    </section>
  )
}
