'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users2, Plus, X } from 'lucide-react'

type Equipe = {
  id: number
  nome: string
}

export default function EquipesPage() {
  const router = useRouter()
  const [equipes, setEquipes] = useState<Equipe[]>([])
  const [carregando, setCarregando] = useState(true)
  const [nomeNova, setNomeNova] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  useEffect(() => {
    verificarECarregar()
  }, [])

  async function verificarECarregar() {
    const res = await fetch('/api/auth/me')
    const data = await res.json()
    const perfil = data.perfil === 'superadmin' ? 'superadmin' : data.perfil_atual || ''
    if (!['superadmin', 'diretor', 'coordenador', 'secretaria'].includes(perfil)) {
      router.push('/')
      return
    }
    carregar()
  }

  async function carregar() {
    const res = await fetch('/api/celulas')
    setEquipes(await res.json())
    setCarregando(false)
  }

  async function adicionarEquipe(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    const res = await fetch('/api/celulas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: nomeNova }),
    })

    const data = await res.json()
    if (!res.ok) {
      setErro(data.erro)
      return
    }

    setSucesso('Célula adicionada!')
    setNomeNova('')
    carregar()
    setTimeout(() => setSucesso(''), 3000)
  }

  async function removerEquipe(id: number, nome: string) {
    if (!confirm(`Remover a célula "${nome}"? Ela não aparecerá mais nas opções, mas alunos já vinculados não serão alterados.`)) return
    await fetch(`/api/celulas/${id}`, { method: 'DELETE' })
    carregar()
  }

  return (
    <div>
      {/* Cabeçalho */}
      <div className="mb-8">
        <a href="/" className="text-sm text-gray-400 hover:text-[#2D6A2D] transition">
          ← Voltar para Início
        </a>
        <h1 className="text-2xl font-bold text-[#6B4C2A] mt-1">Equipes / Células</h1>
        <p className="text-gray-500 text-sm mt-1">
          Gerencie a lista de equipes disponível nos formulários de inscrição
        </p>
      </div>

      {/* Formulário de nova equipe */}
      <form onSubmit={adicionarEquipe} className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-6">
        <label className="block text-sm font-semibold text-gray-600 mb-2">Nova equipe</label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={nomeNova}
            onChange={e => setNomeNova(e.target.value)}
            placeholder="Ex: Célula Pr. João e Pra. Maria"
            required
            className="flex-1 min-w-0 border border-gray-300 rounded-lg px-4 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
            style={{ boxSizing: 'border-box' }}
          />
          <button
            type="submit"
            disabled={salvando}
            className="flex items-center justify-center gap-2 bg-[#2D6A2D] text-white px-4 py-2
                       rounded-lg font-semibold text-sm hover:opacity-90 transition disabled:opacity-50"
          >
            <Plus size={16} />
            Adicionar
          </button>
        </div>
        {erro && <p className="text-xs text-red-500 mt-2">{erro}</p>}
      </form>

      {sucesso && (
        <div className="bg-green-100 text-green-700 border border-green-300 px-4 py-3 rounded-lg text-sm mb-4">
          {sucesso}
        </div>
      )}

      {/* Lista de equipes */}
      {carregando ? (
        <div className="text-center py-16 text-gray-400">Carregando...</div>
      ) : equipes.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Users2 size={48} className="mx-auto mb-4 opacity-30" />
          <div className="font-semibold text-lg">Nenhuma equipe cadastrada</div>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          {equipes.map((eq, i) => (
            <div key={eq.id}
              className={`flex items-center justify-between px-6 py-4
                          ${i < equipes.length - 1 ? 'border-b border-gray-100' : ''}`}>
              <span className="text-sm font-medium text-gray-700">{eq.nome}</span>
              <button
                onClick={() => removerEquipe(eq.id, eq.nome)}
                className="text-red-400 hover:text-red-600 transition px-2"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}