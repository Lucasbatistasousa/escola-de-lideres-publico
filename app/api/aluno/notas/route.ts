import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const codigo = searchParams.get('codigo')

  if (!codigo) {
    return NextResponse.json({ erro: 'Informe o número de matrícula.' }, { status: 400 })
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'desconhecido'

  const aluno = await queryOne(`
    SELECT a.id, a.nome, a.codigo_matricula, t.nome AS turma_nome, t.id AS turma_id,
           i.nome AS igreja_nome
    FROM alunos a
    JOIN turmas t ON t.id = a.turma_id
    JOIN igrejas i ON i.id = t.igreja_id
    WHERE a.codigo_matricula = $1
  `, [codigo.trim()])

  await queryOne(`
    INSERT INTO log_consultas_matricula (codigo_buscado, encontrado, ip)
    VALUES ($1, $2, $3)
  `, [codigo.trim(), !!aluno, ip])

  if (!aluno) {
    return NextResponse.json({ erro: 'Número de matrícula não encontrado.' }, { status: 404 })
  }

  // Notas por atividade, agrupadas por matéria via professor_turmas
  const notas = await query(`
    SELECT at.nome AS atividade_nome, at.pontuacao_max, n.nota,
           m.id AS materia_id, m.nome AS materia_nome
    FROM atividades at
    JOIN professor_turmas pt ON pt.professor_id = at.professor_id
                             AND pt.turma_id = at.turma_id
                             AND pt.ativo = 1
    JOIN materias m ON m.id = pt.materia_id
    LEFT JOIN notas n ON n.atividade_id = at.id AND n.aluno_id = $1
    WHERE at.turma_id = $2
    ORDER BY m.nome, at.criado_em
  `, [aluno.id, aluno.turma_id])

  // Agrupa por matéria
  const materiasMap: Record<string, { materia: string; pontos: number; max: number; atividades: any[] }> = {}
  for (const n of notas) {
    if (!materiasMap[n.materia_nome]) {
      materiasMap[n.materia_nome] = { materia: n.materia_nome, pontos: 0, max: 0, atividades: [] }
    }
    materiasMap[n.materia_nome].pontos += Number(n.nota ?? 0)
    materiasMap[n.materia_nome].max += Number(n.pontuacao_max)
    materiasMap[n.materia_nome].atividades.push({
      atividade_nome: n.atividade_nome,
      pontuacao_max: Number(n.pontuacao_max),
      nota: n.nota,
    })
  }
  const materias = Object.values(materiasMap)

  const totalPontos = materias.reduce((acc, m) => acc + m.pontos, 0)
  const totalMaximo = materias.reduce((acc, m) => acc + m.max, 0)

  // Chamadas separadas por matéria
  const chamadasRaw = await query(`
    SELECT c.data, c.horario, c.materia_id, m.nome AS materia_nome, p.presente, p.tipo
    FROM chamadas c
    JOIN materias m ON m.id = c.materia_id
    LEFT JOIN presencas p ON p.chamada_id = c.id AND p.aluno_id = $1
    WHERE c.turma_id = $2
    ORDER BY m.nome, c.data DESC, c.horario DESC
  `, [aluno.id, aluno.turma_id])

  // Agrupa chamadas por matéria
  const chamadasPorMateriaMap: Record<string, { materia_nome: string; chamadas: any[] }> = {}
  for (const c of chamadasRaw) {
    if (!chamadasPorMateriaMap[c.materia_nome]) {
      chamadasPorMateriaMap[c.materia_nome] = { materia_nome: c.materia_nome, chamadas: [] }
    }
    chamadasPorMateriaMap[c.materia_nome].chamadas.push(c)
  }
  const chamadasPorMateria = Object.values(chamadasPorMateriaMap)

  const totalChamadas = chamadasRaw.length
  const totalPresencas = chamadasRaw.filter(c => c.presente).length
  const porcentagemFrequencia = totalChamadas > 0
    ? Math.round((totalPresencas / totalChamadas) * 100)
    : 0

  return NextResponse.json({
    aluno: {
      nome: aluno.nome,
      codigo_matricula: aluno.codigo_matricula,
      turma_nome: aluno.turma_nome,
      igreja_nome: aluno.igreja_nome,
    },
    materias,
    totalPontos,
    totalMaximo,
    chamadasPorMateria,
    chamadas: chamadasRaw,
    totalChamadas,
    totalPresencas,
    porcentagemFrequencia,
  })
}