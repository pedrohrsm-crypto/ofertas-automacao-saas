# Frente: visual de ofertas e canais (`front/visual-ofertas`)

**Agente de área:** dev (frontend) · **Classe:** padrão · **demo:** sim
**Delegado por:** PM ofertas-automacao-saas em 2026-12-06 · **Estimativa:** 3–4 h
**Porte da sessão:** menor — D-PM9: não toca migration, pagamento nem segurança. Motivo: aplica os primitivos da V0 a quatro telas.
**Depende de:** V1 integrada na `main`. **Decisão:** #28 (D8).

## Objetivo (uma frase)
Levar `/ofertas`, `/ofertas/nova`, `/ofertas/[id]` e `/canais` ao guia visual (formulário | prévia do texto em 2 colunas, prévia como mensagem genérica, canais com ícone genérico e selo real/simulado) e apagar os estilos `of-*`, `ca-*` e os `pn-*` que sobraram.

## Leitura obrigatória
`docs/GUIA_VISUAL.md` (prévia do texto, canais, formulários; parte 2, A7 e A8) · topo de `src/app/primitivos.css`.

## Fronteira
- **Toca:** `src/app/ofertas/**`, `src/app/canais/**`, o que sobrar de `pn-*` em `src/app/painel.css` usado só pelo detalhe da oferta, e2e destas telas.
- **Toca também (costura com a V0):** em `src/app/globals.css`, **só** as linhas dos apelidos antigos de token (`--cor-*`, `--espaco-*`, `--raio`), apagadas quando o último uso sair; para isso, **troca mecânica** dos nomes antigos pelos novos em `src/app/painel.css` (45 usos na main `ff92921`, contados com `grep -c`), sem mudar nenhuma outra regra das telas da V1 (acréscimo do PM em 07-Dez-2026, antes de a frente começar); e **novo** teste de guarda que reprova classe de primitivo (`botao`, `aviso`, `campo`, `selo`) definida em CSS fora de `primitivos.css`.
- **Não toca:** o resto de `globals.css`, `primitivos.css` (falta de primitivo vira observação no PR), telas da V1, domínio, serviços, banco, adaptadores.
- **Prévia:** contador `n / 2000` lê `TEXTO_MAXIMO` de `src/dominio/ofertas.ts`; desconto ao vivo usa `descontoPercentual` do domínio (nada recalculado na tela). Selo "modo simulado" quando o provedor for o simulado; nenhum texto visível nomeia fornecedor de IA.
- **Canais:** ícone genérico (megafone, balão, envelope), tipo do canal só em texto, selo "real"/"simulado"; nunca logo.

## Critério de aceite (verificável)
- [ ] Suíte e2e inteira verde em 360 e 1280 px; asserção só muda onde o texto visível mudou (listada no PR).
- [ ] `git grep -nE "\b(of|ca|pn)-(botao|aviso|campo|selo)" src` vazio; apelidos antigos de token fora de `globals.css` (prova: `git grep` dos nomes antigos vazio); teste de guarda das classes visto falhando antes; `ofertas.css` e `canais.css` só com o que é da tela (ou apagados).
- [ ] Teste novo, se houver lógica de apresentação nova (ex.: contador), visto falhando antes.
- [ ] Prints 360/1280 × claro/escuro das quatro telas em `docs/gestao/redesign/prints-v2/`, citados no PR.
- [ ] Portões verdes, separados; template de PR; commits `tipo(visual-ofertas): texto (#31)`.

## Entrega
Como na V0. Aviso `PR PRONTO: ofertas-automacao-saas#<n> · <sha>`; nunca merge. Fecha com "Não medido", "Para o framework", `=== FIM DE TRABALHO ===` e `Sessão:`.
