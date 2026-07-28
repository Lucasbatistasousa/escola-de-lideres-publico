// app/(auth)/login/page.tsx
// ============================================================
// Página de login — equivalente ao templates/login.html
// No Next.js as páginas são componentes React
// ============================================================

'use client'
// 'use client' significa que esse componente roda no navegador
// Precisamos disso porque usamos useState e eventos de clique

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  // useState é equivalente a uma variável que quando muda
  // atualiza a tela automaticamente
  const [email, setEmail]     = useState('')
  const [senha, setSenha]     = useState('')
  const [erro, setErro]       = useState('')
  const [loading, setLoading] = useState(false)
  const [verSenha, setVerSenha] = useState(false)

  const router = useRouter()
  // useRouter permite redirecionar para outras páginas

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    // e.preventDefault() impede o formulário de recarregar a página
    // equivalente ao return redirect() do Flask

    setLoading(true)
    setErro('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha })
        // Envia email e senha como JSON para a API
      })

      const data = await response.json()

      if (!response.ok) {
        setErro(data.erro || 'Erro ao fazer login')
        return
      }

      // Login OK — verifica se precisa selecionar igreja
      if (data.precisaSelecionarIgreja) {
        router.push('/selecionar-igreja')
      } else {
        router.push('/')
      }
      router.refresh()

    } catch {
      setErro('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white shadow-lg rounded-2xl p-8 w-full max-w-md">

        {/* Cabeçalho */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏫</div>
          <h1 className="text-2xl font-bold text-[#2D6A2D]">
            Escola de Líderes
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Faça login para continuar
          </p>
        </div>

        {/* Mensagem de erro */}
        {erro && (
          <div className="bg-red-100 text-red-700 border border-red-300
                          px-4 py-3 rounded-lg text-sm mb-4">
            {erro}
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleLogin} className="flex flex-col gap-4">

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="seu@email.com"
              className="w-full border border-gray-300 rounded-lg px-4 py-2
                         focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">
              Senha
            </label>
            <div className="relative">
              <input
                type={verSenha ? 'text' : 'password'}
                value={senha}
                onChange={e => setSenha(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full border border-gray-300 rounded-lg px-4 py-2
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]
                           text-sm pr-10"
              />
              <button
                type="button"
                onClick={() => setVerSenha(!verSenha)}
                className="absolute right-3 top-1/2 -translate-y-1/2
                          text-gray-400 hover:text-gray-600 transition">
                {verSenha ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-[#2D6A2D] text-white py-2 rounded-lg font-semibold
                       hover:bg-opacity-90 transition mt-2 disabled:opacity-50">
            {loading ? 'Entrando...' : 'Entrar'}
          </button>

        </form>

      </div>
    </div>
  )
}