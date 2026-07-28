// app/api/igrejas/route.ts
// GET  → lista igrejas
// POST → cria nova igreja com diretor

import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarIgrejas } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function GET() {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  // Superadmin vê todas as igrejas (comportamento original)
  if (usuario.perfil === 'superadmin') {
    const lista = await query(`
      SELECT i.*,
             STRING_AGG(u.nome, ', ') FILTER (WHERE ui.perfil = 'diretor') AS diretor_nome
      FROM igrejas i
      LEFT JOIN usuario_igrejas ui ON ui.igreja_id = i.id
                                   AND ui.perfil = 'diretor'
                                   AND ui.ativo = 1
      LEFT JOIN usuarios u ON u.id = ui.usuario_id
      GROUP BY i.id
      ORDER BY i.nome
    `)
    return NextResponse.json(lista)
  }

  // Usuário comum vê só as igrejas vinculadas, com o perfil dele
  const lista = await query(`
    SELECT i.id, i.nome, ui.perfil
    FROM igrejas i
    JOIN usuario_igrejas ui ON ui.igreja_id = i.id
    WHERE ui.usuario_id = $1
      AND ui.ativo = 1
      AND i.ativo = 1
    ORDER BY i.nome
  `, [usuario.id])

  return NextResponse.json(lista)
}

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()

  if (!usuario || !podeGerenciarIgrejas(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { nome_igreja, nome_diretor, email_diretor, senha_diretor } = await request.json()

  if (!nome_igreja || !nome_diretor || !email_diretor || !senha_diretor) {
    return NextResponse.json(
      { erro: 'Todos os campos são obrigatórios' },
      { status: 400 }
    )
  }

  try {
    // Cria a igreja
    const igreja = await queryOne(
      `INSERT INTO igrejas (nome, ativo, criado_em)
       VALUES ($1, 1, $2) RETURNING id`,
      [nome_igreja, new Date().toISOString().split('T')[0]]
    )

    // Cria o diretor
    const senhaHash = await bcrypt.hash(senha_diretor, 12)
    const diretor = await queryOne(
      `INSERT INTO usuarios (nome, email, senha, perfil)
       VALUES ($1, $2, $3, 'usuario') RETURNING id`,
      [nome_diretor, email_diretor, senhaHash]
    )

    // Vincula o diretor à igreja
    await queryOne(
      `INSERT INTO usuario_igrejas (usuario_id, igreja_id, perfil)
       VALUES ($1, $2, 'diretor')`,
      [diretor.id, igreja.id]
    )

    return NextResponse.json({ ok: true })

  } catch (error) {
    console.error(error)
    return NextResponse.json(
      { erro: 'Erro ao criar igreja. Verifique se o email já existe.' },
      { status: 500 }
    )
  }
}