'use client'

import { Check, TriangleAlert, X } from 'lucide-react'
import { useActionState, useState } from 'react'
import { AJUDA_DESTINO, AVISOS_CANAL, ROTULOS_CANAL, TIPOS_CANAL, type TipoCanal } from '@/dominio/canais'
import { criarCanalAction } from './acoes'
import { ESTADO_INICIAL_CANAL, type CampoCanal, type EstadoFormularioCanal } from './estado'

const tipoValido = (valor: string): TipoCanal => TIPOS_CANAL.find((t) => t === valor) ?? 'telegram'

function Campos({ estado }: { estado: EstadoFormularioCanal }) {
  const [tipo, setTipo] = useState<TipoCanal>(tipoValido(estado.valores.tipo))
  const aviso = AVISOS_CANAL[tipo]
  const ligacoes = (campo: CampoCanal, ajuda: boolean) => {
    const erro = estado.erros[campo]
    const descritoPor = [ajuda ? `canal-${campo}-ajuda` : null, erro ? `canal-${campo}-erro` : null].filter(Boolean).join(' ') || undefined
    return { id: `canal-${campo}`, name: campo, 'aria-invalid': erro ? true : undefined, 'aria-describedby': descritoPor }
  }
  const erro = (campo: CampoCanal) =>
    estado.erros[campo] && (
      <span id={`canal-${campo}-erro`} className="campo-erro">
        <X strokeWidth={1.75} aria-hidden="true" className="ca-erro-icone" />
        {estado.erros[campo]}
      </span>
    )

  return (
    <>
      <div className="campo">
        <label htmlFor="canal-tipo" className="rotulo">
          Tipo
        </label>
        <select {...ligacoes('tipo', false)} className="entrada" value={tipo} onChange={(e) => setTipo(tipoValido(e.target.value))}>
          {TIPOS_CANAL.map((t) => (
            <option key={t} value={t}>
              {ROTULOS_CANAL[t]}
            </option>
          ))}
        </select>
        {erro('tipo')}
      </div>
      {aviso && (
        <p className="aviso aviso-atencao">
          <TriangleAlert strokeWidth={1.75} aria-hidden="true" />
          <span>{aviso}</span>
        </p>
      )}
      <div className="campo">
        <label htmlFor="canal-nome" className="rotulo">
          Nome
        </label>
        <input {...ligacoes('nome', false)} className="entrada" type="text" defaultValue={estado.valores.nome} required autoComplete="off" />
        {erro('nome')}
      </div>
      <div className="campo">
        <label htmlFor="canal-destino" className="rotulo">
          Destino
        </label>
        <input {...ligacoes('destino', true)} className="entrada" type="text" defaultValue={estado.valores.destino} required autoComplete="off" />
        <span id="canal-destino-ajuda" className="campo-ajuda">
          {AJUDA_DESTINO[tipo]}
        </span>
        {erro('destino')}
      </div>
    </>
  )
}

export function FormularioCanal() {
  const [estado, enviar, enviando] = useActionState(criarCanalAction, ESTADO_INICIAL_CANAL)
  return (
    <form action={enviar} className="ca-formulario" noValidate>
      {estado.mensagem && (
        <p role={estado.sucesso ? 'status' : 'alert'} className={estado.sucesso ? 'aviso aviso-sucesso' : 'aviso aviso-erro'}>
          {estado.sucesso ? <Check strokeWidth={1.75} aria-hidden="true" /> : <X strokeWidth={1.75} aria-hidden="true" />}
          <span>{estado.mensagem}</span>
        </p>
      )}
      {/* `key` recria os campos depois de um cadastro, para o formulário voltar vazio. */}
      <Campos key={estado.versao} estado={estado} />
      <button type="submit" className="botao" disabled={enviando}>
        {enviando ? 'Salvando…' : 'Cadastrar canal'}
      </button>
    </form>
  )
}
