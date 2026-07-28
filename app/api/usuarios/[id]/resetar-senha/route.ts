import { NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarUsuarios } from '@/lib/auth'
import bcrypt from 'bcryptjs'

function gerarSenhaTemporaria() {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let senha = ''
  for (let i = 0; i < 8; i++) {
    senha += caracteres[Math.floor(Math.random() * caracteres.length)]
  }
  return senha
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarUsuarios(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params

  const senhaTemporaria = gerarSenhaTemporaria()
  const senhaHash = await bcrypt.hash(senhaTemporaria, 12)

  await queryOne(`UPDATE usuarios SET senha = $1 WHERE id = $2`, [senhaHash, id])

  return NextResponse.json({ ok: true, senha_temporaria: senhaTemporaria })
}