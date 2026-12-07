'use client'

import { Check, X } from 'lucide-react'
import { useActionState, useState } from 'react'
import { converterPrecoParaCentavos } from '@/dominio/ofertas'
import { CartaoOferta } from './cartao-oferta'
import { CAMPOS_OFERTA, type CampoOferta, type EstadoFormularioOferta } from './estado'
import { resumoDePreco } from './previa-dados'

interface Props {
  acao: (anterior: EstadoFormularioOferta, formData: FormData) => Promise<EstadoFormularioOferta>
  estadoInicial: EstadoFormularioOferta
  rotuloBotao: string
  /** Mostra, ao lado do formulário, o cartão da oferta como ele aparece na lista (só em "Nova oferta"). */
  comPrevia?: boolean
}

interface DefinicaoCampo {
  nome: CampoOferta
  rotulo: string
  ajuda?: string
  tipo?: 'textarea'
  inputMode?: 'decimal' | 'url'
  obrigatorio: boolean
}

const CAMPOS: readonly DefinicaoCampo[] = [
  { nome: 'titulo', rotulo: 'Título', obrigatorio: true },
  { nome: 'descricao', rotulo: 'Descrição', tipo: 'textarea', obrigatorio: true },
  { nome: 'loja', rotulo: 'Loja', obrigatorio: true },
  { nome: 'precoOriginal', rotulo: 'Preço original (R$)', ajuda: 'Por exemplo: 299,90', inputMode: 'decimal', obrigatorio: true },
  { nome: 'precoOferta', rotulo: 'Preço da oferta (R$)', ajuda: 'Por exemplo: 199,90', inputMode: 'decimal', obrigatorio: true },
  { nome: 'linkAfiliado', rotulo: 'Link de afiliado', ajuda: 'O link completo, começando com https://', inputMode: 'url', obrigatorio: true },
  { nome: 'cupom', rotulo: 'Cupom (opcional)', obrigatorio: false },
  { nome: 'imagemUrl', rotulo: 'Endereço da imagem (opcional)', inputMode: 'url', obrigatorio: false },
]

/** Lê os campos do formulário como texto, na ordem do domínio. */
function lerValores(formulario: HTMLFormElement): Record<CampoOferta, string> {
  const dados = new FormData(formulario)
  const valores = {} as Record<CampoOferta, string>
  for (const campo of CAMPOS_OFERTA) {
    const valor = dados.get(campo)
    valores[campo] = typeof valor === 'string' ? valor : ''
  }
  return valores
}

export function FormularioOferta({ acao, estadoInicial, rotuloBotao, comPrevia = false }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, estadoInicial)

  // O que está digitado, para o desconto e a prévia acompanharem. Volta a valer o estado do servidor quando ele muda.
  const [estadoVisto, setEstadoVisto] = useState(estado)
  const [digitado, setDigitado] = useState<Record<CampoOferta, string> | null>(null)
  if (estadoVisto !== estado) {
    setEstadoVisto(estado)
    setDigitado(null)
  }
  const valores = digitado ?? estado.valores
  const resumo = resumoDePreco(valores.precoOriginal, valores.precoOferta)

  const formulario = (
    <form action={enviar} className="of-formulario" noValidate onInput={(evento) => setDigitado(lerValores(evento.currentTarget))}>
      {estado.mensagem &&
        (estado.sucesso ? (
          <p role="status" className="aviso aviso-sucesso">
            <Check strokeWidth={1.75} aria-hidden="true" />
            <span>{estado.mensagem}</span>
          </p>
        ) : (
          <p role="alert" className="aviso aviso-erro">
            <X strokeWidth={1.75} aria-hidden="true" />
            <span>{estado.mensagem}</span>
          </p>
        ))}
      {CAMPOS.map((campo) => {
        const erro = estado.erros[campo.nome]
        const idCampo = `campo-${campo.nome}`
        const descritoPor =
          [campo.ajuda ? `${idCampo}-ajuda` : null, campo.nome === 'precoOferta' ? `${idCampo}-desconto` : null, erro ? `${idCampo}-erro` : null].filter(Boolean).join(' ') || undefined
        const comuns = {
          id: idCampo,
          name: campo.nome,
          className: 'entrada',
          defaultValue: estado.valores[campo.nome],
          required: campo.obrigatorio,
          'aria-invalid': erro ? true : undefined,
          'aria-describedby': descritoPor,
        }
        return (
          <div key={campo.nome} className="campo">
            <label htmlFor={idCampo} className="rotulo">
              {campo.rotulo}
            </label>
            {campo.tipo === 'textarea' ? (
              <textarea {...comuns} rows={3} />
            ) : (
              <input {...comuns} type="text" inputMode={campo.inputMode} autoComplete="off" />
            )}
            {campo.ajuda && (
              <span id={`${idCampo}-ajuda`} className="campo-ajuda">
                {campo.ajuda}
              </span>
            )}
            {erro && (
              <span id={`${idCampo}-erro`} className="campo-erro">
                <X strokeWidth={1.75} aria-hidden="true" className="of-erro-icone" />
                {erro}
              </span>
            )}
            {campo.nome === 'precoOferta' && (
              <span id={`${idCampo}-desconto`} className="valor-vivo" aria-live="polite">
                {resumo && (resumo.desconto > 0 ? `Desconto de ${resumo.desconto}% sobre o preço original` : 'Sem desconto sobre o preço original')}
              </span>
            )}
          </div>
        )
      })}
      <button type="submit" className="botao" disabled={enviando}>
        {enviando ? 'Salvando…' : rotuloBotao}
      </button>
    </form>
  )

  if (!comPrevia) return formulario

  const original = converterPrecoParaCentavos(valores.precoOriginal)
  const oferta = converterPrecoParaCentavos(valores.precoOferta)
  return (
    <div className="of-duas-colunas">
      {formulario}
      <aside className="of-lateral" aria-label="Prévia da oferta">
        <h2 className="cartao-titulo">Prévia da oferta</h2>
        <CartaoOferta titulo={valores.titulo.trim() || 'Título da oferta'} loja={valores.loja.trim() || 'Loja'} precoOriginalCentavos={original} precoOfertaCentavos={oferta} />
        <p className="campo-ajuda">É assim que a oferta aparece na lista. O texto de divulgação é gerado na próxima tela.</p>
      </aside>
    </div>
  )
}
