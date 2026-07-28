import { NextRequest, NextResponse } from 'next/server'
import { getUsuarioLogado, criarToken } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { cookies } from 'next/headers'

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()
  if (!usuario) {
    return NextResponse.json({ erro: 'Não autenticado' }, { status: 401 })
  }

  const { igreja_id } = await request.json()
  if (!igreja_id) {
    return NextResponse.json({ erro: 'Igreja não informada' }, { status: 400 })
  }

  // Verifica se o usuário tem vínculo com essa igreja
  const vinculo = await queryOne(
    `SELECT ui.perfil, i.nome
     FROM usuario_igrejas ui
     JOIN igrejas i ON i.id = ui.igreja_id
     WHERE ui.usuario_id = $1
       AND ui.igreja_id = $2
       AND ui.ativo =1`,
    [usuario.id, igreja_id]
  )

  // Superadmin pode selecionar qualquer igreja
  if (!vinculo && usuario.perfil !== 'superadmin') {
    return NextResponse.json({ erro: 'Acesso negado a esta igreja' }, { status: 403 })
  }

  // Para superadmin sem vínculo, busca só o nome da igreja
  let perfil_atual = vinculo?.perfil || 'superadmin'
  if (!vinculo && usuario.perfil === 'superadmin') {
    const igreja = await queryOne(
      `SELECT nome FROM igrejas WHERE id = $1`,
      [igreja_id]
    )
    if (!igreja) {
      return NextResponse.json({ erro: 'Igreja não encontrada' }, { status: 404 })
    }
  }

  // Gera novo token com a igreja selecionada
  const novoToken = await criarToken({
    ...usuario,
    igreja_atual: igreja_id,
    perfil_atual,
  })

  const cookieStore = await cookies()
  cookieStore.set('token', novoToken, {
    httpOnly: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 dias
  })

  return NextResponse.json({ ok: true })
}