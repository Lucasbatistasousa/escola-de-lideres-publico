'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, KeyRound, Save, User } from 'lucide-react'

type Usuario = {
  nome: string
  email: string
  perfil: string
  perfil_atual: string | null
}

const labelPerfil: Record<string, string> = {
  superadmin: 'Super Admin',
  diretor: 'Diretor',
  coordenador: 'Coordenador',
  secretaria: 'Secretaria',
  professor: 'Professor',
}

export default function MinhaContaPage() {
  const router = useRouter()

  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [sucesso, setSucesso] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    async function carregar() {
      const res = await fetch('/api/auth/me')
      if (!res.ok) {
        router.push('/login')
        return
      }
      const data = await res.json()
      setUsuario(data)
    }
    carregar()
  }, [router])

  async function salvar() {
    setErro('')
    setSucesso('')

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      setErro('Preencha todos os campos.')
      return
    }

    if (novaSenha !== confirmarSenha) {
      setErro('A nova senha e a confirmação não coincidem.')
      return
    }

    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter ao menos 6 caracteres.')
      return
    }

    setSalvando(true)
    const res = await fetch('/api/auth/minha-conta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senha_atual: senhaAtual, nova_senha: novaSenha }),
    })

    const data = await res.json()

    if (res.ok) {
      setSucesso('Senha alterada com sucesso!')
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmarSenha('')
    } else {
      setErro(data.erro || 'Erro ao alterar senha.')
    }
    setSalvando(false)
  }

  if (!usuario) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Carregando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-lg mx-auto">

        {/* Cabeçalho */}
        <div className="flex items-center gap-3 mb-7">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-xl hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft size={20} className="text-gray-600" />
          </button>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Configurações</p>
            <h1 className="text-xl font-bold text-gray-800">Minha Conta</h1>
          </div>
        </div>

        {/* Card de informações */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-verde-escuro flex items-center justify-center">
              <User size={40} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-800 text-lg">{usuario.nome}</p>
              <p className="text-sm text-gray-400">{usuario.email}</p>
              <span className="inline-block mt-1 bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">
                {labelPerfil[usuario.perfil_atual || usuario.perfil] ?? usuario.perfil}
              </span>
            </div>
          </div>
        </div>

        {/* Card trocar senha */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
          <div className="flex items-center gap-2 mb-5">
            <KeyRound size={18} className="text-verde-escuro" />
            <h2 className="text-sm font-semibold text-gray-700">Alterar Senha</h2>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Senha atual
              </label>
              <input
                type="password"
                value={senhaAtual}
                onChange={e => setSenhaAtual(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-verde-claro"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Nova senha
              </label>
              <input
                type="password"
                value={novaSenha}
                onChange={e => setNovaSenha(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-verde-claro"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Confirmar nova senha
              </label>
              <input
                type="password"
                value={confirmarSenha}
                onChange={e => setConfirmarSenha(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-verde-claro mb-3"
              />
            </div>
          </div>

          {/* Mensagens */}
          {erro && (
            <div className="bg-red-100 text-red-600 border border-red-200 px-4 py-3 rounded-xl text-sm mt-4">
              {erro}
            </div>
          )}
          {sucesso && (
            <div className="bg-green-100 text-green-700 border border-green-200 px-4 py-3 rounded-xl text-sm mt-4">
              {sucesso}
            </div>
          )}

          <div className="border-t border-gray-100 pt-4">
            <button
              onClick={salvar}
              disabled={salvando}
              className="w-full flex items-center justify-center gap-2 bg-[#2D6A2D]
                         text-white py-3 rounded-2xl font-semibold text-sm
                         hover:opacity-90 transition disabled:opacity-50"
            >
              <Save size={18} />
              {salvando ? 'Salvando...' : 'Alterar Senha'}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}