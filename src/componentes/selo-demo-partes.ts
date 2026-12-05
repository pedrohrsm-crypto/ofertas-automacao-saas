import { tiposSimulados, type ConfigCanais } from '@/adaptadores/canais'
import { escolherProvedor } from '@/adaptadores/ia'
import type { Env } from '@/config/env'
import { TIPOS_CANAL } from '@/dominio/canais'
import type { PartesSimuladas } from './selo-demo-texto'

type ConfigSelo = ConfigCanais & Pick<Env, 'AI_PROVIDER' | 'OPENROUTER_API_KEY' | 'OPENROUTER_MODEL'> & Partial<Pick<Env, 'DEMO_SOMENTE_TELAS'>>

/**
 * O que está simulado agora. A IA vem do provedor que `escolherProvedor` de fato devolve (o que gera o texto),
 * não de `AI_PROVIDER`: com `openrouter` sem chave ou sem modelo o texto sai do simulado e o selo precisa dizer isso.
 */
export function partesDoSelo(config: ConfigSelo): PartesSimuladas {
  return {
    iaSimulada: escolherProvedor(config).provedor.nome === 'simulado',
    canaisSimulados: tiposSimulados(config),
    totalCanais: TIPOS_CANAL.length,
    somenteLeitura: config.DEMO_SOMENTE_TELAS === '1',
  }
}
