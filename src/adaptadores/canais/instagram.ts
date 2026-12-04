import { criarAdaptadorSimulado } from './simulado'

/**
 * Instagram: só modo simulado. A versão completa publicaria pela Graph API oficial
 * (conta profissional ligada a uma página, com permissão de publicação). Nada de automação não oficial.
 */
export const adaptadorInstagram = criarAdaptadorSimulado('instagram')
