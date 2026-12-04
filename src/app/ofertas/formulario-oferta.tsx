'use client'

import { useActionState } from 'react'
import type { CampoOferta, EstadoFormularioOferta } from './estado'

interface Props {
  acao: (anterior: EstadoFormularioOferta, formData: FormData) => Promise<EstadoFormularioOferta>
  estadoInicial: EstadoFormularioOferta
  rotuloBotao: string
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

export function FormularioOferta({ acao, estadoInicial, rotuloBotao }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, estadoInicial)

  return (
    <form action={enviar} className="of-formulario" noValidate>
      {estado.mensagem && (
        <p role={estado.sucesso ? 'status' : 'alert'} className={estado.sucesso ? 'of-aviso of-aviso-sucesso' : 'of-aviso of-aviso-erro'}>
          {estado.mensagem}
        </p>
      )}
      {CAMPOS.map((campo) => {
        const erro = estado.erros[campo.nome]
        const idCampo = `campo-${campo.nome}`
        const descritoPor = [campo.ajuda ? `${idCampo}-ajuda` : null, erro ? `${idCampo}-erro` : null].filter(Boolean).join(' ') || undefined
        const comuns = {
          id: idCampo,
          name: campo.nome,
          defaultValue: estado.valores[campo.nome],
          required: campo.obrigatorio,
          'aria-invalid': erro ? true : undefined,
          'aria-describedby': descritoPor,
        }
        return (
          <div key={campo.nome} className="of-campo">
            <label htmlFor={idCampo}>{campo.rotulo}</label>
            {campo.tipo === 'textarea' ? (
              <textarea {...comuns} rows={3} />
            ) : (
              <input {...comuns} type="text" inputMode={campo.inputMode} autoComplete="off" />
            )}
            {campo.ajuda && (
              <span id={`${idCampo}-ajuda`} className="of-ajuda">
                {campo.ajuda}
              </span>
            )}
            {erro && (
              <span id={`${idCampo}-erro`} className="of-erro">
                {erro}
              </span>
            )}
          </div>
        )
      })}
      <button type="submit" className="of-botao" disabled={enviando}>
        {enviando ? 'Salvando…' : rotuloBotao}
      </button>
    </form>
  )
}
