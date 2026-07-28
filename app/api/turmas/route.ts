// app/api/turmas/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos, eSuperadmin, eProfessor } from '@/lib/auth'

export async function GET() {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  let lista

  if (eSuperadmin(usuario)) {
    lista = await query(`
      SELECT t.*, i.nome AS igreja_nome
      FROM turmas t
      LEFT JOIN igrejas i ON i.id = t.igreja_id
      ORDER BY t.nome
    `)
  } else if (eProfessor(usuario)) {
    lista = await query(`
      SELECT t.*, i.nome AS igreja_nome
      FROM turmas t
      LEFT JOIN igrejas i ON i.id = t.igreja_id
      JOIN professor_turmas pt ON pt.turma_id = t.id
      WHERE pt.professor_id = $1 AND pt.ativo = 1
      ORDER BY t.nome
    `, [usuario.id])
  } else {
    lista = await query(`
      SELECT t.*, i.nome AS igreja_nome
      FROM turmas t
      LEFT JOIN igrejas i ON i.id = t.igreja_id
      WHERE t.igreja_id = $1
      ORDER BY t.nome
    `, [usuario.igreja_atual])
  }

  return NextResponse.json(lista)
}

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()

  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { nome, igreja_id, prazo_notas, nivel, dia_semana } = await request.json()

  if (!nome) {
    return NextResponse.json({ erro: 'Nome é obrigatório' }, { status: 400 })
  }

  const igrejId = eSuperadmin(usuario) ? igreja_id : usuario.igreja_atual

  try {
    await queryOne(
      'INSERT INTO turmas (nome, igreja_id, prazo_notas, nivel, dia_semana) VALUES ($1, $2, $3, $4, $5)',
      [nome, igrejId, prazo_notas || null, nivel || null, dia_semana || null]
    )
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { erro: 'Já existe uma turma com esse nome' },
      { status: 400 }
    )
  }
}