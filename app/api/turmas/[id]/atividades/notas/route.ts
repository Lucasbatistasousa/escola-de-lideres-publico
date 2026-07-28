import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const { id } = await params
  const { searchParams } = new URL(request.url)
  const atividade_id = searchParams.get('atividade_id')

  if (!atividade_id) {
    return NextResponse.json({ erro: 'Atividade não informada' }, { status: 400 })
  }

  const notas = await query(`
    SELECT a.id AS aluno_id, a.nome AS aluno_nome, a.celula, n.nota,
           e.entregue, e.data_entrega
    FROM alunos a
    LEFT JOIN notas n ON n.aluno_id = a.id AND n.atividade_id = $1
    LEFT JOIN entregas_questionario e ON e.aluno_id = a.id AND e.atividade_id = $1
    WHERE a.turma_id = $2
    ORDER BY a.nome
  `, [atividade_id, id])

  return NextResponse.json(notas)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  const { atividade_id, notas } = await request.json()
  // notas = [{ aluno_id, nota, entregue?, data_entrega? }]

  if (!atividade_id || !notas?.length) {
    return NextResponse.json({ erro: 'Dados inválidos' }, { status: 400 })
  }

  const atividade = await queryOne(`
    SELECT pontuacao_max, eh_questionario FROM atividades WHERE id = $1
  `, [atividade_id])

  if (!atividade) {
    return NextResponse.json({ erro: 'Atividade não encontrada' }, { status: 404 })
  }

  for (const { aluno_id, nota, entregue, data_entrega } of notas) {
    // Grava a nota (igual já era)
    if (nota !== null && nota !== undefined && nota !== '') {
      if (Number(nota) > Number(atividade.pontuacao_max)) {
        return NextResponse.json(
          { erro: `Nota não pode ultrapassar ${atividade.pontuacao_max} pontos` },
          { status: 400 }
        )
      }

      const existente = await queryOne(`
        SELECT id FROM notas WHERE aluno_id = $1 AND atividade_id = $2
      `, [aluno_id, atividade_id])

      if (existente) {
        await queryOne(`
          UPDATE notas SET nota = $1 WHERE aluno_id = $2 AND atividade_id = $3
        `, [nota, aluno_id, atividade_id])
      } else {
        await queryOne(`
          INSERT INTO notas (atividade_id, aluno_id, nota)
          VALUES ($1, $2, $3)
        `, [atividade_id, aluno_id, nota])
      }
    }

    // Grava a entrega, só se a atividade for do tipo questionário
    if (atividade.eh_questionario) {
      const existenteEntrega = await queryOne(`
        SELECT id FROM entregas_questionario WHERE aluno_id = $1 AND atividade_id = $2
      `, [aluno_id, atividade_id])

      const entregueValor = entregue ? 1 : 0
      const dataValor = entregue ? (data_entrega || new Date().toISOString().split('T')[0]) : null

      if (existenteEntrega) {
        await queryOne(`
          UPDATE entregas_questionario SET entregue = $1, data_entrega = $2
          WHERE aluno_id = $3 AND atividade_id = $4
        `, [entregueValor, dataValor, aluno_id, atividade_id])
      } else {
        await queryOne(`
          INSERT INTO entregas_questionario (atividade_id, aluno_id, entregue, data_entrega)
          VALUES ($1, $2, $3, $4)
        `, [atividade_id, aluno_id, entregueValor, dataValor])
      }
    }
  }

  return NextResponse.json({ ok: true })
}