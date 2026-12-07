import { Info } from 'lucide-react'
import { contadorDoTexto, partesDaMensagem } from './previa-dados'

interface Props {
  texto: string
  /** O link de afiliado da oferta: aparece destacado dentro da mensagem. */
  linkAfiliado: string
  /** O texto veio do provedor simulado: mostra o selo "modo simulado". */
  simulado: boolean
}

/**
 * Cartão que imita uma mensagem genérica (sem logo nem marca de mensageiro): o texto como vai sair, o link de afiliado
 * destacado, o contador "n / máximo" em fonte mono e o selo "modo simulado". É só apresentação: o limite e o texto final
 * (com o link mantido) são do domínio e do servidor.
 */
export function PreviaMensagem({ texto, linkAfiliado, simulado }: Props) {
  const contador = contadorDoTexto(texto)
  return (
    <aside className="cartao of-previa of-lateral" aria-label="Pré-visualização da mensagem">
      <div className="of-previa-topo">
        <h3>Prévia da mensagem</h3>
        {simulado && (
          <span className="chip chip-neutro">
            <Info strokeWidth={1.75} aria-hidden="true" />
            Modo simulado
          </span>
        )}
      </div>
      <div className="of-mensagem">
        {texto === '' ? (
          <p className="texto-apoio">O texto aparece aqui enquanto você escreve ou depois de gerar.</p>
        ) : (
          <p>
            {partesDaMensagem(texto, linkAfiliado).map((parte, indice) =>
              parte.destaque ? (
                <span key={indice} className="of-link-destaque">
                  {parte.texto}
                </span>
              ) : (
                parte.texto
              ),
            )}
          </p>
        )}
      </div>
      <div className="of-previa-rodape">
        <p className="valor-vivo">
          {contador.rotulo}
        </p>
        {contador.cheio && <span className="of-contador-cheio">Limite de caracteres atingido</span>}
      </div>
    </aside>
  )
}
