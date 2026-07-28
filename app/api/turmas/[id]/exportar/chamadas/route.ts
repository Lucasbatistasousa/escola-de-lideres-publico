import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario) return new NextResponse('Sem permissão', { status: 403 })

  const { id } = await params
  const turmaId = parseInt(id)

  const turma   = await queryOne('SELECT * FROM turmas WHERE id = $1', [turmaId])
  const chamadas = await query('SELECT * FROM chamadas WHERE turma_id = $1 ORDER BY data', [turmaId])
  const alunos  = await query('SELECT * FROM alunos WHERE turma_id = $1 ORDER BY nome', [turmaId])

  const linhas: string[] = []

  // Cabeçalho
  const cabecalho = ['Aluno', ...chamadas.map(c => {
    const [ano, mes, dia] = c.data.split('-')
    return `${dia}/${mes}/${ano}`
  }), 'Total Presenças', '% Frequência']
  linhas.push(cabecalho.join(';'))

  for (const aluno of alunos) {
    const linha = [aluno.nome]
    let totalPresentes = 0

    for (const chamada of chamadas) {
      const presenca = await queryOne(
        'SELECT presente FROM presencas WHERE chamada_id = $1 AND aluno_id = $2',
        [chamada.id, aluno.id]
      )
      if (!presenca) {
        linha.push('-')
      } else if (presenca.presente) {
        linha.push('P')
        totalPresentes++
      } else {
        linha.push('F')
      }
    }

    const pct = chamadas.length > 0
      ? `${Math.round(totalPresentes / chamadas.length * 100)}%`
      : '-'
    linha.push(String(totalPresentes), pct)
    linhas.push(linha.join(';'))
  }

  const csv = '\uFEFF' + linhas.join('\n')
  const hoje = new Date().toISOString().split('T')[0]

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="chamadas_${turma.nome}_${hoje}.csv"`
    }
  })
}