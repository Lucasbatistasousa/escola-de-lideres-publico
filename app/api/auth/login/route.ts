import { NextRequest, NextResponse } from 'next/server'
import { queryOne, query } from '@/lib/db'
import { criarToken } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { email, senha } = await request.json()

    if (!email || !senha) {
      return NextResponse.json(
        { erro: 'Email e senha são obrigatórios' },
        { status: 400 }
      )
    }

    const usuario = await queryOne(
      'SELECT * FROM usuarios WHERE email = $1',
      [email]
    )

    if (!usuario) {
      return NextResponse.json(
        { erro: 'Email ou senha incorretos' },
        { status: 401 }
      )
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha)

    if (!senhaCorreta) {
      return NextResponse.json(
        { erro: 'Email ou senha incorretos' },
        { status: 401 }
      )
    }

    // ✅ Busca TODAS as igrejas, sem LIMIT 1
    const igrejas = await query(
      `SELECT ui.*, i.nome AS igreja_nome
       FROM usuario_igrejas ui
       JOIN igrejas i ON i.id = ui.igreja_id
       WHERE ui.usuario_id = $1 AND ui.ativo = 1
       ORDER BY i.nome`,
      [usuario.id]
    )

    let igreja_atual = null
    let perfil_atual = null
    let precisaSelecionarIgreja = false

    if (usuario.perfil === 'superadmin') {
      perfil_atual = 'superadmin'
    } else if (!igrejas || igrejas.length === 0) {
      return NextResponse.json(
        { erro: 'Você não está vinculado a nenhuma igreja' },
        { status: 403 }
      )
    } else if (igrejas.length === 1) {
      // Só uma igreja — seleciona automaticamente
      igreja_atual = igrejas[0].igreja_id
      perfil_atual = igrejas[0].perfil
    } else {
      // Mais de uma igreja — precisa selecionar
      precisaSelecionarIgreja = true
    }

    const token = await criarToken({
      id:           usuario.id,
      nome:         usuario.nome,
      email:        usuario.email,
      perfil:       usuario.perfil,
      igreja_atual: igreja_atual,
      perfil_atual: perfil_atual,
    })

    const response = NextResponse.json({
      ok: true,
      precisaSelecionarIgreja,
    })

    response.cookies.set('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge:   60 * 60 * 24 * 7,
    })

    return response

  } catch (error) {
    console.error('Erro no login:', error)
    return NextResponse.json(
      { erro: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}