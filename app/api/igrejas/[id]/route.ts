// app/api/igrejas/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarIgrejas } from '@/lib/auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()

  if (!usuario || !podeGerenciarIgrejas(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params
  await queryOne('DELETE FROM igrejas WHERE id = $1', [parseInt(id)])

  return NextResponse.json({ ok: true })
}