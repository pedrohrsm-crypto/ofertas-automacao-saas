---
name: Migration (SQLite / Drizzle)
about: Mudança de schema, com o checklist do framework adaptado ao SQLite local
title: "migration: <o que muda>"
labels: migration
---

**Arquivo:** `drizzle/<NNNN>_<nome>.sql` (gerado por `npm run db:generate`)

## O que muda no schema

## Checklist (05 do framework, seção 3, adaptado ao SQLite local)
- [ ] Gerada pelo `drizzle-kit` a partir de `src/db/schema.ts` (nunca editada à mão sem motivo escrito)
- [ ] Aplica do zero (`rm -f data/*.db && npm run db:migrate && npm run db:seed`) sem erro
- [ ] Aplica sobre o banco da versão anterior sem perder dado do seed
- [ ] Código tolera a ausência da coluna nova até a migration rodar
- [ ] Teste de integração cobre a tabela ou coluna nova

## Aplicação
- [ ] `npm run db:migrate` roda antes de `npm run build` no CI e no README
