'use client'

import { useActionState } from 'react'
import { ROTULOS_TOM, TEXTO_MAXIMO, TOM_PADRAO, TONS } from '@/dominio/ofertas'
import { gerarTextoAction, salvarTextoAction } from './acoes'
import type { EstadoSalvarTexto, EstadoTexto } from './estado'

interface Props {
  ofertaId: number
  textoInicial: string | null
  provedorInicial: 'simulado' | 'openrouter' | null
  /** Aviso do servidor quando o provedor pedido não pôde ser usado (ex.: chave ausente). */
  aviso: string | null
}

/**
 * Dois formulários independentes: "Gerar texto com IA" (escolhe o tom e traz o texto) e
 * "Salvar texto" (grava o que está no campo, já editado). O texto da IA entra como valor do
 * `textarea`, nunca como HTML: o React escapa tudo.
 */
export function EditorTexto({ ofertaId, textoInicial, provedorInicial, aviso }: Props) {
  const estadoInicialGerar: EstadoTexto = { texto: textoInicial, provedor: provedorInicial, erro: null, versao: 0 }
  const [gerado, gerar, gerando] = useActionState(gerarTextoAction.bind(null, ofertaId), estadoInicialGerar)
  const estadoInicialSalvar: EstadoSalvarTexto = { erro: null, mensagem: null, texto: null, versao: 0 }
  const [salvo, salvar, salvando] = useActionState(salvarTextoAction.bind(null, ofertaId), estadoInicialSalvar)

  // O campo mostra o mais novo entre o texto gerado e o texto como foi gravado (com o link mantido pelo servidor).
  const gravadoEhMaisNovo = salvo.texto !== null && salvo.versao > gerado.versao
  const textoDoCampo = (gravadoEhMaisNovo ? salvo.texto : null) ?? gerado.texto ?? ''
  const chaveDoCampo = Math.max(gerado.versao, salvo.versao)

  return (
    <div className="of-editor">
      {aviso && (
        <p role="status" className="of-aviso of-aviso-atencao">
          {aviso}
        </p>
      )}

      <form action={gerar} className="of-linha-gerar">
        <div className="of-campo">
          <label htmlFor="campo-tom">Tom do texto</label>
          <select id="campo-tom" name="tom" defaultValue={TOM_PADRAO}>
            {TONS.map((tom) => (
              <option key={tom} value={tom}>
                {ROTULOS_TOM[tom]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="of-botao" disabled={gerando}>
          {gerando ? 'Gerando…' : 'Gerar texto com IA'}
        </button>
      </form>

      {gerado.erro && (
        <p role="alert" className="of-aviso of-aviso-erro">
          {gerado.erro}
        </p>
      )}

      <form action={salvar} className="of-formulario">
        <div className="of-campo">
          <label htmlFor="campo-texto">Texto de divulgação</label>
          {/* `key` muda a cada geração ou salvamento: o campo é recriado com o texto novo, e o que a pessoa edita depois é preservado. */}
          <textarea
            key={chaveDoCampo}
            id="campo-texto"
            name="texto"
            rows={8}
            maxLength={TEXTO_MAXIMO}
            defaultValue={textoDoCampo}
            aria-describedby="campo-texto-ajuda"
          />
          <span id="campo-texto-ajuda" className="of-ajuda">
            {gerado.provedor ? `Gerado pelo provedor: ${gerado.provedor}. ` : ''}Edite à vontade; o link de afiliado da oferta é mantido no texto.
          </span>
        </div>
        <input type="hidden" name="provedor" value={gerado.provedor ?? 'simulado'} />
        {salvo.erro && (
          <p role="alert" className="of-aviso of-aviso-erro">
            {salvo.erro}
          </p>
        )}
        {salvo.mensagem && (
          <p role="status" className="of-aviso of-aviso-sucesso">
            {salvo.mensagem}
          </p>
        )}
        <button type="submit" className="of-botao" disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar texto'}
        </button>
      </form>
    </div>
  )
}
