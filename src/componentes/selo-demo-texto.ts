import { ROTULOS_CANAL, type TipoCanal } from '@/dominio/canais'

export interface PartesSimuladas {
  iaSimulada: boolean
  /** Na ordem de `TIPOS_CANAL`. */
  canaisSimulados: readonly TipoCanal[]
  totalCanais: number
  /** `DEMO_SOMENTE_TELAS=1`: o selo diz que nada é gravado. */
  somenteLeitura?: boolean
}

function juntar(itens: string[]): string {
  return itens.length <= 1 ? (itens[0] ?? '') : `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`
}

/**
 * Texto do selo de demonstração: diz o que está simulado em vez de sumir quando só parte é real
 * (com `CANAIS_MODO=real`, WhatsApp, Instagram e Facebook continuam simulados). `null` quando nada é simulado.
 */
export function textoSeloDemo(p: PartesSimuladas): string | null {
  if (p.somenteLeitura) return 'Demonstração somente leitura: nada é gravado e os envios são simulados'
  const todosOsCanais = p.canaisSimulados.length === p.totalCanais && p.totalCanais > 0
  const canais = p.canaisSimulados.map((tipo) => ROTULOS_CANAL[tipo])

  if (p.iaSimulada && todosOsCanais) return 'Modo demonstração: IA e canais simulados'
  if (!p.iaSimulada && todosOsCanais) return 'Modo demonstração: canais simulados'
  if (canais.length === 0) return p.iaSimulada ? 'Modo demonstração: IA simulada' : null
  return `Modo demonstração: ${juntar([...(p.iaSimulada ? ['IA'] : []), ...canais])} simulados`
}
