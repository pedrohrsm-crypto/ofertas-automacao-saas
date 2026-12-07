'use client'

import { X } from 'lucide-react'
import { useActionState } from 'react'
import { definirCanalAtivoAction, excluirCanalAction } from './acoes'
import type { EstadoAcaoCanal } from './estado'

const SEM_ERRO: EstadoAcaoCanal = { erro: null }

function Erro({ erro }: EstadoAcaoCanal) {
  return erro ? (
    <p role="alert" className="aviso aviso-erro">
      <X strokeWidth={1.75} aria-hidden="true" />
      <span>{erro}</span>
    </p>
  ) : null
}

/** Ativar/desativar e excluir (em dois passos) um canal da lista. */
export function AcoesCanal({ canalId, nome, ativo }: { canalId: number; nome: string; ativo: boolean }) {
  const [estadoAtivo, alternar, alternando] = useActionState(() => definirCanalAtivoAction(canalId, !ativo), SEM_ERRO)
  const [estadoExcluir, excluir, excluindo] = useActionState(() => excluirCanalAction(canalId), SEM_ERRO)

  return (
    <div className="ca-acoes">
      <form action={alternar}>
        <button type="submit" className="botao botao-secundario" disabled={alternando} aria-label={`${ativo ? 'Desativar' : 'Ativar'} ${nome}`}>
          {ativo ? 'Desativar' : 'Ativar'}
        </button>
      </form>
      <Erro erro={estadoAtivo.erro} />
      <details className="ca-excluir" open={estadoExcluir.erro ? true : undefined}>
        <summary>Excluir</summary>
        <form action={excluir} className="ca-formulario">
          <p>Esta ação não pode ser desfeita. Canais com agendamentos ou histórico de envio não podem ser excluídos: desative.</p>
          <Erro erro={estadoExcluir.erro} />
          <button type="submit" className="botao botao-perigo" disabled={excluindo} aria-label={`Confirmar exclusão de ${nome}`}>
            {excluindo ? 'Excluindo…' : 'Confirmar exclusão'}
          </button>
        </form>
      </details>
    </div>
  )
}
