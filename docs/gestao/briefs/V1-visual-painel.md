# Frente: visual do painel, agendamentos e histórico (`front/visual-painel`)

**Agente de área:** dev (frontend) · **Classe:** padrão · **demo:** sim
**Delegado por:** PM ofertas-automacao-saas em 2026-12-06 · **Estimativa:** 3–4 h
**Porte da sessão:** menor — D-PM9: não toca migration, pagamento nem segurança. Motivo: aplica os primitivos da V0 a três telas.
**Depende de:** V0 integrada na `main`. **Decisão:** #28 (D8).

## Objetivo (uma frase)
Levar `/`, `/agendamentos` e `/historico` ao guia visual, com o trilho da fila como componente-assinatura, usando só os primitivos da V0.

## Leitura obrigatória
`docs/GUIA_VISUAL.md` (componentes: trilho da fila, tabelas, display do uso do plano) · topo de `src/app/primitivos.css` · `docs/gestao/redesign/PLANO.md`.

## Fronteira
- **Toca:** `src/app/page.tsx`, `src/componentes/cartoes-painel.tsx`, **novo** componente do trilho da fila em `src/componentes/`, `src/app/agendamentos/**`, `src/app/historico/**`, `src/app/painel.css` (fica só com o que é destas telas; regras `pn-*` duplicadas dos primitivos são apagadas), e2e destas telas.
- **Não toca:** `globals.css` e `primitivos.css` (falta de primitivo vira observação no PR, não edição; o PM decide), `src/app/ofertas/**` e `src/app/canais/**` (V2; a seção de agendar do detalhe da oferta usa `pn-*` — mantenha as classes que ela usa até a V2), domínio, serviços, banco, adaptadores.
- **Trilho:** horário, status, "tentativa n de 3" e intervalo vêm dos dados e das constantes existentes (`src/dominio/fila.ts`, plano do assinante); a tela não recalcula regra. Horizontal no desktop, vertical em 360 px. Falhou = coral + ✕ + "Falhou".
- **Histórico:** destino mascarado em mono, status em chip, linhas de 48 px; o e2e de quebra de palavra continua verde.

## Critério de aceite (verificável)
- [ ] Vitest do trilho (props → etiquetas, ordem, legenda do intervalo), visto falhando antes.
- [ ] Suíte e2e inteira verde em 360 e 1280 px; asserção só muda onde o texto visível mudou (listada no PR).
- [ ] `git grep -n "pn-botao\|pn-aviso\|pn-campo\|pn-selo" src/app/page.tsx src/app/agendamentos src/app/historico` vazio.
- [ ] Prints 360/1280 × claro/escuro das três telas no PR.
- [ ] Portões verdes, separados; template de PR; commits `tipo(visual-painel): texto (#30)`.

## Entrega
Como na V0: PR de `front/visual-painel`, `/code-review`, aviso `PR PRONTO: ofertas-automacao-saas#<n> · <sha>`, nunca merge. Fecha com "Não medido", "Para o framework", `=== FIM DE TRABALHO ===` e `Sessão:`.
