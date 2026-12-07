import { Mail, Megaphone, MessageCircle, type LucideIcon } from 'lucide-react'
import type { TipoCanal } from '@/dominio/canais'

/**
 * Ícone genérico do tipo de canal (guia visual: megafone, balão, envelope). Nunca o logo da rede: o nome do tipo
 * aparece só em texto ao lado do ícone, que é decorativo.
 */
export const ICONE_DO_CANAL: Record<TipoCanal, LucideIcon> = {
  telegram: Megaphone,
  whatsapp: MessageCircle,
  instagram: MessageCircle,
  facebook: Mail,
}
