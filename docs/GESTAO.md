# Gestão — ofertas-automacao-saas

> Kanban e PMBOK 8 adaptados (framework, seção 09). **Escala:** S
> **Atualizado em:** 2026-12-03 · **Dono:** Pedro · **PM:** sessão `PM · ofertas-automacao-saas`
>
> Único documento de gestão mantido à mão. Riscos e decisões são **issues** (`risco`, `decisao`);
> o quadro fica em `docs/gestao/BOARD.md` (desvio no `CLAUDE.md`); os relatórios de sprint, em
> `docs/gestao/sprints/`.

## 1. Tese do produto (Governança)
- **Problema e para quem:** afiliados que divulgam ofertas em vários canais perdem tempo escrevendo o
  mesmo texto e disparando à mão, e esbarram em bloqueio por excesso de envios. O produto cadastra a
  oferta, gera o texto com IA, agenda e dispara em fila, com intervalo entre envios e limite por plano.
- **Objetivo do próximo marco:** MVP de portfólio publicado no GitHub, com o fluxo ponta a ponta
  rodando localmente sem nenhuma chave (modos simulados), testes, CI verde e README com prints e GIF.
- **Critério de sucesso (valor, não esforço):** um recrutador clona, roda `npm ci && npm run setup && npm run dev`
  e, em menos de 5 minutos, cadastra uma oferta, gera o texto, agenda e vê o envio no histórico.
- **Limites:** prazo de referência 2 semanas (até 17-Dez-2026) · orçamento R$ 0 (sem serviço pago;
  Vercel só no plano gratuito) · no máximo 2 frentes simultâneas (D5).
- **Fora do escopo:** login real, cobrança, API oficial do WhatsApp Business, postagem real no
  Instagram/Facebook, multi-inquilino com isolamento forte, deploy com banco online.

## 2. Definição de Fluxo (Kanban)
| Coluna | Entra quando | Limite de WIP |
|---|---|---|
| Opções | Fatia do escopo registrada | — |
| Pronta para começar | Issue `frente` com brief, fronteira e critério verificável | 5 |
| *— ponto de compromisso —* | | |
| Execução | Sessão de frente criada | **2** (D5) |
| Integração | PR aberto com portões verdes, em revisão do `pm-revisor` | 2 |
| Concluída | Merge commit na `main` com CI verde | — |

**Definição de Pronto para começar:** brief com fronteira · critério de aceite verificável · classe de serviço · dependências integradas.
**Definição de Concluído:** DoD do template de PR + veredito `aprovar` + CI verde na `main` depois do merge.
**Validação com cliente:** dispensada (projeto de portfólio sem cliente; o Pedro valida só o trabalho final, D6).
**Bloqueio:** label `bloqueado`; continua contando no WIP.

## 3. Classes de serviço
| Classe | Label | Política |
|---|---|---|
| Urgente | `urgente` | Fura o WIP; no máximo 1 |
| Data fixa | `data-fixa` | Começa na data-limite menos o ciclo p85 |
| Padrão | — | Ordem pela dependência entre frentes |
| Estrutural | `estrutural` | ~20% da capacidade |

## 4. Cadências
| Cadência | Quando | Pauta |
|---|---|---|
| Revisão do quadro | Início de cada turno do PM | Frentes envelhecendo, PRs esperando revisão, `rate_limit_info` |
| Sprint | Semana ISO (fecha na segunda) | `gerencia sprint fechar` → `sprint abrir`; sem apresentação ao Pedro (D6) |
| Fechamento do MVP | Quando D7 estiver cumprida | Aviso "MVP PRONTO" ao Maestro |

## 5. Marcos e go/no-go
| Marco | Data-alvo | Critério de go/no-go |
|---|---|---|
| M0 · Base e esqueleto | 2026-12-05 | CI verde na `main` com Next.js, SQLite, seed e um teste de cada tipo |
| M1 · Fluxo ponta a ponta | 2026-12-11 | Oferta → texto IA → agendamento → fila → envio simulado → histórico, com e2e |
| M2 · MVP publicado | 2026-12-17 | D7 cumprida: README com prints e GIF, "Decisões técnicas", "O que ficaria para a versão completa", CI verde |

## 6. Orçamento mensal (Finanças)
| Item | Previsto | Limite ou cota | Alerta |
|---|---|---|---|
| IA (sessões) | plano fixo do Pedro | máx. 2 frentes; segurar frente nova em `allowed_warning` (D5) | `rate_limit_info` no `get_session` |
| GitHub Actions | R$ 0 (repositório público) | — | — |
| Vercel | R$ 0 (Hobby) | só se a conta já estiver conectada (D4) | — |
| OpenRouter | R$ 0 | modo simulado por padrão; chave só local, do usuário | — |

## 7. Partes interessadas
| Quem | Interesse | Como é ouvido | Frequência |
|---|---|---|---|
| Pedro (dono) | Portfólio no LinkedIn | Valida só o trabalho final (D6) | No marco M2 |
| Maestro | Padrão e cota entre os 7 MVPs | Gatilho "BLOQUEIO" ou "MVP PRONTO" | Por evento |
| Recrutador (leitor) | Ver o produto rodando e entender as decisões | README, prints, GIF e demo | — |

## 8. Recursos e capacidade
- **Capacidade:** até 2 sessões de frente em paralelo; PM integra.
- **Latência de decisão do dono:** zero por desenho (D6); bloqueio real vai ao Maestro.

## 9. Linha de base das métricas de fluxo
| Data | WIP | Vazão/semana | Idade máxima | Tempo de ciclo mediano / p85 |
|---|---|---|---|---|
| 2026-12-03 | 0 | 0 (repositório vazio) | — | — |
