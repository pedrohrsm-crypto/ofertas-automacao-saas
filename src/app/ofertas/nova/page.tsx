import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { criarOfertaAction } from '../acoes'
import { VALORES_VAZIOS } from '../estado'
import { FormularioOferta } from '../formulario-oferta'
import '../ofertas.css'

export const metadata: Metadata = { title: 'Nova oferta' }

export default function Pagina() {
  return (
    <>
      <CabecalhoPagina titulo="Nova oferta" subtitulo="Preencha os dados; o texto de divulgação é gerado na próxima tela." />
      <FormularioOferta
        acao={criarOfertaAction}
        estadoInicial={{ erros: {}, mensagem: null, sucesso: false, valores: VALORES_VAZIOS }}
        rotuloBotao="Cadastrar oferta"
        comPrevia
      />
      <p className="of-voltar">
        <ArrowLeft strokeWidth={1.75} aria-hidden="true" />
        <Link href="/ofertas">Voltar para a lista</Link>
      </p>
    </>
  )
}
