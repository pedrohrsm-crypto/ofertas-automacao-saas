import { descontoPercentual, formatarPrecoBRL, type OfertaParaTexto, type Tom } from '@/dominio/ofertas'
import type { OpcoesTexto, ProvedorIA } from './tipos'

function linhas(oferta: OfertaParaTexto, tom: Tom): string[] {
  const de = formatarPrecoBRL(oferta.precoOriginalCentavos)
  const por = formatarPrecoBRL(oferta.precoOfertaCentavos)
  const desconto = descontoPercentual(oferta.precoOriginalCentavos, oferta.precoOfertaCentavos)
  const preco = desconto > 0 ? `de ${de} por ${por} (${desconto}% de desconto)` : `por ${por}`

  switch (tom) {
    case 'animado':
      return [
        `🔥 ${oferta.titulo}`,
        `Olha que preço: ${preco}!`,
        ...(oferta.cupom ? [`🎟️ Use o cupom ${oferta.cupom}`] : []),
        `👉 Aproveite na ${oferta.loja}:`,
        oferta.linkAfiliado,
      ]
    case 'informativo':
      return [
        `${oferta.titulo} — ${oferta.descricao}`,
        `Loja: ${oferta.loja}`,
        `Preço: ${preco}.`,
        ...(oferta.cupom ? [`Cupom: ${oferta.cupom}`] : []),
        `Veja a oferta: ${oferta.linkAfiliado}`,
      ]
    case 'direto':
      return [
        oferta.titulo,
        `${preco.charAt(0).toUpperCase()}${preco.slice(1)}`,
        ...(oferta.cupom ? [`Cupom: ${oferta.cupom}`] : []),
        `Compre: ${oferta.linkAfiliado}`,
      ]
  }
}

/** Provedor sem rede: texto por template, determinístico (mesma oferta e tom → mesmo texto). */
export const provedorSimulado: ProvedorIA = {
  nome: 'simulado',
  async gerarTexto(oferta: OfertaParaTexto, opcoes: OpcoesTexto): Promise<string> {
    return linhas(oferta, opcoes.tom).join('\n')
  },
}
