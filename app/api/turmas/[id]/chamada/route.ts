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

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  const { id } = await params
  const acesso = await verificarAcesso(usuario, id)
  if (acesso.erro) return NextResponse.json({ erro: acesso.erro }, { status: acesso.status })

  const turmaId = parseInt(id)
  const { data, horario, presencas, editando, materia_id } = await request.json()

  if (!data || !horario) {
    return NextResponse.json({ erro: 'Data e horário são obrigatórios' }, { status: 400 })
  }
  if (!materia_id) {
    return NextResponse.json({ erro: 'Matéria é obrigatória' }, { status: 400 })
  }

  if (editando && !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão para editar chamada antiga' }, { status: 403 })
  }

  const chamadaExistente = await queryOne(
    'SELECT id FROM chamadas WHERE turma_id = $1 AND data = $2 AND horario = $3 AND materia_id = $4',
    [turmaId, data, horario, materia_id]
  )

  let chamadaId: number

  if (chamadaExistente) {
    await queryOne('DELETE FROM presencas WHERE chamada_id = $1', [chamadaExistente.id])
    chamadaId = chamadaExistente.id
  } else {
    const chamada = await queryOne(
      `INSERT INTO chamadas (turma_id, professor_id, data, horario, materia_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [turmaId, usuario.id, data, horario, materia_id]
    )
    chamadaId = chamada.id
  }

  for (const [alunoId, estado] of Object.entries(presencas)) {
    const presente = estado === 'presente' || estado === 'reposicao' ? 1 : 0
    const tipo = estado === 'reposicao' ? 'reposicao' : 'normal'
    await queryOne(
      'INSERT INTO presencas (chamada_id, aluno_id, presente, tipo) VALUES ($1, $2, $3, $4)',
      [chamadaId, parseInt(alunoId), presente, tipo]
    )
  }

  return NextResponse.json({ ok: true })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  const { id } = await params
  const acesso = await verificarAcesso(usuario, id)
  if (acesso.erro) return NextResponse.json({ erro: acesso.erro }, { status: acesso.status })

  const { searchParams } = new URL(request.url)
  const data = searchParams.get('data')
  const horario = searchParams.get('horario')
  const materiaId = searchParams.get('materia_id')

  if (!data || !horario || !materiaId) {
    return NextResponse.json({ erro: 'Data, horário e matéria são obrigatórios' }, { status: 400 })
  }

  const chamada = await queryOne(
    'SELECT id FROM chamadas WHERE turma_id = $1 AND data = $2 AND horario = $3 AND materia_id = $4',
    [parseInt(id), data, horario, materiaId]
  )

  if (!chamada) {
    return NextResponse.json({ presencas: [] })
  }

  const presencas = await query(
    'SELECT aluno_id, presente, tipo FROM presencas WHERE chamada_id = $1',
    [chamada.id]
  )

  return NextResponse.json({ presencas })
}