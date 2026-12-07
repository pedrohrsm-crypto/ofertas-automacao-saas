import { ArrowLeft, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { obterProvedorIA } from '@/adaptadores/ia'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { obterBanco } from '@/db/cliente'
import { descontoPercentual, formatarPrecoBRL, textoPossivelmenteDesatualizado } from '@/dominio/ofertas'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { obterOferta } from '@/servicos/ofertas'
import { atualizarOfertaAction } from '../acoes'
import { BotaoExcluir } from '../botao-excluir'
import { EditorTexto } from '../editor-texto'
import { FormularioOferta } from '../formulario-oferta'
import '../ofertas.css'
import { SecaoAgendamento } from './secao-agendamento'

export const metadata: Metadata = { title: 'Oferta' }

/** Centavos → texto do campo ("199,90"), para o formulário de edição. */
const centavosParaCampo = (centavos: number) => formatarPrecoBRL(centavos).replace('R$ ', '').replaceAll('.', '')

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id: idTexto } = await params
  const id = /^[1-9]\d{0,9}$/.test(idTexto) ? Number(idTexto) : null
  if (id === null) notFound()

  const banco = obterBanco()
  const oferta = obterOferta(banco, obterAssinanteAtual(banco).id, id)
  if (!oferta) notFound()

  const { provedor, aviso } = obterProvedorIA()
  const desconto = descontoPercentual(oferta.precoOriginalCentavos, oferta.precoOfertaCentavos)
  const provedorSalvo = oferta.textoProvedor === 'simulado' || oferta.textoProvedor === 'openrouter' ? oferta.textoProvedor : null

  return (
    <>
      <CabecalhoPagina titulo={oferta.titulo} subtitulo={`${oferta.loja} · ${formatarPrecoBRL(oferta.precoOfertaCentavos)}${desconto > 0 ? ` · ${desconto}% de desconto` : ''}`} />
      <p className="of-voltar">
        <ArrowLeft strokeWidth={1.75} aria-hidden="true" />
        <Link href="/ofertas">Voltar para a lista</Link>
      </p>

      <section className="of-secao" aria-labelledby="titulo-texto">
        <h2 id="titulo-texto">Texto com IA</h2>
        {textoPossivelmenteDesatualizado(oferta) && (
          <p role="status" className="aviso aviso-atencao">
            <TriangleAlert strokeWidth={1.75} aria-hidden="true" />
            <span>O preço ou o cupom atual da oferta não aparece no texto salvo. Se os dados mudaram, gere o texto de novo ou ajuste.</span>
          </p>
        )}
        <EditorTexto
          ofertaId={oferta.id}
          textoInicial={oferta.textoGerado}
          provedorInicial={provedorSalvo}
          provedorAtual={provedor.nome}
          provedorIndisponivel={aviso !== null}
          linkAfiliado={oferta.linkAfiliado}
        />
      </section>

      <section className="of-secao" aria-labelledby="titulo-dados">
        <h2 id="titulo-dados">Dados da oferta</h2>
        <FormularioOferta
          acao={atualizarOfertaAction.bind(null, oferta.id)}
          estadoInicial={{
            erros: {},
            mensagem: null,
            sucesso: false,
            valores: {
              titulo: oferta.titulo,
              descricao: oferta.descricao,
              loja: oferta.loja,
              precoOriginal: centavosParaCampo(oferta.precoOriginalCentavos),
              precoOferta: centavosParaCampo(oferta.precoOfertaCentavos),
              linkAfiliado: oferta.linkAfiliado,
              cupom: oferta.cupom ?? '',
              imagemUrl: oferta.imagemUrl ?? '',
            },
          }}
          rotuloBotao="Salvar alterações"
        />
      </section>

      <SecaoAgendamento ofertaId={oferta.id} textoSalvo={oferta.textoGerado} />

      <section className="of-secao" aria-labelledby="titulo-excluir">
        <h2 id="titulo-excluir">Excluir</h2>
        <BotaoExcluir ofertaId={oferta.id} />
      </section>
    </>
  )
}
