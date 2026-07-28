import { NextResponse } from 'next/server'
import { getUsuarioLogado } from '@/lib/auth'
import { query } from '@/lib/db'

export async function GET() {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const igrejas = await query(`
    SELECT i.id, i.nome, ui.perfil
    FROM igrejas i
    JOIN usuario_igrejas ui ON ui.igreja_id = i.id
    WHERE ui.usuario_id = $1
      AND ui.ativo = 1
      AND i.ativo = 1
    ORDER BY i.nome
  `, [usuario.id])

  return NextResponse.json(igrejas)
}