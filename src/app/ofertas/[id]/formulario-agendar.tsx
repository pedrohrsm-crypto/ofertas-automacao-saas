'use client'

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
      <fieldset className="pn-grupo">
        <legend>Canais</legend>
        {canais.map((canal) => (
          <label key={canal.id} className="pn-opcao">
            <input type="checkbox" name="canal" value={canal.id} defaultChecked={marcados.has(String(canal.id))} />
            <span>
              {canal.nome} <span className="pn-meta">({canal.descricao})</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset className="pn-grupo">
        <legend>Quando enviar</legend>
        <label className="pn-opcao">
          <input type="radio" name="quando" value="agora" checked={quando === 'agora'} onChange={() => setQuando('agora')} />
          <span>O quanto antes</span>
        </label>
        <div className="pn-opcao-campo">
          <label className="pn-opcao">
            <input type="radio" name="quando" value="data" checked={quando === 'data'} onChange={() => setQuando('data')} />
            <span>Escolher data e hora (horário de Brasília)</span>
          </label>
          <div className="pn-campo">
            <label htmlFor={`horario-${ofertaId}`}>Data e hora do envio</label>
            <input id={`horario-${ofertaId}`} type="datetime-local" name="horario" defaultValue={estado.valores.horario} disabled={quando !== 'data'} />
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
    <form action={agendar} className="pn-formulario">
      {estado.erro && (
        <p role="alert" className="pn-aviso pn-aviso-erro">
          {estado.erro}
        </p>
      )}
      {estado.mensagem && (
        <p role="status" className="pn-aviso pn-aviso-sucesso">
          {estado.mensagem}
        </p>
      )}
      {/* `key` recria os campos depois de agendar, para o formulário voltar ao início. */}
      <Campos key={estado.versao} ofertaId={ofertaId} canais={canais} estado={estado} />
      <button type="submit" className="pn-botao" disabled={agendando}>
        {agendando ? 'Agendando…' : 'Agendar envio'}
      </button>
    </form>
  )
}
