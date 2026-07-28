import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()

  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params
  const alunoId = parseInt(id)

  // Remove dados relacionados primeiro, para não violar foreign keys
  await queryOne('DELETE FROM promocoes WHERE aluno_id = $1', [alunoId])
  await queryOne('DELETE FROM notas WHERE aluno_id = $1', [alunoId])
  await queryOne('DELETE FROM presencas WHERE aluno_id = $1', [alunoId])
  await queryOne('DELETE FROM questionarios WHERE aluno_id = $1', [alunoId])
  await queryOne('DELETE FROM inscricoes WHERE telefone_normalizado = (SELECT telefone FROM alunos WHERE id = $1)', [alunoId])
  await queryOne('DELETE FROM alunos WHERE id = $1', [alunoId])

  return NextResponse.json({ ok: true })
}