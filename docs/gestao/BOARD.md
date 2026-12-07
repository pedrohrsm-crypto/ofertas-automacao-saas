# Board — ofertas-automacao-saas

> Mantido pelo PM (único escritor). Atualizado em 2026-12-07 (redesign visual, D8 #28: V0–V3 integradas; redesign concluído). WIP de execução: teto 2 (D5); **operando com 1** desde 04-Dez-2026 por orientação do Maestro (registrada na #4).
> Fonte de verdade das frentes: issues com label `frente`; estado pelas labels `estado:*`.

| Coluna | Itens |
|---|---|
| Opções | #41 melhorias visuais vistas nos prints da V3 · #38 guarda de primitivos (prefixo de 4+ letras) |
| Pronta para começar | — |
| Execução (WIP 1) | — |
| Integração | — |
| Concluída | **Redesign:** #29 V0 fundação visual (PR #34, `2321370`) · #30 V1 painel, agendamentos e histórico (PR #36, `ff92921`) · #31 V2 ofertas e canais (PR #37, `b308f26`) · #32 V3 prints, GIF e README (PR #40, `41c45f2`) · Base · #1 stack · #14 atribuição (PR #16) · #6 esqueleto + #15 guarda de commit (PR #13) · #18 template sem nome de modelo + guarda (PR #19) · #7 ofertas-ia (PR #17, `8e53b47`) · #8 canais-fila (PR #20, `9a9f73a`) · #9 painel (PR #21, `b6aebb7`) · #10 readme-demo (PR #24, `a929067`) · #22 e #25 guardas de grep · **M0 em 04-Dez, M1 e M2 em 05-Dez** |
| Entregue | Demo na Vercel: https://ofertas-automacao-saas.vercel.app (somente leitura, sem chaves) · aviso "MVP PRONTO" ao Maestro |

## Riscos abertos
| Issue | Risco | P×I | Resposta |
|---|---|---|---|
| #2 | Chave ou token versionado | 2×3 = 6 | Mitigar: varredura no CI, `.env.example` vazio |
| #3 | F2 e F3 no mesmo arquivo-hub | 2×2 = 4 | Mitigar: frentes em sequência (WIP 1) e fronteira no brief |
| #4 | Limite de uso das sessões | 3×2 = 6 | Materializou em 04-Dez (limite de 5 h com 7 MVPs): WIP caiu para 1 |
| #5 | WhatsApp não oficial / marca real | 1×3 = 3 | Mitigar: só simulado, aviso no README |

## Erros e guardas
| Issue | Estado |
|---|---|
| #15 commit sem `(#issue)` (2ª ocorrência) | guarda no CI, fechada (PR #13) |
| #18 template de PR pedia o nome do modelo (2ª ocorrência nos briefs) | guarda no CI, fechada (PR #19) |
| #22 guardas de `git grep` tratavam erro da ferramenta como limpo | consertada (PR #23) |
| #25 variante na guarda do assunto dos commits | conserto no PR do link da demo |
| #38 guarda de primitivos aceita prefixo de tela com 4+ letras (achado da revisão do PR #37) | aberta; conserto numa frente futura (nenhum arquivo usa esse prefixo hoje) |

## Sessões de frente
| Frente | Sessão | Estado |
|---|---|---|
| #6 esqueleto | `session_016M95sdwtkAqUA9Y4oNiEPr` | arquivada (PR #13) |
| #7 ofertas-ia | `session_016M95sbgYU8GWyd9Z4rrWDC` | arquivada (PR #17) |
| #8 canais-fila | `session_016M95sb3zXbEkVJzqJPUXpW` | arquivada (PR #20) |
| #9 painel | `session_016M95seUnrgCb6ajao5TaaJ` | arquivada (PR #21) |
| #10 readme-demo | `session_016M95sf8oMVYQKGZfxv48Nu` | arquivada (PR #24) |
| #29 visual-base | `session_016M95sfFHnFBgETt8ibemkk` | arquivada (PR #34) |
| #30 visual-painel | `session_016M95seMaXx2EnMtAdZGDfV` e correção `session_016M95seq4WM5cwdptVGUc4K` | arquivadas (PR #36) |
| #31 visual-ofertas | `session_016M95seRtz7KM69ZCSCszmM` | arquivada (PR #37) |
| #32 visual-readme | `session_016M95sdT97jvZTXQk2f9NpQ` | arquivada (PR #40) |
