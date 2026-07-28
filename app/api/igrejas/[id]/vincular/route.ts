import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarIgrejas } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarIgrejas(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params
  const { usuario_id, perfil } = await request.json()

  if (!usuario_id || !perfil) {
    return NextResponse.json({ erro: 'Dados incompletos' }, { status: 400 })
  }

  const perfisValidos = ['diretor', 'coordenador', 'secretaria', 'professor']
  if (!perfisValidos.includes(perfil)) {
    return NextResponse.json({ erro: 'Perfil inválido' }, { status: 400 })
  }

  // Verifica se já existe vínculo
  const existente = await queryOne(`
    SELECT id, ativo FROM usuario_igrejas
    WHERE usuario_id = $1 AND igreja_id = $2
  `, [usuario_id, id])

  if (existente) {
    // Reativa e atualiza perfil se já existia
    await queryOne(`
      UPDATE usuario_igrejas SET ativo = 1, perfil = $1
      WHERE usuario_id = $2 AND igreja_id = $3
    `, [perfil, usuario_id, id])
  } else {
    await queryOne(`
      INSERT INTO usuario_igrejas (usuario_id, igreja_id, perfil, ativo)
      VALUES ($1, $2, $3, 1)
    `, [usuario_id, id, perfil])
  }

  return NextResponse.json({ ok: true })
}