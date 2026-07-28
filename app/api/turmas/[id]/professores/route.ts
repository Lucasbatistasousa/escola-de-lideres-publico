import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

async function verificarAcesso(usuario: any, turmaId: string) {
  const turma = await queryOne('SELECT * FROM turmas WHERE id = $1', [turmaId])
  if (!turma) return { erro: 'Turma não encontrada', status: 404 }
  if (usuario.perfil === 'superadmin') return { turma }
  if (usuario.perfil_atual === 'professor') {
    const vinculo = await queryOne(
      'SELECT id FROM professor_turmas WHERE professor_id = $1 AND turma_id = $2 AND ativo = 1',
      [usuario.id, turmaId]
    )
    if (!vinculo) return { erro: 'Sem permissão', status: 403 }
    return { turma }
  }
  if (turma.igreja_id !== usuario.igreja_atual) return { erro: 'Sem permissão', status: 403 }
  return { turma }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  const { id } = await params
  const acesso = await verificarAcesso(usuario, id)
  if (acesso.erro) return NextResponse.json({ erro: acesso.erro }, { status: acesso.status })

  const professores = await query(`
    SELECT u.id, u.nome, u.email, pt.id AS vinculo_id, pt.materia_id, m.nome AS materia_nome
    FROM professor_turmas pt
    JOIN usuarios u ON u.id = pt.professor_id
    LEFT JOIN materias m ON m.id = pt.materia_id
    WHERE pt.turma_id = $1 AND pt.ativo = 1
    ORDER BY u.nome
  `, [id])
  return NextResponse.json(professores)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }
  const { id } = await params
  const acesso = await verificarAcesso(usuario, id)
  if (acesso.erro) return NextResponse.json({ erro: acesso.erro }, { status: acesso.status })

  const { professor_id, materia_id } = await request.json()
  if (!professor_id) return NextResponse.json({ erro: 'Professor não informado' }, { status: 400 })
  if (!materia_id) return NextResponse.json({ erro: 'Matéria não informada' }, { status: 400 })

  const existente = await queryOne(
    'SELECT id FROM professor_turmas WHERE professor_id = $1 AND turma_id = $2 AND materia_id = $3',
    [professor_id, id, materia_id]
  )

  if (existente) {
    await queryOne(
      'UPDATE professor_turmas SET ativo = 1 WHERE professor_id = $1 AND turma_id = $2 AND materia_id = $3',
      [professor_id, id, materia_id]
    )
  } else {
    try {
      await queryOne(
        'INSERT INTO professor_turmas (professor_id, turma_id, materia_id, ativo) VALUES ($1, $2, $3, 1)',
        [professor_id, id, materia_id]
      )
    } catch (error: any) {
      if (error.code === '23505') {
        return NextResponse.json({ erro: 'Esse professor já está vinculado a essa matéria nesta turma.' }, { status: 400 })
      }
      throw error
    }
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }
  const { id } = await params
  const acesso = await verificarAcesso(usuario, id)
  if (acesso.erro) return NextResponse.json({ erro: acesso.erro }, { status: acesso.status })

  const { vinculo_id } = await request.json()
  if (!vinculo_id) return NextResponse.json({ erro: 'Vínculo não informado' }, { status: 400 })

  await queryOne('UPDATE professor_turmas SET ativo = 0 WHERE id = $1 AND turma_id = $2', [vinculo_id, id])
  return NextResponse.json({ ok: true })
}