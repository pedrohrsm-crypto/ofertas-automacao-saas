import Link from 'next/link'
import { ROTULOS_CANAL } from '@/dominio/canais'
import { formatarDataHora, ROTULOS_MODO_ENVIO } from '@/dominio/painel'
import type { ItemAgendamento, ItemHistorico } from '@/servicos/painel'
import { SeloStatusAgendamento, SeloStatusEnvio } from './selo-status'

const Hora = ({ iso }: { iso: string }) => <time dateTime={iso}>{formatarDataHora(iso)}</time>

/** Um agendamento na lista; `children` recebe as ações (cancelar), quando houver. */
export function CartaoAgendamento({ item, children }: { item: ItemAgendamento; children?: React.ReactNode }) {
  const adiado = item.status === 'pendente' && item.venceEm !== item.agendadoPara
  return (
    <li className="pn-item">
      <h3>
        <Link href={`/ofertas/${item.ofertaId}`}>{item.ofertaTitulo}</Link>
      </h3>
      <p className="pn-meta">
        {ROTULOS_CANAL[item.canalTipo]} · {item.canalNome}
      </p>
      <p>
        Agendado para <Hora iso={item.agendadoPara} />
      </p>
      {adiado && (
        <p className="pn-meta">
          Próxima tentativa em <Hora iso={item.venceEm} />
        </p>
      )}
      {item.enviadoEm && (
        <p className="pn-meta">
          Enviado em <Hora iso={item.enviadoEm} />
        </p>
      )}
      {item.tentativas > 0 && <p className="pn-meta">{item.tentativas === 1 ? '1 tentativa' : `${item.tentativas} tentativas`}</p>}
      {item.erro && <p className="pn-aviso pn-aviso-erro">{item.erro}</p>}
      <p>
        <SeloStatusAgendamento status={item.status} />
      </p>
      {children}
    </li>
  )
}

/** Uma tentativa de envio na lista curta do painel (o histórico completo usa tabela). */
export function CartaoEnvio({ item }: { item: ItemHistorico }) {
  return (
    <li className="pn-item">
      <h3>
        <Link href={`/ofertas/${item.ofertaId}`}>{item.ofertaTitulo}</Link>
      </h3>
      <p className="pn-meta">
        {ROTULOS_CANAL[item.canalTipo]} · {item.canalNome} · {item.destinoMascarado}
      </p>
      <p>
        <Hora iso={item.criadoEm} /> · {ROTULOS_MODO_ENVIO[item.modo]}
      </p>
      <p>
        <SeloStatusEnvio status={item.status} />
      </p>
    </li>
  )
}
