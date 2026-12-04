import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { obterBanco } from '@/db/cliente'
import { descontoPercentual, formatarPrecoBRL } from '@/dominio/ofertas'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { listarOfertas } from '@/servicos/ofertas'
import './ofertas.css'

export const metadata: Metadata = { title: 'Ofertas' }

export default async function Pagina() {
  await connection() // consulta ao SQLite na requisição, não no build
  const banco = obterBanco()
  const lista = listarOfertas(banco, obterAssinanteAtual(banco).id)

  return (
    <>
      <CabecalhoPagina titulo="Ofertas" subtitulo="Cadastre as ofertas e gere o texto de divulgação." />
      <div className="of-barra">
        <Link href="/ofertas/nova" className="of-botao">
          Nova oferta
        </Link>
      </div>

      {lista.length === 0 ? (
        <EstadoVazio titulo="Nenhuma oferta cadastrada">Use “Nova oferta” para cadastrar a primeira e gerar o texto de divulgação.</EstadoVazio>
      ) : (
        <ul className="of-lista" aria-label="Ofertas cadastradas">
          {lista.map((oferta) => {
            const desconto = descontoPercentual(oferta.precoOriginalCentavos, oferta.precoOfertaCentavos)
            return (
              <li key={oferta.id} className="of-item">
                <h2>
                  <Link href={`/ofertas/${oferta.id}`}>{oferta.titulo}</Link>
                </h2>
                <p className="of-meta">{oferta.loja}</p>
                <p>
                  {oferta.precoOriginalCentavos !== oferta.precoOfertaCentavos && (
                    <>
                      <span className="of-preco-antigo">{formatarPrecoBRL(oferta.precoOriginalCentavos)}</span>{' '}
                    </>
                  )}
                  <strong>{formatarPrecoBRL(oferta.precoOfertaCentavos)}</strong>
                  {desconto > 0 && <> · {desconto}% de desconto</>}
                </p>
                <p>
                  <span className="of-selo">{oferta.textoGerado ? 'Texto pronto' : 'Sem texto'}</span>
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
