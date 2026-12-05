# Arquitetura

Visão de pastas, de camadas e do caminho de um envio. O README resume; aqui está o detalhe.

## Camadas e dependências

```mermaid
flowchart TB
  subgraph Interface["Interface (Next.js, App Router)"]
    telas["src/app/**<br/>páginas, server actions e<br/>POST /api/fila/processar"]
    comp["src/componentes/**"]
  end
  subgraph Aplicacao["Serviços"]
    serv["src/servicos/**<br/>ofertas · canais · agendar · fila · painel"]
  end
  subgraph Nucleo["Domínio puro (sem Next, sem banco, sem fetch)"]
    dom["src/dominio/**<br/>validação · limites do plano · intervalo ·<br/>novas tentativas · máscara de destino"]
  end
  subgraph Bordas["Adaptadores (plugáveis, com modo simulado)"]
    ia["src/adaptadores/ia<br/>simulado · OpenRouter"]
    can["src/adaptadores/canais<br/>Telegram · WhatsApp · Instagram · Facebook"]
  end
  db[("SQLite<br/>src/db · Drizzle<br/>migrations em drizzle/")]
  worker["scripts/worker.ts<br/>npm run worker"]

  telas --> serv
  comp --> dom
  worker --> serv
  serv --> dom
  serv --> db
  serv --> ia
  serv --> can
```

Regras de dependência (conferidas pelo ESLint e por testes):

- `src/dominio/` não importa Next, banco, adaptadores nem `fetch`. Limite diário por plano, intervalo entre envios e política de novas tentativas moram **só** ali.
- Só `src/config/env.ts` lê `process.env`; toda variável está no `.env.example` (há teste comparando).
- Toda consulta e escrita dos serviços filtra pelo assinante; toda escrita confere as linhas afetadas.

## Pastas

| Pasta | O que tem |
|---|---|
| `src/app/` | Telas (`/`, `/ofertas`, `/canais`, `/agendamentos`, `/historico`), server actions e a rota `POST /api/fila/processar` |
| `src/componentes/` | Peças de tela (cabeçalho, navegação, cartões, selo de demonstração) |
| `src/dominio/` | Regras de negócio puras e testadas |
| `src/servicos/` | Casos de uso que ligam domínio, banco e adaptadores |
| `src/adaptadores/ia/` | Provedor de IA plugável: `simulado` (padrão) e `OpenRouter` |
| `src/adaptadores/canais/` | Um adaptador por canal; só o Telegram tem envio real |
| `src/db/` | Cliente SQLite, schema Drizzle, seed fictício, modo de demonstração |
| `drizzle/` | Migrations versionadas |
| `scripts/` | `setup.ts` (migrations + seed), `worker.ts` (fila), `capturas.ts` (prints e GIF do README) |
| `tests/` · `e2e/` | Vitest (unidade e integração com SQLite em memória) e Playwright (Chromium) |
| `docs/` | Planejamento, gestão, este documento e `imagens/` |

## Fluxo da fila de envios

A fila é uma tabela (`agendamentos`); o histórico é outra (`envios`). Quem processa é o worker (`npm run worker`) ou o botão "Processar fila agora".

```mermaid
stateDiagram-v2
  [*] --> pendente: agendar (um por canal)
  pendente --> cancelado: cancelar
  pendente --> enviando: vence a hora e a passada reserva o item
  enviando --> enviado: adaptador confirma
  enviando --> pendente: falha com nova tentativa<br/>(espera exponencial, 3 tentativas no total)
  enviando --> falhou: falha definitiva
  pendente --> pendente: adiado pelo intervalo mínimo<br/>ou pelo limite diário do plano
  enviado --> [*]
  falhou --> [*]
  cancelado --> [*]
```

Em cada passada, para cada item vencido: o domínio decide se envia, adia (intervalo do plano ou limite do dia) ou desiste; o serviço reserva o item (`enviando`), chama o adaptador do canal e grava o resultado no histórico com o destino mascarado.

## Demonstração só de telas

Com `DEMO_SOMENTE_TELAS=1` o banco é criado, migrado e semeado em `/tmp` na primeira requisição (função serverless não grava no projeto), sem nenhuma chave. Toda ação que gravaria (criar, editar, gerar texto, agendar, processar a fila, canais) mostra o aviso "Demonstração somente leitura" em vez de gravar, e o selo do cabeçalho diz o mesmo. O guarda mora em `src/lib/somente-leitura.ts`.
