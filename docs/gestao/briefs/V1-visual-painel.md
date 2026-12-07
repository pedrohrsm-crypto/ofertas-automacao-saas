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
- **Não toca:** `globals.css` e `primitivos.css`, salvo a costura limitada do item herdado abaixo (falta de primitivo vira observação no PR, não edição; o PM decide), `src/app/ofertas/**` e `src/app/canais/**` (V2; a seção de agendar do detalhe da oferta usa `pn-*` — mantenha as classes que ela usa até a V2), domínio, serviços, banco, adaptadores.
- **Trilho:** horário, status, "tentativa n de 3" e intervalo vêm dos dados e das constantes existentes (`src/dominio/fila.ts`, plano do assinante); a tela não recalcula regra. Horizontal no desktop, vertical em 360 px. Falhou = coral + ✕ + "Falhou".
- **Histórico:** destino mascarado em mono, status em chip, linhas de 48 px; o e2e de quebra de palavra continua verde.

## Herdado da revisão da V0 (PR #34) — entra nesta frente
- Ícones `lucide-react` dimensionados por CSS em rem (ex.: `.navegacao svg { width: 1.25rem; height: 1.25rem }`), não pela prop `size` em px (A12); vale para os componentes da casca que a V0 criou (`navegacao.tsx`, `selo-status.tsx`, `estado-vazio.tsx`, `alternador-tema.tsx`) e para `src/app/error.tsx`.
- `tests/contraste-visual.test.ts`: acrescentar os pares de hover `--cor-erro` sobre `--cor-nav-ativo` e `--cor-marca` sobre `--cor-nav-ativo`.
- `tests/guarda-cor-literal.test.ts`: a exceção compara o caminho relativo `src/app/globals.css`, não só o nome do arquivo (ver a guarda falhar com um `globals.css` plantado em outra pasta).
- `e2e/casca.spec.ts`: o teste "menu inferior não cobre o fim" só roda em 360 px; o de "sem rolagem horizontal, tema claro" confere `data-theme` antes de medir.
- As bordas de input das telas desta frente passam a usar o primitivo `.entrada` (borda ≥ 3:1).
- Prints de evidência: `docs/gestao/redesign/prints-v1/` (360/1280 × claro/escuro).
- A13 do guia (rótulo "Agenda" no menu inferior) é desvio aceito: não mude.
- **Fronteira estendida para estes itens (só para eles):** `src/componentes/navegacao.tsx`, `selo-status.tsx`, `estado-vazio.tsx`, `alternador-tema.tsx`, `src/componentes/casca.css` (regras de svg da casca), `src/app/error.tsx`, `tests/contraste-visual.test.ts`, `tests/guarda-cor-literal.test.ts`, `e2e/casca.spec.ts`; e uma **costura limitada em `src/app/primitivos.css`**: só `width`/`height` em rem nos seletores `.chip svg`, `.estado-vazio svg` e `.aviso svg` (este último acrescentado pelo PM em 07-Dez-2026, revisão do PR #36) (o resto de `primitivos.css` e todo o `globals.css` continuam fora).

## Critério de aceite (verificável)
- [ ] Vitest do trilho (props → etiquetas, ordem, legenda do intervalo), visto falhando antes.
- [ ] Suíte e2e inteira verde em 360 e 1280 px; asserção só muda onde o texto visível mudou (listada no PR).
- [ ] `git grep -n "pn-botao\|pn-aviso\|pn-campo\|pn-selo" src/app/page.tsx src/app/agendamentos src/app/historico` vazio.
- [ ] Prints 360/1280 × claro/escuro das três telas em `docs/gestao/redesign/prints-v1/`, citados no PR.
- [ ] Portões verdes, separados; template de PR; commits `tipo(visual-painel): texto (#30)`.

## Entrega
Como na V0: PR de `front/visual-painel`, `/code-review`, aviso `PR PRONTO: ofertas-automacao-saas#<n> · <sha>`, nunca merge. Fecha com "Não medido", "Para o framework", `=== FIM DE TRABALHO ===` e `Sessão:`.
