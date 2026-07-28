'use client'

import { useState } from 'react'
import { Search, GraduationCap, ClipboardCheck, ArrowLeft } from 'lucide-react'

type AtividadeNota = {
  atividade_nome: string
  pontuacao_max: number
  nota: number | null
}

type Materia = {
  materia: string
  pontos: number
  max: number
  atividades: AtividadeNota[]
}

type Chamada = {
  data: string
  horario: string
  presente: boolean | null
  tipo: string | null
}

type ChamadasPorMateria = {
  materia_nome: string
  chamadas: Chamada[]
}

type Resultado = {
  aluno: {
    nome: string
    codigo_matricula: string
    turma_nome: string
    igreja_nome: string
  }
  materias: Materia[]
  totalPontos: number
  totalMaximo: number
  chamadas: Chamada[]
  chamadasPorMateria: ChamadasPorMateria[]
  totalChamadas: number
  totalPresencas: number
  porcentagemFrequencia: number
}

export default function MinhasNotasPage() {
  const [codigo, setCodigo] = useState('')
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  async function buscar() {
    setErro('')
    if (!codigo.trim()) {
      setErro('Digite o número de matrícula.')
      return
    }
    setCarregando(true)
    setResultado(null)

    const res = await fetch(`/api/aluno/notas?codigo=${encodeURIComponent(codigo.trim())}`)
    const data = await res.json()

    if (!res.ok) {
      setErro(data.erro || 'Erro ao buscar matrícula.')
      setCarregando(false)
      return
    }

    setResultado(data)
    setCarregando(false)
  }

  function formatarData(data: string) {
    const [ano, mes, dia] = data.split('T')[0].split('-')
    return `${dia}/${mes}/${ano}`
  }

  // Tela de busca
  if (!resultado) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-5xl mb-3">🎓</div>
            <h1 className="text-2xl font-bold text-[#2D6A2D]">Minhas Notas</h1>
            <p className="text-gray-500 text-sm mt-1">Digite seu número de matrícula para consultar</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Número de matrícula
            </label>
            <input
              type="text"
              value={codigo}
              onChange={e => setCodigo(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && buscar()}
              placeholder="Ex: 1001"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-center
                         focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] mb-4"
            />

            {erro && (
              <div className="bg-red-100 text-red-600 border border-red-200 px-4 py-3 rounded-xl text-sm mb-4">
                {erro}
              </div>
            )}

            <button
              onClick={buscar}
              disabled={carregando}
              className="w-full flex items-center justify-center gap-2 bg-[#2D6A2D] text-white
                         py-3 rounded-2xl font-semibold text-sm hover:opacity-90 transition disabled:opacity-50"
            >
              <Search size={18} />
              {carregando ? 'Buscando...' : 'Consultar'}
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            O número de matrícula foi enviado a você no momento da inscrição.
          </p>
        </div>
      </div>
    )
  }

  // Tela de resultado
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-2xl mx-auto">

        <button
          onClick={() => { setResultado(null); setCodigo('') }}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-[#2D6A2D] transition mb-6"
        >
          <ArrowLeft size={16} />
          Consultar outra matrícula
        </button>

        {/* Cabeçalho do aluno */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#2D6A2D] flex items-center justify-center shrink-0">
              <span className="text-white text-xl font-bold">
                {resultado.aluno.nome.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-bold text-gray-800 text-lg truncate">{resultado.aluno.nome}</p>
              <p className="text-sm text-gray-400">Matrícula: {resultado.aluno.codigo_matricula}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {resultado.aluno.turma_nome} · {resultado.aluno.igreja_nome}
              </p>
            </div>
          </div>
        </div>

        {/* Resumo por matéria */}
        <div className="flex flex-col gap-3 mb-5">
          {resultado.materias.map((m, idx) => {
            const grupoFreq = resultado.chamadasPorMateria.find(g => g.materia_nome === m.materia)
            const presentes = grupoFreq ? grupoFreq.chamadas.filter(c => c.presente).length : 0
            const total = grupoFreq ? grupoFreq.chamadas.length : 0
            const pct = total > 0 ? Math.round(presentes / total * 100) : 0
            return (
              <div key={idx} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                <p className="text-xs font-semibold text-[#2D6A2D] uppercase tracking-wide mb-3">
                  {m.materia}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center">
                    <div className={`text-xl font-bold ${m.pontos >= 70 ? 'text-[#2D6A2D]' : 'text-red-500'}`}>
                      {m.pontos}/{m.max}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5 uppercase tracking-wide">Pontos</div>
                  </div>
                  <div className="text-center">
                    <div className={`text-xl font-bold ${pct < 75 ? 'text-red-500' : 'text-[#2D6A2D]'}`}>
                      {pct}%
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5 uppercase tracking-wide">Frequência</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Notas por matéria/professor */}
        {resultado.materias.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-5">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
              <GraduationCap size={18} className="text-[#2D6A2D]" />
              <h2 className="text-sm font-semibold text-gray-700">Notas</h2>
            </div>
            <div className="p-6 text-center text-gray-400 text-sm">Nenhuma atividade lançada ainda.</div>
          </div>
        ) : (
          resultado.materias.map((materia, idx) => (
            <div key={idx} className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-5">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap size={18} className="text-[#2D6A2D]" />
                  <h2 className="text-sm font-semibold text-gray-700">{materia.materia}</h2>
                </div>
                <span className={`text-sm font-bold px-3 py-1 rounded-full
                  ${materia.pontos >= 70 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                  {materia.pontos}/{materia.max}
                </span>
              </div>
              {materia.atividades.map((at, i) => (
                <div key={i} className={`flex items-center justify-between px-5 py-3 ${i < materia.atividades.length - 1 ? 'border-b border-gray-100' : ''}`}>
                  <span className="text-sm text-gray-700">{at.atividade_nome}</span>
                  <span className="text-sm font-semibold text-gray-800">
                    {at.nota !== null ? at.nota : '—'} / {at.pontuacao_max}
                  </span>
                </div>
              ))}
            </div>
          ))
        )}

        {/* Frequência por matéria */}
        {resultado.chamadasPorMateria.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
              <ClipboardCheck size={18} className="text-[#2D6A2D]" />
              <h2 className="text-sm font-semibold text-gray-700">Frequência</h2>
            </div>
            <div className="p-6 text-center text-gray-400 text-sm">Nenhuma chamada registrada ainda.</div>
          </div>
        ) : (
          resultado.chamadasPorMateria.map((grupo, idx) => {
            const presentes = grupo.chamadas.filter(c => c.presente).length
            const total = grupo.chamadas.length
            const pct = total > 0 ? Math.round(presentes / total * 100) : 0
            return (
              <div key={idx} className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-5">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck size={18} className="text-[#2D6A2D]" />
                    <h2 className="text-sm font-semibold text-gray-700">
                      Frequência — {grupo.materia_nome}
                    </h2>
                  </div>
                  <span className={`text-sm font-bold px-3 py-1 rounded-full
                    ${pct < 75 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
                    {presentes}/{total} · {pct}%
                  </span>
                </div>
                {grupo.chamadas.map((c, i) => (
                  <div key={i} className={`flex items-center justify-between px-5 py-3 ${i < grupo.chamadas.length - 1 ? 'border-b border-gray-100' : ''}`}>
                    <span className="text-sm text-gray-700">{formatarData(c.data)} — {c.horario}</span>
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full
                      ${c.tipo === 'reposicao'
                        ? 'bg-blue-100 text-blue-600'
                        : c.presente
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-500'}`}>
                      {c.tipo === 'reposicao' ? 'Reposição' : c.presente ? 'Presente' : 'Falta'}
                    </span>
                  </div>
                ))}
              </div>
            )
          })
        )}

      </div>
    </div>
  )
}