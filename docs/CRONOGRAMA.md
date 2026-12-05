# Cronograma — ofertas-automacao-saas

> Framework, capítulo 16. **Porte:** curto (dias a 2 semanas) · **Marco zero:** 2026-12-03 (brief do Maestro) · **Framework:** v2.0 · **Datas em UTC** (como o CI)

## 1. Datas fixas
| Data | O quê | Por que não muda |
|---|---|---|
| 2026-12-17 | Prazo de referência do MVP (D7) | Brief do Maestro, 03-Dez-2026 |

## 2. Etapas, com datas
| Etapa | Frentes | Data prevista | Data real | Desvio e motivo |
|---|---|---|---|---|
| Base do repositório e Sprint 1 aberta | PM | 2026-12-03 | 2026-12-03 | — |
| M0 · Esqueleto (Next.js, SQLite, seed, CI) | F1 | 2026-12-05 | 2026-12-04 | antecipado 1 dia, apesar de ~25 h bloqueado por permissão de commit (PR #13, `ae605cf`) |
| Ofertas + IA e Canais + fila (em sequência, WIP 1) | F2, F3 | 2026-12-09 | 2026-12-04 | antecipado 5 dias (PRs #17 e #20) |
| M1 · Painel, agendamento e histórico | F4 | 2026-12-11 | 2026-12-05 | antecipado 6 dias (PR #21, `b6aebb7`) |
| Endurecimento: e2e ponta a ponta, README, prints, GIF | F5 | 2026-12-15 | 2026-12-05 | antecipado 10 dias (PR #24, `a929067`) |
| M2 · MVP publicado e aviso ao Maestro | PM | 2026-12-17 | 2026-12-05 | antecipado 12 dias; demo em https://ofertas-automacao-saas.vercel.app |

## 3. Premissas do calendário
- Tempo de resposta do dono: não se aplica (D6).
- Paralelismo: no máximo 2 frentes (D5); segurar frente nova se `rate_limit_info` mostrar `allowed_warning`.
- Fora deste cronograma: deploy com banco online, login real, integrações oficiais de Meta/WhatsApp.

## 4. Na retro
- [ ] Coluna "Data real" preenchida
- [ ] Desvios de mais de 20% explicados
