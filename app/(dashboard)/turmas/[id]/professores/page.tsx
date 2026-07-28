'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, UserPlus, Trash2, GraduationCap } from 'lucide-react'

type Professor = {
  id: number
  nome: string
  email: string
  vinculo_id: number
  materia_id: number | null
  materia_nome: string | null
}

type Materia = {
  id: number
  nome: string
}

type ProfessorDisponivel = {
  id: number
  nome: string
  email: string
}

export default function ProfessoresTurmaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()

  const [professores, setProfessores] = useState<Professor[]>([])
  const [disponiveis, setDisponiveis] = useState<ProfessorDisponivel[]>([])
  const [nomeTurma, setNomeTurma] = useState('')
  const [professorSelecionado, setProfessorSelecionado] = useState('')
  const [materiaSelecionada, setMateriaSelecionada] = useState('')
  const [materias, setMaterias] = useState<Materia[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [removendo, setRemovendo] = useState<number | null>(null)

  async function carregar() {
    const [resTurma, resProfessores, resUsuarios, resMaterias] = await Promise.all([
      fetch(`/api/turmas/${id}`),
      fetch(`/api/turmas/${id}/professores`),
      fetch(`/api/usuarios`),
      fetch(`/api/materias`),
    ])

    if (!resTurma.ok || !resProfessores.ok) {
      router.push('/turmas')
      return
    }

    const turma = await resTurma.json()
    const listaProfessores = await resProfessores.json()
    const listaUsuarios = resUsuarios.ok ? await resUsuarios.json() : []
    const listaMaterias = await resMaterias.json()

    setNomeTurma(turma.nome)
    setProfessores(listaProfessores)
    setMaterias(listaMaterias)

    // Agora não filtramos mais por "já vinculado", pois o mesmo professor
    // pode ser designado de novo em outra matéria
    setDisponiveis(listaUsuarios)
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [id])

  async function adicionar() {
    if (!professorSelecionado || !materiaSelecionada) return
    setSalvando(true)

    const res = await fetch(`/api/turmas/${id}/professores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        professor_id: Number(professorSelecionado),
        materia_id: Number(materiaSelecionada),
      }),
    })

    if (res.ok) {
      setProfessorSelecionado('')
      setMateriaSelecionada('')
      await carregar()
    } else {
      const data = await res.json()
      alert(data.erro || 'Erro ao adicionar professor.')
    }
    setSalvando(false)
  }

  async function remover(vinculo_id: number) {
    if (!confirm('Remover este professor da turma?')) return
    setRemovendo(vinculo_id)

    const res = await fetch(`/api/turmas/${id}/professores`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vinculo_id }),
    })

    if (res.ok) {
      await carregar()
    } else {
      alert('Erro ao remover professor.')
    }
    setRemovendo(null)
  }

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Carregando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">

        {/* Cabeçalho */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-3 min-w-0">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-xl hover:bg-gray-200 transition-colors shrink-0"
            >
              <ArrowLeft size={20} className="text-gray-600" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-gray-400 uppercase tracking-wide">Turma</p>
              <h1 className="text-xl font-bold text-gray-800 truncate">{nomeTurma}</h1>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 bg-[#2D6A2D] text-white px-4 py-2 rounded-2xl">
            <GraduationCap size={18} />
            <span className="text-sm font-medium">Professores</span>
          </div>
        </div>

        {/* Adicionar professor */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Adicionar Professor</h2>
          <div className="flex flex-col gap-2">
            <select
              value={professorSelecionado}
              onChange={(e) => setProfessorSelecionado(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white"
            >
              <option value="">Selecione um professor...</option>
              {disponiveis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} — {p.email}
                </option>
              ))}
            </select>
            <select
              value={materiaSelecionada}
              onChange={(e) => setMateriaSelecionada(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white"
            >
              <option value="">Selecione a matéria...</option>
              {materias.map((m) => (
                <option key={m.id} value={m.id}>{m.nome}</option>
              ))}
            </select>
            <button
              onClick={adicionar}
              disabled={!professorSelecionado || !materiaSelecionada || salvando}
              className="w-full flex items-center justify-center gap-2 bg-[#2D6A2D] text-white px-4 py-2 rounded-2xl text-sm disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              <UserPlus size={16} />
              {salvando ? 'Adicionando...' : 'Adicionar'}
            </button>
          </div>
          {materias.length === 0 && (
            <p className="text-xs text-orange-500 mt-2">
              Nenhuma matéria cadastrada ainda. Acesse o menu Matérias para cadastrar.
            </p>
          )}
        </div>

        {/* Lista de professores vinculados */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">
              Professores desta turma
              <span className="ml-2 bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">
                {professores.length}
              </span>
            </h2>
          </div>

          {professores.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Nenhum professor designado ainda.
            </div>
          ) : (
            professores.map((prof, index) => (
              <div
                key={prof.vinculo_id}
                className={`flex items-center justify-between px-5 py-4 ${
                  index !== professores.length - 1 ? 'border-b border-gray-100' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <GraduationCap size={18} className="text-verde-escuro" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 text-sm">{prof.nome}</p>
                    <p className="text-xs text-gray-400">{prof.email}</p>
                    {prof.materia_nome && (
                      <span className="inline-block mt-1 bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">
                        {prof.materia_nome}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => remover(prof.vinculo_id)}
                  disabled={removendo === prof.vinculo_id}
                  className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  )
}