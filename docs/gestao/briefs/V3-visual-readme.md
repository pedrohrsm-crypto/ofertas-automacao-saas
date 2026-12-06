# Frente: prints, GIF, README e demo do visual novo (`front/visual-readme`)

**Agente de área:** dev (documentação) · **Classe:** padrão · **demo:** sim
**Delegado por:** PM ofertas-automacao-saas em 2026-12-06 · **Estimativa:** 2 h
**Porte da sessão:** menor — D-PM9: não toca migration, pagamento nem segurança. Motivo: roda o script de capturas e atualiza o README.
**Depende de:** V2 integrada na `main`. **Decisão:** #28 (D8).

## Objetivo (uma frase)
Recapturar prints e GIF do visual novo e atualizar o README mantendo as mesmas seções da D7.

## Fronteira
- **Toca:** `docs/imagens/**`, `README.md`, `scripts/capturas.ts` (só seletor ou texto que o visual mudou; capturar também o tema claro de uma tela).
- **Não toca:** telas, estilos, domínio, serviços, banco.

## Critério de aceite (verificável)
- [ ] `rm -f data/*.db && npm run setup && npm run build && npm run capturas` gera as imagens (saída no PR).
- [ ] README com as mesmas seções da D7, os limites dos planos do seed (Grátis 20/dia, Pro 500/dia; `docs/GUIA_VISUAL.md`, A6) e o número de testes remedido, com data e SHA.
- [ ] Passo "Sem nome de modelo de IA fora do CLAUDE.md e de .claude/" do CI verde (o padrão está em `.github/workflows/ci.yml`; rode o mesmo `git grep` localmente e cole a saída vazia no PR).
- [ ] README declara as licenças das fontes (Inter, Space Grotesk e JetBrains Mono: SIL OFL 1.1) e dos ícones (`lucide-react`: ISC).
- [ ] Portões verdes, separados; template de PR; commits `tipo(visual-readme): texto (#32)`.

## Entrega
Como na V0. O deploy da demo é do PM depois do merge. Aviso `PR PRONTO: ofertas-automacao-saas#<n> · <sha>`; nunca merge. Fecha com "Não medido", "Para o framework", `=== FIM DE TRABALHO ===` e `Sessão:`.
