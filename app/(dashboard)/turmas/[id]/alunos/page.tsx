'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Plus, X, ClipboardList, FileText, GraduationCap, UserPlus } from 'lucide-react'
import Link from 'next/link'

type Aluno = {
  id: number
  nome: string
  celula: string | null
  codigo_matricula: string | null
}

type Turma = {
  id: number
  nome: string
}

export default function AlunosPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const router = useRouter()
  const { id } = use(params)
  const turmaId = parseInt(id)

  const [turma, setTurma]             = useState<Turma | null>(null)
  const [alunos, setAlunos]           = useState<Aluno[]>([])
  const [loading, setLoading]         = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [podeGerenciar, setPodeGerenciar] = useState(false)
  const [erro, setErro]               = useState('')
  const [sucesso, setSucesso]         = useState('')
  const [nome, setNome]               = useState('')
  const [celula, setCelula]           = useState('')
  const [celulas, setCelulas]         = useState<{ id: number; nome: string }[]>([])
  const [codigoMatricula, setCodigoMatricula] = useState('')

  useEffect(() => {
    carregarDados()
    verificarPermissoes()
    fetch('/api/celulas').then(r => r.json()).then(setCelulas)
  }, [])

  async function verificarPermissoes() {
    const res = await fetch('/api/auth/me')
    const data = await res.json()
    setPodeGerenciar(
      ['superadmin', 'diretor', 'coordenador', 'secretaria']
        .includes(data.perfil === 'superadmin' ? 'superadmin' : data.perfil_atual || '')
    )
  }

  async function carregarDados() {
    const [turmaRes, alunosRes] = await Promise.all([
      fetch(`/api/turmas/${turmaId}`),
      fetch(`/api/turmas/${turmaId}/alunos`)
    ])

      if (!turmaRes.ok || !alunosRes.ok) {
      router.push('/turmas')
      return
    }

    setTurma(await turmaRes.json())
    setAlunos(await alunosRes.json())
    setLoading(false)
  }

  async function adicionarAluno(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    const res = await fetch(`/api/turmas/${turmaId}/alunos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, celula, codigo_matricula: codigoMatricula || undefined })
    })

    const data = await res.json()

    if (!res.ok) {
      setErro(data.erro)
      return
    }

    setSucesso('Aluno adicionado!')
    setModalAberto(false)
    setNome(''); setCelula(''); setCodigoMatricula('')
    carregarDados()
    setTimeout(() => setSucesso(''), 3000)
  }

  async function deletarAluno(alunoId: number, nomeAluno: string) {
    if (!confirm(`Remover ${nomeAluno}?`)) return
    await fetch(`/api/alunos/${alunoId}`, { method: 'DELETE' })
    carregarDados()
  }

  if (loading) return (
    <div className="text-center py-16 text-gray-400">Carregando...</div>
  )

  return (
    <div>

      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link href="/turmas"
            className="text-sm text-gray-400 hover:text-verde-escuro transition">
            ← Voltar para Turmas
          </Link>
          <h1 className="text-2xl font-bold text-marrom mt-1">
            {turma?.nome}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {alunos.length} aluno{alunos.length !== 1 ? 's' : ''} cadastrado{alunos.length !== 1 ? 's' : ''}
          </p>
        </div>
        {podeGerenciar && (
          <button
            onClick={() => setModalAberto(true)}
            className="flex items-center gap-2 bg-verde-escuro text-white
                       px-4 py-2 rounded-lg font-semibold text-sm
                       hover:bg-opacity-90 transition shrink-0">
            <Plus size={16} />
            Adicionar Aluno
          </button>
        )}
      </div>

      {/* Links rápidos */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Link href={`/turmas/${turmaId}/chamada`}
          className="flex items-center gap-1.5 bg-verde-escuro text-white
                     px-4 py-2 rounded-lg text-sm font-semibold
                     hover:bg-opacity-90 transition">
          <ClipboardList size={15} />
          Fazer Chamada
        </Link>
        <Link href={`/turmas/${turmaId}/historico`}
          className="flex items-center gap-1.5 bg-white border border-gray-200
                     text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold
                     hover:border-verde-claro transition">
          <FileText size={15} />
          Histórico
        </Link>
        <Link href={`/turmas/${turmaId}/atividades`}
          className="flex items-center gap-1.5 bg-white border border-gray-200
                     text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold
                     hover:border-verde-claro transition">
          <GraduationCap size={15} />
          Atividades
        </Link>
        {podeGerenciar && (
          <Link href={`/turmas/${turmaId}/professores`}
            className="flex items-center gap-1.5 bg-white border border-gray-200
                       text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold
                       hover:border-verde-claro transition">
            <UserPlus size={15} />
            Professores
          </Link>
        )}
      </div>

      {/* Mensagens */}
      {sucesso && (
        <div className="bg-green-100 text-green-700 border border-green-300
                        px-4 py-3 rounded-lg text-sm mb-4">
          {sucesso}
        </div>
      )}

      {/* Lista de alunos */}
      {alunos.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Users size={48} className="mx-auto mb-4 opacity-30" />
          <div className="font-semibold text-lg">Nenhum aluno cadastrado</div>
          {podeGerenciar && (
            <p className="text-sm mt-1">
              Clique em <strong>+ Adicionar Aluno</strong> para começar
            </p>
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          {alunos.map((aluno, i) => (
            <div key={aluno.id}
              className={`flex items-center justify-between px-6 py-4
                          hover:bg-gray-50 transition
                          ${i < alunos.length - 1 ? 'border-b border-gray-100' : ''}`}>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-verde-claro text-white p-5
                                flex items-center justify-center font-bold text-sm shrink-0">
                  {aluno.nome[0].toUpperCase()}
                </div>
                <div>
                  <div className="font-medium text-gray-700">{aluno.nome}</div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    {aluno.codigo_matricula && (
                      <span className="font-semibold text-[#2D6A2D]">
                        Matrícula: {aluno.codigo_matricula}
                      </span>
                    )}
                    {aluno.celula && <span>{aluno.celula}</span>}
                  </div>
                </div>
              </div>

              {podeGerenciar && (
                <button
                  onClick={() => deletarAluno(aluno.id, aluno.nome)}
                  className="text-red-400 hover:text-red-600 transition px-2">
                  <X size={16} />
                </button>
              )}

            </div>
          ))}
        </div>
      )}

      {/* Modal adicionar aluno */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black bg-opacity-40
                        flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">

            <h2 className="text-xl font-bold text-marrom mb-6">Adicionar Aluno</h2>

            {erro && (
              <div className="bg-red-100 text-red-700 border border-red-300
                              px-4 py-3 rounded-lg text-sm mb-4">
                {erro}
              </div>
            )}

            <form onSubmit={adicionarAluno} className="flex flex-col gap-4">

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Nome completo
                </label>
                <input type="text" value={nome}
                  onChange={e => setNome(e.target.value)}
                  required placeholder="Ex: João da Silva"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Célula / Equipe
                </label>
                <select value={celula}
                  onChange={e => setCelula(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white">
                  <option value="">Selecione...</option>
                  {celulas.map(c => (
                    <option key={c.id} value={c.nome}>{c.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Número de matrícula <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <input type="text" value={codigoMatricula}
                  onChange={e => setCodigoMatricula(e.target.value)}
                  placeholder="Deixe vazio para gerar automaticamente depois"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
                <p className="text-xs text-gray-400 mt-1">
                  Use apenas se este aluno já possui um número de matrícula. Caso contrário, peça para que ele se inscreva no link de inscrição.
                </p>
              </div>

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
                  Adicionar
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}