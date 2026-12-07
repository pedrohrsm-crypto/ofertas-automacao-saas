'use client'

import { Check, X } from 'lucide-react'
import { useActionState, useState } from 'react'
import { agendarOfertaAction } from '@/app/agendamentos/acoes'
import { ESTADO_INICIAL_AGENDAR, type EstadoAgendar, type QuandoEnviar } from '@/app/agendamentos/estado'

export interface CanalParaAgendar {
  id: number
  nome: string
  /** "Telegram · simulado" */
  descricao: string
}

function Campos({ ofertaId, canais, estado }: { ofertaId: number; canais: CanalParaAgendar[]; estado: EstadoAgendar }) {
  const [quando, setQuando] = useState<QuandoEnviar>(estado.valores.quando)
  const marcados = new Set(estado.valores.canais)
  return (
    <>
      <fieldset className="of-grupo">
        <legend>Canais</legend>
        {canais.map((canal) => (
          <label key={canal.id} className="of-opcao">
            <input type="checkbox" name="canal" value={canal.id} defaultChecked={marcados.has(String(canal.id))} />
            <span>
              {canal.nome} <span className="of-meta">({canal.descricao})</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset className="of-grupo">
        <legend>Quando enviar</legend>
        <label className="of-opcao">
          <input type="radio" name="quando" value="agora" checked={quando === 'agora'} onChange={() => setQuando('agora')} />
          <span>O quanto antes</span>
        </label>
        <div className="of-quando-campo">
          <label className="of-opcao">
            <input type="radio" name="quando" value="data" checked={quando === 'data'} onChange={() => setQuando('data')} />
            <span>Escolher data e hora (horário de Brasília)</span>
          </label>
          <div className="campo">
            <label htmlFor={`horario-${ofertaId}`} className="rotulo">
              Data e hora do envio
            </label>
            <input id={`horario-${ofertaId}`} type="datetime-local" name="horario" className="entrada" defaultValue={estado.valores.horario} disabled={quando !== 'data'} />
          </div>
        </div>
      </fieldset>
    </>
  )
}

/** Escolha de canais e horário; o texto que vai sai da própria oferta (a prévia fica na seção, acima do formulário). */
export function FormularioAgendar({ ofertaId, canais }: { ofertaId: number; canais: CanalParaAgendar[] }) {
  const [estado, agendar, agendando] = useActionState(agendarOfertaAction.bind(null, ofertaId), ESTADO_INICIAL_AGENDAR)
  return (
    <form action={agendar} className="of-formulario">
      {estado.erro && (
        <p role="alert" className="aviso aviso-erro">
          <X strokeWidth={1.75} aria-hidden="true" />
          <span>{estado.erro}</span>
        </p>
      )}
      {estado.mensagem && (
        <p role="status" className="aviso aviso-sucesso">
          <Check strokeWidth={1.75} aria-hidden="true" />
          <span>{estado.mensagem}</span>
        </p>
      )}
      {/* `key` recria os campos depois de agendar, para o formulário voltar ao início. */}
      <Campos key={estado.versao} ofertaId={ofertaId} canais={canais} estado={estado} />
      <button type="submit" className="botao" disabled={agendando}>
        {agendando ? 'Agendando…' : 'Agendar envio'}
      </button>
    </form>
  )
}
