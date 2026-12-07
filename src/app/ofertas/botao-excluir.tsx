'use client'

import { X } from 'lucide-react'
import { useActionState } from 'react'
import { excluirOfertaAction } from './acoes'

/** Exclusão em dois passos, sem JavaScript extra: abrir o bloco e confirmar. */
export function BotaoExcluir({ ofertaId }: { ofertaId: number }) {
  const [estado, excluir, excluindo] = useActionState(excluirOfertaAction.bind(null, ofertaId), { erro: null })
  return (
    <details className="of-excluir" open={estado.erro ? true : undefined}>
      <summary>Excluir oferta</summary>
      <form action={excluir} className="of-formulario">
        <p>Esta ação não pode ser desfeita. Ofertas com agendamentos ou histórico de envio não podem ser excluídas.</p>
        {estado.erro && (
          <p role="alert" className="aviso aviso-erro">
            <X strokeWidth={1.75} aria-hidden="true" />
            <span>{estado.erro}</span>
          </p>
        )}
        <button type="submit" className="botao botao-perigo" disabled={excluindo}>
          {excluindo ? 'Excluindo…' : 'Confirmar exclusão'}
        </button>
      </form>
    </details>
  )
}
