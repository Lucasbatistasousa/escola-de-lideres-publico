'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronUp, Download, Pencil } from 'lucide-react'
import Link from 'next/link'

type Presenca = {
  aluno_nome: string
  presente: boolean
  tipo: string
}

type Chamada = {
  id: number
  data: string
  horario: string
  professor_nome: string
  presencas: Presenca[]
  total: number
  presentes: number
  porcentagem: number
}

type Frequencia = {
  nome: string
  presentes: number
  total: number
  porcentagem: number
}

type MateriaHistorico = {
  materia_id: number
  materia_nome: string
  chamadas: Chamada[]
  frequencia: Frequencia[]
}

export default function HistoricoPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const router = useRouter()
  const { id } = use(params)
  const turmaId = parseInt(id)

  const [materiasHistorico, setMateriasHistorico] = useState<MateriaHistorico[]>([])
  const [materiaAtiva, setMateriaAtiva] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [abertos, setAbertos] = useState<Set<number>>(new Set())
  const [turmaNome, setTurmaNome] = useState('')
  const [podeEditar, setPodeEditar] = useState(false)

  useEffect(() => {
    carregarDados()
  }, [])

  async function verificarPermissoes() {
    const res = await fetch('/api/auth/me')
    const data = await res.json()
    const perfilAtual = data.perfil === 'superadmin' ? 'superadmin' : data.perfil_atual || ''
    setPodeEditar(['superadmin', 'diretor', 'coordenador', 'secretaria'].includes(perfilAtual))
  }

  async function carregarDados() {
    await verificarPermissoes()

    const [turmaRes, historicoRes] = await Promise.all([
      fetch(`/api/turmas/${turmaId}`),
      fetch(`/api/turmas/${turmaId}/historico`)
    ])

    if (!turmaRes.ok || !historicoRes.ok) {
      router.push('/turmas')
      return
    }

    const turma = await turmaRes.json()
    const historico = await historicoRes.json()
    setTurmaNome(turma.nome)
    setMateriasHistorico(historico.materias)
    if (historico.materias.length > 0) {
      setMateriaAtiva(historico.materias[0].materia_id)
    }
    setLoading(false)
  }

  function toggleChamada(id: number) {
    setAbertos(prev => {
      const novo = new Set(prev)
      novo.has(id) ? novo.delete(id) : novo.add(id)
      return novo
    })
  }

  function formatarData(data: string) {
    const [ano, mes, dia] = data.split('T')[0].split('-')
    return `${dia}/${mes}/${ano}`
  }

  if (loading) return (
    <div className="text-center py-16 text-gray-400">Carregando...</div>
  )

  const materiaSelecionada = materiasHistorico.find(m => m.materia_id === materiaAtiva)

  return (
    <div>

      {/* Cabeçalho */}
      <div className="mb-6">
        <Link href={`/turmas/${turmaId}/alunos`}
          className="text-sm text-gray-400 hover:text-[#2D6A2D] transition">
          ← Voltar para Alunos
        </Link>
        <h1 className="text-2xl font-bold text-[#6B4C2A] mt-1">
          Histórico — {turmaNome}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Frequência e chamadas realizadas
        </p>

        {/* Botões exportar */}
        <div className="flex gap-2 mt-3 flex-wrap">
          <a href={`/api/turmas/${turmaId}/exportar/chamadas`}
            className="flex items-center gap-1.5 bg-white border border-gray-200
                       text-gray-600 px-4 py-2 rounded-lg text-sm font-semibold
                       hover:border-[#7ABF6E] transition">
            <Download size={14} />
            Chamadas CSV
          </a>
          <a href={`/api/turmas/${turmaId}/exportar/questionarios`}
            className="flex items-center gap-1.5 bg-white border border-gray-200
                       text-gray-600 px-4 py-2 rounded-lg text-sm font-semibold
                       hover:border-[#7ABF6E] transition">
            <Download size={14} />
            Questionários CSV
          </a>
        </div>
      </div>

      {materiasHistorico.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-4">📋</div>
          <div className="font-semibold text-lg">Nenhuma chamada registrada ainda</div>
          <Link href={`/turmas/${turmaId}/chamada`}
            className="inline-block mt-4 bg-[#2D6A2D] text-white px-4 py-2
                       rounded-lg text-sm font-semibold hover:bg-opacity-90 transition">
            ▶ Fazer primeira chamada
          </Link>
        </div>
      ) : (
        <>
          {/* Abas de matéria */}
          {materiasHistorico.length > 1 && (
            <div className="flex gap-2 mb-6 flex-wrap">
              {materiasHistorico.map(m => (
                <button
                  key={m.materia_id}
                  onClick={() => setMateriaAtiva(m.materia_id)}
                  className={`px-4 py-2 rounded-2xl text-sm font-semibold transition
                    ${materiaAtiva === m.materia_id
                      ? 'bg-[#2D6A2D] text-white'
                      : 'bg-white border border-gray-200 text-gray-600 hover:border-[#7ABF6E]'}`}
                >
                  {m.materia_nome}
                </button>
              ))}
            </div>
          )}

          {materiaSelecionada && (
            <>
              {/* Frequência por aluno */}
              {materiaSelecionada.frequencia.length > 0 && (
                <>
                  <h2 className="text-lg font-bold text-[#2D6A2D] mb-4">
                    Frequência por Aluno — {materiaSelecionada.materia_nome}
                  </h2>
                  <div className="bg-white border border-gray-200 rounded-2xl
                                  shadow-sm overflow-hidden mb-8">
                    {materiaSelecionada.frequencia.map((f, i) => (
                      <div key={f.nome}
                        className={`px-6 py-4
                                    ${i < materiaSelecionada.frequencia.length - 1 ? 'border-b border-gray-100' : ''}`}>

                        <div className="flex items-center justify-between mb-2 gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center
                                            font-bold text-sm text-white shrink-0
                                            ${f.porcentagem < 75 ? 'bg-red-400' : 'bg-[#7ABF6E]'}`}>
                              {f.nome[0].toUpperCase()}
                            </div>
                            <span className="font-medium text-gray-700 truncate">{f.nome}</span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm text-gray-400 whitespace-nowrap">
                              {f.presentes}/{f.total} aulas
                            </span>
                            <span className={`text-sm font-bold px-3 py-1 rounded-full whitespace-nowrap
                              ${f.porcentagem < 75
                                ? 'bg-red-100 text-red-600'
                                : 'bg-green-100 text-green-700'}`}>
                              {f.porcentagem}%
                            </span>
                          </div>
                        </div>

                        {f.porcentagem < 75 && (
                          <div className="text-xs text-red-400 font-medium mb-2 pl-12">
                            ⚠️ Abaixo de 75%
                          </div>
                        )}

                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all
                                        ${f.porcentagem < 75 ? 'bg-red-400' : 'bg-[#7ABF6E]'}`}
                            style={{ width: `${f.porcentagem}%` }}
                          />
                        </div>

                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Chamadas realizadas */}
              <h2 className="text-lg font-bold text-[#2D6A2D] mb-4">
                Chamadas — {materiaSelecionada.materia_nome}
              </h2>
              <div className="flex flex-col gap-3">
                {materiaSelecionada.chamadas.map(c => (
                  <div key={c.id}
                    className="bg-white border border-gray-200 rounded-2xl
                               shadow-sm overflow-hidden">

                    <div className="w-full flex flex-col sm:flex-row sm:items-center
                                 justify-between px-6 py-4 gap-2">

                      <button
                        onClick={() => toggleChamada(c.id)}
                        className="flex items-center gap-3 hover:opacity-70 transition text-left min-w-0">
                        <div className="text-sm font-bold text-gray-700 whitespace-nowrap">
                          {formatarData(c.data)}
                        </div>
                        <div className="text-sm text-gray-400 truncate">
                          {c.horario} — Prof. {c.professor_nome}
                        </div>
                      </button>

                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <span className="text-sm text-gray-500 whitespace-nowrap">
                          {c.presentes}/{c.total} presentes
                        </span>
                        <span className={`text-sm font-bold px-3 py-1 rounded-full whitespace-nowrap
                          ${c.porcentagem < 75
                            ? 'bg-red-100 text-red-600'
                            : 'bg-green-100 text-green-700'}`}>
                          {c.porcentagem}%
                        </span>
                        {podeEditar && (
                          <Link
                            href={`/turmas/${turmaId}/chamada?data=${c.data.split('T')[0]}&horario=${c.horario}&materia_id=${materiaSelecionada.materia_id}`}
                            title="Editar chamada"
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-[#2D6A2D] transition"
                          >
                            <Pencil size={15} />
                          </Link>
                        )}
                        <button onClick={() => toggleChamada(c.id)}>
                          {abertos.has(c.id)
                            ? <ChevronUp size={16} className="text-gray-400" />
                            : <ChevronDown size={16} className="text-gray-400" />
                          }
                        </button>
                      </div>

                    </div>

                    {abertos.has(c.id) && (
                      <div className="border-t border-gray-100">
                        {c.presencas.map((p, i) => (
                          <div key={p.aluno_nome}
                            className={`flex items-center justify-between px-6 py-3
                                        ${i < c.presencas.length - 1 ? 'border-b border-gray-50' : ''}`}>
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center
                                              font-bold text-xs text-white shrink-0
                                              ${p.tipo === 'reposicao' ? 'bg-blue-400'
                                                : p.presente ? 'bg-[#7ABF6E]' : 'bg-red-300'}`}>
                                {p.aluno_nome[0].toUpperCase()}
                              </div>
                              <span className="text-sm text-gray-700 truncate">{p.aluno_nome}</span>
                            </div>
                            <span className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ml-2
                              ${p.tipo === 'reposicao'
                                ? 'bg-blue-100 text-blue-600'
                                : p.presente
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-500'}`}>
                              {p.tipo === 'reposicao' ? 'Reposição' : p.presente ? 'Presente' : 'Falta'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

    </div>
  )
}