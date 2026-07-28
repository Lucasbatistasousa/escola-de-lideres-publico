'use client'

import { useState, useEffect, use } from 'react'
import { CheckSquare, Square, Save, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

type Aluno = {
  id: number
  nome: string
  celula: string | null
}

type Turma = {
  id: number
  nome: string
}

type Materia = {
  id: number
  nome: string
}

type EstadoPresenca = 'pendente' | 'presente' | 'falta' | 'reposicao'

export default function ChamadaPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const turmaId = parseInt(id)
  const router = useRouter()
  const searchParams = useSearchParams()

  const [turma, setTurma] = useState<Turma | null>(null)
  const [alunos, setAlunos] = useState<Aluno[]>([])
  const [materias, setMaterias] = useState<Materia[]>([])
  const [materiaSelecionada, setMateriaSelecionada] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [carregandoChamada, setCarregandoChamada] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [editando, setEditando] = useState(false)

  const hoje = new Date()
  const offset = hoje.getTimezoneOffset() * 60000
  const dataHoje = new Date(hoje.getTime() - offset).toISOString().split('T')[0]
  const horaAtual = hoje.toTimeString().slice(0, 5)

  const dataUrl = searchParams.get('data')
  const horarioUrl = searchParams.get('horario')
  const materiaUrl = searchParams.get('materia_id')

  const [data, setData] = useState(dataUrl || dataHoje)
  const [horario, setHorario] = useState(horarioUrl || horaAtual)

  const [presencas, setPresencas] = useState<Record<number, EstadoPresenca>>({})

  useEffect(() => {
    carregarInicial()
  }, [])

  async function carregarInicial() {
    const [turmaRes, alunosRes, materiasRes] = await Promise.all([
      fetch(`/api/turmas/${turmaId}`),
      fetch(`/api/turmas/${turmaId}/alunos`),
      fetch(`/api/turmas/${turmaId}/minhas-materias`),
    ])

    if (!turmaRes.ok || !alunosRes.ok) {
      router.push('/turmas')
      return
    }

    const turmaData = await turmaRes.json()
    const alunosData = await alunosRes.json()
    const materiasData = await materiasRes.json()

    setTurma(turmaData)
    setAlunos(alunosData)
    setMaterias(materiasData)

    if (dataUrl && horarioUrl && materiaUrl) {
      // Vindo do histórico para editar — já sabemos a matéria
      setEditando(true)
      setMateriaSelecionada(Number(materiaUrl))
      await carregarPresencasExistentes(alunosData, Number(materiaUrl), dataUrl, horarioUrl)
    } else if (materiasData.length === 1) {
      // Só uma matéria — pula direto
      setMateriaSelecionada(materiasData[0].id)
      inicializarPresencas(alunosData)
    } else if (materiasData.length === 0) {
      setErro('Nenhuma matéria designada para você nesta turma.')
    }
    // Se tiver mais de uma matéria, fica esperando o usuário escolher no seletor

    setLoading(false)
  }

  function inicializarPresencas(listaAlunos: Aluno[]) {
    const inicial: Record<number, EstadoPresenca> = {}
    listaAlunos.forEach(a => { inicial[a.id] = 'pendente' })
    setPresencas(inicial)
  }

  async function carregarPresencasExistentes(listaAlunos: Aluno[], materiaId: number, dataChamada: string, horarioChamada: string) {
    const inicial: Record<number, EstadoPresenca> = {}
    listaAlunos.forEach(a => { inicial[a.id] = 'pendente' })

    const res = await fetch(
      `/api/turmas/${turmaId}/chamada?data=${dataChamada}&horario=${horarioChamada}&materia_id=${materiaId}`
    )
    if (res.ok) {
      const dadosChamada = await res.json()
      dadosChamada.presencas.forEach((p: any) => {
        inicial[p.aluno_id] = p.tipo === 'reposicao'
          ? 'reposicao'
          : p.presente ? 'presente' : 'falta'
      })
    }
    setPresencas(inicial)
  }

  async function selecionarMateria(materiaId: number) {
    setMateriaSelecionada(materiaId)
    setCarregandoChamada(true)
    inicializarPresencas(alunos)
    setCarregandoChamada(false)
  }

  function togglePresenca(alunoId: number) {
    setPresencas(prev => {
      const atual = prev[alunoId]
      const proximo: EstadoPresenca =
        atual === 'pendente' ? 'presente' :
        atual === 'presente' ? 'falta' :
        atual === 'falta' ? 'reposicao' : 'pendente'
      return { ...prev, [alunoId]: proximo }
    })
  }

  function marcarTodos(estado: EstadoPresenca) {
    const novo: Record<number, EstadoPresenca> = {}
    alunos.forEach(a => { novo[a.id] = estado })
    setPresencas(novo)
  }

  const presentes  = Object.values(presencas).filter(v => v === 'presente').length
  const faltas     = Object.values(presencas).filter(v => v === 'falta').length
  const reposicoes = Object.values(presencas).filter(v => v === 'reposicao').length
  const pendentes  = Object.values(presencas).filter(v => v === 'pendente').length

  async function salvarChamada() {
    setErro('')

    if (!materiaSelecionada) {
      setErro('Selecione a matéria.')
      return
    }

    if (pendentes > 0) {
      if (!confirm(`${pendentes} aluno(s) ainda não foram marcados. Salvar assim mesmo?`)) {
        return
      }
    }

    setSalvando(true)

    const presencasParaSalvar: Record<number, string> = {}
    alunos.forEach(a => {
      presencasParaSalvar[a.id] = presencas[a.id] === 'pendente' ? 'falta' : presencas[a.id]
    })

    const res = await fetch(`/api/turmas/${turmaId}/chamada`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data, horario, presencas: presencasParaSalvar, editando,
        materia_id: materiaSelecionada,
      })
    })

    setSalvando(false)

    if (!res.ok) {
      const dataErro = await res.json()
      setErro(dataErro.erro)
      return
    }

    router.push(`/turmas/${turmaId}/historico`)
  }

  if (loading) return (
    <div className="text-center py-16 text-gray-400">Carregando...</div>
  )

  const nomeMateriaSelecionada = materias.find(m => m.id === materiaSelecionada)?.nome

  return (
    <div>

      {/* Cabeçalho */}
      <div className="mb-6">
        <Link href={`/turmas/${turmaId}/alunos`}
          className="text-sm text-gray-400 hover:text-[#2D6A2D] transition">
          ← Voltar para Alunos
        </Link>
        <h1 className="text-2xl font-bold text-[#6B4C2A] mt-1">
          Chamada — {turma?.nome}
        </h1>
        {nomeMateriaSelecionada && (
          <p className="text-gray-500 text-sm mt-1">
            Matéria: <span className="font-semibold text-[#2D6A2D]">{nomeMateriaSelecionada}</span>
          </p>
        )}
        {editando && (
          <div className="mt-2 inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-xs px-3 py-1.5 rounded-full">
            <RefreshCw size={12} />
            Modo edição
          </div>
        )}
      </div>

      {erro && (
        <div className="bg-red-100 text-red-700 border border-red-300
                        px-4 py-3 rounded-lg text-sm mb-4">
          {erro}
        </div>
      )}

      {/* Seletor de matéria — só aparece se houver mais de uma opção e ainda não tiver escolhido */}
      {!materiaSelecionada && materias.length > 1 && (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Qual matéria você vai chamar?</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            {materias.map(m => (
              <button
                key={m.id}
                onClick={() => selecionarMateria(m.id)}
                className="flex-1 bg-[#2D6A2D] text-white px-4 py-3 rounded-xl text-sm font-semibold
                           hover:opacity-90 transition"
              >
                {m.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Resto da tela só aparece depois de escolher a matéria */}
      {materiaSelecionada && (
        <>
          {/* Data e horário */}
          <div className="flex flex-col sm:grid sm:grid-cols-2 gap-4 mb-6">
            <div className="min-w-0">
              <label className="block text-sm font-semibold text-gray-600 mb-1">
                Data
              </label>
              <input type="date" value={data}
                onChange={e => setData(e.target.value)}
                disabled={editando}
                className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] disabled:bg-gray-100"
                style={{ boxSizing: 'border-box' }} />
            </div>
            <div className="min-w-0">
              <label className="block text-sm font-semibold text-gray-600 mb-1">
                Horário
              </label>
              <input type="time" value={horario}
                onChange={e => setHorario(e.target.value)}
                disabled={editando}
                className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] disabled:bg-gray-100"
                style={{ boxSizing: 'border-box' }} />
            </div>
          </div>

          {/* Contadores */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-gray-700">{alunos.length}</div>
              <div className="text-xs text-gray-400 mt-1 uppercase tracking-wide">Total</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-[#2D6A2D]">{presentes}</div>
              <div className="text-xs text-gray-400 mt-1 uppercase tracking-wide">Presentes</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-red-400">{faltas}</div>
              <div className="text-xs text-gray-400 mt-1 uppercase tracking-wide">Faltas</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-blue-500">{reposicoes}</div>
              <div className="text-xs text-gray-400 mt-1 uppercase tracking-wide">Reposição</div>
            </div>
          </div>

          {/* Ações rápidas */}
          <div className="flex gap-3 mb-4 flex-wrap">
            <button onClick={() => marcarTodos('presente')}
              className="flex items-center gap-1.5 bg-white border border-gray-200
                         text-sm text-gray-600 px-4 py-2 rounded-lg
                         hover:border-[#7ABF6E] hover:text-[#2D6A2D] transition">
              <CheckSquare size={15} />
              Marcar todos presentes
            </button>
            <button onClick={() => marcarTodos('pendente')}
              className="flex items-center gap-1.5 bg-white border border-gray-200
                         text-sm text-gray-600 px-4 py-2 rounded-lg
                         hover:border-red-300 hover:text-red-500 transition">
              <Square size={15} />
              Limpar tudo
            </button>
          </div>

          {/* Lista de alunos */}
          {alunos.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              Nenhum aluno cadastrado nessa turma.
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-6">
              {alunos.map((aluno, i) => {
                const estado = presencas[aluno.id] || 'pendente'

                return (
                  <button key={aluno.id}
                    onClick={() => togglePresenca(aluno.id)}
                    className={`w-full flex items-center justify-between px-6 py-4
                                text-left transition
                                ${i < alunos.length - 1 ? 'border-b border-gray-100' : ''}
                                ${estado === 'presente'
                                  ? 'bg-green-50 hover:bg-green-100'
                                  : estado === 'falta'
                                  ? 'bg-red-50 hover:bg-red-100 opacity-75'
                                  : estado === 'reposicao'
                                  ? 'bg-blue-50 hover:bg-blue-100'
                                  : 'hover:bg-gray-50'}`}>

                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center
                                      font-bold text-sm text-white shrink-0 transition
                                      ${estado === 'presente' ? 'bg-[#7ABF6E]'
                                        : estado === 'falta' ? 'bg-red-400'
                                        : estado === 'reposicao' ? 'bg-blue-400'
                                        : 'bg-gray-300'}`}>
                        {aluno.nome[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-gray-700 truncate">{aluno.nome}</div>
                        {aluno.celula && (
                          <div className="text-xs text-gray-400 truncate">{aluno.celula}</div>
                        )}
                      </div>
                    </div>

                    <span className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ml-2
                      ${estado === 'presente'
                        ? 'bg-green-100 text-green-700'
                        : estado === 'falta'
                        ? 'bg-red-100 text-red-500'
                        : estado === 'reposicao'
                        ? 'bg-blue-100 text-blue-600'
                        : 'bg-gray-100 text-gray-400'}`}>
                      {estado === 'presente' ? 'Presente'
                        : estado === 'falta' ? 'Falta'
                        : estado === 'reposicao' ? 'Reposição'
                        : '—'}
                    </span>

                  </button>
                )
              })}
            </div>
          )}

          {/* Botão salvar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-6 bg-white border
                          border-gray-200 rounded-2xl px-6 py-4 shadow-sm">
            <div className="text-sm text-gray-500">
              {pendentes > 0
                ? `${pendentes} aluno(s) sem marcação`
                : `${presentes} presentes · ${faltas} faltas · ${reposicoes} reposição`}
            </div>
            <button
              onClick={salvarChamada}
              disabled={salvando}
              className="flex items-center justify-center gap-2 bg-[#2D6A2D] text-white
                         px-6 py-2 rounded-2xl font-semibold
                         hover:bg-opacity-90 transition disabled:opacity-50">
              <Save size={16} />
              {salvando ? 'Salvando...' : editando ? 'Salvar Alterações' : 'Salvar Chamada'}
            </button>
          </div>
        </>
      )}

    </div>
  )
}