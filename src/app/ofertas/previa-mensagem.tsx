import { Info } from 'lucide-react'
import { mensagemFinal } from './previa-dados'

interface Props {
  texto: string
  /** O link de afiliado da oferta: aparece destacado dentro da mensagem. */
  linkAfiliado: string
  /** O texto veio do provedor simulado: mostra o selo "modo simulado". */
  simulado: boolean
}

/**
 * Cartão que imita uma mensagem genérica (sem logo nem marca de mensageiro): o texto como vai sair (com o link da oferta), o link de afiliado
 * destacado, o contador "n / máximo" em fonte mono e o selo "modo simulado". É só apresentação: o texto final e o limite
 * vêm do domínio (`mensagemFinal` chama `textoComLink`).
 */
export function PreviaMensagem({ texto, linkAfiliado, simulado }: Props) {
  const { partes, contador, avisoLimite } = mensagemFinal(texto, linkAfiliado)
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
        {partes.length === 0 ? (
          <p className="texto-apoio">O texto aparece aqui enquanto você escreve ou depois de gerar.</p>
        ) : (
          <p>
            {partes.map((parte, indice) =>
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
        <span role="status" className="of-contador-cheio">
          {avisoLimite ?? (contador.cheio ? 'Limite de caracteres atingido' : '')}
        </span>
      </div>
    </aside>
  )
}
