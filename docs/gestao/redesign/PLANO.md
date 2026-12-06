# Redesign visual da demo — inventário e plano de frentes

> PM · 06-Dez-2026 · base `main` `1a547f3` · ordem do Maestro (decisão do Pedro em 06-Dez-2026).
> Método: cartão M e skill `gerencia` do framework; brief no modelo `brief-delegacao.md`; porte da sessão pela D-PM9
> (o nome do modelo vai só na criação da sessão, nunca em arquivo).
> **Estado (06-Dez, 21:45 UTC):** guia recebido às 21:33 UTC e registrado em `docs/GUIA_VISUAL.md` (com as adaptações
> A1–A10). Frentes abertas: V0 #29, V1 #30, V2 #31, V3 #32; briefs em `docs/gestao/briefs/V*.md`.
> O prazo de 6 h venceu às 15:02 UTC; o aviso "BLOQUEIO" não pôde ser entregue ao Maestro (canal entre sessões recusado nesta sessão).

## 1. Inventário (medido em `1a547f3`, 06-Dez-2026, `wc -l` e `grep`)

### Telas e rotas
| Rota | Arquivos | CSS que usa | e2e que cobre |
|---|---|---|---|
| `/` Painel | `app/page.tsx` (110), `componentes/cartoes-painel.tsx` (61) | `painel.css` (`pn-*`) | `painel.spec.ts`, `navegacao.spec.ts` |
| `/ofertas` lista | `app/ofertas/page.tsx` (59), `botao-excluir.tsx` | `ofertas.css` (`of-*`) | `ofertas.spec.ts` |
| `/ofertas/nova` | `nova/page.tsx`, `formulario-oferta.tsx` (80) | `of-*` | `ofertas.spec.ts` |
| `/ofertas/[id]` | `[id]/page.tsx`, `editor-texto.tsx` (96), `secao-agendamento.tsx`, `formulario-agendar.tsx` | `of-*` **e** `pn-*` | `ofertas.spec.ts`, `painel.spec.ts` |
| `/canais` | `canais/page.tsx` (73), `formulario-canal.tsx` (72), `acoes-canal.tsx` | `canais.css` (`ca-*`) | `canais.spec.ts` |
| `/agendamentos` | `agendamentos/page.tsx` (76), `botoes.tsx`, `loading.tsx` | `pn-*` | `painel.spec.ts` |
| `/historico` | `historico/page.tsx` (123), `loading.tsx` | `pn-*` (tabela) | `painel.spec.ts` |
| erro global | `app/error.tsx` | `globals.css` | — |

### Casca e componentes compartilhados
`app/layout.tsx` (cabeçalho, marca em texto, "pular para o conteúdo"), `componentes/navegacao.tsx` (5 itens,
`aria-current`), `selo-demo*` (selo "Modo demonstração"), `cabecalho-pagina`, `estado-vazio`, `selo-status`,
`carregando`. Tokens em `globals.css` (199 linhas): 18 cores com par claro/escuro **só por
`prefers-color-scheme`** (sem alternador), espaçamento 1–8, um raio, fonte do sistema.

### Achados que moldam o plano
1. **Primitivos triplicados:** botão, aviso, campo, selo, lista e item existem três vezes (`pn-*`, `of-*`,
   `ca-*`), um por frente do MVP. É a 2ª+ ocorrência de duplicação de estilo → o redesign consolida em
   **um** conjunto de primitivos e cria guarda (ver V0).
2. **`/ofertas/[id]` mistura `of-*` e `pn-*`:** a tela fica numa frente só (V2) para não ter dois escritores.
3. **e2e por papel e rótulo** (154 usos de `getByRole/Label/Text`; 6 `locator()`, dos quais 1 por
   `data-rotulo`): o redesign quase não quebra seletor. Texto visível que mudar muda o e2e no mesmo PR.
4. **Prints e GIF** saem de `npm run capturas` (`scripts/capturas.ts`): refazer é rodar o script, não editar.

## 2. Frentes (WIP 1, D5; em sequência)

| # | Frente (branch) | Telas | Depende de | Porte (D-PM9) | Motivo do porte | demo |
|---|---|---|---|---|---|---|
| V0 #29 | Fundação visual (`front/visual-base`) | casca, navegação, componentes compartilhados, `error.tsx` | guia visual | menor | D-PM9: não toca migration, pagamento nem segurança; o risco de projeto (contraste AA) fica coberto pela guarda de teste | sim |
| V1 #30 | Painel, agendamentos e histórico (`front/visual-painel`) | `/`, `/agendamentos`, `/historico` | V0 na `main` | menor | aplica primitivos prontos; `painel.css` encolhe | sim |
| V2 #31 | Ofertas e canais (`front/visual-ofertas`) | `/ofertas`, `/ofertas/nova`, `/ofertas/[id]`, `/canais` | V1 na `main` | menor | idem; leva a costura `of-*` + `pn-*` do detalhe | sim |
| V3 #32 | Prints, GIF, README e demo (`front/visual-readme`) | — | V2 na `main` | menor | roda `npm run capturas`, troca imagens, confere a demo | sim |

### V0 · Fundação visual (resumo; o brief manda: `docs/gestao/briefs/V0-visual-base.md`)
- **Toca:** `globals.css` (tokens do guia com par claro/escuro, escala tipográfica, espaçamento, raios,
  sombras), fontes por `next/font/local` com arquivo em `src/app/fontes/` (licença livre declarada no PR;
  nada de CDN em tempo de execução), `layout.tsx`, `navegacao.tsx` (incluindo a versão de 360 px),
  componentes de `src/componentes/**`, **novo** `src/app/primitivos.css` (botão, campo, aviso, selo,
  cartão, lista, tabela, barra) e `error.tsx`.
- **Não toca:** `painel.css`, `ofertas.css`, `canais.css` e as páginas (V1/V2); domínio, serviços, banco.
- **Guardas novas (teste Vitest):** (a) nenhuma cor literal (`#hex`, `rgb(`, `hsl(`) em CSS fora dos blocos
  de token de `globals.css`; (b) contraste AA (≥ 4,5:1 texto, ≥ 3:1 foco e bordas de controle) calculado
  dos pares de token, nos dois temas. Ambas vistas falhando antes de passar.
- **Aceite:** portões verdes; e2e inteiro verde sem mudar asserção (só seletor/texto que mudou); foco
  visível em todo controle; 360 px e 1280 px sem rolagem horizontal; e2e novo emulando `dark` e `light`.

### V1 e V2
- Trocam `pn-*` / `of-*` / `ca-*` pelos primitivos de V0, aplicam o layout do guia às telas e **apagam** as
  regras duplicadas (o CSS da tela fica só com o que é da tela). Mesmo fluxo, mesmas regras, mesmos dados.
- Aceite: portões; e2e inteiro; prints de 360 px e 1280 px nos dois temas anexados ao PR.

### V3
- `rm -f data/*.db && npm run setup && npm run build && npm run capturas`; README com as mesmas seções da
  D7 e o número de testes remedido; demo na Vercel conferida (somente leitura, sem login, sem dado pessoal);
  `git grep -nwiE 'sonnet|opus|haiku|anthropic' -- ':!CLAUDE.md' ':!.claude'` vazio.

## 3. Regras que valem para todas as frentes
- Nenhum teste removido, pulado ou enfraquecido; e2e muda só seletor e texto que mudaram.
- Contraste AA, foco visível, 360 px e 1280 px, tema claro e escuro.
- Nenhuma imagem, logo ou marca de terceiros; nenhum nome de cliente, plataforma de freelance ou modelo de IA.
- CI verde + `aprovar` do `pm-revisor` → merge commit pelo PM (nunca squash, rebase ou `--force`).

## 4. Riscos
| Risco | P×I | Resposta |
|---|---|---|
| Guia não chega em 6 h | 2×3 | "BLOQUEIO: sem guia visual" ao Maestro às 6 h |
| Fonte do guia sem licença livre para arquivo local | 2×2 | trocar pela alternativa livre mais próxima e registrar no PR |
| Cor da paleta reprova AA em um tema | 3×2 | guarda de contraste em V0; ajustar o tom mantendo o matiz e registrar |
| Limite de uso das sessões (#4) | 3×2 | WIP 1; todas as frentes com porte menor (D-PM9) |
