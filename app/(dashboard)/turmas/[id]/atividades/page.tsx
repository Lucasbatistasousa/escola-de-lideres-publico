'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ClipboardList, Plus, Trash2, Save, ChevronDown, GraduationCap, FileCheck } from 'lucide-react'

type Atividade = {
  id: number
  nome: string
  pontuacao_max: number
  professor_id: number
  professor_nome: string
  materia_id: number
  materia_nome: string
  tipo_pontuacao: 'professor' | 'secretaria'
  eh_questionario: number
}

type Materia = {
  id: number
  nome: string
}

type AlunoNota = {
  aluno_id: number
  aluno_nome: string
  celula: string | null
  nota: number | null
  entregue: number | null
  data_entrega: string | null
}

const LIMITE_PROFESSOR = 70
const LIMITE_SECRETARIA = 30

export default function AtividadesPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()

  const [nomeTurma, setNomeTurma] = useState('')
  const [prazoNotas, setPrazoNotas] = useState('')
  const [editandoPrazo, setEditandoPrazo] = useState(false)
  const [salvandoPrazo, setSalvandoPrazo] = useState(false)
  const [atividades, setAtividades] = useState<Atividade[]>([])
  const [materias, setMaterias] = useState<Materia[]>([])
  const [atividadeSel, setAtividadeSel] = useState<Atividade | null>(null)
  const [alunosNotas, setAlunosNotas] = useState<AlunoNota[]>([])
  const [notasEditadas, setNotasEditadas] = useState<Record<number, string>>({})
  const [entregasEditadas, setEntregasEditadas] = useState<Record<number, boolean>>({})

  const [novoNome, setNovoNome] = useState('')
  const [novaPontuacao, setNovaPontuacao] = useState('')
  const [novaMateriaId, setNovaMateriaId] = useState('')
  const [novoEhQuestionario, setNovoEhQuestionario] = useState(false)
  const [mostrarForm, setMostrarForm] = useState(false)

  const [novoNomeSec, setNovoNomeSec] = useState('')
  const [novaPontuacaoSec, setNovaPontuacaoSec] = useState('')
  const [novaMateriaIdSec, setNovaMateriaIdSec] = useState('')
  const [novoEhQuestionarioSec, setNovoEhQuestionarioSec] = useState(false)
  const [mostrarFormSec, setMostrarFormSec] = useState(false)

  const [carregando, setCarregando] = useState(true)
  const [souProfessor, setSouProfessor] = useState(false)
  const [souSecretaria, setSouSecretaria] = useState(false)
  const [meuId, setMeuId] = useState<number | null>(null)
  const [carregandoNotas, setCarregandoNotas] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [criando, setCriando] = useState(false)
  const [criandoSec, setCriandoSec] = useState(false)
  const [sucesso, setSucesso] = useState('')
  const [erro, setErro] = useState('')

  const [modalEncerrar, setModalEncerrar] = useState(false)
  const [encerrando, setEncerrando] = useState(false)
  const [resultadoEncerramento, setResultadoEncerramento] = useState<any>(null)

  async function carregarAtividades() {
    const [resTurma, resAtividades, resMe, resMaterias] = await Promise.all([
      fetch(`/api/turmas/${id}`),
      fetch(`/api/turmas/${id}/atividades`),
      fetch('/api/auth/me'),
      fetch(`/api/turmas/${id}/minhas-materias`),
    ])

    if (!resTurma.ok || !resAtividades.ok) {
      router.push('/turmas')
      return
    }

    const turma = await resTurma.json()
    const lista = await resAtividades.json()
    const me = await resMe.json()
    const listaMaterias = await resMaterias.json()

    setNomeTurma(turma.nome)
    setPrazoNotas(turma.prazo_notas ? turma.prazo_notas.split('T')[0] : '')
    setAtividades(lista)
    setMaterias(listaMaterias)
    setSouProfessor(me.perfil_atual === 'professor')
    setSouSecretaria(me.perfil_atual === 'secretaria')
    setMeuId(me.id)

    if (me.perfil_atual === 'professor' && listaMaterias.length === 1) {
      setNovaMateriaId(String(listaMaterias[0].id))
    }

    setCarregando(false)
  }

  async function salvarPrazo() {
    setSalvandoPrazo(true)
    await fetch(`/api/turmas/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prazo_notas: prazoNotas || null }),
    })
    setSalvandoPrazo(false)
    setEditandoPrazo(false)
  }

  async function encerrarNivel() {
    setEncerrando(true)
    const res = await fetch(`/api/turmas/${id}/encerrar-nivel`, { method: 'POST' })
    const data = await res.json()

    if (res.ok) {
      setResultadoEncerramento(data)
      setModalEncerrar(false)
    } else {
      setErro(data.erro || 'Erro ao encerrar nível.')
      setModalEncerrar(false)
    }
    setEncerrando(false)
  }

  useEffect(() => {
    carregarAtividades()
  }, [id])

  async function selecionarAtividade(atividade: Atividade) {
    setAtividadeSel(atividade)
    setNotasEditadas({})
    setEntregasEditadas({})
    setCarregandoNotas(true)
    setErro('')
    setSucesso('')

    const res = await fetch(
      `/api/turmas/${id}/atividades/notas?atividade_id=${atividade.id}`
    )
    const dados = await res.json()
    setAlunosNotas(dados)

    const inicialNotas: Record<number, string> = {}
    const inicialEntregas: Record<number, boolean> = {}
    for (const a of dados) {
      inicialNotas[a.aluno_id] = a.nota !== null ? String(a.nota) : ''
      inicialEntregas[a.aluno_id] = !!a.entregue
    }
    setNotasEditadas(inicialNotas)
    setEntregasEditadas(inicialEntregas)
    setCarregandoNotas(false)
  }

  async function criarAtividade() {
    setErro('')
    if (!novoNome.trim() || !novaPontuacao || !novaMateriaId) {
      setErro('Preencha nome, pontuação e matéria.')
      return
    }
    setCriando(true)
    const res = await fetch(`/api/turmas/${id}/atividades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: novoNome,
        pontuacao_max: Number(novaPontuacao),
        materia_id: Number(novaMateriaId),
        eh_questionario: novoEhQuestionario,
      }),
    })
    if (res.ok) {
      setNovoNome('')
      setNovaPontuacao('')
      setNovoEhQuestionario(false)
      setMostrarForm(false)
      await carregarAtividades()
    } else {
      const data = await res.json()
      setErro(data.erro || 'Erro ao criar atividade.')
    }
    setCriando(false)
  }

  async function criarAtividadeSecretaria() {
    setErro('')
    if (!novoNomeSec.trim() || !novaPontuacaoSec || !novaMateriaIdSec) {
      setErro('Preencha nome, pontuação e matéria.')
      return
    }
    setCriandoSec(true)
    const res = await fetch(`/api/turmas/${id}/atividades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: novoNomeSec,
        pontuacao_max: Number(novaPontuacaoSec),
        materia_id: Number(novaMateriaIdSec),
        eh_questionario: novoEhQuestionarioSec,
      }),
    })
    if (res.ok) {
      setNovoNomeSec('')
      setNovaPontuacaoSec('')
      setNovaMateriaIdSec('')
      setNovoEhQuestionarioSec(false)
      setMostrarFormSec(false)
      await carregarAtividades()
    } else {
      const data = await res.json()
      setErro(data.erro || 'Erro ao criar atividade.')
    }
    setCriandoSec(false)
  }

  async function deletarAtividade(atividade_id: number) {
    if (!confirm('Deletar esta atividade e todas as notas vinculadas?')) return
    await fetch(`/api/turmas/${id}/atividades`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ atividade_id }),
    })
    if (atividadeSel?.id === atividade_id) {
      setAtividadeSel(null)
      setAlunosNotas([])
    }
    await carregarAtividades()
  }

  async function salvarNotas() {
    setErro('')
    if (!atividadeSel) return
    setSalvando(true)

    const notas = Object.entries(notasEditadas).map(([aluno_id, nota]) => ({
      aluno_id: Number(aluno_id),
      nota: nota === '' ? null : Number(nota),
      ...(atividadeSel.eh_questionario
        ? { entregue: entregasEditadas[Number(aluno_id)] ?? false }
        : {}),
    }))

    const res = await fetch(`/api/turmas/${id}/atividades/notas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ atividade_id: atividadeSel.id, notas }),
    })

    if (res.ok) {
      setSucesso('Notas salvas com sucesso!')
      setTimeout(() => setSucesso(''), 3000)
      await selecionarAtividade(atividadeSel)
    } else {
      const data = await res.json()
      setErro(data.erro || 'Erro ao salvar notas.')
    }
    setSalvando(false)
  }

  function somaPorMateria(lista: Atividade[], materiaId: number): number {
    return lista
      .filter(a => a.materia_id === materiaId)
      .reduce((acc, a) => acc + Number(a.pontuacao_max), 0)
  }

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Carregando...</p>
      </div>
    )
  }

  const atividadesProfessor = atividades.filter(a => a.tipo_pontuacao === 'professor')
  const atividadesSecretaria = atividades.filter(a => a.tipo_pontuacao === 'secretaria')

  const materiaSelecionadaForm = materias.find(m => String(m.id) === novaMateriaId)
  const usadoNaMateriaForm = materiaSelecionadaForm
    ? somaPorMateria(atividadesProfessor, materiaSelecionadaForm.id)
    : 0

  const materiaSelecionadaFormSec = materias.find(m => String(m.id) === novaMateriaIdSec)
  const usadoNaMateriaFormSec = materiaSelecionadaFormSec
    ? somaPorMateria(atividadesSecretaria, materiaSelecionadaFormSec.id)
    : 0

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
            <ClipboardList size={18} />
            <span className="text-sm font-medium">Atividades</span>
          </div>
        </div>

        {/* Prazo de lançamento de notas */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-semibold text-gray-700">Prazo para Lançamento de Notas</h2>
            {!editandoPrazo && (
              <button
                onClick={() => setEditandoPrazo(true)}
                className="text-xs text-[#2D6A2D] font-medium hover:underline"
              >
                {prazoNotas ? 'Editar' : 'Definir prazo'}
              </button>
            )}
          </div>

          {editandoPrazo ? (
            <div className="flex flex-col sm:flex-row gap-2 mt-3">
              <input
                type="date"
                value={prazoNotas}
                onChange={e => setPrazoNotas(e.target.value)}
                className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                style={{ boxSizing: 'border-box' }}
              />
              <div className="flex gap-2">
                <button
                  onClick={salvarPrazo}
                  disabled={salvandoPrazo}
                  className="bg-[#2D6A2D] text-white px-4 py-2 rounded-lg text-sm font-semibold
                             hover:opacity-90 transition disabled:opacity-50"
                >
                  {salvandoPrazo ? 'Salvando...' : 'Salvar'}
                </button>
                <button
                  onClick={() => setEditandoPrazo(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 transition"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 mt-1">
              {prazoNotas
                ? new Date(prazoNotas + 'T00:00:00').toLocaleDateString('pt-BR')
                : 'Nenhum prazo definido para esta turma.'}
            </p>
          )}
        </div>

        {/* Encerrar nível — só para quem gerencia alunos */}
        {!souProfessor && (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-700">Encerrar Nível</h2>
                <p className="text-xs text-gray-400 mt-1">
                  Avalia todos os alunos e promove automaticamente quem atingir a pontuação mínima (70 de 100 pontos, somando professor + secretaria).
                </p>
              </div>
              <button
                onClick={() => setModalEncerrar(true)}
                className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-2xl
                           text-sm font-semibold hover:opacity-90 transition shrink-0 ml-3"
              >
                <GraduationCap size={16} />
                Encerrar
              </button>
            </div>
          </div>
        )}

        {/* Lista de atividades */}
        {souProfessor ? (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-5">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">
                Minhas Atividades
                <span className="ml-2 bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">
                  {atividades.length}
                </span>
              </h2>
              <button
                onClick={() => setMostrarForm(f => !f)}
                className="flex items-center gap-1.5 text-xs text-[#2D6A2D] font-medium hover:underline"
              >
                <Plus size={14} />
                Nova Atividade
              </button>
            </div>

            {mostrarForm && (
              <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
                {materias.length === 0 ? (
                  <p className="text-xs text-red-500">
                    Você ainda não está designado a nenhuma matéria nesta turma.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {materias.length > 1 && (
                      <select
                        value={novaMateriaId}
                        onChange={e => setNovaMateriaId(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                                   focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                      >
                        <option value="">Selecione a matéria</option>
                        {materias.map(m => (
                          <option key={m.id} value={m.id}>{m.nome}</option>
                        ))}
                      </select>
                    )}

                    {materiaSelecionadaForm && (
                      <p className="text-xs text-gray-500">
                        Usado nesta matéria: <strong>{usadoNaMateriaForm}/{LIMITE_PROFESSOR} pts</strong>
                      </p>
                    )}

                    <input
                      type="text"
                      placeholder="Nome da atividade"
                      value={novoNome}
                      onChange={e => setNovoNome(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                                 focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Pontuação máxima"
                        value={novaPontuacao}
                        onChange={e => setNovaPontuacao(e.target.value)}
                        min={1}
                        className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm
                                   focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                      />
                      <button
                        onClick={criarAtividade}
                        disabled={criando}
                        className="bg-[#2D6A2D] text-white px-4 py-2 rounded-xl text-sm
                                   disabled:opacity-50 hover:opacity-90 transition"
                      >
                        {criando ? '...' : 'Criar'}
                      </button>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                      <input
                        type="checkbox"
                        checked={novoEhQuestionario}
                        onChange={e => setNovoEhQuestionario(e.target.checked)}
                        className="rounded"
                      />
                      É um questionário (controla entrega além da nota)
                    </label>
                  </div>
                )}
              </div>
            )}

            {atividades.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">
                Nenhuma atividade criada ainda.
              </div>
            ) : (
              atividades.map((atv, index) => (
                <div
                  key={atv.id}
                  className={`flex items-center justify-between px-5 py-3
                    ${index !== atividades.length - 1 ? 'border-b border-gray-100' : ''}
                    ${atividadeSel?.id === atv.id ? 'bg-green-50' : ''}
                  `}
                >
                  <button
                    onClick={() => selecionarAtividade(atv)}
                    className="flex-1 flex items-center justify-between text-left"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                        {atv.nome}
                        {!!atv.eh_questionario && (
                          <FileCheck size={13} className="text-purple-500" />
                        )}
                      </p>
                      <p className="text-xs text-gray-400">
                        {atv.materia_nome} · Máx: {atv.pontuacao_max} pts
                      </p>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-gray-400 transition-transform mr-3
                        ${atividadeSel?.id === atv.id ? 'rotate-180' : ''}
                      `}
                    />
                  </button>
                  <button
                    onClick={() => deletarAtividade(atv.id)}
                    className="p-2 rounded-lg hover:bg-red-50 text-gray-400
                               hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <>
            {/* Visão da gestão: atividades dos professores, agrupadas por professor + matéria */}
            <div className="flex flex-col gap-4 mb-5">
              {Object.entries(
                atividadesProfessor.reduce((acc: Record<string, Atividade[]>, atv) => {
                  const chave = `${atv.professor_nome} · ${atv.materia_nome}`
                  if (!acc[chave]) acc[chave] = []
                  acc[chave].push(atv)
                  return acc
                }, {})
              ).map(([chave, atividadesDoGrupo]) => {
                const totalMax = atividadesDoGrupo.reduce((sum, a) => sum + Number(a.pontuacao_max), 0)
                return (
                  <div key={chave} className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
                      <h2 className="text-sm font-semibold text-gray-700">
                        {chave}
                        <span className="ml-2 bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">
                          {totalMax}/{LIMITE_PROFESSOR} pts
                        </span>
                      </h2>
                    </div>
                    {atividadesDoGrupo.map((atv, index) => (
                      <div
                        key={atv.id}
                        className={`flex items-center justify-between px-5 py-3
                          ${index !== atividadesDoGrupo.length - 1 ? 'border-b border-gray-100' : ''}
                          ${atividadeSel?.id === atv.id ? 'bg-green-50' : ''}
                        `}
                      >
                        <button
                          onClick={() => selecionarAtividade(atv)}
                          className="flex-1 flex items-center justify-between text-left"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                              {atv.nome}
                              {!!atv.eh_questionario && (
                                <FileCheck size={13} className="text-purple-500" />
                              )}
                            </p>
                            <p className="text-xs text-gray-400">Máx: {atv.pontuacao_max} pts</p>
                          </div>
                          <ChevronDown
                            size={16}
                            className={`text-gray-400 transition-transform mr-3
                              ${atividadeSel?.id === atv.id ? 'rotate-180' : ''}
                            `}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                )
              })}
              {atividadesProfessor.length === 0 && (
                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 text-center text-gray-400 text-sm">
                  Nenhuma atividade criada por nenhum professor ainda.
                </div>
              )}
            </div>

            {/* Espaço da Secretaria (30 pts) */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-5">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-700">
                  Atividades da Secretaria
                  <span className="ml-2 bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">
                    {atividadesSecretaria.length}
                  </span>
                </h2>
                {souSecretaria && (
                  <button
                    onClick={() => setMostrarFormSec(f => !f)}
                    className="flex items-center gap-1.5 text-xs text-[#2D6A2D] font-medium hover:underline"
                  >
                    <Plus size={14} />
                    Nova Atividade
                  </button>
                )}
              </div>

              {souSecretaria && mostrarFormSec && (
                <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
                  {materias.length === 0 ? (
                    <p className="text-xs text-red-500">Nenhuma matéria designada nesta turma ainda.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <select
                        value={novaMateriaIdSec}
                        onChange={e => setNovaMateriaIdSec(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                                   focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                      >
                        <option value="">Selecione a matéria</option>
                        {materias.map(m => (
                          <option key={m.id} value={m.id}>{m.nome}</option>
                        ))}
                      </select>

                      {materiaSelecionadaFormSec && (
                        <p className="text-xs text-gray-500">
                          Usado nesta matéria: <strong>{usadoNaMateriaFormSec}/{LIMITE_SECRETARIA} pts</strong>
                        </p>
                      )}

                      <input
                        type="text"
                        placeholder="Nome da atividade"
                        value={novoNomeSec}
                        onChange={e => setNovoNomeSec(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                                   focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Pontuação máxima"
                          value={novaPontuacaoSec}
                          onChange={e => setNovaPontuacaoSec(e.target.value)}
                          min={1}
                          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm
                                     focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                        />
                        <button
                          onClick={criarAtividadeSecretaria}
                          disabled={criandoSec}
                          className="bg-[#2D6A2D] text-white px-4 py-2 rounded-xl text-sm
                                     disabled:opacity-50 hover:opacity-90 transition"
                        >
                          {criandoSec ? '...' : 'Criar'}
                        </button>
                      </div>

                      <label className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                        <input
                          type="checkbox"
                          checked={novoEhQuestionarioSec}
                          onChange={e => setNovoEhQuestionarioSec(e.target.checked)}
                          className="rounded"
                        />
                        É um questionário (controla entrega além da nota)
                      </label>
                    </div>
                  )}
                </div>
              )}

              {Object.entries(
                atividadesSecretaria.reduce((acc: Record<string, Atividade[]>, atv) => {
                  if (!acc[atv.materia_nome]) acc[atv.materia_nome] = []
                  acc[atv.materia_nome].push(atv)
                  return acc
                }, {})
              ).map(([materiaNome, atividadesDoGrupo]) => {
                const totalMax = atividadesDoGrupo.reduce((sum, a) => sum + Number(a.pontuacao_max), 0)
                return (
                  <div key={materiaNome}>
                    <div className="px-5 py-2 bg-gray-50 border-b border-gray-100">
                      <p className="text-xs font-semibold text-gray-600">
                        {materiaNome}
                        <span className="ml-2 bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">
                          {totalMax}/{LIMITE_SECRETARIA} pts
                        </span>
                      </p>
                    </div>
                    {atividadesDoGrupo.map((atv, index) => (
                      <div
                        key={atv.id}
                        className={`flex items-center justify-between px-5 py-3
                          ${index !== atividadesDoGrupo.length - 1 ? 'border-b border-gray-100' : ''}
                          ${atividadeSel?.id === atv.id ? 'bg-green-50' : ''}
                        `}
                      >
                        <button
                          onClick={() => selecionarAtividade(atv)}
                          className="flex-1 flex items-center justify-between text-left"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                              {atv.nome}
                              {!!atv.eh_questionario && (
                                <FileCheck size={13} className="text-purple-500" />
                              )}
                            </p>
                            <p className="text-xs text-gray-400">Máx: {atv.pontuacao_max} pts</p>
                          </div>
                          <ChevronDown
                            size={16}
                            className={`text-gray-400 transition-transform mr-3
                              ${atividadeSel?.id === atv.id ? 'rotate-180' : ''}
                            `}
                          />
                        </button>
                        {souSecretaria && (
                          <button
                            onClick={() => deletarAtividade(atv.id)}
                            className="p-2 rounded-lg hover:bg-red-50 text-gray-400
                                       hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )
              })}
              {atividadesSecretaria.length === 0 && (
                <div className="p-8 text-center text-gray-400 text-sm">
                  Nenhuma atividade da secretaria criada ainda.
                </div>
              )}
            </div>
          </>
        )}

        {/* Lançamento de notas */}
        {atividadeSel && (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-5">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-700">
                Notas — {atividadeSel.nome}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {atividadeSel.materia_nome} · Pontuação máxima: {atividadeSel.pontuacao_max} pts
                {!!atividadeSel.eh_questionario && ' · Questionário'}
              </p>
            </div>

            {carregandoNotas ? (
              <div className="p-8 text-center text-gray-400 text-sm">Carregando...</div>
            ) : (
              alunosNotas.map((aluno, index) => (
                <div
                  key={aluno.aluno_id}
                  className={`flex items-center justify-between px-5 py-3 gap-3
                    ${index !== alunosNotas.length - 1 ? 'border-b border-gray-100' : ''}
                  `}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{aluno.aluno_nome}</p>
                    {aluno.celula && (
                      <p className="text-xs text-gray-400">{aluno.celula}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {!!atividadeSel.eh_questionario && (
                      <label className="flex items-center gap-1.5 text-xs text-gray-500">
                        <input
                          type="checkbox"
                          checked={entregasEditadas[aluno.aluno_id] ?? false}
                          onChange={e =>
                            setEntregasEditadas(prev => ({
                              ...prev,
                              [aluno.aluno_id]: e.target.checked,
                            }))
                          }
                          className="rounded"
                        />
                        Entregue
                      </label>
                    )}
                    <input
                      type="number"
                      min={0}
                      max={atividadeSel.pontuacao_max}
                      value={notasEditadas[aluno.aluno_id] ?? ''}
                      onChange={e =>
                        setNotasEditadas(prev => ({
                          ...prev,
                          [aluno.aluno_id]: e.target.value,
                        }))
                      }
                      placeholder="—"
                      className="w-20 border border-gray-300 rounded-lg px-3 py-1.5 text-sm
                                 text-center focus:outline-none focus:ring-2 focus:ring-verde-claro"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Mensagens */}
        {erro && (
          <div className="bg-red-100 text-red-600 border border-red-200 px-4 py-3 rounded-xl text-sm mb-4">
            {erro}
          </div>
        )}
        {sucesso && (
          <div className="bg-green-100 text-green-700 border border-green-200 px-4 py-3 rounded-xl text-sm mb-4">
            {sucesso}
          </div>
        )}

        {/* Botão salvar notas */}
        {atividadeSel && (
          <button
            onClick={salvarNotas}
            disabled={salvando}
            className="w-full flex items-center justify-center gap-2 bg-verde-escuro
                       text-white py-3 rounded-2xl font-semibold text-sm
                       hover:opacity-90 transition disabled:opacity-50"
          >
            <Save size={18} />
            {salvando ? 'Salvando...' : 'Salvar Notas'}
          </button>
        )}

        {/* Modal confirmar encerramento */}
        {modalEncerrar && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                  <GraduationCap size={20} className="text-orange-500" />
                </div>
                <h2 className="text-lg font-bold text-gray-800">Encerrar Nível?</h2>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                Essa ação vai avaliar todos os alunos cursando nesta turma:
              </p>
              <ul className="text-sm text-gray-600 list-disc pl-5 mb-5 flex flex-col gap-1">
                <li>Quem atingir <strong>70 pontos ou mais</strong> será promovido automaticamente.</li>
                <li>Quem não atingir, permanece na turma atual.</li>
                <li>Essa ação não pode ser desfeita automaticamente.</li>
              </ul>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setModalEncerrar(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={encerrarNivel}
                  disabled={encerrando}
                  className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-semibold
                            hover:opacity-90 transition disabled:opacity-50"
                >
                  {encerrando ? 'Processando...' : 'Confirmar e Encerrar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal resultado do encerramento */}
        {resultadoEncerramento && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-lg max-h-[80vh] overflow-y-auto">
              <h2 className="text-lg font-bold text-gray-800 mb-1">Nível Encerrado</h2>
              <p className="text-sm text-gray-500 mb-5">
                {resultadoEncerramento.foi_para_formatura
                  ? 'Aprovados foram movidos para "Aguardando Formatura".'
                  : `Aprovados ficaram pendentes de confirmação para: ${resultadoEncerramento.turma_destino}. Eles receberão o número de matrícula para confirmar em /confirmar-inscricao.`}
              </p>

              <div className="mb-4">
              <h3 className="text-sm font-semibold text-green-700 mb-2">
                ✅ Aprovados ({resultadoEncerramento.aprovados.length})
              </h3>
              {resultadoEncerramento.aprovados.length === 0 ? (
                <p className="text-xs text-gray-400">Nenhum aluno aprovado.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {resultadoEncerramento.aprovados.map((a: any, i: number) => (
                    <div key={i} className="bg-green-50 rounded-lg px-3 py-2">
                      <p className="text-sm font-medium text-gray-700 mb-1">{a.nome}</p>
                      <div className="flex flex-col gap-1">
                        {a.materias.map((m: any, j: number) => (
                          <div key={j} className="flex items-center justify-between text-xs">
                            <span className="text-gray-500">{m.materia}</span>
                            <span className="flex items-center gap-2">
                              <span className="font-semibold text-green-700">{m.pontos}/{m.max} pts</span>
                              <span className="text-gray-400">· {m.faltas} falta(s)</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-5">
              <h3 className="text-sm font-semibold text-red-600 mb-2">
                ⚠️ Não atingiram os critérios ({resultadoEncerramento.reprovados.length})
              </h3>
              {resultadoEncerramento.reprovados.length === 0 ? (
                <p className="text-xs text-gray-400">Todos os alunos foram aprovados.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {resultadoEncerramento.reprovados.map((a: any, i: number) => (
                    <div key={i} className="bg-red-50 rounded-lg px-3 py-2">
                      <p className="text-sm font-medium text-gray-700 mb-1">{a.nome}</p>
                      <div className="flex flex-col gap-1">
                        {a.materias.map((m: any, j: number) => (
                          <div key={j} className="flex items-center justify-between text-xs">
                            <span className="text-gray-500">{m.materia}</span>
                            <span className="flex items-center gap-2">
                              <span className={`font-semibold ${!m.aprovadoNota ? 'text-red-600' : 'text-green-700'}`}>
                                {m.pontos}/{m.max} pts
                              </span>
                              <span className={!m.aprovadoFrequencia ? 'text-red-600 font-semibold' : 'text-gray-400'}>
                                · {m.faltas} falta(s){!m.aprovadoFrequencia ? ' ⚠️' : ''}
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

              <button
                onClick={() => { setResultadoEncerramento(null); carregarAtividades() }}
                className="w-full bg-[#2D6A2D] text-white py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition"
              >
                Fechar
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}