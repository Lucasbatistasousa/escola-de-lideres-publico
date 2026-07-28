import { NextRequest, NextResponse } from 'next/server'
import { getUsuarioLogado } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const { senha_atual, nova_senha } = await request.json()

  if (!senha_atual || !nova_senha) {
    return NextResponse.json({ erro: 'Preencha todos os campos' }, { status: 400 })
  }

  if (nova_senha.length < 6) {
    return NextResponse.json(
      { erro: 'A nova senha deve ter ao menos 6 caracteres' },
      { status: 400 }
    )
  }

  // Busca senha atual do banco
  const user = await queryOne(
    `SELECT senha FROM usuarios WHERE id = $1`,
    [usuario.id]
  )

  if (!user) {
    return NextResponse.json({ erro: 'Usuário não encontrado' }, { status: 404 })
  }

  // Verifica senha atual
  const senhaValida = await bcrypt.compare(senha_atual, user.senha)
  if (!senhaValida) {
    return NextResponse.json({ erro: 'Senha atual incorreta' }, { status: 400 })
  }

  // Salva nova senha
  const novaHash = await bcrypt.hash(nova_senha, 12)
  await queryOne(
    `UPDATE usuarios SET senha = $1 WHERE id = $2`,
    [novaHash, usuario.id]
  )

  return NextResponse.json({ ok: true })
}