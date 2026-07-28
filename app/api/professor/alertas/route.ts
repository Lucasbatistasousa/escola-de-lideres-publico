import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getUsuarioLogado } from '@/lib/auth'

export async function GET() {
  const usuario = await getUsuarioLogado()
  if (!usuario) return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })

  // Só professores recebem esse alerta
  if (usuario.perfil_atual !== 'professor') {
    return NextResponse.json({ alertas: [] })
  }

  // Busca turmas do professor com prazo definido
  const turmas = await query(`
    SELECT t.id, t.nome, t.prazo_notas
    FROM turmas t
    JOIN professor_turmas pt ON pt.turma_id = t.id
    WHERE pt.professor_id = $1
      AND pt.ativo = 1
      AND t.prazo_notas IS NOT NULL
      AND t.prazo_notas >= CURRENT_DATE - INTERVAL '30 days'
  `, [usuario.id])

  const alertas = []

  for (const turma of turmas) {
    // Verifica se existe atividade sem nota lançada para algum aluno
    const pendencias = await query(`
      SELECT COUNT(*) AS total
      FROM alunos a
      JOIN atividades at ON at.turma_id = a.turma_id
      LEFT JOIN notas n ON n.atividade_id = at.id AND n.aluno_id = a.id
      WHERE a.turma_id = $1
        AND n.id IS NULL
    `, [turma.id])

    const totalPendente = parseInt(pendencias[0]?.total || '0')

    if (totalPendente > 0) {
      const hoje = new Date()
      const prazo = new Date(turma.prazo_notas)
      const diffDias = Math.ceil((prazo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))

      alertas.push({
        turma_id: turma.id,
        turma_nome: turma.nome,
        prazo_notas: turma.prazo_notas,
        dias_restantes: diffDias,
        vencido: diffDias < 0,
        notas_pendentes: totalPendente,
      })
    }
  }

  return NextResponse.json({ alertas })
}