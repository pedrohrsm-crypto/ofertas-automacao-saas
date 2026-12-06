interface Props {
  titulo: string
  subtitulo: string
}

export function CabecalhoPagina({ titulo, subtitulo }: Props) {
  return (
    <>
      <h1 className="titulo-pagina">{titulo}</h1>
      <p className="subtitulo">{subtitulo}</p>
    </>
  )
}
