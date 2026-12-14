import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { SeloStatusEnvio } from '@/componentes/selo-status'
import { obterBanco } from '@/db/cliente'
import { ROTULOS_CANAL } from '@/dominio/canais'
import { consultaDaUrl, formatarDataHora, lerFiltroHistorico, ROTULOS_MODO_ENVIO, ROTULOS_STATUS_ENVIO, STATUS_ENVIO_PAINEL } from '@/dominio/painel'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { listarCanais } from '@/servicos/canais'
import { listarHistorico } from '@/servicos/painel'
import '../painel.css'

export const metadata: Metadata = { title: 'Histórico' }

export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection() // consulta ao SQLite na requisição, não no build
  const banco = obterBanco()
  const assinanteId = obterAssinanteAtual(banco).id
  const filtro = lerFiltroHistorico(await searchParams)
  const canais = listarCanais(banco, assinanteId)
  const { itens, total, pagina, totalPaginas } = listarHistorico(banco, assinanteId, filtro)
  const comFiltro = filtro.canalId !== undefined || filtro.status !== undefined
  const link = (alvo: number) => `/historico${consultaDaUrl({ canal: filtro.canalId, status: filtro.status, pagina: alvo > 1 ? alvo : undefined })}`

  return (
    <>
      <CabecalhoPagina titulo="Histórico" subtitulo="Cada tentativa de envio, com o resultado. O destino aparece mascarado." />

      <form method="get" className="painel-filtro" aria-label="Filtrar o histórico">
        <div className="campo">
          <label htmlFor="filtro-canal" className="rotulo">
            Canal
          </label>
          <select id="filtro-canal" name="canal" className="entrada" defaultValue={filtro.canalId === undefined ? '' : String(filtro.canalId)}>
            <option value="">Todos</option>
            {canais.map((canal) => (
              <option key={canal.id} value={canal.id}>
                {canal.nome} ({ROTULOS_CANAL[canal.tipo]})
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="filtro-resultado" className="rotulo">
            Resultado
          </label>
          <select id="filtro-resultado" name="status" className="entrada" defaultValue={filtro.status ?? ''}>
            <option value="">Todos</option>
            {STATUS_ENVIO_PAINEL.map((status) => (
              <option key={status} value={status}>
                {ROTULOS_STATUS_ENVIO[status]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="botao botao-secundario">
          Filtrar
        </button>
        {comFiltro && <Link href="/historico">Limpar filtros</Link>}
      </form>

      {itens.length === 0 ? (
        comFiltro ? (
          <EstadoVazio titulo="Nenhum envio com esses filtros">Escolha outro canal ou resultado, ou limpe os filtros.</EstadoVazio>
        ) : (
          <EstadoVazio titulo="Nenhum envio registrado ainda">
            Os envios aparecem aqui depois que a fila é processada. <Link href="/agendamentos">Ir para os agendamentos</Link>
          </EstadoVazio>
        )
      ) : (
        <>
          <p className="texto-apoio" role="status">
            {total === 1 ? '1 tentativa' : `${total} tentativas`} · página {pagina} de {totalPaginas}
          </p>
          <div className="cartao painel-tabela">
            <div className="tabela-rolagem" role="region" aria-label="Tentativas de envio" tabIndex={0}>
              <table className="tabela tabela-historico">
                <caption className="texto-apoio texto-pequeno">Tentativas de envio, da mais recente para a mais antiga</caption>
                <thead>
                  <tr>
                    <th scope="col">Data e hora</th>
                    <th scope="col">Oferta</th>
                    <th scope="col">Canal</th>
                    <th scope="col">Resultado</th>
                    <th scope="col">Modo</th>
                    <th scope="col">Detalhe</th>
                  </tr>
                </thead>
                <tbody>
                  {itens.map((item) => (
                    <tr key={item.id}>
                      <td data-rotulo="Data e hora">
                        <time className="mono" dateTime={item.criadoEm}>{formatarDataHora(item.criadoEm)}</time>
                      </td>
                      <td data-rotulo="Oferta">
                        <Link href={`/ofertas/${item.ofertaId}`}>{item.ofertaTitulo}</Link>
                      </td>
                      <td data-rotulo="Canal">
                        {item.canalNome}
                        <br />
                        <span className="texto-apoio texto-pequeno">
                          {ROTULOS_CANAL[item.canalTipo]} · <span className="mono historico-destino">{item.destinoMascarado}</span>
                        </span>
                      </td>
                      <td data-rotulo="Resultado">
                        <SeloStatusEnvio status={item.status} />
                      </td>
                      <td data-rotulo="Modo">{ROTULOS_MODO_ENVIO[item.modo]}</td>
                      <td data-rotulo="Detalhe">{item.detalhe}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {totalPaginas > 1 && (
            <nav className="painel-paginacao" aria-label="Páginas do histórico">
              {pagina > 1 ? <Link href={link(pagina - 1)}>Página anterior</Link> : <span className="texto-apoio">Página anterior</span>}
              <span>
                Página {pagina} de {totalPaginas}
              </span>
              {pagina < totalPaginas ? <Link href={link(pagina + 1)}>Próxima página</Link> : <span className="texto-apoio">Próxima página</span>}
            </nav>
          )}
        </>
      )}
    </>
  )
}
