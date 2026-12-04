import type { Metadata } from 'next'
import { connection } from 'next/server'
import { modoDoCanal } from '@/adaptadores/canais'
import { CabecalhoPagina } from '@/componentes/cabecalho-pagina'
import { EstadoVazio } from '@/componentes/estado-vazio'
import { env } from '@/config/env'
import { obterBanco } from '@/db/cliente'
import { AVISOS_CANAL, mascararDestino, ROTULOS_CANAL, TIPOS_CANAL } from '@/dominio/canais'
import { obterAssinanteAtual } from '@/lib/assinante-atual'
import { listarCanais } from '@/servicos/canais'
import { AcoesCanal } from './acoes-canal'
import { FormularioCanal } from './formulario-canal'
import './canais.css'

export const metadata: Metadata = { title: 'Canais' }

export default async function Pagina() {
  await connection() // consulta ao SQLite e leitura do env na requisição, não no build
  const banco = obterBanco()
  const lista = listarCanais(banco, obterAssinanteAtual(banco).id)
  const config = env()
  const reais = TIPOS_CANAL.filter((t) => modoDoCanal(t, config) === 'real').map((t) => ROTULOS_CANAL[t])

  return (
    <>
      <CabecalhoPagina titulo="Canais" subtitulo="Os canais para onde as ofertas são enviadas." />

      <section className="ca-secao" aria-labelledby="titulo-modos">
        <h2 id="titulo-modos">Como os envios funcionam</h2>
        <p className="ca-aviso ca-aviso-atencao">
          {reais.length > 0
            ? `Envio real ligado para: ${reais.join(', ')}. Os demais canais ficam em modo simulado (nada é enviado de verdade).`
            : 'Todos os canais estão em modo simulado: nada é enviado de verdade. O Telegram envia de verdade com CANAIS_MODO=real e TELEGRAM_BOT_TOKEN.'}
        </p>
        <ul className="ca-notas">
          {Object.values(AVISOS_CANAL).map((aviso) => (
            <li key={aviso}>{aviso}</li>
          ))}
        </ul>
      </section>

      <section className="ca-secao" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">Canais cadastrados</h2>
        {lista.length === 0 ? (
          <EstadoVazio titulo="Nenhum canal cadastrado">Cadastre o primeiro canal no formulário abaixo.</EstadoVazio>
        ) : (
          <ul className="ca-lista" aria-label="Canais cadastrados">
            {lista.map((canal) => (
              <li key={canal.id} className="ca-item">
                <h3>{canal.nome}</h3>
                <p className="ca-meta">
                  {ROTULOS_CANAL[canal.tipo]} · {modoDoCanal(canal.tipo, config) === 'real' ? 'envio real' : 'simulado'}
                </p>
                <p>
                  Destino: <span className="ca-destino">{mascararDestino(canal.destino)}</span>
                </p>
                <p>
                  <span className={canal.ativo ? 'ca-selo ca-selo-ativo' : 'ca-selo'}>{canal.ativo ? 'Ativo' : 'Desativado'}</span>
                </p>
                <AcoesCanal canalId={canal.id} nome={canal.nome} ativo={canal.ativo} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ca-secao" aria-labelledby="titulo-novo">
        <h2 id="titulo-novo">Novo canal</h2>
        <FormularioCanal />
      </section>
    </>
  )
}
