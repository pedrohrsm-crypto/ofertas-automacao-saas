'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export const ITENS_NAVEGACAO = [
  { href: '/', rotulo: 'Painel' },
  { href: '/ofertas', rotulo: 'Ofertas' },
  { href: '/canais', rotulo: 'Canais' },
  { href: '/agendamentos', rotulo: 'Agendamentos' },
  { href: '/historico', rotulo: 'Histórico' },
] as const

function estaAtivo(caminhoAtual: string, href: string): boolean {
  return href === '/' ? caminhoAtual === '/' : caminhoAtual === href || caminhoAtual.startsWith(`${href}/`)
}

export function Navegacao() {
  const caminhoAtual = usePathname()
  return (
    <nav className="navegacao" aria-label="Navegação principal">
      <ul>
        {ITENS_NAVEGACAO.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={estaAtivo(caminhoAtual, item.href) ? 'page' : undefined}>
              {item.rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
