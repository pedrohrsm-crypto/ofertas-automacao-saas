'use client'

import { useEffect } from 'react'
import './painel.css'

/** Falha inesperada ao montar uma tela: mensagem em português, sem detalhe interno, e uma nova tentativa. */
export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error('Falha ao montar a tela:', error)
  }, [error])

  return (
    <section className="estado-vazio" role="alert" aria-label="Erro ao carregar a tela">
      <h2>Não foi possível carregar esta tela</h2>
      <p>Algo deu errado do nosso lado. Tente de novo; se continuar, veja o registro do servidor.</p>
      <p>
        <button type="button" onClick={() => retry()} className="pn-botao">
          Tentar de novo
        </button>
      </p>
    </section>
  )
}
