import type { NextConfig } from 'next'

// better-sqlite3 já está na lista padrão de serverExternalPackages do Next.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // As migrations são lidas do disco em tempo de execução (`aplicarMigrations`). O rastreamento do Next já as achou
  // no build de 05-Dez-2026 (3 arquivos em cada `.nft.json`), mas a demonstração na Vercel falha na primeira
  // requisição se elas faltarem no pacote serverless; por isso a inclusão é explícita, e não depende da heurística.
  outputFileTracingIncludes: {
    '/*': ['./drizzle/**/*'],
    '/**': ['./drizzle/**/*'],
  },
}

export default nextConfig
