import { env, type Env } from '@/config/env'
import { TIPOS_CANAL, type TipoCanal } from '@/dominio/canais'
import { adaptadorFacebook } from './facebook'
import { adaptadorInstagram } from './instagram'
import { adaptadorTelegramSimulado, criarAdaptadorTelegram } from './telegram'
import type { AdaptadorCanal, ModoEnvio } from './tipos'
import { adaptadorWhatsApp } from './whatsapp'

export type { AdaptadorCanal, MensagemCanal, ModoEnvio, ResultadoEnvio } from './tipos'

export type ConfigCanais = Pick<Env, 'CANAIS_MODO' | 'TELEGRAM_BOT_TOKEN'>

/** Modo de envio de cada tipo: só o Telegram tem envio real, e só com `CANAIS_MODO=real` e token. */
export function modoDoCanal(tipo: TipoCanal, config: ConfigCanais): ModoEnvio {
  return tipo === 'telegram' && config.CANAIS_MODO === 'real' && config.TELEGRAM_BOT_TOKEN ? 'real' : 'simulado'
}

/** Tipos de canal que estão simulados nesta configuração (o selo de demonstração lista estes). */
export function tiposSimulados(config: ConfigCanais): TipoCanal[] {
  return TIPOS_CANAL.filter((tipo) => modoDoCanal(tipo, config) === 'simulado')
}

/** Escolhe o adaptador pelo tipo do canal e pelo `CANAIS_MODO`. */
export function escolherAdaptador(tipo: TipoCanal, config: ConfigCanais, fetchImpl?: typeof fetch): AdaptadorCanal {
  switch (tipo) {
    case 'telegram':
      return modoDoCanal(tipo, config) === 'real' && config.TELEGRAM_BOT_TOKEN
        ? criarAdaptadorTelegram({ token: config.TELEGRAM_BOT_TOKEN, fetchImpl })
        : adaptadorTelegramSimulado
    case 'whatsapp':
      return adaptadorWhatsApp
    case 'instagram':
      return adaptadorInstagram
    case 'facebook':
      return adaptadorFacebook
  }
}

/** Escolha de adaptador com a configuração do servidor. */
export function obterAdaptadorCanal(tipo: TipoCanal): AdaptadorCanal {
  return escolherAdaptador(tipo, env())
}
