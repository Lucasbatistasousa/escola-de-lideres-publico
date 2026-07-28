import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const { id } = await params

  // Gestão vê todas as matérias designadas na turma
  if (podeGerenciarAlunos(usuario)) {
    const materias = await query(`
      SELECT DISTINCT m.id, m.nome
      FROM professor_turmas pt
      JOIN materias m ON m.id = pt.materia_id
      WHERE pt.turma_id = $1 AND pt.ativo = 1
      ORDER BY m.nome
    `, [id])
    return NextResponse.json(materias)
  }

  // Professor vê só as próprias matérias na turma
  const materias = await query(`
    SELECT DISTINCT m.id, m.nome
    FROM professor_turmas pt
    JOIN materias m ON m.id = pt.materia_id
    WHERE pt.turma_id = $1 AND pt.professor_id = $2 AND pt.ativo = 1
    ORDER BY m.nome
  `, [id, usuario.id])

  return NextResponse.json(materias)
}