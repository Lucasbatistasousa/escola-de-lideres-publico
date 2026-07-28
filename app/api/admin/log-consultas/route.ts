import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getUsuarioLogado, eSuperadmin } from '@/lib/auth'

export async function GET() {
  const usuario = await getUsuarioLogado()
  if (!usuario || !eSuperadmin(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  // Agrupa por IP, mostrando quantas tentativas e quantas falharam
  const resumoPorIp = await query(`
    SELECT
      ip,
      COUNT(*) AS total_tentativas,
      COUNT(*) FILTER (WHERE encontrado = false) AS tentativas_erradas,
      MAX(criado_em) AS ultima_tentativa
    FROM log_consultas_matricula
    WHERE criado_em >= NOW() - INTERVAL '7 days'
    GROUP BY ip
    HAVING COUNT(*) FILTER (WHERE encontrado = false) > 3
    ORDER BY tentativas_erradas DESC
  `)

  return NextResponse.json(resumoPorIp)
}