import { criarAdaptadorSimulado } from './simulado'

/**
 * Facebook: só modo simulado. A versão completa publicaria na página pela Graph API oficial
 * (token de página com permissão de publicação). Nada de automação não oficial.
 */
export const adaptadorFacebook = criarAdaptadorSimulado('facebook')
