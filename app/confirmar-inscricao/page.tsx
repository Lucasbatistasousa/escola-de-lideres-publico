'use client'

import { useState } from 'react'
import { Search, CheckCircle, Upload, X, ArrowLeft } from 'lucide-react'

type AlunoInfo = {
  nome: string
  turma_destino_nome: string
  igreja_nome: string
}

export default function ConfirmarInscricaoPage() {
  const [etapa, setEtapa] = useState<'buscar' | 'formulario' | 'sucesso'>('buscar')
  const [codigo, setCodigo] = useState('')
  const [alunoInfo, setAlunoInfo] = useState<AlunoInfo | null>(null)
  const [periodoAberto, setPeriodoAberto] = useState(true)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  const [telefone, setTelefone] = useState('')
  const [nomeLider, setNomeLider] = useState('')
  const [celula, setCelula] = useState('')
  const [celulas, setCelulas] = useState<{ id: number; nome: string }[]>([])
  const [dataEncontro, setDataEncontro] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [enviando, setEnviando] = useState(false)

  function formatarTelefone(valor: string) {
    const numeros = valor.replace(/\D/g, '')
    if (numeros.length <= 2) return `(${numeros}`
    if (numeros.length <= 6) return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`
    if (numeros.length <= 10) return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7, 11)}`
  }

  async function buscar() {
    setErro('')
    if (!codigo.trim()) {
      setErro('Digite seu número de matrícula.')
      return
    }
    setCarregando(true)

    const res = await fetch(`/api/confirmar-inscricao?codigo=${encodeURIComponent(codigo.trim())}`)
    const data = await res.json()

    if (!res.ok) {
      setErro(data.erro || 'Erro ao buscar matrícula.')
      setCarregando(false)
      return
    }

    const resCelulas = await fetch('/api/celulas')
    setCelulas(await resCelulas.json())

    setAlunoInfo(data.aluno)
    setPeriodoAberto(data.periodo_aberto)
    setEtapa('formulario')
    setCarregando(false)
  }

  function handleArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const permitidos = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']
    if (!permitidos.includes(file.type)) {
      setErro('Formato inválido. Envie apenas PDF, JPG ou PNG.')
      return
    }
    setErro('')
    setArquivo(file)
  }

  async function confirmar() {
    setErro('')
    if (!telefone || !nomeLider) {
      setErro('Preencha todos os campos obrigatórios.')
      return
    }
    setEnviando(true)

    try {
      let comprovanteUrl = null
      let comprovanteNome = null

      if (arquivo) {
        const formData = new FormData()
        formData.append('comprovante', arquivo)
        const resUpload = await fetch('/api/inscricao/upload', { method: 'POST', body: formData })
        const dataUpload = await resUpload.json()
        if (!resUpload.ok) {
          setErro(dataUpload.erro || 'Erro ao enviar comprovante.')
          setEnviando(false)
          return
        }
        comprovanteUrl = dataUpload.path
        comprovanteNome = dataUpload.nome_original
      }

      const res = await fetch('/api/confirmar-inscricao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codigo_matricula: codigo.trim(),
          telefone,
          nome_lider: nomeLider,
          celula,
          data_encontro: dataEncontro || null,
          comprovante_url: comprovanteUrl,
          comprovante_nome: comprovanteNome,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setErro(data.erro || 'Erro ao confirmar inscrição.')
        setEnviando(false)
        return
      }

      setEtapa('sucesso')
    } catch {
      setErro('Erro ao conectar com o servidor.')
    }
    setEnviando(false)
  }

  // Etapa 1 — buscar matrícula
  if (etapa === 'buscar') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-5xl mb-3">🎓</div>
            <h1 className="text-2xl font-bold text-[#2D6A2D]">Confirmar Inscrição</h1>
            <p className="text-gray-500 text-sm mt-1">Digite seu número de matrícula para continuar no próximo nível</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Número de matrícula</label>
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
              {carregando ? 'Buscando...' : 'Continuar'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Etapa 3 — sucesso
  if (etapa === 'sucesso') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 max-w-md w-full text-center">
          <CheckCircle size={56} className="text-[#2D6A2D] mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-800 mb-2">Inscrição Confirmada!</h1>
          <p className="text-gray-500 text-sm">
            Sua inscrição para {alunoInfo?.turma_destino_nome} foi confirmada com sucesso. Em breve você receberá mais informações da sua liderança.
          </p>
        </div>
      </div>
    )
  }

  // Etapa 2 — formulário
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-lg mx-auto">

        <button
          onClick={() => setEtapa('buscar')}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-[#2D6A2D] transition mb-6"
        >
          <ArrowLeft size={16} />
          Voltar
        </button>

        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-5 text-center">
          <p className="text-sm text-gray-600">Parabéns, <strong>{alunoInfo?.nome}</strong>!</p>
          <p className="text-sm text-gray-600 mt-1">
            Você foi aprovado para continuar em:
          </p>
          <p className="text-lg font-bold text-[#2D6A2D] mt-1">{alunoInfo?.turma_destino_nome}</p>
          <p className="text-xs text-gray-400 mt-1">{alunoInfo?.igreja_nome}</p>
        </div>

        {!periodoAberto ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 text-center">
            <p className="text-sm text-yellow-700">
              As inscrições para o próximo período ainda não estão abertas. Volte aqui quando a liderança avisar que o período de confirmação está disponível.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 flex flex-col gap-5">

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Telefone de contato <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={telefone}
                onChange={e => setTelefone(formatarTelefone(e.target.value))}
                placeholder="(00) 00000-0000"
                maxLength={15}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Nome do líder direto <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={nomeLider}
                onChange={e => setNomeLider(e.target.value)}
                placeholder="Nome do seu líder"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Célula
              </label>
              <select
                value={celula}
                onChange={e => setCelula(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] bg-white"
              >
                <option value="">Selecione sua equipe/célula...</option>
                {celulas.map(c => (
                  <option key={c.id} value={c.nome}>{c.nome}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Data do próximo Encontro com Deus
              </label>
              <input
                type="date"
                value={dataEncontro}
                onChange={e => setDataEncontro(e.target.value)}
                className="w-full min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
                style={{ boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Comprovante de pagamento <span className="text-gray-400 font-normal">(opcional)</span>
              </label>
              <p className="text-xs text-gray-400 mb-2">Apenas PDF, JPG ou PNG.</p>
              <label className={`flex flex-col items-center justify-center border-2 border-dashed
                rounded-xl p-5 cursor-pointer transition
                ${arquivo ? 'border-[#2D6A2D] bg-green-50' : 'border-gray-300 hover:border-[#7ABF6E]'}
              `}>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleArquivo} className="hidden" />
                {arquivo ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle size={20} className="text-[#2D6A2D]" />
                    <span className="text-sm font-medium text-[#2D6A2D]">{arquivo.name}</span>
                    <button type="button" onClick={e => { e.preventDefault(); setArquivo(null) }} className="text-gray-400 hover:text-red-500">
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload size={24} className="text-gray-400 mx-auto mb-1" />
                    <p className="text-sm text-gray-500">Clique para selecionar o arquivo</p>
                  </div>
                )}
              </label>
            </div>

            {erro && (
              <div className="bg-red-100 text-red-600 border border-red-200 px-4 py-3 rounded-xl text-sm">
                {erro}
              </div>
            )}

            <button
              onClick={confirmar}
              disabled={enviando}
              className="w-full bg-[#2D6A2D] text-white py-3 rounded-2xl font-semibold
                         text-sm hover:opacity-90 transition disabled:opacity-50"
            >
              {enviando ? 'Confirmando...' : 'Confirmar Inscrição'}
            </button>
          </div>
        )}

      </div>
    </div>
  )
}