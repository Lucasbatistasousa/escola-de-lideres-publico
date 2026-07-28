'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Plus, Trash2, ExternalLink, X, Upload } from 'lucide-react'

type Inscricao = {
  id: number
  nome_completo: string
  telefone: string
  nome_lider: string
  celula: string | null
  data_encontro: string | null
  comprovante_url: string
  comprovante_nome: string | null
  comprovante_url_assinada: string | null
  criado_em: string
  status_pagamento: string
  turma_nome: string
  igreja_nome: string
  periodo_nome: string
}

type Periodo = {
  id: number
  nome: string
  data_inicio: string
  data_fim: string
  data_inicio_aulas: string | null
  ativo: boolean
}

export default function InscricoesPage() {
  const router = useRouter()
  const [inscricoes, setInscricoes] = useState<Inscricao[]>([])
  const [periodos, setPeriodos] = useState<Periodo[]>([])
  const [carregando, setCarregando] = useState(true)
  const [modalPeriodo, setModalPeriodo] = useState(false)
  const [nomePeriodo, setNomePeriodo] = useState('')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [dataInicioAulas, setDataInicioAulas] = useState('')
  const [modalEditarPeriodo, setModalEditarPeriodo] = useState<Periodo | null>(null)
  const [dataInicioAulasEdit, setDataInicioAulasEdit] = useState('')
  const [salvandoEdicao, setSalvandoEdicao] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [erroPeriodo, setErroPeriodo] = useState('')
  const [salvandoPeriodo, setSalvandoPeriodo] = useState(false)
  const [sucesso, setSucesso] = useState('')
  const [filtroTurma, setFiltroTurma] = useState('')
  const [filtroIgreja, setFiltroIgreja] = useState('')
  const [enviandoComprovante, setEnviandoComprovante] = useState<number | null>(null)
  const [filtroPagamento, setFiltroPagamento] = useState('')

  useEffect(() => {
    async function verificarECarregar() {
      const res = await fetch('/api/auth/me')
      if (!res.ok) {
        router.push('/login')
        return
      }
      const usuario = await res.json()
      const perfil = usuario.perfil === 'superadmin' ? 'superadmin' : usuario.perfil_atual || ''
      if (perfil === 'professor') {
        router.push('/')
        return
      }
      carregar()
    }
    verificarECarregar()
  }, [])

  async function carregar() {
    const [resInscricoes, resPeriodos] = await Promise.all([
      fetch('/api/inscricoes'),
      fetch('/api/periodos'),
    ])
    if (!resInscricoes.ok) {
      router.push('/')
      return
    }
    setInscricoes(await resInscricoes.json())
    setPeriodos(await resPeriodos.json())
    setCarregando(false)
  }

  async function atualizarPagamento(id: number, status: string) {
    await fetch(`/api/inscricoes/${id}/pagamento`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status_pagamento: status }),
    })
    carregar()
  }

  async function criarPeriodo() {
    setErroPeriodo('')
    if (!nomePeriodo || !dataInicio || !dataFim) {
      setErro('Preencha todos os campos.')
      return
    }
    setSalvandoPeriodo(true)
    const res = await fetch('/api/periodos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: nomePeriodo,
        data_inicio: dataInicio,
        data_fim: dataFim,
        data_inicio_aulas: dataInicioAulas || null,
      }),
    })
    if (res.ok) {
      setSucesso('Período criado!')
      setModalPeriodo(false)
      setNomePeriodo(''); setDataInicio(''); setDataFim(''); setDataInicioAulas('')
      carregar()
      setTimeout(() => setSucesso(''), 3000)
    } else {
      const data = await res.json()
      setErroPeriodo(data.erro || 'Erro ao criar período.')
    }
    setSalvandoPeriodo(false)
  }

  async function salvarEdicaoPeriodo() {
    if (!modalEditarPeriodo) return
    setSalvandoEdicao(true)
    await fetch(`/api/periodos/${modalEditarPeriodo.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data_inicio_aulas: dataInicioAulasEdit || null }),
    })
    setSalvandoEdicao(false)
    setModalEditarPeriodo(null)
    carregar()
  }

  async function deletarPeriodo(id: number) {
    if (!confirm('Deletar este período?')) return
    await fetch('/api/periodos', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    carregar()
  }

  async function anexarComprovante(inscricaoId: number, file: File) {
    setEnviandoComprovante(inscricaoId)
    const formData = new FormData()
    formData.append('comprovante', file)

    const res = await fetch(`/api/inscricoes/${inscricaoId}/comprovante`, {
      method: 'POST',
      body: formData,
    })

    if (res.ok) {
      carregar()
    } else {
      const data = await res.json()
      alert(data.erro || 'Erro ao anexar comprovante.')
    }
    setEnviandoComprovante(null)
  }

  const igrejas = [...new Set(inscricoes.map(i => i.igreja_nome))]
  const turmas = [...new Set(inscricoes.filter(i => !filtroIgreja || i.igreja_nome === filtroIgreja).map(i => i.turma_nome))]

  const inscricoesFiltradas = inscricoes.filter(i =>
    (!filtroIgreja || i.igreja_nome === filtroIgreja) &&
    (!filtroTurma || i.turma_nome === filtroTurma) &&
    (!filtroPagamento || i.status_pagamento === filtroPagamento)
  )

  if (carregando) {
    return <div className="text-center py-16 text-gray-400">Carregando...</div>
  }

  function formatarTelefone(valor: string) {
    const numeros = valor.replace(/\D/g, '')
    if (numeros.length <= 10) {
        return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`
    }
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7, 11)}`
    }

  return (
    <div>
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <a href="/" className="text-sm text-gray-400 hover:text-[#2D6A2D] transition">
            ← Voltar para Início
          </a>
          <h1 className="text-2xl font-bold text-[#6B4C2A] mt-1">Inscrições</h1>
          <p className="text-gray-500 text-sm mt-1">Gerencie inscrições e períodos</p>
        </div>
        <button
          onClick={() => setModalPeriodo(true)}
          className="flex items-center gap-2 bg-[#2D6A2D] text-white px-4 py-2
                     rounded-lg font-semibold text-sm hover:opacity-90 transition">
          <Plus size={16} />
          Novo Período
        </button>
      </div>

      {sucesso && (
        <div className="bg-green-100 text-green-700 border border-green-300 px-4 py-3 rounded-lg text-sm mb-4">
          {sucesso}
        </div>
      )}

      {/* Períodos ativos */}
      {periodos.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Períodos de Inscrição</h2>
          <div className="flex flex-col gap-2">
            {periodos.map(p => {
              const inicio = new Date(p.data_inicio).toLocaleDateString('pt-BR')
              const fim = new Date(p.data_fim).toLocaleDateString('pt-BR')
              const hoje = new Date()
              const aberto = new Date(p.data_inicio) <= hoje && new Date(p.data_fim) >= hoje
              return (
                <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{p.nome}</p>
                    <p className="text-xs text-gray-400">{inicio} até {fim}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold
                      ${aberto ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {aberto ? 'Aberto' : 'Encerrado'}
                    </span>
                    <button
                      onClick={() => {
                        setModalEditarPeriodo(p)
                        setDataInicioAulasEdit(p.data_inicio_aulas ? p.data_inicio_aulas.split('T')[0] : '')
                      }}
                      className="text-xs text-[#2D6A2D] font-medium hover:underline"
                    >
                      Editar
                    </button>
                    <button onClick={() => deletarPeriodo(p.id)} className="text-red-400 hover:text-red-600 transition">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={filtroIgreja}
          onChange={e => { setFiltroIgreja(e.target.value); setFiltroTurma('') }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] bg-white"
        >
          <option value="">Todas as igrejas</option>
          {igrejas.map(i => <option key={i} value={i}>{i}</option>)}
        </select>
        <select
          value={filtroTurma}
          onChange={e => setFiltroTurma(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] bg-white"
        >
          <option value="">Todas as turmas</option>
          {turmas.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={filtroPagamento}
          onChange={e => setFiltroPagamento(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] bg-white"
        >
          <option value="">Todos os pagamentos</option>
          <option value="pendente">Pendente</option>
          <option value="pago">Pago</option>
          <option value="isento">Isento</option>
        </select>
        <span className="text-sm text-gray-400 self-center">
          {inscricoesFiltradas.length} inscrição{inscricoesFiltradas.length !== 1 ? 'ões' : ''}
        </span>
      </div>

      {/* Lista de inscrições */}
      {inscricoesFiltradas.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText size={48} className="mx-auto mb-4 opacity-30" />
          <p className="font-semibold">Nenhuma inscrição encontrada</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {inscricoesFiltradas.map(ins => {
            const data = new Date(ins.criado_em).toLocaleDateString('pt-BR')
            return (
              <div key={ins.id} className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-bold text-gray-800">{ins.nome_completo}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Telefone: {formatarTelefone(ins.telefone)}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">
                        {ins.turma_nome}
                      </span>
                      <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                        {ins.igreja_nome}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
                      <p className="text-xs text-gray-500">
                        <span className="font-medium">Líder:</span> {ins.nome_lider}
                      </p>
                      {ins.celula && (
                        <p className="text-xs text-gray-500">
                          <span className="font-medium">Célula:</span> {ins.celula}
                        </p>
                      )}
                      {ins.data_encontro && (
                        <p className="text-xs text-gray-500">
                          <span className="font-medium">Encontro:</span>{' '}
                          {new Date(ins.data_encontro).toLocaleDateString('pt-BR')}
                        </p>
                      )}
                      <p className="text-xs text-gray-500">
                        <span className="font-medium">Inscrito em:</span> {data}
                      </p>
                    </div>
                  </div>

                  {/* Comprovante e pagamento */}
                  <div className="flex flex-col gap-2 shrink-0">
                    {ins.comprovante_url_assinada ? (
                      <a href={ins.comprovante_url_assinada}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 bg-[#2D6A2D] text-white
                                   px-3 py-2 rounded-xl text-xs font-semibold
                                   hover:opacity-90 transition justify-center"
                      >
                        <ExternalLink size={13} />
                        Comprovante
                      </a>
                    ) : (
                      <label className="flex items-center gap-1.5 bg-white border border-gray-200
                                 text-gray-600 px-3 py-2 rounded-xl text-xs font-semibold
                                 hover:border-[#7ABF6E] transition justify-center cursor-pointer">
                        <Upload size={13} />
                        {enviandoComprovante === ins.id ? 'Enviando...' : 'Anexar'}
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          disabled={enviandoComprovante === ins.id}
                          onChange={e => {
                            const file = e.target.files?.[0]
                            if (file) anexarComprovante(ins.id, file)
                          }}
                        />
                      </label>
                    )}
                    <select
                      value={ins.status_pagamento || 'pendente'}
                      onChange={e => atualizarPagamento(ins.id, e.target.value)}
                      className={`text-xs font-semibold px-3 py-2 rounded-xl border-0 cursor-pointer
                        ${ins.status_pagamento === 'pago'
                          ? 'bg-green-100 text-green-700'
                          : ins.status_pagamento === 'isento'
                          ? 'bg-blue-100 text-blue-600'
                          : 'bg-yellow-100 text-yellow-700'}`}
                    >
                      <option value="pendente">Pendente</option>
                      <option value="pago">Pago</option>
                      <option value="isento">Isento</option>
                    </select>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal novo período */}
      {modalPeriodo && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[#6B4C2A]">Novo Período</h2>
              <button onClick={() => setModalPeriodo(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            {erroPeriodo && (
              <div className="bg-red-100 text-red-600 border border-red-200 px-4 py-3 rounded-xl text-sm mb-4">
                {erroPeriodo}
              </div>
            )}

            <div className="flex flex-col gap-4 min-w-0">
              <div className="min-w-0">
                <label className="block text-sm font-semibold text-gray-600 mb-1">Nome do período</label>
                <input type="text" value={nomePeriodo} onChange={e => setNomePeriodo(e.target.value)}
                  placeholder="Ex: Inscrições 1º Semestre 2026"
                  className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                  style={{ boxSizing: 'border-box' }} />
              </div>
              <div className="min-w-0">
                <label className="block text-sm font-semibold text-gray-600 mb-1">Data de início</label>
                <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)}
                  className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                  style={{ boxSizing: 'border-box' }} />
              </div>
              <div className="min-w-0">
                <label className="block text-sm font-semibold text-gray-600 mb-1">Data de encerramento</label>
                <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)}
                  className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                  style={{ boxSizing: 'border-box' }} />
              </div>
              <div className="min-w-0">
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Data de início das aulas <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <input type="date" value={dataInicioAulas} onChange={e => setDataInicioAulas(e.target.value)}
                  className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                  style={{ boxSizing: 'border-box' }} />
              </div>
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <button onClick={() => { setModalPeriodo(false); setErroPeriodo('') }}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 transition">
                Cancelar
              </button>
              <button onClick={criarPeriodo} disabled={salvando}
                className="bg-[#2D6A2D] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition disabled:opacity-50">
                {salvandoPeriodo ? 'Salvando...' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal editar data de início das aulas */}
      {modalEditarPeriodo && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[#6B4C2A]">Editar Período</h2>
              <button onClick={() => setModalEditarPeriodo(null)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4">{modalEditarPeriodo.nome}</p>

            <div className="min-w-0">
              <label className="block text-sm font-semibold text-gray-600 mb-1">
                Data de início das aulas
              </label>
              <input
                type="date"
                value={dataInicioAulasEdit}
                onChange={e => setDataInicioAulasEdit(e.target.value)}
                className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                style={{ boxSizing: 'border-box' }}
              />
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <button onClick={() => setModalEditarPeriodo(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 transition">
                Cancelar
              </button>
              <button onClick={salvarEdicaoPeriodo} disabled={salvandoEdicao}
                className="bg-[#2D6A2D] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition disabled:opacity-50">
                {salvandoEdicao ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}