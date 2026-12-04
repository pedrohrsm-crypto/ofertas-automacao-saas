# Board — ofertas-automacao-saas

> Mantido pelo PM (único escritor). Atualizado em 2026-12-04. WIP de execução: teto 2 (D5); **operando com 1** desde 04-Dez-2026 por orientação do Maestro (registrada na #4).
> Fonte de verdade das frentes: issues com label `frente`; estado pelas labels `estado:*`.

| Coluna | Itens |
|---|---|
| Opções | — |
| Pronta para começar | #8 canais-fila (espera #7) |
| Execução (WIP 1) | #7 ofertas-ia — PR #17 devolvido em 04-Dez (2 bloqueantes) |
| Integração | — |
| Concluída | Base do repositório · #1 decisão de stack · #14 decisão das linhas de atribuição (PR #16) · #6 esqueleto + #15 guarda do formato de commit (PR #13, `ae605cf`) · M0 cumprido em 04-Dez |
| Próxima | #9 painel (espera #7 e #8) · #10 readme-demo (espera #9) |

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
| #18 template de PR pedia o nome do modelo | consertado no PR deste board |

## Sessões de frente
| Frente | Sessão | Estado |
|---|---|---|
| #6 esqueleto | `session_016M95sdwtkAqUA9Y4oNiEPr` | arquivada (PR #13 integrado) |
| #7 ofertas-ia | `session_016M95sbgYU8GWyd9Z4rrWDC` | corrigindo a devolutiva do PR #17 |
