import { eq, sql } from 'drizzle-orm'
import type { Banco } from './cliente'
import { conferirLinhas } from './conferir'
import { formatarPrecoBRL } from '@/dominio/ofertas'
import { EMAIL_ASSINANTE_DEMO, NOME_ASSINANTE_DEMO } from './demo'
import { agendamentos, assinantes, canais, envios, ofertas, planos } from './schema'

const PLANOS = [
  { nome: 'Grátis', limiteDiarioEnvios: 20, intervaloMinimoSegundos: 60 },
  { nome: 'Pro', limiteDiarioEnvios: 500, intervaloMinimoSegundos: 10 },
] as const

const OFERTAS = [
  { titulo: 'Fone de ouvido sem fio', descricao: 'Bluetooth, estojo de carga e cancelamento de ruído.', loja: 'Loja Exemplo', precoOriginalCentavos: 29990, precoOfertaCentavos: 19990, cupom: 'DEMO10' },
  { titulo: 'Fritadeira elétrica 4 L', descricao: 'Sem óleo, cesto antiaderente e timer de 60 minutos.', loja: 'Loja Exemplo', precoOriginalCentavos: 49990, precoOfertaCentavos: 34990, cupom: null },
  { titulo: 'Cadeira de escritório ergonômica', descricao: 'Apoio lombar ajustável e braços reguláveis.', loja: 'Casa Demo', precoOriginalCentavos: 89990, precoOfertaCentavos: 69990, cupom: null },
  { titulo: 'Jogo de panelas antiaderentes', descricao: 'Cinco peças, cabos que não esquentam.', loja: 'Casa Demo', precoOriginalCentavos: 39990, precoOfertaCentavos: 24990, cupom: 'PANELA5' },
  { titulo: 'Relógio esportivo', descricao: 'Monitor de frequência cardíaca e GPS.', loja: 'Esporte Fictício', precoOriginalCentavos: 59990, precoOfertaCentavos: 44990, cupom: null },
  { titulo: 'Mochila para notebook 15,6"', descricao: 'Impermeável, com porta USB e compartimento acolchoado.', loja: 'Esporte Fictício', precoOriginalCentavos: 19990, precoOfertaCentavos: 12990, cupom: null },
] as const

const CANAIS = [
  { tipo: 'telegram', nome: 'Canal de ofertas (demo)', destino: '@canal_demo' },
  { tipo: 'whatsapp', nome: 'Grupo de ofertas (demo)', destino: '+55 11 90000-0000' },
  { tipo: 'instagram', nome: 'Perfil de ofertas (demo)', destino: '@perfil_demo' },
  { tipo: 'facebook', nome: 'Página de ofertas (demo)', destino: 'pagina_demo' },
] as const

export interface ResumoSeed {
  semeouDadosDemo: boolean
  planos: number
  assinantes: number
  ofertas: number
  canais: number
  agendamentos: number
  envios: number
}

const HORA = 60 * 60 * 1000
const MINUTO = 60 * 1000

/**
 * Seed idempotente: planos e assinante entram por upsert; ofertas, canais, agendamentos e envios
 * só entram se o assinante demo ainda não tiver ofertas nem canais (rodar de novo não duplica).
 */
export function semear(banco: Banco, agora: Date = new Date()): ResumoSeed {
  const em = (deslocamentoMs: number) => new Date(agora.getTime() + deslocamentoMs).toISOString()

  const semeouDadosDemo = banco.transaction((tx) => {
    for (const plano of PLANOS) {
      const r = tx
        .insert(planos)
        .values(plano)
        .onConflictDoUpdate({
          target: planos.nome,
          set: { limiteDiarioEnvios: plano.limiteDiarioEnvios, intervaloMinimoSegundos: plano.intervaloMinimoSegundos },
        })
        .run()
      conferirLinhas(r.changes, 1, `seed: plano ${plano.nome}`)
    }

    const pro = tx.select({ id: planos.id }).from(planos).where(eq(planos.nome, 'Pro')).get()
    if (!pro) throw new Error('seed: plano Pro não encontrado depois do upsert.')

    const rAssinante = tx
      .insert(assinantes)
      .values({ nome: NOME_ASSINANTE_DEMO, email: EMAIL_ASSINANTE_DEMO, planoId: pro.id })
      .onConflictDoUpdate({ target: assinantes.email, set: { nome: NOME_ASSINANTE_DEMO, planoId: pro.id } })
      .run()
    conferirLinhas(rAssinante.changes, 1, 'seed: assinante demo')

    const assinante = tx.select({ id: assinantes.id }).from(assinantes).where(eq(assinantes.email, EMAIL_ASSINANTE_DEMO)).get()
    if (!assinante) throw new Error('seed: assinante demo não encontrado depois do upsert.')

    const [jaTem] = tx
      .select({
        ofertas: sql<number>`(select count(*) from ${ofertas} where ${ofertas.assinanteId} = ${assinante.id})`,
        canais: sql<number>`(select count(*) from ${canais} where ${canais.assinanteId} = ${assinante.id})`,
      })
      .from(assinantes)
      .where(eq(assinantes.id, assinante.id))
      .all()
    if (!jaTem) throw new Error('seed: falha ao contar os dados do assinante demo.')
    if (jaTem.ofertas > 0 || jaTem.canais > 0) return false

    const criadaEm = em(-3 * 24 * HORA)
    const ofertasCriadas = tx
      .insert(ofertas)
      .values(
        OFERTAS.map((o, i) => {
          const linkAfiliado = `https://loja.example.com/oferta/${i + 1}?afiliado=demo`
          // Toda oferta do seed tem agendamento, então tem texto (a fila só envia oferta com texto gerado).
          const textoGerado = [o.titulo, `De ${formatarPrecoBRL(o.precoOriginalCentavos)} por ${formatarPrecoBRL(o.precoOfertaCentavos)}`, ...(o.cupom ? [`Cupom: ${o.cupom}`] : []), linkAfiliado].join('\n')
          return { ...o, assinanteId: assinante.id, linkAfiliado, imagemUrl: null, textoGerado, textoProvedor: 'simulado', criadaEm, atualizadaEm: criadaEm }
        }),
      )
      .returning({ id: ofertas.id })
      .all()
    conferirLinhas(ofertasCriadas.length, OFERTAS.length, 'seed: ofertas')

    const canaisCriados = tx
      .insert(canais)
      .values(CANAIS.map((c) => ({ ...c, assinanteId: assinante.id, ativo: true })))
      .returning({ id: canais.id })
      .all()
    conferirLinhas(canaisCriados.length, CANAIS.length, 'seed: canais')

    const oferta = (i: number) => ofertasCriadas[i]!.id
    const canal = (i: number) => canaisCriados[i]!.id

    // Histórico: enviados, um que falhou após 3 tentativas, um que deu certo na 2ª; e a fila futura.
    const planoAgendamentos = [
      { o: 0, c: 0, quando: -48 * HORA, status: 'enviado', tentativas: 1, envios: ['sucesso'] },
      { o: 1, c: 1, quando: -48 * HORA + MINUTO, status: 'enviado', tentativas: 1, envios: ['sucesso'] },
      { o: 2, c: 2, quando: -24 * HORA, status: 'enviado', tentativas: 1, envios: ['sucesso'] },
      { o: 3, c: 3, quando: -24 * HORA + MINUTO, status: 'falhou', tentativas: 3, envios: ['erro', 'erro', 'erro'] },
      { o: 4, c: 0, quando: -6 * HORA, status: 'enviado', tentativas: 2, envios: ['erro', 'sucesso'] },
      { o: 5, c: 1, quando: 1 * HORA, status: 'pendente', tentativas: 0, envios: [] },
      { o: 0, c: 2, quando: 2 * HORA, status: 'pendente', tentativas: 0, envios: [] },
      { o: 1, c: 3, quando: 3 * HORA, status: 'cancelado', tentativas: 0, envios: [] },
    ] as const

    for (const a of planoAgendamentos) {
      const ultimaTentativa = a.quando + (a.envios.length - 1) * 5 * MINUTO
      const [criado] = tx
        .insert(agendamentos)
        .values({
          ofertaId: oferta(a.o),
          canalId: canal(a.c),
          agendadoPara: em(a.quando),
          status: a.status,
          tentativas: a.tentativas,
          enviadoEm: a.status === 'enviado' ? em(ultimaTentativa) : null,
          erro: a.status === 'falhou' ? 'Falha simulada: canal indisponível (demonstração).' : null,
          idExterno: a.status === 'enviado' ? `simulado-${a.o + 1}-${a.c + 1}` : null,
          criadoEm: em(a.quando - HORA),
        })
        .returning({ id: agendamentos.id })
        .all()
      if (!criado) throw new Error('seed: agendamento não foi criado.')

      if (a.envios.length > 0) {
        const r = tx
          .insert(envios)
          .values(
            a.envios.map((status, n) => ({
              agendamentoId: criado.id,
              status,
              modo: 'simulado' as const,
              detalhe: status === 'sucesso' ? 'Envio simulado concluído.' : 'Falha simulada: canal indisponível.',
              criadoEm: em(a.quando + n * 5 * MINUTO),
            })),
          )
          .run()
        conferirLinhas(r.changes, a.envios.length, 'seed: envios')
      }
    }
    return true
  })

  const contar = (tabela: typeof planos | typeof assinantes | typeof ofertas | typeof canais | typeof agendamentos | typeof envios) =>
    banco.select({ n: sql<number>`count(*)` }).from(tabela).get()?.n ?? 0

  return {
    semeouDadosDemo,
    planos: contar(planos),
    assinantes: contar(assinantes),
    ofertas: contar(ofertas),
    canais: contar(canais),
    agendamentos: contar(agendamentos),
    envios: contar(envios),
  }
}
