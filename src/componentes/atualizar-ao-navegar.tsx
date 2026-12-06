'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

/**
 * O layout raiz não é renderizado de novo quando se navega entre telas, e o medidor do cabeçalho mora nele.
 * A cada troca de tela (menos a primeira, que já veio do servidor) pede ao servidor uma atualização da árvore atual.
 */
export function AtualizarAoNavegar() {
  const caminho = usePathname()
  const router = useRouter()
  const anterior = useRef(caminho)

  useEffect(() => {
    if (anterior.current === caminho) return
    anterior.current = caminho
    router.refresh()
  }, [caminho, router])

  return null
}
