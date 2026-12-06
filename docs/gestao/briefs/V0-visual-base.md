# Frente: fundação visual (`front/visual-base`)

**Agente de área:** dev (frontend) · **Classe:** padrão · **demo:** sim
**Delegado por:** PM ofertas-automacao-saas em 2026-12-06 · **Estimativa:** 4–5 h
**Porte da sessão:** menor — D-PM9: não toca migration, pagamento nem segurança. Motivo: tokens, fontes, casca e estilos base; o risco de contraste fica coberto por teste.
**Depende de:** nada (base `main` do dia). **Decisão:** #28 (D8).

## Objetivo (uma frase)
Trocar a base visual do app pela do guia (tokens claro/escuro, fontes, casca com navegação lateral e inferior, alternador de tema e um conjunto único de estilos base), sem mudar fluxo, regra nem dado.

## Leitura obrigatória antes de começar
- `docs/GUIA_VISUAL.md` inteiro (a parte 2 vence a parte 1) · `docs/gestao/redesign/PLANO.md` · `CLAUDE.md`
- Doc instalada do Next: `node_modules/next/dist/docs` sobre `next/font` (Google e local) antes de usar.

## Fronteira
- **Toca:** `src/app/globals.css` (tokens do guia: cores dos dois temas, fontes, escala tipográfica, espaçamento 4–120 em rem, raios 24/12/pílula, sombra do claro, foco), **novo** `src/app/primitivos.css` (botão primário/secundário/perigo de 44 px, campo e rótulo, aviso sucesso/atenção/erro, chip de status com ícone + palavra, etiqueta-assinatura com furo, cartão, lista, tabela com linha de 48 px, barra de uso, estado vazio), `src/app/layout.tsx` (fontes, casca, script do tema antes da pintura), `src/componentes/**` (navegação lateral no desktop e inferior no celular com alvo de 44 px; cabeçalho com logotipo tipográfico + etiqueta coral e medidor "hoje: n de N" em mono; alternador de tema; `selo-status` com ícone e palavra; `estado-vazio`, `carregando`, `cabecalho-pagina`, `selo-demo`), `src/app/error.tsx`, `package.json` + `package-lock.json` (só `lucide-react`, se usar), testes novos e e2e de casca/tema.
- **Não toca:** `src/app/painel.css`, `src/app/ofertas/**`, `src/app/canais/**`, `src/app/agendamentos/**`, `src/app/historico/**`, `src/app/page.tsx` (são de V1 e V2: as telas podem ficar com os estilos antigos sobre os tokens novos até lá; não pode haver tela quebrada nem rolagem horizontal), `src/dominio/**`, `src/servicos/**`, `src/db/**`, `src/adaptadores/**`.
- **Costura:** os primitivos de `primitivos.css` são a API visual de V1 e V2. Documente no topo do arquivo cada classe e o seu uso. Os nomes antigos de token que as telas usam (`--cor-*`, `--espaco-*`, `--raio`) continuam existindo (apontando para os novos) até a V2 apagar o último uso e, no mesmo PR, os próprios apelidos (costura escrita no brief da V2).
- Medidor do cabeçalho: lê o uso do dia pelo serviço que o painel já usa (`src/servicos/painel.ts`), sem regra nova.

## Critério de aceite (verificável)
- [ ] Teste Vitest **novo** de contraste: lê os tokens de `globals.css` e confere, nos dois temas, texto ≥ 4,5:1 sobre fundo e superfície, chip cheio ≥ 4,5:1, borda de controle e anel de foco ≥ 3:1. Visto falhando antes (prova no PR).
- [ ] Teste Vitest **novo** de guarda: nenhuma cor literal (`#hex`, `rgb(`, `rgba(`, `hsl(`) em `src/**/*.css` fora dos blocos de token de `globals.css`. Visto falhando antes.
- [ ] e2e novo: o alternador troca o tema (`data-theme`), a escolha sobrevive ao recarregar, e sem escolha o tema é o escuro.
- [ ] e2e: foco visível (anel) no primeiro link do menu e no alternador; menu inferior em 360 px com os 5 itens visíveis e `aria-current` certo.
- [ ] Suíte e2e inteira verde, em 360 e 1280 px, sem rolagem horizontal; nenhum teste removido, pulado ou enfraquecido (asserção só muda se o texto visível mudou, e o PR lista cada uma).
- [ ] Nenhum texto visível nomeia fornecedor de IA; nenhum logo ou imagem de terceiros; fontes servidas pelo próprio site (prova: aba Rede do build sem pedido a domínio de fontes).
- [ ] Prints de 360 e 1280 px, tema claro e escuro, do painel e de uma tela de formulário, anexados ao PR (`npm run capturas` não precisa rodar aqui).
- [ ] Portões do CLAUDE.md verdes, rodados separados; tabela de rotas do build no PR se mudar; template de PR preenchido; commits `tipo(visual-base): texto (#29)`.

## Entrega
PR para a `main` a partir de `front/visual-base`, mesclada com a `main` do dia (`git merge origin/main`), rascunho → `/code-review` → pronto com CI verde. Avise o PM uma vez com `PR PRONTO: ofertas-automacao-saas#<n> · <sha>`. O PM revisa (`pm-revisor`) e devolve ou integra. Nunca faça merge nem deploy. Termine com "Não medido", "Para o framework" (até 5 lições com prova), `=== FIM DE TRABALHO ===` e a linha `Sessão:`.
