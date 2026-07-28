import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { getUsuarioLogado, podeGerenciarAlunos } from '@/lib/auth'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const usuario = await getUsuarioLogado()
  if (!usuario || !podeGerenciarAlunos(usuario)) {
    return NextResponse.json({ erro: 'Sem permissão' }, { status: 403 })
  }

  const { id } = await params

  try {
    const formData = await request.formData()
    const arquivo = formData.get('comprovante') as File

    if (!arquivo) {
      return NextResponse.json({ erro: 'Nenhum arquivo enviado' }, { status: 400 })
    }

    if (!TIPOS_PERMITIDOS.includes(arquivo.type)) {
      return NextResponse.json({ erro: 'Formato inválido. Envie apenas PDF, JPG ou PNG.' }, { status: 400 })
    }

    const maxSize = 10 * 1024 * 1024
    if (arquivo.size > maxSize) {
      return NextResponse.json({ erro: 'Arquivo muito grande. Máximo 10MB.' }, { status: 400 })
    }

    const ext = arquivo.name.split('.').pop()
    const nomeArquivo = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const bytes = await arquivo.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const { error } = await supabase.storage
      .from('comprovantes')
      .upload(nomeArquivo, buffer, { contentType: arquivo.type, upsert: false })

    if (error) {
      console.error('Erro upload Supabase:', error)
      return NextResponse.json({ erro: 'Erro ao fazer upload.' }, { status: 500 })
    }

    await queryOne(
      `UPDATE inscricoes SET comprovante_url = $1, comprovante_nome = $2 WHERE id = $3`,
      [nomeArquivo, arquivo.name, id]
    )

    return NextResponse.json({ ok: true })

  } catch (error) {
    console.error(error)
    return NextResponse.json({ erro: 'Erro interno.' }, { status: 500 })
  }
}