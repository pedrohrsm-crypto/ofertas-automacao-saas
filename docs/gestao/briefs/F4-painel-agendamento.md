# Frente: painel, agendamento e histórico (`front/painel`)

**Agente de área:** dev · **Classe:** padrão
**Delegado por:** PM ofertas-automacao-saas em 2026-12-03 · **Estimativa:** 3–4 h
**Modelo da sessão:** Sonnet — telas sobre serviços já prontos; sem schema, pagamento nem segredo.
**Depende de:** F2 (ofertas + IA) e F3 (canais + fila) integradas na `main`.

## Objetivo (uma frase)
Fechar o fluxo ponta a ponta no painel do assinante: agendar a oferta em um ou mais canais, ver e cancelar os agendamentos, processar a fila e consultar o histórico dos envios.

## Fronteira
- **Toca:** `src/app/page.tsx` (painel: uso do plano hoje — enviados/limite com barra, próximos 5 envios, últimos 5 envios, atalhos), seção "Agendar envio" em `src/app/ofertas/[id]` (escolher canais ativos, data/hora ou "o quanto antes", pré-visualização do texto; usa `agendarEnvio`), `src/app/agendamentos/**` (lista com status, filtro, cancelar pendente, botão "Processar fila agora" que chama `processarFila` por server action), `src/app/historico/**` (tabela de `envios` com filtro por canal e status, modo real/simulado, destino mascarado, paginação simples), `src/servicos/painel.ts` (consultas de leitura), componentes em `src/componentes/**`, testes.
- **Não toca:** `src/db/schema.ts`, `drizzle/**`, `src/dominio/fila.ts`, `src/adaptadores/**` (se precisar mudar regra da fila, descreva no PR e pare: é da F3, o PM decide).
- **Costura com:** usa os serviços exportados por F2 e F3 sem duplicar regra.

## Critério de aceite (verificável)
- [ ] Vitest: consultas do painel (uso do dia, próximos, últimos) com SQLite em memória.
- [ ] e2e ponta a ponta: criar oferta → gerar texto → agendar em 2 canais → "Processar fila agora" → histórico mostra os 2 envios (simulados) → painel mostra o uso do dia atualizado; cancelar um agendamento pendente.
- [ ] e2e em 360 px sem rolagem horizontal nas 5 telas.
- [ ] Portões do CLAUDE.md verdes; template de PR preenchido; commits `tipo(painel): texto (#issue)`

## Áreas consultadas
- UX/UI: `docs/PLANEJAMENTO.md` §1 (estados vazio/erro, 360 px) · Privacidade: §9 (destino mascarado no histórico) · Desempenho: §4 (processar fila por ação explícita) · demais: não toca.

## Entrega
PR para a `main` a partir de `front/painel`, mesclada com a `main` do dia e com os portões rodados. Rascunho → `/code-review` → pronto com CI verde. O PM revisa (`pm-revisor`) e devolve ou integra. Nunca faça merge. Termine com `=== FIM DE TRABALHO ===` e a linha `Sessão:`.
