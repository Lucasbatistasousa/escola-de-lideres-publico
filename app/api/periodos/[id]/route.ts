import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params
  const { data_inicio_aulas } = await request.json()

  await queryOne(`
    UPDATE periodos_inscricao SET data_inicio_aulas = $1 WHERE id = $2
  `, [data_inicio_aulas || null, id])

  return NextResponse.json({ ok: true })
}