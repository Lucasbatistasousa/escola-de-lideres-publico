import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const { id } = await params
  const turma = await queryOne(
    'SELECT * FROM turmas WHERE id = $1',
    [parseInt(id)]
  )

  if (!turma) return NextResponse.json({ erro: 'Turma não encontrada' }, { status: 404 })

  // Superadmin pode ver qualquer turma
  if (usuario.perfil === 'superadmin') return NextResponse.json(turma)

  // Professor só pode ver turmas que está designado
  if (usuario.perfil_atual === 'professor') {
    const vinculo = await queryOne(`
      SELECT id FROM professor_turmas
      WHERE professor_id = $1 AND turma_id = $2 AND ativo = 1
    `, [usuario.id, id])
    if (!vinculo) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
    return NextResponse.json(turma)
  }

  // Demais perfis só podem ver turmas da própria igreja
  if (turma.igreja_id !== usuario.igreja_atual) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  return NextResponse.json(turma)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const { id } = await params
  const body = await request.json()

  const campos: string[] = []
  const valores: any[] = []
  let contador = 1

  if ('prazo_notas' in body) {
    campos.push(`prazo_notas = $${contador++}`)
    valores.push(body.prazo_notas || null)
  }
  if ('nivel' in body) {
    campos.push(`nivel = $${contador++}`)
    valores.push(body.nivel || null)
  }
  if ('dia_semana' in body) {
    campos.push(`dia_semana = $${contador++}`)
    valores.push(body.dia_semana || null)
  }

  if (campos.length === 0) {
    return NextResponse.json({ erro: 'Nenhum campo para atualizar' }, { status: 400 })
  }

  valores.push(id)
  await queryOne(
    `UPDATE turmas SET ${campos.join(', ')} WHERE id = $${contador}`,
    valores
  )

  return NextResponse.json({ ok: true })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const { id } = await params

  // Remove dados relacionados primeiro
  await queryOne(`DELETE FROM inscricoes WHERE turma_id = $1`, [id])
  await queryOne(`DELETE FROM presencas WHERE chamada_id IN (SELECT id FROM chamadas WHERE turma_id = $1)`, [id])
  await queryOne(`DELETE FROM chamadas WHERE turma_id = $1`, [id])
  await queryOne(`DELETE FROM notas WHERE atividade_id IN (SELECT id FROM atividades WHERE turma_id = $1)`, [id])
  await queryOne(`DELETE FROM atividades WHERE turma_id = $1`, [id])
  await queryOne(`DELETE FROM questionarios WHERE aluno_id IN (SELECT id FROM alunos WHERE turma_id = $1)`, [id])
  await queryOne(`DELETE FROM professor_turmas WHERE turma_id = $1`, [id])
  await queryOne(`DELETE FROM alunos WHERE turma_id = $1`, [id])
  await queryOne(`DELETE FROM turmas WHERE id = $1`, [id])

  return NextResponse.json({ ok: true })
}