import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { TrilhoFila } from '@/componentes/trilho-fila'
import { montarEtapas } from '@/componentes/trilho-fila-dados'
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
  const assinante = obterAssinanteAtual(banco)
  const { itens, cortada } = listarAgendamentos(banco, assinante.id, filtro)

  return (
    <>
      <CabecalhoPagina titulo="Agendamentos" subtitulo="A fila de envios, com o horário e o resultado de cada um." />

      <section className="painel-secao" aria-labelledby="titulo-processar">
        <h2 id="titulo-processar" className="painel-titulo-secao">
          Processar a fila
        </h2>
        <p className="texto-apoio painel-texto">
          O que já passou do horário sai quando a fila é processada: aqui, por este botão, ou continuamente pelo worker (<code>npm run worker</code>). O limite
          diário e o intervalo entre envios são os do seu plano.
        </p>
        <BotaoProcessarFila />
      </section>

      <section className="painel-secao" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista" className="painel-titulo-secao">
          Agendamentos
        </h2>
        <form method="get" className="painel-filtro" aria-label="Filtrar agendamentos">
          <div className="campo">
            <label htmlFor="filtro-status" className="rotulo">
              Situação
            </label>
            <select id="filtro-status" name="status" className="entrada" defaultValue={filtro.status ?? ''}>
              <option value="">Todas</option>
              {STATUS_AGENDAMENTO_PAINEL.map((status) => (
                <option key={status} value={status}>
                  {ROTULOS_STATUS_AGENDAMENTO[status]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="botao botao-secundario">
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
          <TrilhoFila
            etapas={montarEtapas(itens, assinante.plano.intervaloMinimoSegundos)}
            rotulo="Agendamentos"
            disposicao="vertical"
            acoes={(etapa) => etapa.status === 'pendente' && <BotaoCancelar agendamentoId={etapa.id} titulo={etapa.titulo} />}
          />
        )}
        {cortada && <p className="texto-apoio painel-texto">Mostrando os {AGENDAMENTOS_MAXIMO} primeiros. Use o filtro para ver os outros.</p>}
      </section>
    </>
  )
}
