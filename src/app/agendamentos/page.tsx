import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { CartaoAgendamento } from '@/componentes/cartoes-painel'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { obterBanco } from '@/db/cliente'
import { AGENDAMENTOS_MAXIMO, lerFiltroAgendamentos, ROTULOS_STATUS_AGENDAMENTO, STATUS_AGENDAMENTO_PAINEL } from '@/dominio/painel'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { listarAgendamentos } from '@/servicos/painel'
import { BotaoCancelar, BotaoProcessarFila } from './botoes'
import '../painel.css'

export const metadata: Metadata = { title: 'Agendamentos' }

export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection() // consulta ao SQLite na requisição, não no build
  const filtro = lerFiltroAgendamentos(await searchParams)
  const banco = obterBanco()
  const { itens, cortada } = listarAgendamentos(banco, obterAssinanteAtual(banco).id, filtro)

  return (
    <>
      <CabecalhoPagina titulo="Agendamentos" subtitulo="A fila de envios, com o horário e o resultado de cada um." />

      <section className="pn-secao" aria-labelledby="titulo-processar">
        <h2 id="titulo-processar">Processar a fila</h2>
        <p className="pn-meta">
          O que já passou do horário sai quando a fila é processada: aqui, por este botão, ou continuamente pelo worker (<code>npm run worker</code>). O limite
          diário e o intervalo entre envios são os do seu plano.
        </p>
        <BotaoProcessarFila />
      </section>

      <section className="pn-secao" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">Agendamentos</h2>
        <form method="get" className="pn-filtro" aria-label="Filtrar agendamentos">
          <div className="pn-campo">
            <label htmlFor="filtro-status">Situação</label>
            <select id="filtro-status" name="status" defaultValue={filtro.status ?? ''}>
              <option value="">Todas</option>
              {STATUS_AGENDAMENTO_PAINEL.map((status) => (
                <option key={status} value={status}>
                  {ROTULOS_STATUS_AGENDAMENTO[status]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="pn-botao pn-botao-secundario">
            Filtrar
          </button>
          {filtro.status && <Link href="/agendamentos">Limpar filtro</Link>}
        </form>

        {itens.length === 0 ? (
          filtro.status ? (
            <EstadoVazio titulo="Nenhum agendamento com esta situação">Escolha outra situação ou limpe o filtro.</EstadoVazio>
          ) : (
            <EstadoVazio titulo="Nenhum envio agendado">
              Abra uma oferta com texto pronto e use “Agendar envio”. <Link href="/ofertas">Ir para as ofertas</Link>
            </EstadoVazio>
          )
        ) : (
          <ul className="pn-lista" aria-label="Agendamentos">
            {itens.map((item) => (
              <CartaoAgendamento key={item.id} item={item}>
                {item.status === 'pendente' && <BotaoCancelar agendamentoId={item.id} titulo={item.ofertaTitulo} />}
              </CartaoAgendamento>
            ))}
          </ul>
        )}
        {cortada && <p className="pn-meta">Mostrando os {AGENDAMENTOS_MAXIMO} primeiros. Use o filtro para ver os outros.</p>}
      </section>
    </>
  )
}
