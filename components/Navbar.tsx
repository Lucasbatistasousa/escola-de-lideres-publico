// components/Navbar.tsx
// ============================================================
// Barra de navegação — equivalente ao <nav> do base.html
// É um componente React reutilizável em todas as páginas
// ============================================================

'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Home, Users, Church, LogOut, Menu, X,
  User, ChevronDown, BookOpen, ClipboardList, GraduationCap, Users2, BookText, Settings
} from 'lucide-react'

type Props = {
  usuario: {
    nome: string
    perfil: string
    perfil_atual: string | null
  }
}

export default function Navbar({ usuario }: Props) {
  const [menuAberto, setMenuAberto] = useState(false)
  const [cadastrosAberto, setCadastrosAberto] = useState(false)
  const cadastrosRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  async function handleLogout(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.replace('/login')
  }

  // Fecha o dropdown de Cadastros ao clicar fora dele
  useEffect(() => {
    function handleClickFora(e: MouseEvent) {
      if (cadastrosRef.current && !cadastrosRef.current.contains(e.target as Node)) {
        setCadastrosAberto(false)
      }
    }
    document.addEventListener('mousedown', handleClickFora)
    return () => document.removeEventListener('mousedown', handleClickFora)
  }, [])

  const podeVerUsuarios = ['superadmin', 'diretor', 'coordenador']
    .includes(usuario.perfil === 'superadmin'
      ? 'superadmin'
      : usuario.perfil_atual || '')

  const podeVerCadastros = ['superadmin', 'diretor', 'coordenador', 'secretaria']
    .includes(usuario.perfil === 'superadmin'
      ? 'superadmin'
      : usuario.perfil_atual || '')

  const eSuperadmin = usuario.perfil === 'superadmin'

  const corPerfil: Record<string, string> = {
    superadmin  : 'bg-purple-600',
    diretor     : 'bg-yellow-600',
    coordenador : 'bg-blue-600',
    secretaria  : 'bg-indigo-600',
    professor   : 'bg-[#2D6A2D]',
  }
  const perfil = eSuperadmin ? 'superadmin' : (usuario.perfil_atual || '')
  const corBadge = corPerfil[perfil] || 'bg-[#6B4C2A]'

  return (
    <nav className="bg-[#2D6A2D] text-white px-4 py-3 shadow-md">

      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg shrink-0 whitespace-nowrap">
          <BookOpen size={22} className="text-[#7ABF6E] shrink-0" />
          Gestão de Turmas
        </Link>

        {/* Botão hamburguer mobile */}
        <button
          onClick={() => setMenuAberto(!menuAberto)}
          className="lg:hidden p-1 focus:outline-none shrink-0">
          {menuAberto
            ? <X size={24} />
            : <Menu size={24} />
          }
        </button>

        {/* Links desktop */}
        <div className="hidden lg:flex items-center gap-3 xl:gap-4 text-sm font-medium whitespace-nowrap">
          <Link href="/"
            className="flex items-center gap-1.5 hover:text-[#7ABF6E] transition">
            <Home size={16} />
            Início
          </Link>

          <Link href="/turmas"
            className="flex items-center gap-1.5 hover:text-[#7ABF6E] transition">
            <BookOpen size={16} />
            Turmas
          </Link>

          <Link href="/inscricoes"
            className="flex items-center gap-1.5 hover:text-[#7ABF6E] transition">
            <ClipboardList size={16} />
            Inscrições
          </Link>

          <Link href="/formatura"
            className="flex items-center gap-1.5 hover:text-[#7ABF6E] transition">
            <GraduationCap size={16} />
            Formatura
          </Link>

          {/* Dropdown Cadastros */}
          {podeVerCadastros && (
            <div className="relative" ref={cadastrosRef}>
              <button
                onClick={() => setCadastrosAberto(a => !a)}
                className="flex items-center gap-1.5 hover:text-[#7ABF6E] transition"
              >
                <Settings size={16} />
                Cadastros
                <ChevronDown size={14} className={`transition-transform ${cadastrosAberto ? 'rotate-180' : ''}`} />
              </button>

              {cadastrosAberto && (
                <div className="absolute right-0 top-full mt-2 bg-white text-gray-700 rounded-xl shadow-lg
                                border border-gray-200 py-2 w-48 z-50">
                  {podeVerUsuarios && (
                    <Link href="/usuarios" onClick={() => setCadastrosAberto(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 transition">
                      <Users size={15} />
                      Usuários
                    </Link>
                  )}
                  {eSuperadmin && (
                    <Link href="/igrejas" onClick={() => setCadastrosAberto(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 transition">
                      <Church size={15} />
                      Igrejas
                    </Link>
                  )}
                  <Link href="/celulas" onClick={() => setCadastrosAberto(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 transition">
                    <Users2 size={15} />
                    Células
                  </Link>
                  <Link href="/materias" onClick={() => setCadastrosAberto(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 transition">
                    <BookText size={15} />
                    Matérias
                  </Link>
                </div>
              )}
            </div>
          )}

          {!eSuperadmin && (
            <Link href="/selecionar-igreja"
              className="flex items-center gap-1.5 hover:text-[#7ABF6E] transition">
              <ChevronDown size={16} />
              Trocar Igreja
            </Link>
          )}

          <Link href="/minha-conta"
            className="flex items-center gap-2 hover:opacity-80 transition">
            <User size={16} />
            <span>{usuario.nome}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full text-white ${corBadge}`}>
              {perfil}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 bg-white text-[#2D6A2D]
                      px-3 py-1 rounded-lg hover:bg-gray-100 transition font-semibold shrink-0">
            <LogOut size={15} />
            Sair
          </button>
        </div>

      </div>

      {/* Menu mobile/tablet */}
      {menuAberto && (
        <div className="lg:hidden mt-3 border-t border-green-700 pt-3
                        flex flex-col gap-1 max-w-6xl mx-auto">

          <Link href="/" onClick={() => setMenuAberto(false)}
            className="flex items-center gap-2 py-2 px-2 rounded-lg
                       hover:bg-green-800 transition">
            <Home size={16} />
            Início
          </Link>

          <Link href="/turmas" onClick={() => setMenuAberto(false)}
            className="flex items-center gap-2 py-2 px-2 rounded-lg
                       hover:bg-green-800 transition">
            <BookOpen size={16} />
            Turmas
          </Link>

          <Link href="/inscricoes" onClick={() => setMenuAberto(false)}
            className="flex items-center gap-2 py-2 px-2 rounded-lg hover:bg-green-800 transition">
            <ClipboardList size={16} />
            Inscrições
          </Link>

          <Link href="/formatura" onClick={() => setMenuAberto(false)}
            className="flex items-center gap-2 py-2 px-2 rounded-lg hover:bg-green-800 transition">
            <GraduationCap size={16} />
            Formatura
          </Link>

          {podeVerCadastros && (
            <>
              <p className="text-xs text-green-300 uppercase tracking-wide px-2 mt-2 mb-1">Cadastros</p>

              {podeVerUsuarios && (
                <Link href="/usuarios" onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-2 py-2 px-2 rounded-lg
                             hover:bg-green-800 transition">
                  <Users size={16} />
                  Usuários
                </Link>
              )}

              {eSuperadmin && (
                <Link href="/igrejas" onClick={() => setMenuAberto(false)}
                  className="flex items-center gap-2 py-2 px-2 rounded-lg
                             hover:bg-green-800 transition">
                  <Church size={16} />
                  Igrejas
                </Link>
              )}

              <Link href="/celulas" onClick={() => setMenuAberto(false)}
                className="flex items-center gap-2 py-2 px-2 rounded-lg hover:bg-green-800 transition">
                <Users2 size={16} />
                Células
              </Link>

              <Link href="/materias" onClick={() => setMenuAberto(false)}
                className="flex items-center gap-2 py-2 px-2 rounded-lg hover:bg-green-800 transition">
                <BookText size={16} />
                Matérias
              </Link>
            </>
          )}

          {!eSuperadmin && (
            <Link href="/selecionar-igreja" onClick={() => setMenuAberto(false)}
              className="flex items-center gap-2 py-2 px-2 rounded-lg
                         hover:bg-green-800 transition mt-2">
              <ChevronDown size={16} />
              Trocar Igreja
            </Link>
          )}

          <Link href="/minha-conta" onClick={() => setMenuAberto(false)}
            className="flex items-center gap-2 py-2 px-2 rounded-lg
                       hover:bg-green-800 transition">
            <User size={16} />
            <span>{usuario.nome}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full text-white ${corBadge}`}>
              {perfil}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 py-2 px-2 rounded-lg
                      bg-white text-[#2D6A2D] font-semibold mt-1
                      hover:bg-gray-100 transition w-fit">
            <LogOut size={16} />
            Sair
          </button>

        </div>
      )}

    </nav>
  )
}