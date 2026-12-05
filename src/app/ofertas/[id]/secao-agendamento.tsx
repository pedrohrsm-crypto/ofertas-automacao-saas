import Link from 'next/link'
import { modoDoCanal } from '@/adaptadores/canais'
import { env } from '@/config/env'
import { obterBanco } from '@/db/cliente'
import { ROTULOS_CANAL } from '@/dominio/canais'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { listarCanais } from '@/servicos/canais'
import { FormularioAgendar } from './formulario-agendar'
import '../../painel.css'

/** "Agendar envio": escolhe os canais ativos e o horário, e mostra o texto que vai. Só aparece com texto salvo. */
export function SecaoAgendamento({ ofertaId, textoSalvo }: { ofertaId: number; textoSalvo: string | null }) {
  const banco = obterBanco()
  const config = env()
  const todos = listarCanais(banco, obterAssinanteAtual(banco).id)
  const ativos = todos.filter((canal) => canal.ativo)
  const desativados = todos.length - ativos.length

  return (
    <section className="pn-secao" aria-labelledby="titulo-agendar">
      <h2 id="titulo-agendar">Agendar envio</h2>
      {!textoSalvo ? (
        <p role="status" className="pn-aviso pn-aviso-atencao">
          Gere e salve o texto da oferta antes de agendar o envio.
        </p>
      ) : (
        <>
          <h3>Texto que será enviado</h3>
          <blockquote className="pn-previa" aria-label="Pré-visualização do texto">
            {textoSalvo}
          </blockquote>
          <p className="pn-meta">
            É o último texto salvo. Se você mexeu no campo acima, salve antes de agendar. O envio usa o texto salvo na hora em que a fila processa: se você salvar outro depois de
            agendar, o novo é que sai.
          </p>

          {ativos.length === 0 ? (
            <p role="status" className="pn-aviso pn-aviso-atencao">
              {todos.length === 0 ? 'Nenhum canal cadastrado.' : 'Todos os canais estão desativados.'} <Link href="/canais">Ir para os canais</Link>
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
            <p className="pn-meta">
              {desativados === 1 ? '1 canal desativado não aparece' : `${desativados} canais desativados não aparecem`}. <Link href="/canais">Gerenciar canais</Link>
            </p>
          )}
        </>
      )}
    </section>
  )
}
