import type { Metadata } from 'next'
import Link from 'next/link'
import { Navegacao } from '@/componentes/navegacao'
import { SeloDemo } from '@/componentes/selo-demo'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Ofertas Automação', template: '%s · Ofertas Automação' },
  description: 'Cadastre ofertas, gere o texto de divulgação e agende o envio para os seus canais.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <a className="pular-para-conteudo" href="#conteudo">
          Pular para o conteúdo
        </a>
        <header className="cabecalho">
          <div className="cabecalho-interno">
            <Link href="/" className="marca">
              Ofertas Automação
            </Link>
            <SeloDemo />
            <Navegacao />
          </div>
        </header>
        <main id="conteudo" className="conteudo">
          {children}
        </main>
      </body>
    </html>
  )
}
