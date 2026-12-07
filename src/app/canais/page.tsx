import { Check, Minus, Radio, TriangleAlert } from 'lucide-react'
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
import { ICONE_DO_CANAL } from './icone-canal'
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
        <p className="aviso aviso-atencao">
          <TriangleAlert strokeWidth={1.75} aria-hidden="true" />
          <span>
            {reais.length > 0
              ? `Envio real ligado para: ${reais.join(', ')}. Os demais canais ficam em modo simulado (nada é enviado de verdade).`
              : 'Todos os canais estão em modo simulado: nada é enviado de verdade. O Telegram envia de verdade com CANAIS_MODO=real e TELEGRAM_BOT_TOKEN.'}
          </span>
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
            {lista.map((canal) => {
              const Icone = ICONE_DO_CANAL[canal.tipo]
              const real = modoDoCanal(canal.tipo, config) === 'real'
              return (
                <li key={canal.id}>
                  <div className="cartao ca-item">
                    <div className="ca-cabeca">
                      <span className="ca-icone" aria-hidden="true">
                        <Icone strokeWidth={1.75} />
                      </span>
                      <div>
                        <h3>{canal.nome}</h3>
                        <span className="ca-tipo">{ROTULOS_CANAL[canal.tipo]}</span>
                      </div>
                    </div>
                    <p className="ca-meta">
                      {real ? (
                        <span className="chip chip-ok">
                          <Radio strokeWidth={1.75} aria-hidden="true" />
                          Envio real
                        </span>
                      ) : (
                        <span className="chip chip-neutro">
                          <Minus strokeWidth={1.75} aria-hidden="true" />
                          Simulado
                        </span>
                      )}
                      {canal.ativo ? (
                        <span className="chip chip-ok">
                          <Check strokeWidth={1.75} aria-hidden="true" />
                          Ativo
                        </span>
                      ) : (
                        <span className="chip chip-neutro">
                          <Minus strokeWidth={1.75} aria-hidden="true" />
                          Desativado
                        </span>
                      )}
                    </p>
                    <p className="ca-destino-linha">
                      Destino: <span className="ca-destino">{mascararDestino(canal.destino)}</span>
                    </p>
                    <AcoesCanal canalId={canal.id} nome={canal.nome} ativo={canal.ativo} />
                  </div>
                </li>
              )
            })}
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
