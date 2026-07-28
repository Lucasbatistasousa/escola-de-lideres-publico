import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

function normalizarTelefone(telefone: string) {
  return telefone.replace(/\D/g, '')
}

async function gerarCodigoMatricula() {
  const ultimo = await queryOne(`
    SELECT codigo_matricula FROM alunos
    WHERE codigo_matricula IS NOT NULL
    ORDER BY CAST(codigo_matricula AS INTEGER) DESC
    LIMIT 1
  `)

  const proximoNumero = ultimo?.codigo_matricula
    ? parseInt(ultimo.codigo_matricula) + 1
    : 1001

  return String(proximoNumero)
}

export async function GET() {
  const periodo = await queryOne(`
    SELECT * FROM periodos_inscricao
    WHERE ativo = true
      AND data_inicio <= CURRENT_DATE
      AND data_fim >= CURRENT_DATE
    LIMIT 1
  `)

  if (!periodo) {
    return NextResponse.json({ aberto: false })
  }

  const turmas = await query(`
    SELECT t.id, t.nome, i.nome AS igreja_nome
    FROM turmas t
    JOIN igrejas i ON i.id = t.igreja_id
    WHERE i.ativo = 1
    ORDER BY i.nome, t.nome
  `)

  return NextResponse.json({ aberto: true, periodo, turmas })
}

export async function POST(request: NextRequest) {
  try {
    const periodo = await queryOne(`
      SELECT * FROM periodos_inscricao
      WHERE ativo = true
        AND data_inicio <= CURRENT_DATE
        AND data_fim >= CURRENT_DATE
      LIMIT 1
    `)

    if (!periodo) {
      return NextResponse.json({ erro: 'Inscrições encerradas.' }, { status: 400 })
    }

    const {
      nome_completo,
      telefone,
      nome_lider,
      celula,
      turma_id,
      data_encontro,
      comprovante_url,
      comprovante_nome,
    } = await request.json()

    if (!nome_completo || !telefone || !nome_lider || !celula || !turma_id) {
      return NextResponse.json(
        { erro: 'Preencha todos os campos obrigatórios.' },
        { status: 400 }
      )
    }

    const turma = await queryOne('SELECT * FROM turmas WHERE id = $1', [turma_id])
    if (!turma) {
      return NextResponse.json({ erro: 'Turma não encontrada.' }, { status: 400 })
    }

    // Verifica duplicidade por telefone dentro do período ativo
    const telefoneNormalizado = normalizarTelefone(telefone)
    const inscricaoExistente = await queryOne(`
      SELECT i.id, i.nome_completo, t.nome AS turma_nome, ig.nome AS igreja_nome
      FROM inscricoes i
      JOIN turmas t ON t.id = i.turma_id
      JOIN igrejas ig ON ig.id = t.igreja_id
      WHERE i.periodo_id = $1
        AND i.telefone_normalizado = $2
      LIMIT 1
    `, [periodo.id, telefoneNormalizado])

    if (inscricaoExistente) {
      return NextResponse.json({
        erro: `Esse telefone já está inscrito como "${inscricaoExistente.nome_completo}" na turma ${inscricaoExistente.turma_nome} (${inscricaoExistente.igreja_nome}). Se você acredita que isso é um engano, fale com a secretaria.`
      }, { status: 400 })
    }

    // Gera código de matrícula único
    const codigoMatricula = await gerarCodigoMatricula()

    // Salva a inscrição
    await queryOne(`
      INSERT INTO inscricoes (
        periodo_id, turma_id, nome_completo, telefone, telefone_normalizado,
        nome_lider, celula, data_encontro,
        comprovante_url, comprovante_nome
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `, [
      periodo.id, turma_id, nome_completo, telefone, telefoneNormalizado,
      nome_lider, celula, data_encontro || null,
      comprovante_url, comprovante_nome || null,
    ])

    // Adiciona o aluno na turma já com o código de matrícula
    await queryOne(`
      INSERT INTO alunos (nome, turma_id, celula, codigo_matricula, telefone)
      VALUES ($1, $2, $3, $4, $5)
    `, [nome_completo, turma_id, celula, codigoMatricula, telefone])

    return NextResponse.json({ ok: true, codigo_matricula: codigoMatricula })

  } catch (error) {
    console.error(error)
    return NextResponse.json({ erro: 'Erro ao salvar inscrição.' }, { status: 500 })
  }
}