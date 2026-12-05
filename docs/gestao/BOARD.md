# Board — ofertas-automacao-saas

> Mantido pelo PM (único escritor). Atualizado em 2026-12-05. WIP de execução: teto 2 (D5); **operando com 1** desde 04-Dez-2026 por orientação do Maestro (registrada na #4).
> Fonte de verdade das frentes: issues com label `frente`; estado pelas labels `estado:*`.

| Coluna | Itens |
|---|---|
| Opções | — |
| Pronta para começar | — |
| Execução (WIP 1) | #10 readme-demo |
| Integração | — |
| Concluída | Base · #1 stack · #14 atribuição (PR #16) · #6 esqueleto + #15 guarda de commit (PR #13) · #18 template sem nome de modelo + guarda (PR #19) · #7 ofertas-ia (PR #17, `8e53b47`) · #8 canais-fila (PR #20, `9a9f73a`) · #9 painel (PR #21, `b6aebb7`) · **M0 em 04-Dez, M1 em 05-Dez** |
| Depois da #10 | Deploy da demo na Vercel (PM) · aviso "MVP PRONTO" ao Maestro |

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
| #22 guardas de `git grep` tratavam erro da ferramenta como limpo | conserto no PR deste board |

## Sessões de frente
| Frente | Sessão | Estado |
|---|---|---|
| #6 esqueleto | `session_016M95sdwtkAqUA9Y4oNiEPr` | arquivada (PR #13) |
| #7 ofertas-ia | `session_016M95sbgYU8GWyd9Z4rrWDC` | arquivada (PR #17) |
| #8 canais-fila | `session_016M95sb3zXbEkVJzqJPUXpW` | arquivada (PR #20) |
| #9 painel | `session_016M95seUnrgCb6ajao5TaaJ` | arquivada (PR #21) |
| #10 readme-demo | `session_016M95sf8oMVYQKGZfxv48Nu` | em execução |
