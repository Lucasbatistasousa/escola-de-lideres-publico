import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function GET() {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const inscricoes = await query(`
    SELECT
      i.id,
      i.nome_completo,
      i.telefone,
      i.nome_lider,
      i.celula,
      i.data_encontro,
      i.comprovante_url,
      i.comprovante_nome,
      i.criado_em,
      i.status_pagamento,
      t.nome AS turma_nome,
      ig.nome AS igreja_nome,
      p.nome AS periodo_nome
    FROM inscricoes i
    JOIN turmas t ON t.id = i.turma_id
    JOIN igrejas ig ON ig.id = t.igreja_id
    JOIN periodos_inscricao p ON p.id = i.periodo_id
    WHERE ig.id = $1 OR $2 = true
    ORDER BY i.criado_em DESC
  `, [usuario.igreja_atual, usuario.perfil === 'superadmin'])

  // Gera URLs assinadas para os comprovantes
  const inscricoesComUrl = await Promise.all(
    inscricoes.map(async (ins) => {
      if (!ins.comprovante_url) return ins
      const { data } = await supabase.storage
        .from('comprovantes')
        .createSignedUrl(ins.comprovante_url, 60 * 60) // 1 hora
      return { ...ins, comprovante_url_assinada: data?.signedUrl || null }
    })
  )

  return NextResponse.json(inscricoesComUrl)
}