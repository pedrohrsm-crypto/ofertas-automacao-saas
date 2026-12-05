import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { CartaoAgendamento, CartaoEnvio } from '@/componentes/cartoes-painel'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { obterBanco } from '@/db/cliente'
import { horaDeReinicioDoLimite } from '@/dominio/painel'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { proximosEnvios, ultimosEnvios, usoDoDia } from '@/servicos/painel'
import './painel.css'

export const metadata: Metadata = { title: { absolute: 'Painel · Ofertas Automação' } }

export default async function Pagina() {
  await connection() // consulta ao SQLite na requisição, não no build
  const banco = obterBanco()
  const assinanteId = obterAssinanteAtual(banco).id
  const agora = new Date()
  const uso = usoDoDia(banco, assinanteId, agora)
  const proximos = proximosEnvios(banco, assinanteId)
  const ultimos = ultimosEnvios(banco, assinanteId)

  return (
    <>
      <CabecalhoPagina titulo="Painel" subtitulo="Resumo dos envios do dia e da fila de agendamentos." />

      <section className="pn-secao" aria-labelledby="titulo-uso">
        <h2 id="titulo-uso">Uso do plano hoje</h2>
        <div className="pn-cartao">
          <p className="pn-numero">
            {uso.enviados} de {uso.limite} envios
          </p>
          <progress
            className="pn-barra"
            value={uso.percentual}
            max={100}
            aria-label="Envios de hoje em relação ao limite do plano"
            aria-valuetext={`${uso.enviados} de ${uso.limite} envios`}
          />
          <p className="pn-meta">
            Plano {uso.plano} · {uso.restantes === 1 ? 'resta 1 envio' : `restam ${uso.restantes} envios`} hoje. O limite recomeça às {horaDeReinicioDoLimite(agora)} (horário de
            Brasília).
          </p>
          {uso.restantes === 0 && (
            <p role="status" className="pn-aviso pn-aviso-atencao">
              Limite diário atingido: os próximos envios ficam para o dia seguinte.
            </p>
          )}
        </div>
      </section>

      <div className="pn-grade">
        <section className="pn-secao" aria-labelledby="titulo-proximos">
          <h2 id="titulo-proximos">Próximos envios</h2>
          {proximos.length === 0 ? (
            <EstadoVazio titulo="Nada agendado">
              Abra uma oferta com texto pronto e use “Agendar envio”. <Link href="/ofertas">Ir para as ofertas</Link>
            </EstadoVazio>
          ) : (
            <ul className="pn-lista" aria-label="Próximos envios">
              {proximos.map((item) => (
                <CartaoAgendamento key={item.id} item={item} />
              ))}
            </ul>
          )}
        </section>

        <section className="pn-secao" aria-labelledby="titulo-ultimos">
          <h2 id="titulo-ultimos">Últimos envios</h2>
          {ultimos.length === 0 ? (
            <EstadoVazio titulo="Nenhum envio registrado ainda">Os envios aparecem aqui depois que a fila é processada.</EstadoVazio>
          ) : (
            <ul className="pn-lista" aria-label="Últimos envios">
              {ultimos.map((item) => (
                <CartaoEnvio key={item.id} item={item} />
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="pn-secao" aria-labelledby="titulo-atalhos">
        <h2 id="titulo-atalhos">Atalhos</h2>
        <ul className="pn-atalhos">
          <li>
            <Link href="/ofertas/nova" className="pn-botao">
              Nova oferta
            </Link>
          </li>
          <li>
            <Link href="/agendamentos" className="pn-botao pn-botao-secundario">
              Processar a fila
            </Link>
          </li>
          <li>
            <Link href="/historico" className="pn-botao pn-botao-secundario">
              Ver o histórico
            </Link>
          </li>
          <li>
            <Link href="/canais" className="pn-botao pn-botao-secundario">
              Canais
            </Link>
          </li>
        </ul>
      </section>
    </>
  )
}
