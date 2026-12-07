import { Check, Minus } from 'lucide-react'
import Link from 'next/link'
import { descontoPercentual, formatarPrecoBRL } from '@/dominio/ofertas'

interface Props {
  titulo: string
  loja: string
  /** `null` enquanto o preço ainda não foi digitado (prévia do formulário). */
  precoOriginalCentavos: number | null
  precoOfertaCentavos: number | null
  /** Com `href`, o título é um link (lista). Sem, é só texto (prévia do formulário). */
  href?: string
  /** Mostra o selo "Texto pronto" / "Sem texto" (só na lista). */
  textoPronto?: boolean
}

/** Cartão de uma oferta: o mesmo na lista e na prévia da tela "Nova oferta". Desconto sempre pelo domínio. */
export function CartaoOferta({ titulo, loja, precoOriginalCentavos, precoOfertaCentavos, href, textoPronto }: Props) {
  const desconto = precoOriginalCentavos !== null && precoOfertaCentavos !== null ? descontoPercentual(precoOriginalCentavos, precoOfertaCentavos) : 0
  const mostraPrecoAntigo = precoOriginalCentavos !== null && precoOfertaCentavos !== null && precoOriginalCentavos !== precoOfertaCentavos
  return (
    <div className="cartao of-item">
      {href ? (
        <h2>
          <Link href={href}>{titulo}</Link>
        </h2>
      ) : (
        <p className="of-titulo-item">
          <strong>{titulo}</strong>
        </p>
      )}
      <p className="of-meta">{loja}</p>
      <p className="of-preco">
        {mostraPrecoAntigo && <span className="of-preco-antigo mono">{formatarPrecoBRL(precoOriginalCentavos)}</span>}
        {precoOfertaCentavos === null ? <span className="of-vazio">Preço da oferta</span> : <strong className="of-preco-novo mono">{formatarPrecoBRL(precoOfertaCentavos)}</strong>}
        {desconto > 0 && <span className="of-desconto">{desconto}% de desconto</span>}
      </p>
      {textoPronto !== undefined && (
        <p className="of-rodape-item">
          {textoPronto ? (
            <span className="chip chip-ok">
              <Check strokeWidth={1.75} aria-hidden="true" />
              Texto pronto
            </span>
          ) : (
            <span className="chip chip-neutro">
              <Minus strokeWidth={1.75} aria-hidden="true" />
              Sem texto
            </span>
          )}
        </p>
      )}
    </div>
  )
}
