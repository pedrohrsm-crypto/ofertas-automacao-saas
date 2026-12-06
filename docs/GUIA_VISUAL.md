# Guia visual — ofertas-automacao-saas

> Recebido do Estúdio dos MVPs em 06-Dez-2026, 21:33 UTC, por pedido do Maestro e com autorização do Pedro (#28).
> A **parte 1** é a transcrição do guia, sem reescrever. A **parte 2** lista onde o PM adapta o guia às regras do
> projeto (`CLAUDE.md` e a ordem do Maestro), com o motivo. Em conflito, vale a parte 2.

## Parte 1 — guia do Estúdio (transcrito)

Origem: direção criativa do carrossel de LinkedIn (05-12-2026), adaptada para a interface web, com par de tema
claro. Contrastes calculados pela fórmula WCAG 2.x; todo par de texto listado passa de 4,5:1.

### Conceito
"Etiqueta de oferta numa fila". A pílula com furo (etiqueta de oferta) vira chip, título e trilho da fila de
envios. Base vinho escuro, coral como cor de marca, números de fila e horários em monoespaçada. Aqui o tema
PADRÃO é o escuro (como o carrossel); o claro é o par.

### Paleta (papel de cada cor)
Tema escuro (padrão)
- fundo: vinho #2B0F17; superfície: #3A1822
- texto principal: #FFF0E8 (15,95:1 / 14,16:1)
- texto de apoio: #E7C3BE (10,94:1 / 9,71:1)
- marca / ação primária: coral #FF7A66 (6,95:1 / 6,17:1). Botão coral com texto vinho #2B0F17 (6,95:1)
- sucesso / enviado: #6FDCA8 (10,54:1)
- atenção / pendente / limite: #FFC56B (11,37:1)
- erro / falhou: coral #FF7A66 SEMPRE com ícone ✕ e a palavra "Falhou" (o coral é a marca)
- chips cheios (coral, verde, amarelo) com texto vinho #2B0F17 (≥ 6,95:1)
- bordas: #5A2A35; contorno de input #A8707C (3,95:1 na superfície)

Tema claro (par)
- fundo: #FFF0E8; superfície: #FFFFFF
- texto: vinho #2B0F17 (15,95:1); apoio: #6E3A40 (8,06:1)
- marca sobre claro: #B4232F (5,86:1). Botão #B4232F com texto branco (6,52:1)
- sucesso: #11663F (6,30:1); atenção como texto: #8A5A00 (5,33:1)
- bordas: #EBCFC6; contorno de input #9C6B70 (4,42:1 contra o branco)

### Fontes
- Títulos: Space Grotesk 700
- Corpo e interface: Inter 400, 500 e 600
- Números, horários, contadores da fila, limites, rótulos de status: JetBrains Mono 500

### Escala tipográfica (base 16 px; rem)
- display (uso do plano no dia, no painel): 3rem / 1,05 JetBrains Mono 500
- h1: 2,25rem / 1,1 Space Grotesk 700; h2: 1,75rem / 1,2; h3: 1,25rem / 1,3
- corpo: 1rem / 1,55 Inter 400; forte 600
- pequeno: 0,875rem / 1,45 (mínimo)
- mono de fila/status: 0,875rem JetBrains Mono 500, caixa-alta para status

### Espaçamento e grade
- Base 8 px; escala 4, 8, 16, 24, 32, 48, 88, 120
- Página: margem 16 px em 360, 24 no tablet, 88 no desktop; conteúdo até 1200 px
- 6 colunas no desktop (calha 24); a tela de ofertas usa 2 colunas (formulário | prévia do texto) e 1 coluna em 360 px

### Raios e sombras
- Raio 24 px em cartões e na moldura de prévia; 12 px em inputs/botões; chips e etiquetas em pílula
- Etiqueta (componente-assinatura): pílula com furo circular de 8 px à esquerda
- Sombra: no escuro, nenhuma (separar por superfície #3A1822 e borda #5A2A35). No claro, 0 6px 20px rgba(43,15,23,.08)

### Componentes
- Cabeçalho: vinho, logotipo tipográfico em Space Grotesk 700 com uma pequena etiqueta coral; à direita, medidor
  do plano em mono ("hoje: 3 de N") e conta. No claro: #FFF0E8 com borda #EBCFC6
- Navegação: barra lateral no desktop (ícone + rótulo Inter 500, ativo com etiqueta coral à esquerda e fundo
  #4A1F2B; claro #FFE1D6); no celular, menu inferior com alvo de 44 px. São 9 rotas: manter tudo a 1 clique
- Trilho da fila (componente-assinatura): linha do tempo horizontal (vertical em 360 px) com cada envio como
  etiqueta: Pendente (amarelo), Enviado (verde), Falhou (coral + ✕), horário em mono e "tentativa 2 de 3" quando
  houver nova tentativa. O intervalo mínimo entre envios aparece como espaço/legenda entre etiquetas
- Prévia do texto da oferta: cartão que imita uma mensagem genérica (sem logo de mensageiro), contador
  "n / 2000" em mono, link de afiliado destacado e selo "modo simulado" quando o provedor for o simulado
- Canais: ícone genérico (megafone, balão, envelope) + rótulo; o canal real opcional com selo "real", os demais
  com selo "simulado". Nunca logos de redes
- Botões: primário coral/texto vinho; secundário contorno #FFF0E8 1,5 px (claro: contorno #B4232F); altura
  44 px, Inter 600. Foco: anel 2 px #FFC56B com afastamento 2 px
- Tabelas (histórico): cabeçalho Inter 600 0,875rem apoio, linhas de 48 px, destino mascarado em mono
  ("canal •••4f2"), status em chip
- Formulários: rótulo acima, input na superfície com borda #A8707C (claro #9C6B70), foco coral 2 px; preço e
  desconto calculado mostrados ao vivo em mono
- Estados vazio/carregando/erro: etiqueta vazia ilustrada, frase curta, uma ação

### Ilustração e ícones
- Ícones de linha 1,75 px (Lucide), 20 px; etiquetas, filas e relógios como motivos
- Ilustração plana: etiquetas penduradas num trilho, em coral/amarelo/verde sobre vinho. Sem fotos de produtos
  de marca, sem logos de lojas ou redes

### Evitar
- Coral como único sinal de erro (é a cor da marca: sempre ícone + palavra)
- Logos de mensageiros, redes sociais ou lojas; nomes reais de canais nas telas de exemplo
- Preços e descontos de exemplo apresentados como dado real
- O número "500" do painel atual (não está no README) e qualquer outro número fora do README
- Mencionar fornecedor de IA: o texto vem de um "provedor plugável", com modo simulado por padrão

## Parte 2 — adaptações do PM (06-Dez-2026, base `main` `1a547f3`)

| # | Ponto do guia | Como fica no projeto | Motivo |
|---|---|---|---|
| A1 | Tema padrão escuro | Tokens do escuro em `:root`; o claro em `[data-theme="claro"]`. Alternador claro/escuro no cabeçalho (botão com `aria-pressed`), escolha guardada no navegador e aplicada antes da pintura; sem escolha salva e sem JS, vale o escuro | O guia quer o escuro como padrão; `prefers-color-scheme` deixaria a maioria das visitas no claro |
| A2 | Fontes do Google Fonts | `next/font/google` (baixa no build e serve do próprio site); se o build não alcançar o Google Fonts, `next/font/local` com os arquivos OFL em `src/app/fontes/` | Ordem do Maestro: sem CDN em tempo de execução |
| A3 | Ícones Lucide | `lucide-react` (licença ISC) como dependência, com o lockfile no mesmo commit; ícones decorativos com `aria-hidden` | Ícone genérico, sem marca |
| A4 | "São 9 rotas" | O app tem 5 itens de menu (Painel, Ofertas, Canais, Agendamentos, Histórico) e 8 telas; os 5 ficam a 1 clique, no menu lateral (desktop) e inferior (celular) | Mesmos fluxos e rotas (ordem do Maestro) |
| A5 | "Conta" no cabeçalho | Sem menu de conta; no máximo o nome fictício do assinante do seed, em texto | Sem login real (D4) |
| A6 | Número "500" | Continua: é o limite diário do plano Pro no seed (`src/db/seed.ts`). A V3 põe os limites dos planos (Grátis 20/dia, Pro 500/dia) no README, e o número passa a ter fonte | "Mesmos dados" (ordem do Maestro) |
| A7 | Nomes reais de canais | Telegram, WhatsApp, Instagram e Facebook seguem **só em texto**, como tipo do canal; nenhum logo | `CLAUDE.md` permite o nome em texto e proíbe logo |
| A8 | Fornecedor de IA | Nenhum texto visível nomeia fornecedor; a interface diz "provedor plugável" e "simulado". O valor interno `openrouter` e o README técnico ficam como estão | Guia; o README é documentação técnica do projeto |
| A9 | Trilho da fila: intervalo e "tentativa n de 3" | Lidos dos dados e das constantes que já existem (`src/dominio/fila.ts`, plano do assinante); a tela não recalcula regra | Uma regra mora num lugar só (`CLAUDE.md`) |
| A10 | Contrastes | A V0 cria um teste que calcula o contraste dos pares de token nos dois temas (texto ≥ 4,5:1; borda de controle e foco ≥ 3:1) | Número citado vem de comando rodado (`CLAUDE.md`) |
| A11 | Foco e chips cheios no tema claro (o guia só define no escuro) | Anel de foco no claro: #B4232F (5,86:1 sobre #FFF0E8; 6,52:1 sobre #FFFFFF). Chips cheios no claro: fundo #B4232F, #11663F ou #8A5A00 com texto #FFFFFF (6,52; 7,01; 5,93:1). No claro, #FFC56B dá 1,40:1 e #6FDCA8 dá 1,68:1, então não servem como texto nem como foco | Contraste AA nos dois temas (ordem do Maestro); números da fórmula WCAG 2.x, calculados pelo PM em 06-Dez-2026 |
| A12 | Medidas em px no guia (24, 12, 44, 48, 1,5, 2, 8, 20…) | Todas viram rem na base de 16 px (ex.: 24 px = 1,5rem; 1,5 px = 0,09375rem), inclusive bordas e anel de foco | `CLAUDE.md`: tamanhos em rem |
| A13 | Menu inferior em 360 px (V0, PR #34) | Rótulo visível "Agenda" com nome acessível "Agendamentos"; rótulos do menu inferior em 0,75rem (texto sobre a superfície 14,16:1 no escuro e 17,75:1 no claro; sobre o item ativo 12,41:1 e 14,36:1, calculados pelo `pm-revisor` em 06-Dez-2026, SHA `b062fcc`). Desvio aceito: V1 e V2 não mudam | Cinco itens por 360 px de tela (72 px cada, geometria, não medida em CSS); WCAG 2.5.3 atendido: o nome acessível começa com o rótulo visível. Nuance: comando de voz por palavra inteira ("clicar Agenda") pode não casar com "Agendamentos" |
