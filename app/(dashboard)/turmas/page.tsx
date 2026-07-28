'use client'

import { useState, useEffect } from 'react'
import { BookOpen, Plus, X, Users, ClipboardList, FileText, GraduationCap, ClipboardCheck } from 'lucide-react'
import Link from 'next/link'

type Turma = {
  id: number
  nome: string
  igreja_nome: string | null
}

type Igreja = {
  id: number
  nome: string
}

export default function TurmasPage() {
  const [turmas, setTurmas]           = useState<Turma[]>([])
  const [igrejas, setIgrejas]         = useState<Igreja[]>([])
  const [loading, setLoading]         = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [erro, setErro]               = useState('')
  const [sucesso, setSucesso]         = useState('')
  const [nome, setNome]               = useState('')
  const [igrejaSel, setIgrejaSel]     = useState('')
  const [prazoNotas, setPrazoNotas]   = useState('')
  const [nivel, setNivel]             = useState('')
  const [diaSemana, setDiaSemana]     = useState('')
  const [eSuperadmin, setESuperadmin] = useState(false)
  const [podeGerenciar, setPodeGerenciar] = useState(false)

  useEffect(() => {
    carregarTurmas()
    carregarIgrejas()
    verificarPermissoes()
  }, [])

  async function verificarPermissoes() {
    const res = await fetch('/api/auth/me')
    const data = await res.json()
    setESuperadmin(data.perfil === 'superadmin')
    setPodeGerenciar(
      ['superadmin', 'diretor', 'coordenador', 'secretaria']
        .includes(data.perfil === 'superadmin' ? 'superadmin' : data.perfil_atual || '')
    )
  }

  async function carregarTurmas() {
    const res = await fetch('/api/turmas')
    const data = await res.json()
    setTurmas(data)
    setLoading(false)
  }

  async function carregarIgrejas() {
    const res = await fetch('/api/igrejas')
    const data = await res.json()
    setIgrejas(data)
  }

  async function criarTurma(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    const res = await fetch('/api/turmas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome,
        igreja_id: igrejaSel || undefined,
        prazo_notas: prazoNotas || undefined,
        nivel: nivel || undefined,
        dia_semana: diaSemana || undefined,
      })
    })

    const data = await res.json()

    if (!res.ok) {
      setErro(data.erro)
      return
    }

    setSucesso('Turma criada com sucesso!')
    setModalAberto(false)
    setNome(''); setIgrejaSel(''); setPrazoNotas(''); setNivel(''); setDiaSemana('')
    carregarTurmas()
    setTimeout(() => setSucesso(''), 3000)
  }

  async function deletarTurma(id: number, nome: string) {
    if (!confirm(`Deletar a turma "${nome}" e todos os alunos?`)) return
    await fetch(`/api/turmas/${id}`, { method: 'DELETE' })
    carregarTurmas()
  }

  return (
    <div>

      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <a href="/" className="text-sm text-gray-400 hover:text-verde-escuro transition">
            ← Voltar para Início
          </a>
          <h1 className="text-2xl font-bold text-marrom mt-1">Turmas</h1>
          <p className="text-gray-500 text-sm mt-1">
            Gerencie as turmas e acesse os alunos
          </p>
        </div>
        {podeGerenciar && (
          <button
            onClick={() => setModalAberto(true)}
            className="flex items-center gap-2 bg-verde-escuro text-white
                       px-4 py-2 rounded-lg font-semibold text-sm
                       hover:bg-opacity-90 transition">
            <Plus size={16} />
            Nova Turma
          </button>
        )}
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
      ) : turmas.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <BookOpen size={48} className="mx-auto mb-4 opacity-30" />
          <div className="font-semibold text-lg">Nenhuma turma cadastrada</div>
          {podeGerenciar && (
            <p className="text-sm mt-1">
              Clique em <strong>+ Nova Turma</strong> para começar
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {turmas.map(turma => (
            <div key={turma.id}
              className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm
                         hover:shadow-md hover:border-verde-claro transition">

              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="font-bold text-verde-escuro text-lg">{turma.nome}</h2>
                  {turma.igreja_nome && (
                    <p className="text-xs text-gray-400 mt-0.5">{turma.igreja_nome}</p>
                  )}
                </div>
                {podeGerenciar && (
                  <button
                    onClick={() => deletarTurma(turma.id, turma.nome)}
                    className="text-red-400 hover:text-red-600 transition">
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Links de ação */}
              <div className="flex flex-wrap gap-2">
                <Link href={`/turmas/${turma.id}/alunos`}
                  className="flex items-center gap-1.5 bg-gray-100 text-gray-700
                             px-3 py-1.5 rounded-lg text-xs font-medium
                             hover:bg-verde-claro hover:text-white transition">
                  <Users size={13} />
                  Alunos
                </Link>
                <Link href={`/turmas/${turma.id}/chamada`}
                  className="flex items-center gap-1.5 bg-gray-100 text-gray-700
                             px-3 py-1.5 rounded-lg text-xs font-medium
                             hover:bg-verde-claro hover:text-white transition">
                  <ClipboardList size={13} />
                  Chamada
                </Link>
                <Link href={`/turmas/${turma.id}/historico`}
                  className="flex items-center gap-1.5 bg-gray-100 text-gray-700
                             px-3 py-1.5 rounded-lg text-xs font-medium
                             hover:bg-verde-claro hover:text-white transition">
                  <FileText size={13} />
                  Histórico
                </Link>
                <Link href={`/turmas/${turma.id}/atividades`}
                  className="flex items-center gap-1.5 bg-gray-100 text-gray-700
                            px-3 py-1.5 rounded-lg text-xs font-medium
                            hover:bg-verde-claro hover:text-white transition">
                  <ClipboardCheck size={13} />
                  Atividades
                </Link>
                {podeGerenciar && (
                  <Link href={`/turmas/${turma.id}/professores`}
                    className="flex items-center gap-1.5 bg-gray-100 text-gray-700
                               px-3 py-1.5 rounded-lg text-xs font-medium
                               hover:bg-verde-claro hover:text-white transition">
                    <Users size={13} />
                    Professores
                  </Link>
                )}

              </div>

            </div>
          ))}
        </div>
      )}

      {/* Modal nova turma */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black bg-opacity-40
                        flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">

            <h2 className="text-xl font-bold text-marrom mb-6">Nova Turma</h2>

            {erro && (
              <div className="bg-red-100 text-red-700 border border-red-300
                              px-4 py-3 rounded-lg text-sm mb-4">
                {erro}
              </div>
            )}

            <form onSubmit={criarTurma} className="flex flex-col gap-4">

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Nome da turma
                </label>
                <input type="text" value={nome}
                  onChange={e => setNome(e.target.value)}
                  required placeholder="Ex: 1º Nível - Domingo(Central)"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">
                    Nível
                  </label>
                  <select value={nivel} onChange={e => setNivel(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white">
                    <option value="">Selecione...</option>
                    <option value="1">1º Nível</option>
                    <option value="2">2º Nível</option>
                    <option value="3">3º Nível</option>
                    <option value="4">4º Nível</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">
                    Dia da semana
                  </label>
                  <select value={diaSemana} onChange={e => setDiaSemana(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white">
                    <option value="">Selecione...</option>
                    <option value="domingo">Domingo</option>
                    <option value="segunda">Segunda</option>
                    <option value="terca">Terça</option>
                    <option value="quarta">Quarta</option>
                    <option value="quinta">Quinta</option>
                    <option value="sexta">Sexta</option>
                    <option value="sabado">Sábado</option>
                  </select>
                </div>
              </div>

              {eSuperadmin && igrejas.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">
                    Igreja
                  </label>
                  <select value={igrejaSel}
                    onChange={e => setIgrejaSel(e.target.value)}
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

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Prazo para lançamento de notas (opcional)
                </label>
                <input type="date" value={prazoNotas}
                  onChange={e => setPrazoNotas(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro"
                  style={{ boxSizing: 'border-box' }} />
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
                  Criar
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}