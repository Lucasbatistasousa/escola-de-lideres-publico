import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

export async function GET() {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const periodos = await query(`
    SELECT * FROM periodos_inscricao ORDER BY criado_em DESC
  `)

  return NextResponse.json(periodos)
}

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { nome, data_inicio, data_fim, data_inicio_aulas } = await request.json()

  if (!nome || !data_inicio || !data_fim) {
    return NextResponse.json({ erro: 'Preencha todos os campos.' }, { status: 400 })
  }

  await queryOne(`
    INSERT INTO periodos_inscricao (nome, data_inicio, data_fim, data_inicio_aulas, ativo)
    VALUES ($1, $2, $3, $4, true)
  `, [nome, data_inicio, data_fim, data_inicio_aulas || null])

  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await request.json()
  await queryOne(`DELETE FROM inscricoes WHERE periodo_id = $1`, [id])
  await queryOne(`DELETE FROM periodos_inscricao WHERE id = $1`, [id])
  return NextResponse.json({ ok: true })
}