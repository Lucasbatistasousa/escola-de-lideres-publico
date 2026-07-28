import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado } from '@/lib/auth'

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

  const turmaId = parseInt(id)

  // Busca todas as matérias que já tiveram chamada nesta turma
  const materiasComChamada = await query(`
    SELECT DISTINCT m.id, m.nome
    FROM chamadas c
    JOIN materias m ON m.id = c.materia_id
    WHERE c.turma_id = $1
    ORDER BY m.nome
  `, [turmaId])

  const alunos = await query('SELECT * FROM alunos WHERE turma_id = $1 ORDER BY nome', [turmaId])

  // Para cada matéria, monta o histórico de chamadas e a frequência por aluno separadamente
  const resultadoPorMateria = await Promise.all(materiasComChamada.map(async (materia) => {
    const chamadas = await query(`
      SELECT c.id, c.data, c.horario, u.nome AS professor_nome
      FROM chamadas c
      JOIN usuarios u ON u.id = c.professor_id
      WHERE c.turma_id = $1 AND c.materia_id = $2
      ORDER BY c.data DESC, c.horario DESC
    `, [turmaId, materia.id])

    const chamadasDetalhadas = await Promise.all(chamadas.map(async (c) => {
      const presencas = await query(`
        SELECT a.nome AS aluno_nome, p.presente, p.tipo
        FROM presencas p
        JOIN alunos a ON a.id = p.aluno_id
        WHERE p.chamada_id = $1
        ORDER BY a.nome
      `, [c.id])
      const total = presencas.length
      const presentes = presencas.filter(p => p.presente).length
      return { ...c, presencas, total, presentes, porcentagem: total > 0 ? Math.round(presentes / total * 100) : 0 }
    }))

    const frequencia = await Promise.all(alunos.map(async (aluno) => {
      const totalChamadas = chamadas.length
      if (totalChamadas === 0) return null
      const presencasAluno = await queryOne(`
        SELECT COUNT(*) AS total
        FROM presencas p
        JOIN chamadas c ON c.id = p.chamada_id
        WHERE p.aluno_id = $1 AND p.presente = 1 AND c.turma_id = $2 AND c.materia_id = $3
      `, [aluno.id, turmaId, materia.id])
      const totalPresentes = parseInt(presencasAluno.total)
      return { nome: aluno.nome, presentes: totalPresentes, total: totalChamadas, porcentagem: Math.round(totalPresentes / totalChamadas * 100) }
    }))

    return {
      materia_id: materia.id,
      materia_nome: materia.nome,
      chamadas: chamadasDetalhadas,
      frequencia: frequencia.filter(Boolean).sort((a, b) => a!.porcentagem - b!.porcentagem),
    }
  }))

  return NextResponse.json({ materias: resultadoPorMateria })
}