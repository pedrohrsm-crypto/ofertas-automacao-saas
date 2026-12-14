# Ofertas Automação

SaaS de portfólio para afiliados: cadastre ofertas, gere o texto de divulgação com IA e agende o envio em fila para os seus canais, com limite por plano, intervalo entre envios e histórico. **Tudo roda sem nenhuma chave**: IA e canais têm modo simulado.

![Fluxo ponta a ponta: oferta, texto com IA, agendamento em 2 canais, fila, histórico e painel](docs/imagens/fluxo.gif)

**Demonstração online (só telas, somente leitura):** https://ofertas-automacao-saas.vercel.app — dados fictícios do seed, nada é gravado e os envios são simulados. Para usar o fluxo completo, rode localmente (veja "Como rodar").

> Projeto genérico de portfólio. Nomes, contatos e lojas do seed são fictícios (`@canal_demo`, `+55 11 90000-0000`, `Loja Exemplo`). Telegram, WhatsApp, Instagram e Facebook aparecem só como nome de canal, em texto, sem logo.

## O problema

Afiliado que divulga ofertas faz o mesmo trabalho repetido: escreve o texto de cada oferta, cola o link, posta em vários canais e tenta não passar do ritmo que cada canal tolera. Este projeto automatiza o ciclo inteiro e mostra, no painel, o que já saiu e o que está na fila.

Critério de sucesso: quem clona o repositório vê o fluxo funcionando em **menos de 5 minutos**, sem conta em serviço externo.

## Funcionalidades

- **Ofertas**: cadastro, edição e exclusão, com validação (preços, link de afiliado, cupom) e desconto calculado.
- **Texto com IA**: gerado por um provedor plugável (`simulado`, determinístico e sem rede, é o padrão; `OpenRouter` real com chave). O link de afiliado é sempre mantido no texto, e o texto salvo nunca passa de 2000 caracteres.
- **Canais**: Telegram, WhatsApp, Instagram e Facebook, cada um com seu adaptador. Só o Telegram tem envio real (Bot API); os demais são simulados.
- **Agendamento e fila**: agende a oferta em vários canais de uma vez, "o quanto antes" ou em data e hora (horário de Brasília). Um worker (ou o botão "Processar fila agora") envia respeitando o **limite diário do plano** e o **intervalo mínimo entre envios**, com até 3 tentativas no total (2 novas) e espera exponencial.
- **Histórico**: filtrável e paginado, com o destino mascarado (`@can***emo`).
- **Painel**: uso do plano no dia, próximos envios e últimos envios.
- **Planos**: Grátis (20 envios por dia, 60 s entre envios) e Pro (500 envios por dia, 10 s entre envios). O assinante do seed está no Pro, por isso o painel mostra "de 500 envios".
- **Visual**: tema escuro por padrão, com par claro no alternador do cabeçalho; contraste AA dos pares de cor testado nos dois temas (`tests/contraste-visual.test.ts`). Fontes e ícones, e as licenças deles, em "Licenças de fontes e ícones".
- **Responsivo**: o e2e confere 360 px e 1280 px sem rolagem horizontal; cores por token (variáveis CSS) com par claro/escuro.

## Prints

| Painel | Oferta com texto gerado por IA |
|---|---|
| ![Painel](docs/imagens/painel-1280.png) | ![Oferta com texto gerado por IA, dados e agendamento](docs/imagens/oferta-texto-ia-1280.png) |
| **Agendamentos (pendentes)** | **Agendamentos (depois de processar a fila)** |
| ![Agendamentos pendentes](docs/imagens/agendamentos-pendentes-1280.png) | ![Agendamentos enviados](docs/imagens/agendamentos-1280.png) |
| **Histórico** | **Canais** |
| ![Histórico de envios](docs/imagens/historico-1280.png) | ![Canais](docs/imagens/canais-1280.png) |
| **Ofertas** | **Painel no tema claro** |
| ![Lista de ofertas](docs/imagens/ofertas-1280.png) | ![Painel no tema claro](docs/imagens/painel-1280-claro.png) |

No celular (390 px):

| Painel | Oferta | Agendamentos |
|---|---|---|
| ![Painel no celular](docs/imagens/painel-390.png) | ![Oferta no celular](docs/imagens/oferta-texto-ia-390.png) | ![Agendamentos no celular](docs/imagens/agendamentos-390.png) |

Os prints estão no tema escuro (o padrão), exceto o marcado como claro. No celular, o histórico é uma tabela com rolagem própria (a página não rola), por isso o print de 390 px mostra Agendamentos. Os prints e o GIF são gerados do app de verdade por `npm run capturas` (veja abaixo). Na demonstração somente leitura da hospedagem, nada processa a fila: "Próximos envios" pode mostrar horários que já passaram.

## Como rodar

Pré-requisito: **Node 22** (`.nvmrc`).

```bash
npm ci
npm run setup     # cria data/ofertas.db, aplica as migrations e insere o seed fictício
npm run dev       # http://localhost:3000
npm run worker    # em outro terminal: processa a fila continuamente
```

Sem o worker, use "Processar fila agora" em Agendamentos (uma passada). Para uma única passada pelo terminal: `npm run worker -- --uma-vez`.

Todas as variáveis são **opcionais** (`.env.example`; copie para `.env` só o que for usar):

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Caminho do arquivo SQLite (padrão `data/ofertas.db`) |
| `AI_PROVIDER` | `simulado` (padrão) ou `openrouter` |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Texto por IA real; sem chave ou sem modelo, cai para o simulado e o selo avisa |
| `CANAIS_MODO`, `TELEGRAM_BOT_TOKEN` | `real` envia de verdade só no Telegram; WhatsApp, Instagram e Facebook seguem simulados |
| `DEMO_SOMENTE_TELAS` | `1` liga a demonstração somente leitura (veja abaixo) |

**Demonstração só de telas** (a mesma usada na hospedagem gratuita): `DEMO_SOMENTE_TELAS=1 npm run build && DEMO_SOMENTE_TELAS=1 npm start`. O banco é criado e semeado em `/tmp` na primeira requisição (não precisa de `data/`), e as ações que gravam mostram o aviso "Demonstração somente leitura" em vez de gravar.

**Regerar prints e GIF** (precisa de `ffmpeg` e do Chromium do Playwright):

```bash
rm -f data/*.db && npm run setup && npm run build && npm run capturas
```

## Testes e CI

| Comando | O que cobre |
|---|---|
| `npm run lint` | ESLint (saída vazia é exigida); guarda do domínio puro e proibição de `catch` vazio |
| `npm run typecheck` | TypeScript `strict` |
| `npm test` | Vitest: unidade e integração com SQLite em memória (domínio, serviços, adaptadores, ações, seed, `.env.example`) |
| `npm run build` | Build de produção |
| `npm run e2e` | Playwright (Chromium) contra o build, em 360 px e 1280 px |

Medido em 07-Dez-2026 no head `b308f26` (a `main` com o visual novo; este PR só muda README, `scripts/capturas.ts` e imagens, e a `main` que veio depois só mexeu em docs de gestão) (Node 24.21 local; o CI usa Node 22):

- **402 testes** em 30 arquivos, todos verdes (`npm test`).
- **e2e: 54 passaram e 2 foram pulados de propósito** (o fluxo ponta a ponta roda só no projeto de 1280 px, porque a fila é única). Antes do e2e rode `npm run setup`: o seed tem envios pendentes em +1 h e +2 h.
- Build: 9 rotas, todas dinâmicas.

O CI (`.github/workflows/ci.yml`) roda a cada PR e push na `main`: assunto dos commits terminando em `(#issue)`, varredura de segredos, `npm ci`, lint, typecheck, testes, migrate + seed, build e e2e. Nada entra na `main` sem os checks verdes.

## Arquitetura

```mermaid
flowchart LR
  subgraph app["Next.js (App Router)"]
    telas["telas e server actions"] --> serv["serviços"]
  end
  serv --> dom["domínio puro<br/>limites · intervalo · tentativas"]
  serv --> db[("SQLite + Drizzle")]
  serv --> ia["IA: simulado · OpenRouter"]
  serv --> can["canais: Telegram real<br/>WhatsApp · Instagram · Facebook simulados"]
  worker["worker<br/>npm run worker"] --> serv
```

```
src/
  app/            telas, server actions e POST /api/fila/processar
  componentes/    peças de tela
  dominio/        regras puras (sem Next, banco nem fetch)
  servicos/       casos de uso: ofertas, canais, agendar, fila, painel
  adaptadores/    ia/ (simulado, OpenRouter) e canais/ (um por canal)
  db/             cliente SQLite, schema Drizzle, seed fictício
  config/env.ts   único lugar que lê process.env
drizzle/          migrations versionadas
scripts/          setup, worker e capturas
tests/ e2e/       Vitest e Playwright
```

O desenho das camadas, as pastas em detalhe e o diagrama de estados da fila estão em [`docs/arquitetura.md`](docs/arquitetura.md).

## Competências

**Principais:** Next.js · TypeScript · Automação de processos · Filas e agendamento de tarefas · Drizzle ORM

**Também usadas:** IA generativa · Integração de APIs · SQLite · Vitest · Playwright

## Decisões técnicas

- **Next.js (App Router) + TypeScript `strict`**: telas e server actions no mesmo projeto, validação com zod em toda entrada. Um back-end separado (Fastify + SPA) foi descartado: mais peças sem ganho para este escopo.
- **SQLite local + Drizzle + `better-sqlite3`**: roda com `npm ci`, sem Docker nem serviço externo; o SQL das migrations é legível e versionado; o driver síncrono permite testes de integração em memória. Postgres por Docker só valeria com concorrência real de workers, e Prisma exigiria baixar um engine na instalação.
- **Fila em tabela, com worker**: os envios são linhas em `agendamentos`; o worker (`npm run worker`) ou o botão "Processar fila agora" fazem uma passada. A passada reserva o item (`enviando`) com prazo de trava, para duas passadas não enviarem o mesmo item. A versão completa trocaria por Redis (BullMQ).
- **Regras em domínio puro**: limite diário por plano, intervalo entre envios, política de novas tentativas e máscara de destino moram só em `src/dominio/`. O ESLint reprova import de Next, banco ou `fetch` ali, e um teste roda o ESLint de verdade contra variantes do erro.
- **Provedor de IA plugável**: uma interface (`gerarTexto`), o simulado como padrão e o OpenRouter por `fetch` com timeout. Sem chave ou sem modelo o app cai para o simulado e o selo do cabeçalho diz o que está simulado, em vez de falhar no primeiro uso.
- **Adaptadores de canal com modo simulado**: todo adaptador externo tem modo simulado e o app roda sem nenhuma chave. Telegram é real com `TELEGRAM_BOT_TOKEN` + `CANAIS_MODO=real`; os outros três só simulados (veja o aviso abaixo).
- **Sem login real**: o assinante atual é sempre o do seed (`demo@exemplo.com`). É uma decisão de escopo: a demonstração pública não coleta nem guarda dado pessoal. Server actions validam o `Origin` (proteção anti-CSRF do Next).
- **Demonstração somente leitura**: na hospedagem gratuita o banco vive em `/tmp` e nada é gravado de verdade; ações que gravam avisam. O guarda é um lugar só (`src/lib/somente-leitura.ts`).
- **Tempo**: as telas mostram horário de Brasília (UTC-3 fixo); o dia do limite do plano é o dia UTC (reinicia às 21:00 em Brasília) e a tela diz isso.
- **Nenhum segredo no repositório**: variáveis novas entram no `.env.example` e um teste compara o arquivo com as variáveis lidas no código; o CI varre padrões de chave.

## Aviso: WhatsApp por API não oficial

Neste projeto o WhatsApp é **somente simulado**. Enviar mensagens automáticas por bibliotecas e APIs não oficiais **viola os termos de uso do WhatsApp e pode levar ao banimento do número**. Por isso não há envio real por esse caminho. Uma versão para produção usaria a **API oficial (WhatsApp Business Platform)**, com número verificado, modelos de mensagem aprovados e consentimento de quem recebe. O mesmo cuidado vale para Instagram e Facebook, que exigiriam a Graph API oficial.

## O que ficaria para a versão completa

- **Login e multi-inquilino**: hoje há um único assinante de demonstração; a versão completa teria cadastro, autenticação e isolamento por conta.
- **Cobrança dos planos**: os planos (Grátis e Pro) existem só como regra de limite, sem pagamento.
- **API oficial do WhatsApp e Graph API** (Instagram e Facebook), no lugar dos adaptadores simulados.
- **Fila com Redis/BullMQ** e mais de um worker, no lugar da fila em tabela.
- **Postgres** no lugar do SQLite (o schema Drizzle troca de dialeto).
- **Observabilidade**: logs estruturados, métricas e alertas de falha de envio.
- **Encurtador de links e métricas de clique** por oferta e por canal.
- **Testes de carga** da fila e dos limites.
- **Autenticação em `/api/fila/processar`**: hoje a rota só confere a origem do pedido (anti-CSRF), o que não é autenticação.
- **Limite do painel contando envios "enviando"**: a fila já os conta como usados; o painel ainda não, e pode mostrar uma sobra que a fila não tem durante uma passada.
- **Instantâneo do texto no agendamento**: hoje o envio usa o texto salvo na hora em que a fila processa, não o da hora de agendar.
- **Dia do limite no fuso do assinante** (hoje é UTC).

## Licenças de fontes e ícones

- **Fontes**: Inter, Space Grotesk e JetBrains Mono, todas sob a [SIL Open Font License 1.1](https://openfontlicense.org). Baixadas no build e servidas pelo próprio site (nenhum pedido a domínio de fontes em tempo de execução).
- **Ícones**: [`lucide-react`](https://lucide.dev), licença ISC; alguns ícones derivados do Feather são MIT (veja o `LICENSE` do pacote).

## Licença

[MIT](LICENSE).
