'use client'

import { Moon, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { CHAVE_TEMA, type Tema } from './tema'

/** O tema vive no atributo `data-theme` do <html> (o script do layout o põe antes da pintura); este botão o lê e o troca. */
function assinar(avisar: () => void): () => void {
  const observador = new MutationObserver(avisar)
  observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observador.disconnect()
}

function temaAtual(): Tema {
  return document.documentElement.getAttribute('data-theme') === 'claro' ? 'claro' : 'escuro'
}

function guardar(tema: Tema): void {
  try {
    window.localStorage.setItem(CHAVE_TEMA, tema)
  } catch (erro) {
    // Armazenamento bloqueado (navegação privada): o tema vale nesta visita, só não sobrevive ao recarregar.
    console.warn('Não foi possível guardar a escolha de tema:', erro)
  }
}

export function AlternadorTema() {
  // No servidor e na hidratação o tema é o padrão (escuro); o navegador corrige logo depois, pelo atributo.
  const tema = useSyncExternalStore(assinar, temaAtual, () => 'escuro' as Tema)
  const claro = tema === 'claro'

  function alternar() {
    const proximo: Tema = claro ? 'escuro' : 'claro'
    document.documentElement.setAttribute('data-theme', proximo)
    guardar(proximo)
  }

  return (
    <button type="button" className="alternador-tema" aria-pressed={claro} onClick={alternar}>
      {claro ? <Sun strokeWidth={1.75} aria-hidden="true" /> : <Moon strokeWidth={1.75} aria-hidden="true" />}
      <span className="alternador-rotulo">Tema claro</span>
    </button>
  )
}
