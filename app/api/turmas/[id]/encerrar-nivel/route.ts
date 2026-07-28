import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

const PONTOS_MINIMOS = 70
const LIMITE_FALTAS = 2

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params
  const turmaId = parseInt(id)

  const turma = await queryOne('SELECT * FROM turmas WHERE id = $1', [turmaId])
  if (!turma) {
    return NextResponse.json({ erro: 'Turma não encontrada' }, { status: 404 })
  }

  if (!turma.nivel || !turma.dia_semana) {
    return NextResponse.json(
      { erro: 'Esta turma não tem nível ou dia da semana definidos. Edite a turma antes de encerrar o nível.' },
      { status: 400 }
    )
  }

  const alunos = await query(
    `SELECT id, nome FROM alunos WHERE turma_id = $1 AND (status = 'cursando' OR status IS NULL)`,
    [turmaId]
  )

  if (alunos.length === 0) {
    return NextResponse.json({ erro: 'Nenhum aluno cursando nesta turma.' }, { status: 400 })
  }

  // Busca todas as matérias designadas na turma (mesmo sem atividade ainda)
  const materiasDaTurma = await query(`
    SELECT DISTINCT pt.materia_id, m.nome AS materia_nome
    FROM professor_turmas pt
    JOIN materias m ON m.id = pt.materia_id
    WHERE pt.turma_id = $1 AND pt.ativo = 1
  `, [turmaId])

  if (materiasDaTurma.length === 0) {
    return NextResponse.json(
      { erro: 'Nenhuma matéria designada nesta turma ainda.' },
      { status: 400 }
    )
  }

  let turmaDestino = null
  if (turma.nivel < 4) {
    turmaDestino = await queryOne(
      `SELECT * FROM turmas WHERE igreja_id = $1 AND nivel = $2 AND dia_semana = $3 LIMIT 1`,
      [turma.igreja_id, turma.nivel + 1, turma.dia_semana]
    )

    if (!turmaDestino) {
      return NextResponse.json({
        erro: `Não existe turma de ${turma.nivel + 1}º nível para o dia "${turma.dia_semana}" nesta igreja. Crie essa turma antes de encerrar o nível.`
      }, { status: 400 })
    }
  }

  const resultado = {
    aprovados: [] as any[],
    reprovados: [] as any[],
  }

  for (const aluno of alunos) {
    const materiasDetalhe: any[] = []

    for (const materia of materiasDaTurma) {
      // Pontuação: soma das notas, vinculadas a atividades de professores que lecionam essa matéria
      const notas = await query(`
        SELECT n.nota, at.pontuacao_max
        FROM atividades at
        LEFT JOIN notas n ON n.atividade_id = at.id AND n.aluno_id = $1
        WHERE at.turma_id = $2 AND at.materia_id = $3
      `, [aluno.id, turmaId, materia.materia_id])

      const pontosObtidos = notas.reduce((acc, n) => acc + Number(n.nota ?? 0), 0)
      const pontosMax = notas.reduce((acc, n) => acc + Number(n.pontuacao_max), 0)

      // Faltas líquidas: faltas reais (tipo normal, presente=0) menos reposições já contadas
      // Como reposição já é marcada com presente=1, ela não soma na falta — então
      // "faltas líquidas" aqui é simplesmente a contagem de presente=0 na matéria
      const faltasResult = await queryOne(`
        SELECT COUNT(*) AS total
        FROM presencas p
        JOIN chamadas c ON c.id = p.chamada_id
        WHERE p.aluno_id = $1 AND c.turma_id = $2 AND c.materia_id = $3 AND p.presente = 0
      `, [aluno.id, turmaId, materia.materia_id])

      const totalFaltas = parseInt(faltasResult.total)

      const aprovadoNota = pontosObtidos >= PONTOS_MINIMOS
      const aprovadoFrequencia = totalFaltas <= LIMITE_FALTAS
      const aprovadoMateria = aprovadoNota && aprovadoFrequencia

      materiasDetalhe.push({
        materia: materia.materia_nome,
        pontos: pontosObtidos,
        max: pontosMax,
        faltas: totalFaltas,
        aprovadoNota,
        aprovadoFrequencia,
        aprovado: aprovadoMateria,
      })
    }

    const aprovado = materiasDetalhe.every(m => m.aprovado)
    const totalGeral = materiasDetalhe.reduce((acc, m) => acc + m.pontos, 0)

    let turmaDestinoId: number | null = null

    if (aprovado) {
      if (turma.nivel < 4) {
        turmaDestinoId = turmaDestino.id
        await queryOne(
          `UPDATE alunos SET status = 'pendente_confirmacao', turma_destino_id = $1 WHERE id = $2`,
          [turmaDestino.id, aluno.id]
        )
      } else {
        await queryOne(
          `UPDATE alunos SET status = 'aguardando_formatura' WHERE id = $1`,
          [aluno.id]
        )
      }
      resultado.aprovados.push({ nome: aluno.nome, materias: materiasDetalhe })
    } else {
      resultado.reprovados.push({ nome: aluno.nome, materias: materiasDetalhe })
    }

    await queryOne(`
      INSERT INTO promocoes (aluno_id, turma_origem_id, turma_destino_id, pontos_obtidos, pontos_minimos, aprovado)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [aluno.id, turmaId, turmaDestinoId, totalGeral, PONTOS_MINIMOS, aprovado])
  }

  return NextResponse.json({
    ok: true,
    turma_destino: turmaDestino?.nome || null,
    foi_para_formatura: turma.nivel === 4,
    limite_faltas: LIMITE_FALTAS,
    ...resultado,
  })
}