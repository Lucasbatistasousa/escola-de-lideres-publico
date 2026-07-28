// app/(dashboard)/layout.tsx
// ============================================================
// Layout compartilhado por todas as páginas do dashboard.
// Equivalente ao base.html do Flask — a navbar aparece
// em todas as páginas sem precisar repetir.
// ============================================================

import { redirect } from 'next/navigation'
import { getUsuarioLogado } from '@/lib/auth'
import Navbar from '@/components/Navbar'
import BotaoAjudaProfessor from '@/components/BotaoAjudaProfessor'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Busca o usuário logado
  const usuario = await getUsuarioLogado()

  // Se não estiver logado redireciona para o login
  if (!usuario) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar usuario={usuario} />
      <main className="max-w-4xl mx-auto px-4 py-6">
        {children}
      </main>
      {usuario.perfil_atual && ['professor', 'coordenador', 'diretor', 'secretaria'].includes(usuario.perfil_atual) && (
        <BotaoAjudaProfessor />
      )}
    </div>
  )
}