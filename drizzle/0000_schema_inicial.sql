CREATE TABLE `agendamentos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`oferta_id` integer NOT NULL,
	`canal_id` integer NOT NULL,
	`agendado_para` text NOT NULL,
	`status` text DEFAULT 'pendente' NOT NULL,
	`tentativas` integer DEFAULT 0 NOT NULL,
	`proxima_tentativa_em` text,
	`enviado_em` text,
	`erro` text,
	`id_externo` text,
	`criado_em` text NOT NULL,
	FOREIGN KEY (`oferta_id`) REFERENCES `ofertas`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`canal_id`) REFERENCES `canais`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "agendamentos_status_valido" CHECK("agendamentos"."status" in ('pendente', 'enviando', 'enviado', 'falhou', 'cancelado')),
	CONSTRAINT "agendamentos_tentativas_nao_negativas" CHECK("agendamentos"."tentativas" >= 0)
);
--> statement-breakpoint
CREATE INDEX `agendamentos_fila` ON `agendamentos` (`status`,`agendado_para`);--> statement-breakpoint
CREATE INDEX `agendamentos_oferta` ON `agendamentos` (`oferta_id`);--> statement-breakpoint
CREATE INDEX `agendamentos_canal` ON `agendamentos` (`canal_id`);--> statement-breakpoint
CREATE TABLE `assinantes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nome` text NOT NULL,
	`email` text NOT NULL,
	`plano_id` integer NOT NULL,
	FOREIGN KEY (`plano_id`) REFERENCES `planos`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assinantes_email_unico` ON `assinantes` (`email`);--> statement-breakpoint
CREATE TABLE `canais` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`assinante_id` integer NOT NULL,
	`tipo` text NOT NULL,
	`nome` text NOT NULL,
	`destino` text NOT NULL,
	`ativo` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`assinante_id`) REFERENCES `assinantes`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "canais_tipo_valido" CHECK("canais"."tipo" in ('telegram', 'whatsapp', 'instagram', 'facebook'))
);
--> statement-breakpoint
CREATE INDEX `canais_assinante` ON `canais` (`assinante_id`);--> statement-breakpoint
CREATE TABLE `envios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`agendamento_id` integer NOT NULL,
	`status` text NOT NULL,
	`modo` text NOT NULL,
	`detalhe` text NOT NULL,
	`criado_em` text NOT NULL,
	FOREIGN KEY (`agendamento_id`) REFERENCES `agendamentos`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "envios_status_valido" CHECK("envios"."status" in ('sucesso', 'erro', 'limite')),
	CONSTRAINT "envios_modo_valido" CHECK("envios"."modo" in ('real', 'simulado'))
);
--> statement-breakpoint
CREATE INDEX `envios_agendamento` ON `envios` (`agendamento_id`);--> statement-breakpoint
CREATE INDEX `envios_criado_em` ON `envios` (`criado_em`);--> statement-breakpoint
CREATE TABLE `ofertas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`assinante_id` integer NOT NULL,
	`titulo` text NOT NULL,
	`descricao` text NOT NULL,
	`loja` text NOT NULL,
	`preco_original_centavos` integer NOT NULL,
	`preco_oferta_centavos` integer NOT NULL,
	`link_afiliado` text NOT NULL,
	`cupom` text,
	`imagem_url` text,
	`texto_gerado` text,
	`texto_provedor` text,
	`criada_em` text NOT NULL,
	`atualizada_em` text NOT NULL,
	FOREIGN KEY (`assinante_id`) REFERENCES `assinantes`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "ofertas_precos_nao_negativos" CHECK("ofertas"."preco_original_centavos" >= 0 and "ofertas"."preco_oferta_centavos" >= 0)
);
--> statement-breakpoint
CREATE INDEX `ofertas_assinante` ON `ofertas` (`assinante_id`);--> statement-breakpoint
CREATE TABLE `planos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nome` text NOT NULL,
	`limite_diario_envios` integer NOT NULL,
	`intervalo_minimo_segundos` integer NOT NULL,
	CONSTRAINT "planos_nome_valido" CHECK("planos"."nome" in ('Grátis', 'Pro')),
	CONSTRAINT "planos_limite_positivo" CHECK("planos"."limite_diario_envios" > 0),
	CONSTRAINT "planos_intervalo_nao_negativo" CHECK("planos"."intervalo_minimo_segundos" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `planos_nome_unico` ON `planos` (`nome`);