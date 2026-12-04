interface Props {
  titulo: string
  children: React.ReactNode
}

export function EstadoVazio({ titulo, children }: Props) {
  return (
    <section className="estado-vazio" aria-label={titulo}>
      <h2>{titulo}</h2>
      <p>{children}</p>
    </section>
  )
}
