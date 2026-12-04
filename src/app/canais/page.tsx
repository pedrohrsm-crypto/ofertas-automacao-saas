import type { Metadata } from 'next'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'

export const metadata: Metadata = { title: 'Canais' }

export default function Pagina() {
  return (
    <>
      <CabecalhoPagina titulo="Canais" subtitulo="Os canais para onde as ofertas são enviadas." />
      <EstadoVazio titulo="Lista de canais em construção">A configuração dos canais (Telegram, WhatsApp, Instagram e Facebook) chega na próxima etapa do projeto.</EstadoVazio>
    </>
  )
}
