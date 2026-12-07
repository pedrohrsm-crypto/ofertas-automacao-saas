import Link from 'next/link'
import { ROTULOS_CANAL } from '@/dominio/canais'
import { formatarDataHora, ROTULOS_MODO_ENVIO } from '@/dominio/painel'
import type { ItemHistorico } from '@/servicos/painel'
import { SeloStatusEnvio } from './selo-status'

/** Uma tentativa de envio na lista curta do painel (o histórico completo usa tabela; a fila de agendamentos usa o trilho). */
export function CartaoEnvio({ item }: { item: ItemHistorico }) {
  return (
    <li className="lista-item painel-envio">
      <h3 className="painel-envio-titulo">
        <Link href={`/ofertas/${item.ofertaId}`}>{item.ofertaTitulo}</Link>
      </h3>
      <p className="texto-apoio texto-pequeno">
        {ROTULOS_CANAL[item.canalTipo]} · {item.canalNome} · <span className="mono">{item.destinoMascarado}</span>
      </p>
      <p className="texto-pequeno">
        <time className="mono" dateTime={item.criadoEm}>
          {formatarDataHora(item.criadoEm)}
        </time>{' '}
        · {ROTULOS_MODO_ENVIO[item.modo]}
      </p>
      <p>
        <SeloStatusEnvio status={item.status} />
      </p>
    </li>
  )
}
