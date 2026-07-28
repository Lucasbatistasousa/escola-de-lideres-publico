'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { GraduationCap, Award, CheckCircle, Clock } from 'lucide-react'

type Aluno = {
  id: number
  nome: string
  codigo_matricula: string
  celula: string | null
  turma_origem: string
  turma_destino_nome: string | null
  igreja_nome: string
}

export default function FormaturaPage() {
  const router = useRouter()
  const [aba, setAba] = useState<'pendente_confirmacao' | 'aguardando_formatura' | 'formado'>('pendente_confirmacao')
  const [alunos, setAlunos] = useState<Aluno[]>([])
  const [carregando, setCarregando] = useState(true)
  const [processando, setProcessando] = useState<number | null>(null)

  useEffect(() => {
    carregar()
  }, [aba])

  async function carregar() {
    setCarregando(true)
    const res = await fetch(`/api/alunos/formatura?status=${aba}`)
    if (!res.ok) {
      router.push('/')
      return
    }
    setAlunos(await res.json())
    setCarregando(false)
  }

  async function marcarFormado(alunoId: number) {
    if (!confirm('Confirmar formatura deste aluno?')) return
    setProcessando(alunoId)
    await fetch('/api/alunos/formatura', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aluno_id: alunoId, novo_status: 'formado' }),
    })
    setProcessando(null)
    carregar()
  }

  return (
    <div>

      {/* Cabeçalho */}
      <div className="mb-6">
        <a href="/" className="text-sm text-gray-400 hover:text-[#2D6A2D] transition">
          ← Voltar para Início
        </a>
        <h1 className="text-2xl font-bold text-[#6B4C2A] mt-1">Formatura</h1>
        <p className="text-gray-500 text-sm mt-1">
          Alunos que concluíram o 4º nível
        </p>
      </div>

      {/* Abas */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button
          onClick={() => setAba('pendente_confirmacao')}
          className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold transition
            ${aba === 'pendente_confirmacao'
              ? 'bg-[#2D6A2D] text-white'
              : 'bg-white border border-gray-200 text-gray-600 hover:border-[#7ABF6E]'}`}
        >
          <Clock size={16} />
          Pendente de Confirmação
        </button>
        <button
          onClick={() => setAba('aguardando_formatura')}
          className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold transition
            ${aba === 'aguardando_formatura'
              ? 'bg-[#2D6A2D] text-white'
              : 'bg-white border border-gray-200 text-gray-600 hover:border-[#7ABF6E]'}`}
        >
          <GraduationCap size={16} />
          Aguardando Formatura
        </button>
        <button
          onClick={() => setAba('formado')}
          className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold transition
            ${aba === 'formado'
              ? 'bg-[#2D6A2D] text-white'
              : 'bg-white border border-gray-200 text-gray-600 hover:border-[#7ABF6E]'}`}
        >
          <Award size={16} />
          Formados
        </button>
      </div>

      {/* Lista */}
      {carregando ? (
        <div className="text-center py-16 text-gray-400">Carregando...</div>
      ) : alunos.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-4">{aba === 'formado' ? '🎓' : aba === 'pendente_confirmacao' ? '📋' : '⏳'}</div>
          <div className="font-semibold text-lg">
            {aba === 'formado'
              ? 'Nenhum aluno formado ainda'
              : aba === 'pendente_confirmacao'
              ? 'Nenhuma confirmação pendente'
              : 'Nenhum aluno aguardando formatura'}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          {alunos.map((aluno, i) => (
            <div key={aluno.id}
              className={`flex items-center justify-between px-6 py-4
                          ${i < alunos.length - 1 ? 'border-b border-gray-100' : ''}`}>

              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center
                                font-bold text-sm text-white shrink-0
                                ${aba === 'formado' ? 'bg-yellow-500' : 'bg-[#7ABF6E]'}`}>
                  {aluno.nome[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-gray-700 truncate">{aluno.nome}</div>
                  <div className="text-xs text-gray-400 truncate">
                    Matrícula {aluno.codigo_matricula} · {aluno.igreja_nome}
                  </div>
                  {aba === 'pendente_confirmacao' && aluno.turma_destino_nome && (
                    <div className="text-xs text-blue-500 truncate mt-0.5">
                      Aguardando confirmar para: {aluno.turma_destino_nome}
                    </div>
                  )}
                </div>
              </div>

              {aba === 'aguardando_formatura' && (
                <button
                  onClick={() => marcarFormado(aluno.id)}
                  disabled={processando === aluno.id}
                  className="flex items-center gap-1.5 bg-yellow-500 text-white px-3 py-2
                             rounded-xl text-xs font-semibold hover:opacity-90 transition
                             disabled:opacity-50 shrink-0 ml-2"
                >
                  <CheckCircle size={14} />
                  {processando === aluno.id ? 'Salvando...' : 'Marcar Formado'}
                </button>
              )}

              {aba === 'formado' && (
                <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-yellow-100 text-yellow-700 shrink-0 ml-2">
                  🎓 Formado
                </span>
              )}

            </div>
          ))}
        </div>
      )}

    </div>
  )
}