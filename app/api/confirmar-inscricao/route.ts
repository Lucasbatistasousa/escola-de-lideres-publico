import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const codigo = searchParams.get('codigo')

  if (!codigo) {
    return NextResponse.json({ erro: 'Informe o número de matrícula.' }, { status: 400 })
  }

  const aluno = await queryOne(`
    SELECT a.id, a.nome, a.status, a.turma_destino_id,
           t.nome AS turma_destino_nome, i.nome AS igreja_nome
    FROM alunos a
    LEFT JOIN turmas t ON t.id = a.turma_destino_id
    LEFT JOIN igrejas i ON i.id = t.igreja_id
    WHERE a.codigo_matricula = $1
  `, [codigo.trim()])

  if (!aluno) {
    return NextResponse.json({ erro: 'Número de matrícula não encontrado.' }, { status: 404 })
  }

  if (aluno.status !== 'pendente_confirmacao') {
    return NextResponse.json({
      erro: 'Não há nenhuma confirmação de inscrição pendente para essa matrícula no momento.'
    }, { status: 400 })
  }

  // Verifica se existe período de inscrição ativo
  const periodo = await queryOne(`
    SELECT * FROM periodos_inscricao
    WHERE ativo = true
      AND data_inicio <= CURRENT_DATE
      AND data_fim >= CURRENT_DATE
    LIMIT 1
  `)

  return NextResponse.json({
    aluno: {
      nome: aluno.nome,
      turma_destino_nome: aluno.turma_destino_nome,
      igreja_nome: aluno.igreja_nome,
    },
    periodo_aberto: !!periodo,
  })
}

export async function POST(request: NextRequest) {
  try {
    const {
      codigo_matricula,
      telefone,
      nome_lider,
      celula,
      data_encontro,
      comprovante_url,
      comprovante_nome,
    } = await request.json()

    if (!codigo_matricula || !telefone || !nome_lider) {
      return NextResponse.json({ erro: 'Preencha todos os campos obrigatórios.' }, { status: 400 })
    }

    const aluno = await queryOne(`
      SELECT id, nome, status, turma_destino_id
      FROM alunos
      WHERE codigo_matricula = $1
    `, [codigo_matricula.trim()])

    if (!aluno) {
      return NextResponse.json({ erro: 'Matrícula não encontrada.' }, { status: 404 })
    }

    if (aluno.status !== 'pendente_confirmacao') {
      return NextResponse.json({ erro: 'Não há confirmação pendente para essa matrícula.' }, { status: 400 })
    }

    const periodo = await queryOne(`
      SELECT * FROM periodos_inscricao
      WHERE ativo = true
        AND data_inicio <= CURRENT_DATE
        AND data_fim >= CURRENT_DATE
      LIMIT 1
    `)

    if (!periodo) {
      return NextResponse.json({
        erro: 'Não há período de inscrição aberto no momento. Aguarde a abertura do próximo período para confirmar.'
      }, { status: 400 })
    }

    const telefoneNormalizado = telefone.replace(/\D/g, '')

    // Cria o registro de inscrição vinculado ao período ativo
    await queryOne(`
      INSERT INTO inscricoes (
        periodo_id, turma_id, nome_completo, telefone, telefone_normalizado,
        nome_lider, celula, data_encontro,
        comprovante_url, comprovante_nome
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `, [
      periodo.id, aluno.turma_destino_id, aluno.nome, telefone, telefoneNormalizado,
      nome_lider, celula || null, data_encontro || null,
      comprovante_url || null, comprovante_nome || null,
    ])

    // Move o aluno de fato para a turma de destino
    await queryOne(`
      UPDATE alunos
      SET turma_id = $1, status = 'cursando', turma_destino_id = NULL,
          celula = $2, telefone = $3
      WHERE id = $4
    `, [aluno.turma_destino_id, celula || null, telefone, aluno.id])

    return NextResponse.json({ ok: true })

  } catch (error) {
    console.error(error)
    return NextResponse.json({ erro: 'Erro ao confirmar inscrição.' }, { status: 500 })
  }
}