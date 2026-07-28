import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'

export async function GET() {
  const materias = await query(
    `SELECT id, nome FROM materias WHERE ativo = true ORDER BY nome`
  )
  return NextResponse.json(materias)
}

export async function POST(request: NextRequest) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { nome } = await request.json()
  if (!nome?.trim()) {
    return NextResponse.json({ erro: 'Nome da matéria é obrigatório' }, { status: 400 })
  }

  try {
    await queryOne(`INSERT INTO materias (nome) VALUES ($1)`, [nome.trim()])
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    if (error.code === '23505') {
      return NextResponse.json({ erro: 'Já existe uma matéria com esse nome.' }, { status: 400 })
    }
    throw error
  }
}