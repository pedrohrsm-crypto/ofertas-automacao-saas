import { criarAdaptadorSimulado } from './simulado'

/**
 * WhatsApp: SÓ modo simulado, de propósito.
 * Integração por API não oficial (automação do aplicativo, bibliotecas que imitam o cliente) arrisca o
 * banimento do número e viola os termos do serviço. A versão completa usaria a API oficial (Cloud API),
 * com número verificado e modelos de mensagem aprovados.
 */
export const adaptadorWhatsApp = criarAdaptadorSimulado('whatsapp')
