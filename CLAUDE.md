# Ofertas Automação (SaaS de portfólio) — instruções para sessões de IA

Framework: v2.0 (https://github.com/pedrohrsm-crypto/framework-aprendido)

Projeto **genérico, de portfólio**: SaaS de automação de ofertas para afiliados. Não usar nome, marca,
logo ou texto de cliente real, nem citar plataformas de freelance. Nenhuma página imita marca real
(Telegram, WhatsApp, Instagram e Facebook aparecem só como nome de canal, em texto, sem logo).

## Idioma
- Português do Brasil em código (nomes de domínio), commits, documentos e interface. Nunca variantes europeias ("registrado", não "registado"; "arquivo", não "ficheiro").
- Tratar o dono do produto por: Pedro.

## Stack e versões (decisão do PM em 03-Dez-2026; ver README, "Decisões técnicas")
- Next.js (App Router) + TypeScript `strict` — **leia a doc instalada** (`node_modules/next/dist/docs` ou os `.d.ts`) antes de usar uma API. A memória e o brief não são fonte.
- Node: 22 LTS — declarado em `.nvmrc` e em `package.json#engines`; o CI lê o `.nvmrc`.
- Banco: **SQLite local** (arquivo em `data/`, fora do git) com Drizzle ORM + `better-sqlite3`; seed de demonstração por `npm run db:seed`. Sem banco online (decisão D4 do Pedro).
- IA: provedor plugável (`OpenRouter` real com `OPENROUTER_API_KEY`; `simulado` sem chave, padrão).
- Canais: adaptadores plugáveis (Telegram Bot API real com `TELEGRAM_BOT_TOKEN`; WhatsApp, Instagram e Facebook simulados). **Todo adaptador externo tem modo simulado e o app roda sem nenhuma chave.**
- Testes: Vitest (unidade e integração com SQLite em memória) e Playwright (e2e, Chromium).
- Hospedagem: só demonstração das telas na Vercel (plano gratuito), sem login real e sem dado pessoal.

## Papéis de trabalho (seção 18 do framework)
- **PM** (esta é a sessão `PM · ofertas-automacao-saas`): delega frentes com brief, revisa pelo `pm-revisor`, **integra** (merge commit na `main`, nunca squash, rebase nem `--force`, só com CI verde e veredito `aprovar`). Só o PM toca a `main`.
- **Agentes de frente**: cada um só na própria branch `front/<nome>`; entrega PR com os portões rodados. Nunca faz merge nem deploy. Rodam `/code-review` no próprio diff antes de tirar o PR do rascunho.
- **Subagentes**: tarefa fechada, somente leitura salvo ordem escrita.
- Um escritor por branch. Decisão registrada (issue `decisao`) não se reabre sem nova issue que cite a anterior.

## Portões (rodar separados, nunca com `| tail`)
1. `npm run lint` → exit 0 **e** saída vazia
2. `npm run typecheck` → 0
3. `npm test` → verde; teste novo precisa ter sido visto falhar
4. `npm run e2e` → suíte inteira
5. `npm run build` → 0 (a tabela de rotas do build vai no PR quando muda)

## Regras inegociáveis
- Nunca descartar erro (`catch {}` vazio é proibido). Escrita no banco confere as linhas afetadas.
- Uma regra de negócio mora em um lugar só (ex.: limite por plano e intervalo entre envios em `src/dominio/`).
- Domínio puro (`src/dominio/`) não importa Next, banco nem `fetch`; adaptadores ficam em `src/adaptadores/`.
- **Nenhum segredo no repositório.** Variáveis novas entram no `.env.example` com valor vazio ou de exemplo, e há teste comparando o `.env.example` com as variáveis lidas no código.
- Nenhum dado pessoal real no seed: nomes e contatos são fictícios e evidentes (`@canal_demo`, `+55 11 90000-0000`).
- Cores por token (variáveis CSS) com par claro/escuro; tamanhos em `rem`.
- Na **segunda** ocorrência de um bug, criar guarda (teste, lint ou primitivo).
- Todo número citado vem de um comando rodado, com data e SHA.
- `npm ci`, nunca `npm install` (exceto para adicionar dependência, com o lockfile no mesmo commit).
- Commit no formato `tipo(frente): texto (#issue)`; commit só por caminho, nunca `git add -A`, `git add .` nem `git commit -a`.
- Nada entra na `main` sem PR, sem os checks verdes e sem o veredito `aprovar` do `pm-revisor`.
- Nunca pôr identificador de modelo de IA, dado pessoal ou segredo em arquivo, commit, PR ou README. **Exceção:** as linhas de atribuição que o sistema indica no rodapé dos commits (`Co-Authored-By: …` e `Claude-Session: …`) e no corpo do PR são permitidas (decisão do Maestro dos MVPs, 03-Dez-2026, conforme o brief do programa). Fora desses rodapés (código, README, docs, título de PR, texto livre), a proibição vale inteira.

## Método (seção 18 §8 do framework)
- Toda saída termina com "Não medido" e "Para o framework" (até 5 lições com prova no agente de frente).

## Gestão (detalhe em `docs/GESTAO.md`; quadro em `docs/gestao/BOARD.md`)
- Fluxo: Opções → Pronta → Execução (WIP 2, decisão D5) → Integração (WIP 2) → Concluída.
- Riscos e decisões são issues (`risco`, `decisao`). Frentes são issues `frente` com o brief.
- Sprint = semana ISO; o relatório fica em `docs/gestao/sprints/AAAA-Sss.md`.

## Fim de trabalho
Toda sessão termina com o bloco `=== FIM DE TRABALHO ===` e a linha `Sessão:` (do `get_session`).

## Desvios deste framework (motivo obrigatório)
- **Quadro em `docs/gestao/BOARD.md`, não no GitHub Projects:** a API GraphQL (Projects v2) não está disponível nas sessões; o board é mantido pelo PM em arquivo, e as colunas vêm das labels e milestones.
- **Relatório de sprint e board no próprio repositório, não no framework:** o brief do Maestro de 03-Dez-2026 proíbe escrever no `framework-aprendido`.
- **Sem e2e visual em 140% × temas na primeira versão:** MVP de portfólio; o e2e cobre o fluxo ponta a ponta em 360 px e 1280 px.
- **Aceites do dono:** pela decisão D6 do Pedro (03-Dez-2026), o brief do Maestro já é o aceite de frentes e sprints; o Pedro valida só o trabalho final.
