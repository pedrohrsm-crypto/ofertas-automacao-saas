# Frente: README, prints, GIF e modo demo (`front/readme-demo`)

**Agente de área:** dev (documentação e DevOps leve) · **Classe:** padrão
**Delegado por:** PM ofertas-automacao-saas em 2026-12-03 · **Estimativa:** 3 h
**Modelo da sessão:** Sonnet — documentação e script de capturas.
**Depende de:** F4 integrada na `main`.

## Objetivo (uma frase)
Transformar o README num estudo de caso em português, com prints e GIF reais do app, instruções para rodar, "Decisões técnicas", "O que ficaria para a versão completa" e o aviso do risco do WhatsApp não oficial, e deixar o app pronto para uma demo só de telas na Vercel.

## Fronteira
- **Toca:** `README.md`, `docs/imagens/**` (PNG e GIF), `scripts/capturas.ts` (Playwright: sobe o app com seed, percorre o fluxo, salva prints em 1280 px e 390 px e monta o GIF do fluxo ponta a ponta com uma dependência leve de GIF ou `ffmpeg` se houver no CI/local), script npm `capturas`, `docs/arquitetura.md` (diagrama em Mermaid), e o modo demo: `src/db/cliente` passa a aceitar `DEMO_SOMENTE_TELAS=1`, em que o banco é criado e semeado em `/tmp` na primeira requisição (serverless), sem nenhuma chave e sem dado pessoal; `vercel.json` só se necessário.
- **Não toca:** regras de domínio, adaptadores e telas (só lê). Ajuste de tela que a captura revelar vira observação no PR, não correção.

## README (seções obrigatórias, D7)
1. O que é (uma frase) + GIF do fluxo · 2. Funcionalidades · 3. Prints (painel, ofertas com texto IA, agendamentos, histórico, celular) · 4. Como rodar (Node 22, `npm ci`, `npm run setup`, `npm run dev`, `npm run worker`; variáveis opcionais do `.env.example`; tudo funciona sem chave) · 5. Testes e CI (comandos e o que cobrem, com o número de testes medido) · 6. Arquitetura (pastas, diagrama, fluxo da fila) · 7. **Decisões técnicas** (Next.js + TS, SQLite + Drizzle, provedor de IA plugável, adaptadores com modo simulado, fila em tabela com worker, regras em domínio puro, sem login real) · 8. **Aviso: WhatsApp por API não oficial** (risco de banimento do número e violação dos termos; a versão completa usaria a API oficial) · 9. **O que ficaria para a versão completa** (login e multi-inquilino, cobrança dos planos, API oficial do WhatsApp e Graph API, fila com Redis/BullMQ, Postgres, observabilidade, encurtador e métricas de clique, testes de carga) · 10. Licença MIT.
Sem nome de cliente, sem marca real, sem logo de terceiros, sem identificador de modelo de IA, sem dado pessoal.

## Critério de aceite (verificável)
- [ ] `npm run capturas` gera os arquivos em `docs/imagens/` a partir de `rm -f data/*.db && npm run setup` (prova no PR).
- [ ] README renderiza no GitHub com as imagens (links relativos) e todas as seções acima.
- [ ] `DEMO_SOMENTE_TELAS=1 npm run build && DEMO_SOMENTE_TELAS=1 npm start` abre o painel com o seed sem `data/` existente.
- [ ] Portões do CLAUDE.md verdes; template de PR preenchido; commits `tipo(readme-demo): texto (#issue)`

## Áreas consultadas
- Marketing: estudo de caso (`project-manager/templates/estudo-de-caso.md` do framework) · Privacidade: §9 (só seed fictício na demo) · DevOps: §3 (demo Vercel gratuita, D4) · demais: não toca.

## Entrega
PR para a `main` a partir de `front/readme-demo`. Rascunho → `/code-review` → pronto com CI verde. O PM revisa (`pm-revisor`), integra e faz o deploy da demo (se a conta da Vercel estiver conectada). Nunca faça merge nem deploy. Termine com `=== FIM DE TRABALHO ===` e a linha `Sessão:`.
