'use client'

import { useActionState } from 'react'
import { cancelarAgendamentoAction, processarFilaAction } from './acoes'
import { ESTADO_INICIAL_PROCESSAR, type EstadoAcaoAgendamento } from './estado'

/** "Processar fila agora": uma passada explícita da fila; o resultado fica na tela, em texto. */
export function BotaoProcessarFila() {
  const [estado, processar, processando] = useActionState(processarFilaAction, ESTADO_INICIAL_PROCESSAR)
  return (
    <div className="pn-formulario">
      <form action={processar}>
        <button type="submit" className="pn-botao" disabled={processando}>
          {processando ? 'Processando…' : 'Processar fila agora'}
        </button>
      </form>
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
    </div>
  )
}

const SEM_ERRO: EstadoAcaoAgendamento = { erro: null }

/** Cancelar um agendamento pendente, em dois passos (abrir e confirmar), como as outras ações que não se desfazem. */
export function BotaoCancelar({ agendamentoId, titulo }: { agendamentoId: number; titulo: string }) {
  const [estado, cancelar, cancelando] = useActionState(() => cancelarAgendamentoAction(agendamentoId), SEM_ERRO)
  return (
    <details className="pn-excluir" open={estado.erro ? true : undefined}>
      <summary>Cancelar agendamento</summary>
      <form action={cancelar} className="pn-formulario">
        <p>O envio de “{titulo}” deixa de acontecer. Um agendamento cancelado não volta: agende de novo, se precisar.</p>
        {estado.erro && (
          <p role="alert" className="pn-aviso pn-aviso-erro">
            {estado.erro}
          </p>
        )}
        <button type="submit" className="pn-botao pn-botao-perigo" disabled={cancelando} aria-label={`Confirmar o cancelamento de ${titulo}`}>
          {cancelando ? 'Cancelando…' : 'Confirmar cancelamento'}
        </button>
      </form>
    </details>
  )
}
