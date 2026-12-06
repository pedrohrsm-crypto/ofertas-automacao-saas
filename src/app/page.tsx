import { TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { CartaoEnvio } from '@/componentes/cartoes-painel'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { TrilhoFila } from '@/componentes/trilho-fila'
import { montarEtapas } from '@/componentes/trilho-fila-dados'
import { obterBanco } from '@/db/cliente'
import { horaDeReinicioDoLimite } from '@/dominio/painel'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { proximosEnvios, ultimosEnvios, usoDoDia } from '@/servicos/painel'
import './painel.css'

export const metadata: Metadata = { title: { absolute: 'Painel · Ofertas Automação' } }

export default async function Pagina() {
  await connection() // consulta ao SQLite na requisição, não no build
  const banco = obterBanco()
  const assinante = obterAssinanteAtual(banco)
  const agora = new Date()
  const uso = usoDoDia(banco, assinante.id, agora)
  const proximos = proximosEnvios(banco, assinante.id)
  const ultimos = ultimosEnvios(banco, assinante.id)

  return (
    <>
      <CabecalhoPagina titulo="Painel" subtitulo="Resumo dos envios do dia e da fila de agendamentos." />

      <div className="pagina-grade">
        <section className="painel-largo painel-uso" aria-labelledby="titulo-uso">
          <h2 id="titulo-uso" className="painel-titulo-secao">
            Uso do plano hoje
          </h2>
          <div className="cartao">
            <p className="painel-numero">
              <span className="texto-display">{uso.enviados}</span> de {uso.limite} envios
            </p>
            <progress
              className="barra-uso"
              value={uso.percentual}
              max={100}
              aria-label="Envios de hoje em relação ao limite do plano"
              aria-valuetext={`${uso.enviados} de ${uso.limite} envios`}
            />
            <p className="texto-apoio">
              Plano {uso.plano} · {uso.restantes === 1 ? 'resta 1 envio' : `restam ${uso.restantes} envios`} hoje. O limite recomeça às {horaDeReinicioDoLimite(agora)} (horário de
              Brasília).
            </p>
            {uso.restantes === 0 && (
              <p role="status" className="aviso aviso-atencao">
                <TriangleAlert strokeWidth={1.75} aria-hidden="true" />
                Limite diário atingido: os próximos envios ficam para o dia seguinte.
              </p>
            )}
          </div>
        </section>

        <section className="painel-largo" aria-labelledby="titulo-proximos">
          <h2 id="titulo-proximos" className="painel-titulo-secao">
            Próximos envios
          </h2>
          {proximos.length === 0 ? (
            <EstadoVazio titulo="Nada agendado">
              Abra uma oferta com texto pronto e use “Agendar envio”. <Link href="/ofertas">Ir para as ofertas</Link>
            </EstadoVazio>
          ) : (
            <TrilhoFila etapas={montarEtapas(proximos, assinante.plano.intervaloMinimoSegundos)} rotulo="Próximos envios" disposicao="horizontal" />
          )}
        </section>

        <section className="painel-principal" aria-labelledby="titulo-ultimos">
          <h2 id="titulo-ultimos" className="painel-titulo-secao">
            Últimos envios
          </h2>
          {ultimos.length === 0 ? (
            <EstadoVazio titulo="Nenhum envio registrado ainda">Os envios aparecem aqui depois que a fila é processada.</EstadoVazio>
          ) : (
            <div className="cartao">
              <ul className="lista" aria-label="Últimos envios">
                {ultimos.map((item) => (
                  <CartaoEnvio key={item.id} item={item} />
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="painel-lateral" aria-labelledby="titulo-atalhos">
          <h2 id="titulo-atalhos" className="painel-titulo-secao">
            Atalhos
          </h2>
          <ul className="painel-atalhos">
            <li>
              <Link href="/ofertas/nova" className="botao">
                Nova oferta
              </Link>
            </li>
            <li>
              <Link href="/agendamentos" className="botao botao-secundario">
                Processar a fila
              </Link>
            </li>
            <li>
              <Link href="/historico" className="botao botao-secundario">
                Ver o histórico
              </Link>
            </li>
            <li>
              <Link href="/canais" className="botao botao-secundario">
                Canais
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </>
  )
}
