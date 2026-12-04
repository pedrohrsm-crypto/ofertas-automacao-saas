import type { Metadata } from 'next'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'

export const metadata: Metadata = { title: 'Histórico' }

export default function Pagina() {
  return (
    <>
      <CabecalhoPagina titulo="Histórico" subtitulo="Cada tentativa de envio, com o resultado." />
      <EstadoVazio titulo="Histórico em construção">O histórico de envios chega na próxima etapa do projeto.</EstadoVazio>
    </>
  )
}
