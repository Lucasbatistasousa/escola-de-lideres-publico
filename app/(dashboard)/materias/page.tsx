'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookText, Plus, X } from 'lucide-react'

type Materia = {
  id: number
  nome: string
}

export default function MateriasPage() {
  const router = useRouter()
  const [materias, setMaterias] = useState<Materia[]>([])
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
    const res = await fetch('/api/materias')
    setMaterias(await res.json())
    setCarregando(false)
  }

  async function adicionarMateria(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    const res = await fetch('/api/materias', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: nomeNova }),
    })

    const data = await res.json()
    if (!res.ok) {
      setErro(data.erro)
      return
    }

    setSucesso('Matéria adicionada!')
    setNomeNova('')
    carregar()
    setTimeout(() => setSucesso(''), 3000)
  }

  async function removerMateria(id: number, nome: string) {
    if (!confirm(`Remover a matéria "${nome}"? Ela não aparecerá mais nas opções, mas vínculos já existentes não serão alterados.`)) return
    await fetch(`/api/materias/${id}`, { method: 'DELETE' })
    carregar()
  }

  return (
    <div>
      {/* Cabeçalho */}
      <div className="mb-8">
        <a href="/" className="text-sm text-gray-400 hover:text-[#2D6A2D] transition">
          ← Voltar para Início
        </a>
        <h1 className="text-2xl font-bold text-[#6B4C2A] mt-1">Matérias</h1>
        <p className="text-gray-500 text-sm mt-1">
          Gerencie a lista de matérias usada ao designar professores
        </p>
      </div>

      {/* Formulário de nova matéria */}
      <form onSubmit={adicionarMateria} className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-6">
        <label className="block text-sm font-semibold text-gray-600 mb-2">Nova matéria</label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={nomeNova}
            onChange={e => setNomeNova(e.target.value)}
            placeholder="Ex: Visão Celular"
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

      {/* Lista de matérias */}
      {carregando ? (
        <div className="text-center py-16 text-gray-400">Carregando...</div>
      ) : materias.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <BookText size={48} className="mx-auto mb-4 opacity-30" />
          <div className="font-semibold text-lg">Nenhuma matéria cadastrada</div>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          {materias.map((m, i) => (
            <div key={m.id}
              className={`flex items-center justify-between px-6 py-4
                          ${i < materias.length - 1 ? 'border-b border-gray-100' : ''}`}>
              <span className="text-sm font-medium text-gray-700">{m.nome}</span>
              <button
                onClick={() => removerMateria(m.id, m.nome)}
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