import { Tag } from 'lucide-react'

interface Props {
  titulo: string
  children: React.ReactNode
}

/** Etiqueta vazia + frase curta; a ação (um link ou botão com a classe `botao`) entra depois, como outro filho da tela. */
export function EstadoVazio({ titulo, children }: Props) {
  return (
    <section className="estado-vazio" aria-label={titulo}>
      <Tag size={32} strokeWidth={1.75} aria-hidden="true" />
      <h2>{titulo}</h2>
      <p>{children}</p>
    </section>
  )
}
