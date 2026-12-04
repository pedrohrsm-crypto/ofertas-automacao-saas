import { sql } from 'drizzle-orm'
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/**
 * Schema completo do MVP (contrato da frente F1; mudança só por issue `migration`).
 * Valores em centavos (inteiro). Datas em texto ISO 8601 UTC (`2026-12-03T20:00:00.000Z`),
 * que ordenam e comparam corretamente como texto.
 *
 * Histórico é preservado: agendamentos e envios usam `restrict`, então não dá para apagar uma oferta,
 * um canal ou um agendamento que já tem histórico. Para tirar de uso, desative (`canais.ativo`)
 * ou cancele (`agendamentos.status = 'cancelado'`).
 */

export const NOMES_PLANO = ['Grátis', 'Pro'] as const
export const TIPOS_CANAL = ['telegram', 'whatsapp', 'instagram', 'facebook'] as const
export const STATUS_AGENDAMENTO = ['pendente', 'enviando', 'enviado', 'falhou', 'cancelado'] as const
export const STATUS_ENVIO = ['sucesso', 'erro', 'limite'] as const
export const MODOS_ENVIO = ['real', 'simulado'] as const

const lista = (valores: readonly string[]) => sql.raw(valores.map((v) => `'${v}'`).join(', '))

export const planos = sqliteTable(
  'planos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    nome: text('nome', { enum: NOMES_PLANO }).notNull(),
    limiteDiarioEnvios: integer('limite_diario_envios').notNull(),
    intervaloMinimoSegundos: integer('intervalo_minimo_segundos').notNull(),
  },
  (t) => [
    uniqueIndex('planos_nome_unico').on(t.nome),
    check('planos_nome_valido', sql`${t.nome} in (${lista(NOMES_PLANO)})`),
    check('planos_limite_positivo', sql`${t.limiteDiarioEnvios} > 0`),
    check('planos_intervalo_nao_negativo', sql`${t.intervaloMinimoSegundos} >= 0`),
  ],
)

export const assinantes = sqliteTable(
  'assinantes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    nome: text('nome').notNull(),
    email: text('email').notNull(),
    planoId: integer('plano_id')
      .notNull()
      .references(() => planos.id, { onDelete: 'restrict' }),
  },
  (t) => [uniqueIndex('assinantes_email_unico').on(t.email)],
)

export const ofertas = sqliteTable(
  'ofertas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assinanteId: integer('assinante_id')
      .notNull()
      .references(() => assinantes.id, { onDelete: 'cascade' }),
    titulo: text('titulo').notNull(),
    descricao: text('descricao').notNull(),
    loja: text('loja').notNull(),
    precoOriginalCentavos: integer('preco_original_centavos').notNull(),
    precoOfertaCentavos: integer('preco_oferta_centavos').notNull(),
    linkAfiliado: text('link_afiliado').notNull(),
    cupom: text('cupom'),
    imagemUrl: text('imagem_url'),
    textoGerado: text('texto_gerado'),
    textoProvedor: text('texto_provedor'),
    criadaEm: text('criada_em').notNull(),
    atualizadaEm: text('atualizada_em').notNull(),
  },
  (t) => [
    index('ofertas_assinante').on(t.assinanteId),
    check('ofertas_precos_nao_negativos', sql`${t.precoOriginalCentavos} >= 0 and ${t.precoOfertaCentavos} >= 0`),
  ],
)

export const canais = sqliteTable(
  'canais',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assinanteId: integer('assinante_id')
      .notNull()
      .references(() => assinantes.id, { onDelete: 'cascade' }),
    tipo: text('tipo', { enum: TIPOS_CANAL }).notNull(),
    nome: text('nome').notNull(),
    destino: text('destino').notNull(),
    ativo: integer('ativo', { mode: 'boolean' }).notNull().default(true),
  },
  (t) => [
    index('canais_assinante').on(t.assinanteId),
    check('canais_tipo_valido', sql`${t.tipo} in (${lista(TIPOS_CANAL)})`),
  ],
)

export const agendamentos = sqliteTable(
  'agendamentos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ofertaId: integer('oferta_id')
      .notNull()
      .references(() => ofertas.id, { onDelete: 'restrict' }),
    canalId: integer('canal_id')
      .notNull()
      .references(() => canais.id, { onDelete: 'restrict' }),
    agendadoPara: text('agendado_para').notNull(),
    status: text('status', { enum: STATUS_AGENDAMENTO }).notNull().default('pendente'),
    tentativas: integer('tentativas').notNull().default(0),
    proximaTentativaEm: text('proxima_tentativa_em'),
    enviadoEm: text('enviado_em'),
    erro: text('erro'),
    idExterno: text('id_externo'),
    criadoEm: text('criado_em').notNull(),
  },
  (t) => [
    index('agendamentos_fila').on(t.status, t.agendadoPara),
    index('agendamentos_oferta').on(t.ofertaId),
    index('agendamentos_canal').on(t.canalId),
    check('agendamentos_status_valido', sql`${t.status} in (${lista(STATUS_AGENDAMENTO)})`),
    check('agendamentos_tentativas_nao_negativas', sql`${t.tentativas} >= 0`),
  ],
)

export const envios = sqliteTable(
  'envios',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    agendamentoId: integer('agendamento_id')
      .notNull()
      .references(() => agendamentos.id, { onDelete: 'restrict' }),
    status: text('status', { enum: STATUS_ENVIO }).notNull(),
    modo: text('modo', { enum: MODOS_ENVIO }).notNull(),
    detalhe: text('detalhe').notNull(),
    criadoEm: text('criado_em').notNull(),
  },
  (t) => [
    index('envios_agendamento').on(t.agendamentoId),
    index('envios_criado_em').on(t.criadoEm),
    check('envios_status_valido', sql`${t.status} in (${lista(STATUS_ENVIO)})`),
    check('envios_modo_valido', sql`${t.modo} in (${lista(MODOS_ENVIO)})`),
  ],
)

export type Plano = typeof planos.$inferSelect
export type Assinante = typeof assinantes.$inferSelect
export type Oferta = typeof ofertas.$inferSelect
export type Canal = typeof canais.$inferSelect
export type Agendamento = typeof agendamentos.$inferSelect
export type Envio = typeof envios.$inferSelect
