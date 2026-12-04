import type { Metadata } from 'next'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'

export const metadata: Metadata = { title: 'Agendamentos' }

export default function Pagina() {
  return (
    <>
      <CabecalhoPagina titulo="Agendamentos" subtitulo="A fila de envios, com o horário de cada um." />
      <EstadoVazio titulo="Fila de agendamentos em construção">O agendamento e a fila de envios chegam na próxima etapa do projeto.</EstadoVazio>
    </>
  )
}
