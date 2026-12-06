'use client'

import { CalendarClock, History, LayoutDashboard, Megaphone, Tag, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface ItemNavegacao {
  href: string
  rotulo: string
  /** Rótulo visível no menu inferior do celular, quando o completo não cabe em 1/5 de 360 px. */
  rotuloCurto?: string
  Icone: LucideIcon
}

export const ITENS_NAVEGACAO: readonly ItemNavegacao[] = [
  { href: '/', rotulo: 'Painel', Icone: LayoutDashboard },
  { href: '/ofertas', rotulo: 'Ofertas', Icone: Tag },
  { href: '/canais', rotulo: 'Canais', Icone: Megaphone },
  { href: '/agendamentos', rotulo: 'Agendamentos', rotuloCurto: 'Agenda', Icone: CalendarClock },
  { href: '/historico', rotulo: 'Histórico', Icone: History },
]

function estaAtivo(caminhoAtual: string, href: string): boolean {
  return href === '/' ? caminhoAtual === '/' : caminhoAtual === href || caminhoAtual.startsWith(`${href}/`)
}

/** Menu lateral no desktop e inferior no celular (o CSS decide). O nome acessível é sempre o rótulo completo. */
export function Navegacao() {
  const caminhoAtual = usePathname()
  return (
    <nav className="navegacao" aria-label="Navegação principal">
      <ul>
        {ITENS_NAVEGACAO.map(({ href, rotulo, rotuloCurto, Icone }) => (
          <li key={href}>
            <Link href={href} aria-label={rotulo} aria-current={estaAtivo(caminhoAtual, href) ? 'page' : undefined}>
              <Icone size={20} strokeWidth={1.75} aria-hidden="true" />
              <span className="rotulo-longo" aria-hidden="true">
                {rotulo}
              </span>
              <span className="rotulo-curto" aria-hidden="true">
                {rotuloCurto ?? rotulo}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
