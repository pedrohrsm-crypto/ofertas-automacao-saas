/**
 * Estado "carregando" das telas de lista (`loading.tsx` de agendamentos e histórico).
 * Não vai na raiz: um `loading.tsx` acima de uma rota que usa `notFound()` faz o Next responder 200 antes do 404.
 */
export function Carregando() {
  return (
    <p role="status" className="subtitulo mono">
      Carregando…
    </p>
  )
}
