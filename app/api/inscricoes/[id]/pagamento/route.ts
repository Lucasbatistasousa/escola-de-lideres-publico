import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params
  const { status_pagamento } = await request.json()

  const statusValidos = ['pendente', 'pago', 'isento']
  if (!statusValidos.includes(status_pagamento)) {
    return NextResponse.json({ erro: 'Status inválido' }, { status: 400 })
  }

  await queryOne(
    `UPDATE inscricoes SET status_pagamento = $1 WHERE id = $2`,
    [status_pagamento, id]
  )

  return NextResponse.json({ ok: true })
}