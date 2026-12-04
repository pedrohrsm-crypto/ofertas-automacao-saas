import { env, type Env } from '@/config/env'
import { criarProvedorOpenRouter } from './openrouter'
import { provedorSimulado } from './simulado'
import type { ProvedorIA } from './tipos'

export { ErroProvedorIA, NOMES_PROVEDOR } from './tipos'
export type { NomeProvedor, OpcoesTexto, ProvedorIA } from './tipos'

export interface ProvedorEscolhido {
  provedor: ProvedorIA
  /** Texto para a interface quando o provedor pedido não pôde ser usado; `null` quando está tudo certo. */
  aviso: string | null
}

type ConfigIA = Pick<Env, 'AI_PROVIDER' | 'OPENROUTER_API_KEY' | 'OPENROUTER_MODEL'>

/** Escolhe pelo `AI_PROVIDER`; sem chave ou sem modelo, cai para o simulado e avisa. */
export function escolherProvedor(config: ConfigIA, fetchImpl?: typeof fetch): ProvedorEscolhido {
  if (config.AI_PROVIDER !== 'openrouter') return { provedor: provedorSimulado, aviso: null }

  if (!config.OPENROUTER_API_KEY) {
    return { provedor: provedorSimulado, aviso: 'OPENROUTER_API_KEY não definida: o texto está sendo gerado pelo modo simulado.' }
  }
  if (!config.OPENROUTER_MODEL) {
    return { provedor: provedorSimulado, aviso: 'OPENROUTER_MODEL não definido: o texto está sendo gerado pelo modo simulado.' }
  }
  return {
    provedor: criarProvedorOpenRouter({ apiKey: config.OPENROUTER_API_KEY, modelo: config.OPENROUTER_MODEL, fetchImpl }),
    aviso: null,
  }
}

/** Provedor configurado no ambiente do servidor. */
export function obterProvedorIA(): ProvedorEscolhido {
  return escolherProvedor(env())
}
