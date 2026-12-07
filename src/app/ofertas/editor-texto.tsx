'use client'

import { TriangleAlert, X, Check } from 'lucide-react'
import { useActionState, useState } from 'react'
import { ROTULOS_TOM, TEXTO_MAXIMO, TOM_PADRAO, TONS } from '@/dominio/ofertas'
import { gerarTextoAction, salvarTextoAction } from './acoes'
import type { EstadoSalvarTexto, EstadoTexto } from './estado'
import { PreviaMensagem } from './previa-mensagem'

interface Props {
  ofertaId: number
  textoInicial: string | null
  provedorInicial: 'simulado' | 'openrouter' | null
  /** Provedor que vai gerar o próximo texto (o simulado quando não há chave); só para o selo "modo simulado". */
  provedorAtual: 'simulado' | 'openrouter'
  /** O provedor pedido não pôde ser usado (ex.: chave ausente) e o texto sai pelo modo simulado. */
  provedorIndisponivel: boolean
  /** O link de afiliado da oferta, destacado na prévia. */
  linkAfiliado: string
}

/**
 * Dois formulários independentes: "Gerar texto com IA" (escolhe o tom e traz o texto) e "Salvar texto" (grava o que
 * está no campo, já editado), ao lado da prévia da mensagem. O texto da IA entra como valor do `textarea`, nunca como
 * HTML: o React escapa tudo.
 */
export function EditorTexto({ ofertaId, textoInicial, provedorInicial, provedorAtual, provedorIndisponivel, linkAfiliado }: Props) {
  const estadoInicialGerar: EstadoTexto = { texto: textoInicial, provedor: provedorInicial, erro: null, versao: 0 }
  const [gerado, gerar, gerando] = useActionState(gerarTextoAction.bind(null, ofertaId), estadoInicialGerar)
  const estadoInicialSalvar: EstadoSalvarTexto = { erro: null, mensagem: null, texto: null, versao: 0 }
  const [salvo, salvar, salvando] = useActionState(salvarTextoAction.bind(null, ofertaId), estadoInicialSalvar)

  // O campo mostra o mais novo entre o texto gerado e o texto como foi gravado (com o link mantido pelo servidor).
  const gravadoEhMaisNovo = salvo.texto !== null && salvo.versao > gerado.versao
  const textoDoCampo = (gravadoEhMaisNovo ? salvo.texto : null) ?? gerado.texto ?? ''
  const versaoDoCampo = Math.max(gerado.versao, salvo.versao)

  // O campo é controlado para a prévia acompanhar a digitação. Quando chega texto novo do servidor (gerar ou salvar),
  // a versão muda e o campo passa a mostrá-lo; o que a pessoa edita depois é preservado.
  const [versaoVista, setVersaoVista] = useState(versaoDoCampo)
  const [rascunho, setRascunho] = useState(textoDoCampo)
  if (versaoVista !== versaoDoCampo) {
    setVersaoVista(versaoDoCampo)
    setRascunho(textoDoCampo)
  }

  return (
    <div className="of-duas-colunas">
      <div className="of-editor">
        {provedorIndisponivel && (
          <p role="status" className="aviso aviso-atencao">
            <TriangleAlert strokeWidth={1.75} aria-hidden="true" />
            <span>O provedor de texto não está configurado por completo: o texto está sendo gerado pelo modo simulado.</span>
          </p>
        )}

        <form action={gerar} className="of-linha-gerar">
          <div className="campo">
            <label htmlFor="campo-tom" className="rotulo">
              Tom do texto
            </label>
            <select id="campo-tom" name="tom" className="entrada" defaultValue={TOM_PADRAO}>
              {TONS.map((tom) => (
                <option key={tom} value={tom}>
                  {ROTULOS_TOM[tom]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="botao" disabled={gerando}>
            {gerando ? 'Gerando…' : 'Gerar texto com IA'}
          </button>
        </form>

        {gerado.erro && (
          <p role="alert" className="aviso aviso-erro">
            <X strokeWidth={1.75} aria-hidden="true" />
            <span>{gerado.erro}</span>
          </p>
        )}

        <form action={salvar} className="of-formulario">
          <div className="campo">
            <label htmlFor="campo-texto" className="rotulo">
              Texto de divulgação
            </label>
            <textarea
              id="campo-texto"
              name="texto"
              className="entrada"
              rows={8}
              maxLength={TEXTO_MAXIMO}
              value={rascunho}
              onChange={(evento) => setRascunho(evento.target.value)}
              aria-describedby="campo-texto-ajuda"
            />
            <span id="campo-texto-ajuda" className="campo-ajuda">
              Edite à vontade; o link de afiliado da oferta é mantido no texto.
            </span>
          </div>
          <input type="hidden" name="provedor" value={gerado.provedor ?? 'simulado'} />
          {salvo.erro && (
            <p role="alert" className="aviso aviso-erro">
              <X strokeWidth={1.75} aria-hidden="true" />
              <span>{salvo.erro}</span>
            </p>
          )}
          {salvo.mensagem && (
            <p role="status" className="aviso aviso-sucesso">
              <Check strokeWidth={1.75} aria-hidden="true" />
              <span>{salvo.mensagem}</span>
            </p>
          )}
          <button type="submit" className="botao" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar texto'}
          </button>
        </form>
      </div>

      <PreviaMensagem texto={rascunho} linkAfiliado={linkAfiliado} simulado={(gerado.provedor ?? provedorAtual) === 'simulado'} />
    </div>
  )
}
