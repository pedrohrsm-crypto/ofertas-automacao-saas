import type { Metadata } from 'next'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'

export const metadata: Metadata = { title: { absolute: 'Painel · Ofertas Automação' } }

export default function Pagina() {
  return (
    <>
      <CabecalhoPagina titulo="Painel" subtitulo="Resumo dos envios do dia e da fila de agendamentos." />
      <EstadoVazio titulo="Painel em construção">Os números do dia e da fila chegam na próxima etapa do projeto.</EstadoVazio>
    </>
  )
}
