import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { obterBanco } from '@/db/cliente'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { listarOfertas } from '@/servicos/ofertas'
import { CartaoOferta } from './cartao-oferta'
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
        <Link href="/ofertas/nova" className="botao">
          Nova oferta
        </Link>
      </div>

      {lista.length === 0 ? (
        <EstadoVazio titulo="Nenhuma oferta cadastrada">Use “Nova oferta” para cadastrar a primeira e gerar o texto de divulgação.</EstadoVazio>
      ) : (
        <ul className="of-lista" aria-label="Ofertas cadastradas">
          {lista.map((oferta) => (
            <li key={oferta.id}>
              <CartaoOferta
                titulo={oferta.titulo}
                loja={oferta.loja}
                precoOriginalCentavos={oferta.precoOriginalCentavos}
                precoOfertaCentavos={oferta.precoOfertaCentavos}
                href={`/ofertas/${oferta.id}`}
                textoPronto={Boolean(oferta.textoGerado)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
