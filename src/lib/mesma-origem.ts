/**
 * O pedido veio de uma página do próprio app?
 * É uma checagem anti-CSRF (impede que outro site faça o navegador da pessoa disparar a rota); não é
 * autenticação: quem monta o cabeçalho `Origin` à mão (curl, script) passa. Não use para proteger dado de usuário.
 * A tela "Processar fila agora" usa server action (o Next compara o `Origin` com o host); esta rota fica para quem chama por HTTP.
 *
 * Navegadores mandam `Origin` em todo POST entre sites; aceitamos só quando o host do `Origin`
 * é o mesmo do pedido. Pedido sem `Origin` (curl, outro servidor) é recusado.
 */
export function pedidoDaPropriaOrigem(cabecalhos: Headers): boolean {
  const origem = cabecalhos.get('origin')
  const host = cabecalhos.get('x-forwarded-host') ?? cabecalhos.get('host')
  if (!origem || !host) return false
  let hostDaOrigem: string
  try {
    hostDaOrigem = new URL(origem).host
  } catch (erro) {
    // `Origin` malformado (ex.: "null" de iframe isolado) não é do próprio app.
    if (erro instanceof TypeError) return false
    throw erro
  }
  return hostDaOrigem === host.split(',')[0]!.trim()
}
