import type { Metadata } from 'next'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'

export const metadata: Metadata = { title: 'Ofertas' }

export default function Pagina() {
  return (
    <>
      <CabecalhoPagina titulo="Ofertas" subtitulo="Cadastre as ofertas e gere o texto de divulgação." />
      <EstadoVazio titulo="Lista de ofertas em construção">O cadastro de ofertas e o texto gerado por IA chegam na próxima etapa do projeto.</EstadoVazio>
    </>
  )
}
