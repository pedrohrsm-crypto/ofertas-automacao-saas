import type { Metadata } from 'next'
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google'
import Link from 'next/link'
import { AlternadorTema } from '@/componentes/alternador-tema'
import { AtualizarAoNavegar } from '@/componentes/atualizar-ao-navegar'
import { MedidorUso } from '@/componentes/medidor-uso'
import { Navegacao } from '@/componentes/navegacao'
import { SeloDemo } from '@/componentes/selo-demo'
import { SCRIPT_TEMA } from '@/componentes/tema'
import './globals.css'
import './primitivos.css'
import '@/componentes/casca.css'

// Fontes baixadas no build e servidas pelo próprio site (nenhum pedido a domínio de fontes em tempo de execução).
const titulos = Space_Grotesk({ subsets: ['latin'], weight: '700', display: 'swap', variable: '--fonte-titulo-carregada' })
const corpo = Inter({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--fonte-corpo-carregada' })
const numeros = JetBrains_Mono({ subsets: ['latin'], weight: '500', display: 'swap', variable: '--fonte-mono-carregada' })

export const metadata: Metadata = {
  title: { default: 'Ofertas Automação', template: '%s · Ofertas Automação' },
  description: 'Cadastre ofertas, gere o texto de divulgação e agende o envio para os seus canais.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // O script abaixo põe `data-theme` antes da pintura; por isso o aviso de hidratação do <html> é esperado.
    <html lang="pt-BR" className={`${titulos.variable} ${corpo.variable} ${numeros.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <a className="pular-para-conteudo" href="#conteudo">
          Pular para o conteúdo
        </a>
        <div className="casca">
          <header className="cabecalho">
            <div className="cabecalho-interno">
              <Link href="/" className="marca">
                <span className="marca-etiqueta" aria-hidden="true" />
                Ofertas Automação
              </Link>
              <div className="cabecalho-acoes">
                <MedidorUso />
                <SeloDemo />
                <AlternadorTema />
              </div>
            </div>
          </header>
          <Navegacao />
          <AtualizarAoNavegar />
          <main id="conteudo" className="conteudo">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
