# Frente: canais e fila de envios (`front/canais-fila`)

**Agente de área:** dev · **Classe:** padrão
**Delegado por:** PM ofertas-automacao-saas em 2026-12-03 · **Estimativa:** 4 h
**Porte da sessão:** maior — lida com token de bot (segredo) e com a regra de limite/intervalo, o coração do produto.
**Depende de:** F1 (esqueleto) integrada na `main`.

## Objetivo (uma frase)
Cadastrar canais do assinante e disparar os agendamentos por uma fila que respeita o intervalo mínimo entre envios e o limite diário do plano, por adaptadores de canal com modo simulado (Telegram com modo real opcional).

## Fronteira
- **Toca:** `src/dominio/fila.ts` (regras puras: pode enviar agora?, próximo horário permitido pelo intervalo do plano, contagem do dia em UTC contra o limite, nova tentativa com espera exponencial e máximo de 3 tentativas, status final), `src/adaptadores/canais/**` (`AdaptadorCanal.enviar({destino, texto, imagemUrl?}) → {ok, idExterno?, erro?, modo}`; `telegram.ts` real pela Bot API `sendMessage` com `TELEGRAM_BOT_TOKEN` e simulado sem token; `whatsapp.ts`, `instagram.ts`, `facebook.ts` simulados; `index.ts` escolhe pelo tipo do canal e pelo `CANAIS_MODO`), `src/servicos/fila.ts` (`agendarEnvio`, `cancelarAgendamento`, `processarFila(agora)` que pega os vencidos em ordem, aplica o domínio, chama o adaptador, grava `envios` e atualiza `agendamentos`, com trava para não processar o mesmo item duas vezes), `src/servicos/canais.ts`, `src/app/canais/**` (listar, criar, ativar/desativar, excluir canal), `src/app/api/fila/processar/route.ts` (POST que processa a fila uma vez; só aceita do próprio app), `scripts/worker.ts` + script npm `worker` (laço que chama `processarFila` a cada N segundos), testes.
- **Não toca:** `src/db/schema.ts` e `drizzle/**` (issue `migration` se precisar), `src/app/layout.tsx`, `src/adaptadores/ia/**`, `src/app/ofertas/**`, `src/app/{agendamentos,historico}/**` e o painel `/` (são da F4).
- **Costura com:** F2 em paralelo (ofertas + IA). F4 usa `agendarEnvio`, `cancelarAgendamento` e `processarFila` nas telas: exporte-os com tipos claros.

## Regras
- O texto enviado é o `texto_gerado` da oferta; sem texto gerado, o agendamento falha com erro claro ("gere o texto antes de agendar").
- Limite diário: contado por assinante no dia UTC, só envios com status `sucesso`; ao atingir o limite, o agendamento fica `pendente` com `proxima_tentativa_em` no início do próximo dia e grava um `envio` com status `limite`.
- Intervalo: entre dois envios do mesmo assinante, pelo menos `intervalo_minimo_segundos` do plano; o processamento empurra os itens seguintes em vez de dispará-los juntos.
- O modo simulado grava `modo = simulado` e devolve `idExterno` fictício; o adaptador simulado pode falhar de forma determinística quando o destino contém `falha` (para demonstrar nova tentativa).
- WhatsApp: deixe um comentário no adaptador e um texto na tela de canais avisando que integração por API não oficial arrisca banimento do número e viola os termos do serviço; a versão completa usaria a API oficial (Cloud API). Instagram e Facebook: simulados, com a mesma nota sobre a Graph API oficial.
- Destino mascarado na interface (ex.: `+55 11 9****-0000`, `@can***emo`).
- Nunca logar token. Teste do Telegram real com `fetch` falso (sem rede).

## Critério de aceite (verificável)
- [ ] Vitest: domínio da fila (intervalo, limite diário, virada do dia UTC, nova tentativa/espera, máximo de tentativas), adaptadores (simulado; Telegram com `fetch` falso: sucesso, 401, 429), `processarFila` com SQLite em memória (ordem, intervalo, limite, sem duplicar), processamento de 20 envios simulados em < 2 s.
- [ ] e2e: cadastrar canal → aparece mascarado na lista → desativar.
- [ ] `npm run worker` roda e processa a fila do seed (prova no PR com a saída).
- [ ] Portões do CLAUDE.md verdes; template de PR preenchido; commits `tipo(canais-fila): texto (#issue)`

## Áreas consultadas
- Segurança: `docs/PLANEJAMENTO.md` §2 (token só no env, nunca em log) · Desempenho: §4 (fila fora da requisição) · Back-end: §7 (regras em domínio puro) · Privacidade: §9 (destino mascarado) · UX/UI: §1 · demais: não toca.

## Entrega
PR para a `main` a partir de `front/canais-fila`, mesclada com a `main` do dia e com os portões rodados. Rascunho → `/code-review` → pronto com CI verde. O PM revisa (`pm-revisor`) e devolve ou integra. Nunca faça merge. Termine com `=== FIM DE TRABALHO ===` e a linha `Sessão:`.
