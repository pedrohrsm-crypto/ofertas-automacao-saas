import type { TipoCanal } from '@/dominio/canais'
import type { AdaptadorCanal, MensagemCanal, ResultadoEnvio } from './tipos'

/** Gatilho de demonstração: destino com "falha" falha sempre, para mostrar nova tentativa e falha final. */
export const GATILHO_FALHA_SIMULADA = 'falha'

let sequencia = 0

/**
 * Adaptador simulado: não faz rede, devolve um id fictício e falha de forma determinística
 * quando o destino contém "falha".
 */
export function criarAdaptadorSimulado(tipo: TipoCanal): AdaptadorCanal {
  return {
    tipo,
    modo: 'simulado',
    async enviar(mensagem: MensagemCanal): Promise<ResultadoEnvio> {
      if (mensagem.destino.toLowerCase().includes(GATILHO_FALHA_SIMULADA)) {
        return { ok: false, erro: 'Falha simulada: canal indisponível (demonstração).', modo: 'simulado' }
      }
      sequencia += 1
      return { ok: true, idExterno: `simulado-${tipo}-${Date.now()}-${sequencia}`, modo: 'simulado' }
    },
  }
}
