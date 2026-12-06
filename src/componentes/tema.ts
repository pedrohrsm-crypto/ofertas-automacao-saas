/** Escolha de tema: chave no `localStorage` e script que a aplica antes da primeira pintura (sem piscar). */
export const CHAVE_TEMA = 'tema'
export type Tema = 'escuro' | 'claro'

/**
 * Roda inline no <head>, antes do corpo. Sem escolha salva (ou sem acesso ao armazenamento) vale o escuro.
 * Mantenha ES5 e sem dependência: não passa pelo bundler.
 */
export const SCRIPT_TEMA = `(function(){var tema='escuro';try{if(window.localStorage.getItem('${CHAVE_TEMA}')==='claro'){tema='claro'}}catch(erro){tema='escuro'}document.documentElement.setAttribute('data-theme',tema)})()`
