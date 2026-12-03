# Frente: esqueleto (`front/esqueleto`)

**Agente de área:** dev · **Classe:** estrutural (é a base de todas as outras)
**Delegado por:** PM ofertas-automacao-saas em 2026-12-03 · **Estimativa:** 3–4 h
**Modelo da sessão:** Opus — define schema, arquitetura de pastas e CI, que todas as frentes herdam.

## Objetivo (uma frase)
Deixar a `main` com um app Next.js + TypeScript rodando sobre SQLite local, com o schema completo do domínio, seed fictício, layout com navegação e os 5 portões verdes no CI.

## Fronteira
- **Toca:** `package.json`, `package-lock.json`, configs (`tsconfig.json`, `next.config.*`, `eslint.config.*`, `vitest.config.*`, `playwright.config.*`, `drizzle.config.*`), `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, páginas-esqueleto vazias (`src/app/{ofertas,canais,agendamentos,historico}/page.tsx` com o título e o estado vazio), `src/db/**`, `drizzle/**`, `src/config/**`, `src/lib/**`, `scripts/setup.ts`, `.env.example`, `tests/**`, `e2e/**`, `data/.gitkeep`.
- **Não toca:** `.github/**`, `docs/**`, `CLAUDE.md`, `README.md` (o PM mantém), salvo um ajuste no `ci.yml` se um script tiver nome diferente (explique no PR).
- **Costura com:** F2 (ofertas + IA) e F3 (canais + fila) começam a partir desta `main`: o schema e as pastas abaixo são o contrato delas.

## Contrato que esta frente entrega (não mudar o nome sem avisar no PR)
- **Pastas:** `src/app` (telas e server actions), `src/dominio` (regras puras, sem Next/banco/fetch), `src/adaptadores/ia`, `src/adaptadores/canais`, `src/servicos` (orquestram domínio + banco + adaptadores), `src/db` (schema, cliente, seed), `src/config/env.ts` (zod; lê `process.env` em um lugar só), `src/componentes` (UI reutilizável).
- **Scripts npm:** `dev`, `build`, `start`, `lint` (ESLint, saída vazia), `typecheck` (`tsc --noEmit`), `test` (Vitest, run), `e2e` (Playwright; sobe o app com `webServer`), `db:generate`, `db:migrate`, `db:seed`, `setup` (= migrate + seed).
- **Banco:** Drizzle ORM + `better-sqlite3`, arquivo em `data/ofertas.db` (`DATABASE_URL` opcional), migrations em `drizzle/`. Testes usam SQLite em memória com as mesmas migrations.
- **Schema completo do MVP** (`src/db/schema.ts`), valores em centavos e datas em ISO/epoch UTC:
  - `planos` (id, nome `Grátis|Pro`, `limite_diario_envios`, `intervalo_minimo_segundos`)
  - `assinantes` (id, nome, email fictício, `plano_id`)
  - `ofertas` (id, `assinante_id`, titulo, descricao, loja, `preco_original_centavos`, `preco_oferta_centavos`, `link_afiliado`, cupom?, `imagem_url`?, `texto_gerado`?, `texto_provedor`?, criada_em, atualizada_em)
  - `canais` (id, `assinante_id`, tipo `telegram|whatsapp|instagram|facebook`, nome, destino, ativo)
  - `agendamentos` (id, `oferta_id`, `canal_id`, `agendado_para`, status `pendente|enviando|enviado|falhou|cancelado`, tentativas, `proxima_tentativa_em`?, `enviado_em`?, erro?, `id_externo`?, criado_em)
  - `envios` (histórico de tentativas: id, `agendamento_id`, status `sucesso|erro|limite`, modo `real|simulado`, detalhe, criado_em)
- **Seed fictício** (`npm run db:seed`, idempotente): planos Grátis (20/dia, 60 s) e Pro (500/dia, 10 s); 1 assinante demo no plano Pro (`Assinante Demo`, `demo@exemplo.com`); 6 ofertas de produtos genéricos (sem marca real); 4 canais (um de cada tipo, destinos evidentes como `@canal_demo` e `+55 11 90000-0000`); alguns agendamentos e envios passados para o histórico não nascer vazio.
- **Assinante atual:** `src/lib/assinante-atual.ts` → `obterAssinanteAtual()` devolve o assinante demo (sem login real, decisão D4). Todo serviço filtra por `assinante_id`.
- **Layout:** cabeçalho com nome do produto genérico ("Ofertas Automação"), navegação (Painel, Ofertas, Canais, Agendamentos, Histórico), selo "Modo demonstração" quando `AI_PROVIDER`/`CANAIS_MODO` = `simulado`; tokens de cor em CSS (`:root` + `prefers-color-scheme: dark`), tamanhos em `rem`, responsivo em 360 px. Sem logo de marca real.
- **Env** (`.env.example`, tudo opcional): `DATABASE_URL`, `AI_PROVIDER=simulado|openrouter`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `CANAIS_MODO=simulado|real`, `TELEGRAM_BOT_TOKEN`. Teste (Vitest) que falha se o código ler uma variável que não está no `.env.example`.

## Critério de aceite (verificável)
- [ ] `rm -f data/*.db && npm ci && npm run setup && npm run build` → exit 0
- [ ] `npm run lint` exit 0 e saída vazia; `npm run typecheck` 0; `npm test` verde com: teste do seed (contagens), teste do `.env.example`, teste de `obterAssinanteAtual`
- [ ] `npm run e2e` verde: abre `/`, navega pelas 5 telas, sem rolagem horizontal em 360 px
- [ ] CI do PR verde (o `ci.yml` da `main` já roda os portões quando existe `package.json`)
- [ ] Template de PR preenchido; commits `tipo(esqueleto): texto (#issue)`

## Leitura obrigatória antes de começar
- `CLAUDE.md` e `docs/PLANEJAMENTO.md` deste repositório.
- A doc instalada do Next.js (`node_modules/next/dist/docs` ou os tipos) antes de usar APIs do App Router.

## Áreas consultadas
- UX/UI: `docs/PLANEJAMENTO.md` §1 (360 px, estados vazios) · Segurança: §2 (`.env.example`, sem segredo) · DevOps: §3 (CI, Node 22) · Back-end e dados: §7 (schema único nesta frente) · Privacidade: §9 (seed fictício) · Marketing, Suporte, Pagamentos, Desempenho: não toca.

## Entrega
PR para a `main` a partir de `front/esqueleto`, mesclada com a `main` do dia e com os portões rodados. Abra como rascunho, rode `/code-review` no próprio diff, corrija, e tire do rascunho com o CI verde. O PM revisa (`pm-revisor`) e devolve ou integra. Nunca faça merge. A sessão termina com `=== FIM DE TRABALHO ===` e a linha `Sessão:`.
