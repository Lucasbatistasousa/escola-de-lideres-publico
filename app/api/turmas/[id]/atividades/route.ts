import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado } from '@/lib/auth'

const LIMITE_PROFESSOR = 70
const LIMITE_SECRETARIA = 30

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

// Soma quanto já foi usado do teto (professor ou secretaria) numa matéria da turma
async function pontosUsados(turmaId: string, materiaId: number, tipo: 'professor' | 'secretaria') {
  const resultado = await queryOne(`
    SELECT COALESCE(SUM(pontuacao_max), 0) AS total
    FROM atividades
    WHERE turma_id = $1 AND materia_id = $2 AND tipo_pontuacao = $3
  `, [turmaId, materiaId, tipo])
  return Number(resultado.total)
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

  // Professor vê só as próprias atividades dentro da turma
  if (usuario.perfil_atual === 'professor') {
    const atividades = await query(`
      SELECT a.id, a.nome, a.pontuacao_max, a.professor_id, a.materia_id, a.tipo_pontuacao, a.eh_questionario,
             m.nome AS materia_nome, u.nome AS professor_nome
      FROM atividades a
      JOIN usuarios u ON u.id = a.professor_id
      JOIN materias m ON m.id = a.materia_id
      WHERE a.turma_id = $1 AND a.professor_id = $2
      ORDER BY m.nome, a.criado_em
    `, [id, usuario.id])
    return NextResponse.json(atividades)
  }

  // Diretor/Coordenador/Secretaria/Superadmin veem tudo: atividades de professores E da secretaria
  const atividades = await query(`
      SELECT a.id, a.nome, a.pontuacao_max, a.professor_id, a.materia_id, a.tipo_pontuacao, a.eh_questionario,
             m.nome AS materia_nome, u.nome AS professor_nome
      FROM atividades a
      JOIN usuarios u ON u.id = a.professor_id
      JOIN materias m ON m.id = a.materia_id
      WHERE a.turma_id = $1 AND a.professor_id = $2
      ORDER BY m.nome, a.criado_em
    `, [id, usuario.id])
  return NextResponse.json(atividades)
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

  const { nome, pontuacao_max, materia_id, eh_questionario } = await request.json()
  if (!nome || !pontuacao_max || !materia_id) {
    return NextResponse.json({ erro: 'Preencha todos os campos' }, { status: 400 })
  }
  if (Number(pontuacao_max) <= 0) {
    return NextResponse.json({ erro: 'Pontuação deve ser maior que zero' }, { status: 400 })
  }

  const tipoPontuacao = usuario.perfil_atual === 'secretaria' ? 'secretaria' : 'professor'
  const limite = tipoPontuacao === 'secretaria' ? LIMITE_SECRETARIA : LIMITE_PROFESSOR

  if (usuario.perfil_atual === 'professor') {
    const vinculo = await queryOne(
      'SELECT id FROM professor_turmas WHERE professor_id = $1 AND turma_id = $2 AND materia_id = $3 AND ativo = 1',
      [usuario.id, id, materia_id]
    )
    if (!vinculo) {
      return NextResponse.json({ erro: 'Você não leciona essa matéria nesta turma' }, { status: 403 })
    }
  } else {
    const materiaValida = await queryOne(
      'SELECT id FROM professor_turmas WHERE turma_id = $1 AND materia_id = $2 AND ativo = 1',
      [id, materia_id]
    )
    if (!materiaValida) {
      return NextResponse.json({ erro: 'Essa matéria não está designada nesta turma' }, { status: 400 })
    }
  }

  const usado = await pontosUsados(id, materia_id, tipoPontuacao)
  if (usado + Number(pontuacao_max) > limite) {
    const restante = limite - usado
    return NextResponse.json({
      erro: `Limite de ${limite} pontos excedido (${tipoPontuacao}) nesta matéria. Restam ${restante} ponto(s).`
    }, { status: 400 })
  }

  const atividade = await queryOne(`
    INSERT INTO atividades (turma_id, professor_id, materia_id, tipo_pontuacao, nome, pontuacao_max, eh_questionario, criado_em)
    VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
    RETURNING id, nome, pontuacao_max, materia_id, tipo_pontuacao, eh_questionario
  `, [id, usuario.id, materia_id, tipoPontuacao, nome, pontuacao_max, eh_questionario ? 1 : 0])
  return NextResponse.json(atividade)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  const { id } = await params
  const acesso = await verificarAcesso(usuario, id)
  if (acesso.erro) return NextResponse.json({ erro: acesso.erro }, { status: acesso.status })

  const { atividade_id } = await request.json()
  await queryOne(`DELETE FROM notas WHERE atividade_id = $1`, [atividade_id])
  await queryOne(`DELETE FROM atividades WHERE id = $1 AND turma_id = $2`, [atividade_id, id])
  return NextResponse.json({ ok: true })
}