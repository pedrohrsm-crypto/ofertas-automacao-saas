# Planejamento com as áreas — ofertas-automacao-saas

> Procedimento PFA-01, passo 1.0 (framework, capítulo 14), na escala S de um MVP de portfólio.
> **Framework:** v2.0 · **Data:** 2026-12-03 · **Escala:** S · **Aprovado pelo dono:** [x] pelo brief do Maestro (D6)

## 0. O projeto em uma página
- **Problema e para quem:** afiliados que divulgam ofertas em canais de mensagem e redes sociais (ver `GESTAO.md` §1).
- **Tipo de produto** (cap. 11 §5): SaaS web com IA/LLM.
- **Porte** (cap. 16): curto — `docs/CRONOGRAMA.md`.
- **Primeiro marco e data:** M2 · MVP publicado, 2026-12-17.
- **Fora do escopo:** login real, cobrança, API oficial do WhatsApp, postagem real em Instagram/Facebook, banco online.

## 1. UX/UI
- **Exige:** painel do assinante com ofertas, agendamentos e histórico; estados vazio, carregando e erro; funcionar em 360 px.
- **Arrisca:** tela que imita marca real dos canais → proibido; canais aparecem só como texto.
- **Mede:** e2e em 360 px e 1280 px sem rolagem horizontal; axe sem violação séria.
- **Portão:** e2e no CI. **Fontes lidas:** 14 §2 (UX/UI); brief do Maestro (regra de marca).

## 2. Segurança
- **Exige:** nenhum segredo versionado; chaves só por `.env`; validação de entrada (zod) em toda server action; escape do texto gerado pela IA na interface.
- **Arrisca:** token do Telegram ou chave do OpenRouter commitados → varredura de segredos no CI.
- **Portão:** passo "Varredura de segredos" no CI; teste do `.env.example`. **Fontes lidas:** 14 §2 (Segurança); 04 cat. 10.

## 3. DevOps
- **Exige:** CI desde o primeiro commit (lint vazio, typecheck, test, build, e2e); Node fixado em `.nvmrc`; `npm ci`.
- **Decidir:** demo na Vercel só se a conta já estiver conectada (D4) → verificar no fim (F5).
- **Portão:** `.github/workflows/ci.yml`. **Fontes lidas:** 14 §2 (DevOps); 04 cat. 4.

## 4. Desempenho
- **Exige:** a fila não bloqueia a requisição: o processamento roda num worker (`npm run worker`) ou por gatilho explícito "processar fila agora" no painel.
- **Mede:** tempo do processamento de um lote de 20 envios simulados < 2 s (teste de integração).
- **Fontes lidas:** 14 §2 (Desempenho).

## 5. Marketing
- **Exige:** README como estudo de caso (problema, decisões, arquitetura, prints, GIF) — decisão vigente 11 do framework.
- **Mede:** o critério de sucesso do `GESTAO.md` §1 (rodar em < 5 min).
- **Fontes lidas:** `project-manager/templates/estudo-de-caso.md`; 18 §5 regra 11.

## 6. Suporte
- Não se aplica: projeto de portfólio sem canal público de atendimento (decisão vigente 12 do framework).

## 7. Back-end e dados
- **Exige:** SQLite local com Drizzle; migrations versionadas em `drizzle/`; seed fictício; regras de fila (intervalo entre envios, limite diário por plano, novas tentativas) em domínio puro testado.
- **Arrisca:** duas frentes mexendo no schema ao mesmo tempo → o schema completo nasce na F1; mudança posterior só por issue `migration`.
- **Portão:** migrate + seed no CI antes do build. **Fontes lidas:** 14 §2 (Back-end); 05 §3.

## 8. Pagamentos
- Não se aplica: planos existem só como regra de limite (Grátis, Pro), sem cobrança. A versão completa citaria o processador no README.

## 9. Privacidade e LGPD
- **Exige:** seed só com dados fictícios evidentes; nenhum dado pessoal real em demo pública; destinos (chat id, número) mascarados na interface do histórico.
- **Fontes lidas:** 14 §2 (Privacidade); brief do Maestro (D4).

## 10. Conflitos entre áreas
| Área A quer | Área B exige | Issue `decisao` |
|---|---|---|
| Marketing: demo pública com fluxo real | Privacidade/D4: sem login real e sem dado pessoal | resolvido pela D4: demo só das telas, com seed |

## 11. O que sai deste plano
- [x] Riscos abertos como issues `risco`
- [x] Decisão de stack registrada (issue `decisao` e README)
- [x] Portões no CI
- [x] Critério de sucesso de valor no `GESTAO.md` §1
