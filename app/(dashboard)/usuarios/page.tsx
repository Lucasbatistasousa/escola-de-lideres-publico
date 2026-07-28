// app/(dashboard)/usuarios/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { Users, Plus, X, KeyRound } from 'lucide-react'
import { useRouter } from 'next/navigation'

type Usuario = {
  id: number
  nome: string
  email: string
  perfil: string
  perfil_igreja?: string
  igrejas_info?: string
}

type Igreja = {
  id: number
  nome: string
}

export default function UsuariosPage() {
  const router = useRouter()
  const [usuarios, setUsuarios]         = useState<Usuario[]>([])
  const [igrejas, setIgrejas]           = useState<Igreja[]>([])
  const [loading, setLoading]           = useState(true)
  const [modalAberto, setModalAberto]   = useState(false)
  const [vinculando, setVinculando]     = useState(false)
  const [erro, setErro]                 = useState('')
  const [sucesso, setSucesso]           = useState('')
  const [senhaResetada, setSenhaResetada] = useState<{ nome: string; senha: string } | null>(null)

  // Formulário novo usuário
  const [nome, setNome]         = useState('')
  const [email, setEmail]       = useState('')
  const [senha, setSenha]       = useState('')
  const [perfil, setPerfil]     = useState('')
  const [igrejaSel, setIgrejaSel] = useState('')

  useEffect(() => {
    carregarUsuarios()
    carregarIgrejas()
  }, [])

  async function carregarUsuarios() {
    const res = await fetch('/api/usuarios')
    const data = await res.json()
    if (!res.ok) {
      router.push('/')
      return
    }
    setUsuarios(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  async function carregarIgrejas() {
    const res = await fetch('/api/igrejas')
    const data = await res.json()
    setIgrejas(data)
  }

  async function criarUsuario(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    const res = await fetch('/api/usuarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome, email, senha, perfil,
        igreja_id: igrejaSel || undefined
      })
    })

    const data = await res.json()

    if (!res.ok) {
      setErro(data.erro)
      return
    }

    setSucesso('Usuário criado com sucesso!')
    setModalAberto(false)
    setNome(''); setEmail(''); setSenha(''); setPerfil(''); setIgrejaSel('')
    carregarUsuarios()
    setTimeout(() => setSucesso(''), 3000)
  }

  async function deletarUsuario(id: number) {
    if (!confirm('Remover este usuário?')) return

    await fetch(`/api/usuarios/${id}`, { method: 'DELETE' })
    carregarUsuarios()
  }

  async function resetarSenha(id: number, nome: string) {
    if (!confirm(`Resetar a senha de ${nome}? Uma nova senha temporária será gerada.`)) return

    const res = await fetch(`/api/usuarios/${id}/resetar-senha`, { method: 'POST' })
    const data = await res.json()

    if (res.ok) {
      setSenhaResetada({ nome, senha: data.senha_temporaria })
    } else {
      alert('Erro ao resetar senha.')
    }
  }

  // Cores dos badges de perfil
  const corPerfil: Record<string, string> = {
    superadmin  : 'bg-purple-100 text-purple-700',
    diretor     : 'bg-yellow-100 text-yellow-700',
    coordenador : 'bg-blue-100 text-blue-600',
    secretaria  : 'bg-indigo-100 text-indigo-600',
    professor   : 'bg-green-100 text-green-700',
    usuario     : 'bg-gray-100 text-gray-500',
  }

  return (
    <div>

      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <a href="/" className="text-sm text-gray-400 hover:text-verde-escuro transition">
            ← Voltar para Início
          </a>
          <h1 className="text-2xl font-bold text-marrom mt-1">Usuários</h1>
          <p className="text-gray-500 text-sm mt-1">Gerencie os usuários do sistema</p>
        </div>
        <button
          onClick={() => setModalAberto(true)}
          className="flex items-center gap-2 bg-verde-escuro text-white
                     px-4 py-2 rounded-lg font-semibold text-sm
                     hover:bg-opacity-90 transition">
          <Plus size={16} />
          Novo Usuário
        </button>
      </div>

      {/* Mensagens */}
      {sucesso && (
        <div className="bg-green-100 text-green-700 border border-green-300
                        px-4 py-3 rounded-lg text-sm mb-4">
          {sucesso}
        </div>
      )}

      {/* Lista */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">Carregando...</div>
      ) : usuarios.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Users size={48} className="mx-auto mb-4 opacity-30" />
          <div className="font-semibold text-lg">Nenhum usuário cadastrado</div>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          {usuarios.map((u, i) => {
            const perfilExibir = u.perfil === 'superadmin'
              ? 'superadmin'
              : u.perfil_igreja || u.perfil
            const cor = corPerfil[perfilExibir] || 'bg-gray-100 text-gray-500'

            return (
              <div key={u.id}
                className={`flex items-center justify-between px-6 py-4
                            hover:bg-gray-50 transition
                            ${i < usuarios.length - 1 ? 'border-b border-gray-100' : ''}`}>

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-verde-claro text-white
                                  flex items-center justify-center font-bold text-sm shrink-0">
                    {u.nome[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-gray-700 truncate">{u.nome}</div>
                    <div className="text-sm text-gray-400 truncate">{u.email}</div>
                    {u.igrejas_info && (
                      <div className="text-xs text-gray-400 truncate">{u.igrejas_info}</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full ${cor}`}>
                    {perfilExibir}
                  </span>
                  <button
                    onClick={() => resetarSenha(u.id, u.nome)}
                    title="Resetar senha"
                    className="text-gray-400 hover:text-[#2D6A2D] transition px-2">
                    <KeyRound size={16} />
                  </button>
                  <button
                    onClick={() => deletarUsuario(u.id)}
                    className="text-red-400 hover:text-red-600 transition px-2">
                    <X size={16} />
                  </button>
                </div>

              </div>
            )
          })}
        </div>
      )}

      {/* Modal novo usuário */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black bg-opacity-40
                        flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">

            <h2 className="text-xl font-bold text-marrom mb-6">Novo Usuário</h2>

            {erro && (
              <div className="bg-red-100 text-red-700 border border-red-300
                              px-4 py-3 rounded-lg text-sm mb-4">
                {erro}
              </div>
            )}

            <form onSubmit={criarUsuario} className="flex flex-col gap-4">

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Nome completo
                </label>
                <input type="text" value={nome} onChange={e => setNome(e.target.value)}
                  required placeholder="Ex: João da Silva"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Email
                </label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  required placeholder="joao@email.com"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
                <p className="text-xs text-gray-400 mt-1">
                  Se o email já existir, o usuário será vinculado a esta igreja.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Senha
                </label>
                <input type="password" value={senha} onChange={e => setSenha(e.target.value)}
                  required placeholder="Mínimo 6 caracteres"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Perfil
                </label>
                <select value={perfil} onChange={e => setPerfil(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white">
                  <option value="">Selecione um perfil</option>
                  <option value="diretor">Diretor</option>
                  <option value="coordenador">Coordenador</option>
                  <option value="secretaria">Secretaria</option>
                  <option value="professor">Professor</option>
                </select>
              </div>

              {igrejas.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">
                    Igreja
                  </label>
                  <select value={igrejaSel} onChange={e => setIgrejaSel(e.target.value)}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white">
                    <option value="">Selecione uma igreja</option>
                    {igrejas.map(i => (
                      <option key={i.id} value={i.id}>{i.nome}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-3 justify-end mt-2">
                <button type="button"
                  onClick={() => { setModalAberto(false); setErro('') }}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm
                             text-gray-600 hover:bg-gray-50 transition">
                  Cancelar
                </button>
                <button type="submit"
                  className="bg-verde-escuro text-white px-4 py-2 rounded-lg
                             text-sm font-semibold hover:bg-opacity-90 transition">
                  Criar
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Modal senha resetada */}
      {senhaResetada && (
        <div className="fixed inset-0 bg-black bg-opacity-40
                        flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md text-center">
            <KeyRound size={40} className="text-[#2D6A2D] mx-auto mb-4" />
            <h2 className="text-xl font-bold text-[#6B4C2A] mb-2">Senha Resetada</h2>
            <p className="text-sm text-gray-500 mb-4">
              Nova senha temporária para <strong>{senhaResetada.nome}</strong>:
            </p>
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-5">
              <p className="text-2xl font-bold text-[#2D6A2D] tracking-widest">
                {senhaResetada.senha}
              </p>
            </div>
            <p className="text-xs text-gray-400 mb-5">
              Anote ou copie essa senha agora — ela não será mostrada novamente. Repasse ao usuário e oriente a trocar a senha em Minha Conta após o primeiro acesso.
            </p>
            <button
              onClick={() => setSenhaResetada(null)}
              className="w-full bg-[#2D6A2D] text-white py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition">
              Entendi
            </button>
          </div>
        </div>
      )}

    </div>
  )
}