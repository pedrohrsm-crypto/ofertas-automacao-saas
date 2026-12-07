import { X } from 'lucide-react'
import Link from 'next/link'
import { SeloStatusAgendamento } from './selo-status'
import type { EtapaTrilho } from './trilho-fila-dados'
import './trilho-fila.css'

interface Props {
  etapas: readonly EtapaTrilho[]
  /** Nome acessível da lista (ex.: "Próximos envios"). */
  rotulo: string
  /** `horizontal`: linha do tempo em colunas no desktop (vertical em telas estreitas). `vertical`: sempre em coluna, para listas longas. */
  disposicao: 'horizontal' | 'vertical'
  /** Ações de cada etapa (ex.: cancelar). */
  acoes?: (etapa: EtapaTrilho) => React.ReactNode
}

/**
 * Trilho da fila: cada envio é uma etiqueta (pílula com furo e o horário em mono) presa a uma linha colorida pelo status, com o
 * chip de status (ícone + palavra), "tentativa n de N" e, antes de quem ainda vai sair, o intervalo mínimo entre envios.
 * Recebe as etapas prontas (`montarEtapas`): a regra da fila fica em `src/dominio/fila.ts`.
 */
export function TrilhoFila({ etapas, rotulo, disposicao, acoes }: Props) {
  return (
    <ol className={`trilho trilho-${disposicao}`} aria-label={rotulo}>
      {etapas.map((etapa) => (
        <li key={etapa.id} className={`trilho-etapa trilho-etapa-${etapa.status}`}>
          {etapa.intervalo && <p className="trilho-intervalo">{etapa.intervalo}</p>}
          <p className="etiqueta trilho-etiqueta">
            <time className="mono" dateTime={etapa.horarioIso}>
              {etapa.horario}
            </time>
          </p>
          <div className="trilho-corpo">
            <h3 className="trilho-titulo">
              <Link href={`/ofertas/${etapa.ofertaId}`}>{etapa.titulo}</Link>
            </h3>
            <p className="texto-apoio texto-pequeno">{etapa.canal}</p>
            <p className="trilho-status">
              <SeloStatusAgendamento status={etapa.status} />
              {etapa.tentativa && <span className="mono texto-pequeno">{etapa.tentativa}</span>}
            </p>
            <p className="texto-pequeno">
              Agendado para <span className="mono">{etapa.agendadoPara}</span>
            </p>
            {etapa.proximaTentativa && (
              <p className="texto-pequeno texto-apoio">
                Próxima tentativa em <span className="mono">{etapa.proximaTentativa}</span>
              </p>
            )}
            {etapa.enviadoEm && (
              <p className="texto-pequeno texto-apoio">
                Enviado em <span className="mono">{etapa.enviadoEm}</span>
              </p>
            )}
            {etapa.erro && (
              <p className="aviso aviso-erro texto-pequeno">
                <X aria-hidden="true" strokeWidth={1.75} />
                {etapa.erro}
              </p>
            )}
            {acoes?.(etapa)}
          </div>
        </li>
      ))}
    </ol>
  )
}
