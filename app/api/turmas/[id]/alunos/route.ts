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
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  const { id } = await params
  const acesso = await verificarAcesso(usuario, id)
  if (acesso.erro) return NextResponse.json({ erro: acesso.erro }, { status: acesso.status })

  const alunos = await query(
    'SELECT * FROM alunos WHERE turma_id = $1 ORDER BY nome',
    [parseInt(id)]
  )
  return NextResponse.json(alunos)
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
  const { nome, celula, codigo_matricula } = await request.json()

  if (!nome) {
    return NextResponse.json({ erro: 'Nome é obrigatório' }, { status: 400 })
  }

  // Se foi informado um código de matrícula, verifica se já existe
  if (codigo_matricula) {
    const existente = await queryOne(
      'SELECT id FROM alunos WHERE codigo_matricula = $1',
      [codigo_matricula.trim()]
    )
    if (existente) {
      return NextResponse.json(
        { erro: 'Esse número de matrícula já está em uso por outro aluno.' },
        { status: 400 }
      )
    }
  }

  try {
    await queryOne(
      'INSERT INTO alunos (nome, turma_id, celula, codigo_matricula) VALUES ($1, $2, $3, $4)',
      [nome, parseInt(id), celula || null, codigo_matricula?.trim() || null]
    )
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    if (error.code === '23505') {
      return NextResponse.json(
        { erro: 'Esse número de matrícula já está em uso.' },
        { status: 400 }
      )
    }
    throw error
  }
}