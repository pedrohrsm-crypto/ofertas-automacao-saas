# Frente: ofertas e texto por IA (`front/ofertas-ia`)

**Agente de área:** dev · **Classe:** padrão
**Delegado por:** PM ofertas-automacao-saas em 2026-12-03 · **Estimativa:** 3–4 h
**Modelo da sessão:** Sonnet — sem migration, pagamento nem auth; a chave do OpenRouter só é lida do `.env`.
**Depende de:** F1 (esqueleto) integrada na `main`.

## Objetivo (uma frase)
O assinante cadastra, edita e exclui ofertas e gera o texto de divulgação com IA, por um provedor plugável (OpenRouter real com chave; simulado, determinístico, sem chave).

## Fronteira
- **Toca:** `src/dominio/ofertas.ts` (validação zod, desconto %, formatação de preço em BRL), `src/adaptadores/ia/**` (`ProvedorIA` com `gerarTexto(oferta, opcoes)`; `simulado.ts`; `openrouter.ts` via `fetch` na API compatível com chat completions; `index.ts` escolhe pelo `AI_PROVIDER` do `src/config/env.ts`), `src/servicos/ofertas.ts`, `src/app/ofertas/**` (lista, nova, `[id]` com editar e "Gerar texto com IA" + campo editável do texto + salvar), testes em `tests/**` e `e2e/ofertas.spec.ts`.
- **Não toca:** `src/db/schema.ts` e `drizzle/**` (mudança de schema só por issue `migration` aprovada pelo PM), `src/app/layout.tsx`, `src/adaptadores/canais/**`, `src/servicos/fila.ts`, `src/app/{canais,agendamentos,historico}/**` (são da F3/F4).
- **Costura com:** F3 roda em paralelo (canais + fila). F4 vai acrescentar o bloco "Agendar envio" na tela `src/app/ofertas/[id]`: deixe a tela com um ponto de extensão claro (um componente de seção no fim da página).

## Regras do provedor de IA
- O prompt pede texto curto em pt-BR para canal de mensagem: título, preço de/por, desconto, cupom (se houver), link de afiliado e uma chamada; sem prometer o que a oferta não tem. Opção de tom (`direto|animado|informativo`).
- `simulado`: gera texto por template a partir dos campos, determinístico (mesma entrada → mesmo texto), sem rede.
- `openrouter`: modelo vindo de `OPENROUTER_MODEL` (com padrão gratuito/barato configurável no `.env.example`, sem nome de modelo hardcoded no código além do default do env), timeout de 20 s, erro tratado e mostrado na tela; sem a chave, cai para `simulado` com aviso na interface.
- O link de afiliado do texto gerado é sempre o da oferta (validar: se a IA omitir ou trocar o link, o serviço anexa o link correto).
- Nunca logar a chave. Testes do `openrouter` com `fetch` simulado (sem rede).

## Critério de aceite (verificável)
- [ ] Vitest: domínio de ofertas (validação, desconto, preço BRL), provedor simulado (determinístico, contém link e preço), provedor OpenRouter com `fetch` falso (sucesso, erro HTTP, timeout, link corrigido), serviço de ofertas filtrando por assinante.
- [ ] e2e: criar oferta → gerar texto (simulado) → editar o texto → salvar → aparece na lista; excluir oferta.
- [ ] Portões do CLAUDE.md verdes (lint vazio, typecheck, test com teste novo visto falhar, build, e2e)
- [ ] Template de PR preenchido; commits `tipo(ofertas-ia): texto (#issue)`

## Áreas consultadas
- UX/UI: `docs/PLANEJAMENTO.md` §1 · Segurança: §2 (zod nas actions, texto da IA escapado, chave só no env) · Back-end: §7 · Privacidade: §9 · demais: não toca.

## Entrega
PR para a `main` a partir de `front/ofertas-ia`, mesclada com a `main` do dia e com os portões rodados. Rascunho → `/code-review` no próprio diff → pronto com CI verde. O PM revisa (`pm-revisor`) e devolve ou integra. Nunca faça merge. Termine com `=== FIM DE TRABALHO ===` e a linha `Sessão:`.
