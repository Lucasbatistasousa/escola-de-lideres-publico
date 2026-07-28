// app/api/usuarios/route.ts
// ============================================================
// GET  → lista usuários
// POST → cria novo usuário ou vincula existente a uma igreja
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { queryOne, query } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarUsuarios, eSuperadmin } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function GET(request: NextRequest) {
  const usuario = await getUsuarioLogado()

  if (!usuario || !podeGerenciarUsuarios(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  // Busca por email (usado na página de vincular usuário)
  const { searchParams } = new URL(request.url)
  const emailBusca = searchParams.get('email')

  if (emailBusca) {
    const encontrado = await queryOne(
      `SELECT id, nome, email FROM usuarios WHERE email = $1`,
      [emailBusca]
    )
    if (!encontrado) {
      return NextResponse.json([], { status: 200 })
    }
    return NextResponse.json([encontrado])
  }

  let lista

  if (eSuperadmin(usuario)) {
    // Superadmin vê todos com suas igrejas
    lista = await query(`
      SELECT u.*,
             STRING_AGG(i.nome || ' (' || ui.perfil || ')', ', ') AS igrejas_info,
             MAX(CASE WHEN u.perfil != 'superadmin' THEN ui.perfil END) AS perfil_igreja
      FROM usuarios u
      LEFT JOIN usuario_igrejas ui ON ui.usuario_id = u.id AND ui.ativo = 1
      LEFT JOIN igrejas i ON i.id = ui.igreja_id
      GROUP BY u.id
      ORDER BY u.nome
    `)
  } else {
    // Diretor/coordenador vê só da sua igreja
    lista = await query(`
      SELECT u.*, ui.perfil AS perfil_igreja
      FROM usuarios u
      JOIN usuario_igrejas ui ON ui.usuario_id = u.id
      WHERE ui.igreja_id = $1 AND ui.ativo = 1
      ORDER BY u.nome
    `, [usuario.igreja_atual])
  }

  return NextResponse.json(lista)
}

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()

  if (!usuario || !podeGerenciarUsuarios(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { nome, email, senha, perfil, igreja_id } = await request.json()

  if (!nome || !email || !senha || !perfil) {
    return NextResponse.json(
      { erro: 'Todos os campos são obrigatórios' },
      { status: 400 }
    )
  }

  // Define a igreja
  const igrejId = eSuperadmin(usuario)
    ? igreja_id
    : usuario.igreja_atual

  if (!igrejId) {
    return NextResponse.json(
      { erro: 'Igreja não encontrada' },
      { status: 400 }
    )
  }

  try {
    // Verifica se o usuário já existe
    let usuarioExistente = await queryOne(
      'SELECT id FROM usuarios WHERE email = $1',
      [email]
    )

    let usuarioId: number

    if (usuarioExistente) {
      usuarioId = usuarioExistente.id
    } else {
      // Cria o usuário
      const senhaHash = await bcrypt.hash(senha, 12)
      const novoUsuario = await queryOne(
        `INSERT INTO usuarios (nome, email, senha, perfil)
         VALUES ($1, $2, $3, 'usuario')
         RETURNING id`,
        [nome, email, senhaHash]
      )
      usuarioId = novoUsuario.id
    }

    // Verifica se já tem vínculo com essa igreja
    const vinculo = await queryOne(
      'SELECT id FROM usuario_igrejas WHERE usuario_id = $1 AND igreja_id = $2',
      [usuarioId, igrejId]
    )

    if (vinculo) {
      // Atualiza o perfil
      await queryOne(
        'UPDATE usuario_igrejas SET perfil = $1, ativo = 1 WHERE usuario_id = $2 AND igreja_id = $3',
        [perfil, usuarioId, igrejId]
      )
    } else {
      // Cria o vínculo
      await queryOne(
        'INSERT INTO usuario_igrejas (usuario_id, igreja_id, perfil) VALUES ($1, $2, $3)',
        [usuarioId, igrejId, perfil]
      )
    }

    return NextResponse.json({ ok: true })

  } catch (error) {
    console.error(error)
    return NextResponse.json(
      { erro: 'Erro ao criar usuário' },
      { status: 500 }
    )
  }
}