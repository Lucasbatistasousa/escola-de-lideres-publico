import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') || 'aguardando_formatura'

  if (usuario.perfil === 'superadmin') {
    const alunos = await query(`
      SELECT a.id, a.nome, a.codigo_matricula, a.celula,
             t.nome AS turma_origem, i.nome AS igreja_nome,
             td.nome AS turma_destino_nome
      FROM alunos a
      JOIN turmas t ON t.id = a.turma_id
      JOIN igrejas i ON i.id = t.igreja_id
      LEFT JOIN turmas td ON td.id = a.turma_destino_id
      WHERE a.status = $1
      ORDER BY a.nome
    `, [status])
    return NextResponse.json(alunos)
  }

  const alunos = await query(`
    SELECT a.id, a.nome, a.codigo_matricula, a.celula,
           t.nome AS turma_origem, i.nome AS igreja_nome,
           td.nome AS turma_destino_nome
    FROM alunos a
    JOIN turmas t ON t.id = a.turma_id
    JOIN igrejas i ON i.id = t.igreja_id
    LEFT JOIN turmas td ON td.id = a.turma_destino_id
    WHERE a.status = $1 AND i.id = $2
    ORDER BY a.nome
  `, [status, usuario.igreja_atual])

  return NextResponse.json(alunos)
}

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { aluno_id, novo_status } = await request.json()

  if (!aluno_id || !['aguardando_formatura', 'formado', 'cursando'].includes(novo_status)) {
    return NextResponse.json({ erro: 'Dados inválidos' }, { status: 400 })
  }

  await queryOne(`UPDATE alunos SET status = $1 WHERE id = $2`, [novo_status, aluno_id])

  return NextResponse.json({ ok: true })
}