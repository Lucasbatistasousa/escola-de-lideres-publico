// app/(dashboard)/page.tsx
// Página inicial — equivalente ao templates/index.html

import { redirect } from 'next/navigation'
import { getUsuarioLogado, eSuperadmin, podeGerenciarUsuarios, podeGerenciarAlunos } from '@/lib/auth'
import Link from 'next/link'
import { BookOpen, Users, Church, ClipboardList } from 'lucide-react'
import AlertaNotas from '@/components/AlertaNotas'

export default async function HomePage() {
  const usuario = await getUsuarioLogado()

  if (!usuario) redirect('/login')

  // Se não é superadmin e não tem igreja selecionada
  if (!eSuperadmin(usuario) && !usuario.igreja_atual) {
    redirect('/selecionar-igreja')
  }

  return (
    <div>
      <AlertaNotas />
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#6B4C2A]">
          Olá, {usuario.nome}! 👋
        </h1>
        <p className="text-gray-500 mt-1">
          O que você quer fazer hoje?
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        <Link href="/turmas"
          className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm
                     hover:shadow-md hover:border-[#7ABF6E] transition">
          <BookOpen size={32} className="text-[#2D6A2D] mb-3" />
          <div className="font-semibold text-[#2D6A2D] text-lg">Turmas</div>
          <div className="text-gray-500 text-sm mt-1">
            Gerencie turmas e alunos
          </div>
        </Link>

        {podeGerenciarAlunos(usuario) && (
          <Link href="/inscricoes"
            className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm
                      hover:shadow-md hover:border-[#7ABF6E] transition">
            <ClipboardList size={32} className="text-[#2D6A2D] mb-3" />
            <div className="font-semibold text-[#2D6A2D] text-lg">Inscrições</div>
            <div className="text-gray-500 text-sm mt-1">
              Gerencie inscrições e comprovantes
            </div>
          </Link>
        )}

        {podeGerenciarUsuarios(usuario) && (
          <Link href="/usuarios"
            className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm
                       hover:shadow-md hover:border-[#7ABF6E] transition">
            <Users size={32} className="text-[#2D6A2D] mb-3" />
            <div className="font-semibold text-[#2D6A2D] text-lg">Usuários</div>
            <div className="text-gray-500 text-sm mt-1">
              Gerencie professores e usuários
            </div>
          </Link>
        )}

        {eSuperadmin(usuario) && (
          <Link href="/igrejas"
            className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm
                       hover:shadow-md hover:border-[#7ABF6E] transition">
            <Church size={32} className="text-[#2D6A2D] mb-3" />
            <div className="font-semibold text-[#2D6A2D] text-lg">Igrejas</div>
            <div className="text-gray-500 text-sm mt-1">
              Gerencie as igrejas cadastradas
            </div>
          </Link>
        )}

      </div>
    </div>
  )
}