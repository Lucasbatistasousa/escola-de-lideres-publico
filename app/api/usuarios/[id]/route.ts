// app/api/usuarios/[id]/route.ts
// DELETE → remove usuário ou vínculo com a igreja

import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarUsuarios, eSuperadmin } from '@/lib/auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()

  if (!usuario || !podeGerenciarUsuarios(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params
  const usuarioId = parseInt(id)

  if (usuarioId === usuario.id) {
    return NextResponse.json(
      { erro: 'Você não pode deletar sua própria conta' },
      { status: 400 }
    )
  }

  if (eSuperadmin(usuario)) {
    // Superadmin deleta o usuário completamente
    await queryOne('DELETE FROM usuarios WHERE id = $1', [usuarioId])
  } else {
    // Diretor/coordenador remove só o vínculo com a igreja
    await queryOne(
      'DELETE FROM usuario_igrejas WHERE usuario_id = $1 AND igreja_id = $2',
      [usuarioId, usuario.igreja_atual]
    )
  }

  return NextResponse.json({ ok: true })
}