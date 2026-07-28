'use client'

import { useEffect, useState } from 'react'
import { Upload, CheckCircle, X } from 'lucide-react'

type Turma = {
  id: number
  nome: string
  igreja_nome: string
}

type Igreja = {
  nome: string
  turmas: Turma[]
}

type Periodo = {
  nome: string
  data_inicio_aulas: string | null
}

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

function formatarInicioPeriodo(dataInicioStr: string) {
  const [ano, mes, dia] = dataInicioStr.split('T')[0].split('-').map(Number)
  const primeiroDia = new Date(ano, mes - 1, dia)
  const segundoDia = new Date(ano, mes - 1, dia + 1) // o próprio JS já rola pro mês/ano seguinte se precisar

  const mesmoMes =
    primeiroDia.getMonth() === segundoDia.getMonth() &&
    primeiroDia.getFullYear() === segundoDia.getFullYear()

  if (mesmoMes) {
    return `Dias ${primeiroDia.getDate()} e ${segundoDia.getDate()} de ${MESES[primeiroDia.getMonth()]} de ${primeiroDia.getFullYear()}`
  }

  return `Dia ${primeiroDia.getDate()} de ${MESES[primeiroDia.getMonth()]} e dia ${segundoDia.getDate()} de ${MESES[segundoDia.getMonth()]} de ${segundoDia.getFullYear()}`
}

export default function InscricaoPage() {
  const [aberto, setAberto] = useState<boolean | null>(null)
  const [periodo, setPeriodo] = useState<Periodo | null>(null)
  const [turmas, setTurmas] = useState<Turma[]>([])
  const [igrejas, setIgrejas] = useState<Igreja[]>([])
  const [igrejaSel, setIgrejaSel] = useState('')
  const [turmaSel, setTurmaSel] = useState('')

  const [nomeCompleto, setNomeCompleto] = useState('')
  const [telefone, setTelefone] = useState('')
  const [nomeLider, setNomeLider] = useState('')
  const [celula, setCelula] = useState('')
  const [celulas, setCelulas] = useState<{ id: number; nome: string }[]>([])
  const [dataEncontro, setDataEncontro] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erroArquivo, setErroArquivo] = useState('')

  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState(false)
  const [codigoMatricula, setCodigoMatricula] = useState('')

  useEffect(() => {
    fetch('/api/inscricao').then(r => r.json()).then(data => {
      setAberto(data.aberto)
      if (data.aberto) {
        setPeriodo(data.periodo)
        setTurmas(data.turmas)
        const mapa: Record<string, Igreja> = {}
        data.turmas.forEach((t: Turma) => {
          if (!mapa[t.igreja_nome]) {
            mapa[t.igreja_nome] = { nome: t.igreja_nome, turmas: [] }
          }
          mapa[t.igreja_nome].turmas.push(t)
        })
        setIgrejas(Object.values(mapa))
      }
    })
    fetch('/api/celulas').then(r => r.json()).then(setCelulas)
  }, [])

  function handleArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const permitidos = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']
    if (!permitidos.includes(file.type)) {
      setErroArquivo('Formato inválido. Envie apenas PDF, JPG ou PNG.')
      setArquivo(null)
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setErroArquivo('Arquivo muito grande. Máximo 10MB.')
      setArquivo(null)
      return
    }
    setErroArquivo('')
    setArquivo(file)
  }

  async function enviar() {
    setErro('')
    if (!nomeCompleto || !telefone || !nomeLider || !celula || !turmaSel) {
      setErro('Preencha todos os campos obrigatórios.')
      return
    }

    setEnviando(true)

    try {
      // 1. Upload do comprovante (opcional)
      let comprovanteUrl = null
      let comprovanteNome = null

      if (arquivo) {
        const formData = new FormData()
        formData.append('comprovante', arquivo)
        const resUpload = await fetch('/api/inscricao/upload', {
          method: 'POST',
          body: formData,
        })
        const dataUpload = await resUpload.json()
        if (!resUpload.ok) {
          setErro(dataUpload.erro || 'Erro ao enviar comprovante.')
          setEnviando(false)
          return
        }
        comprovanteUrl = dataUpload.path
        comprovanteNome = dataUpload.nome_original
      }

      // 2. Salva inscrição
      const res = await fetch('/api/inscricao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome_completo: nomeCompleto,
          telefone,
          nome_lider: nomeLider,
          celula,
          turma_id: Number(turmaSel),
          data_encontro: dataEncontro || null,
          comprovante_url: comprovanteUrl,
          comprovante_nome: comprovanteNome,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setErro(data.erro || 'Erro ao enviar inscrição.')
        setEnviando(false)
        return
      }

      setCodigoMatricula(data.codigo_matricula || '')
      setSucesso(true)
    } catch {
      setErro('Erro ao conectar com o servidor.')
    }
    setEnviando(false)
  }

  // Tela de carregamento
  if (aberto === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Carregando...</p>
      </div>
    )
  }

  // Inscrições fechadas
  if (!aberto) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 max-w-md w-full text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Inscrições Encerradas</h1>
          <p className="text-gray-500 text-sm">As inscrições para a Escola de Líderes não estão abertas no momento. Entre em contato com a sua liderança para mais informações.</p>
        </div>
      </div>
    )
  }

  // Tela de sucesso
  if (sucesso) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 max-w-md w-full text-center">
          <CheckCircle size={56} className="text-[#2D6A2D] mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-800 mb-2">Inscrição Realizada!</h1>
          <p className="text-gray-500 text-sm mb-5">Sua inscrição foi recebida com sucesso. Em breve você receberá mais informações da sua liderança.</p>

          {codigoMatricula && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-1">Seu número de matrícula é:</p>
              <p className="text-2xl font-bold text-[#2D6A2D] tracking-wide">{codigoMatricula}</p>
              <p className="text-xs text-gray-400 mt-2">Guarde esse código — você vai usar ele para consultar suas notas e frequência.</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  const turmasDaIgreja = turmas.filter(t => t.igreja_nome === igrejaSel)

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-lg mx-auto">

        {/* Cabeçalho / Descrição do período */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-6">
          <h1 className="text-xl font-bold text-[#2D6A2D] mb-3">
            {periodo?.nome || 'Escola de Líderes'}
          </h1>
          <hr className="border-gray-100 mb-3" />

          {periodo?.data_inicio_aulas && (
            <p className="text-sm text-gray-700 mb-1">
              <strong className="text-[#2D6A2D]">Início:</strong> {formatarInicioPeriodo(periodo.data_inicio_aulas)}
            </p>
          )}
          <p className="text-sm text-gray-700 mb-1">
            <strong className="text-[#2D6A2D]">Dias:</strong> Domingo e Segunda-feira
          </p>
          <p className="text-sm text-gray-700 mb-1">
            <strong className="text-[#2D6A2D]">Locais/Horários:</strong>
          </p>
          <ul className="text-sm text-gray-700 list-disc pl-5 mb-4">
            <li><strong className="text-[#6B4C2A]">Central:</strong> Domingo às 16h e Segunda-feira às 19h</li>
            <li><strong className="text-[#6B4C2A]">Leste:</strong> Domingo às 8h</li>
            <li><strong className="text-[#6B4C2A]">Oeste:</strong> Segunda-feira às 19h30</li>
          </ul>

          <div className="bg-yellow-50 text-yellow-600 border border-yellow-200 rounded-xl px-4 py-3 mb-4">
            <p className="text-sm mb-1">
              <strong>ATENÇÃO</strong> — Inscrições no valor de R$50,00 — PIX 03.192.211/0001-61 (CNPJ da igreja)
            </p>
            <p className="text-sm">
              Obs: Sua matrícula só é confirmada mediante o pagamento!
            </p>
          </div>

          <p className="text-sm text-gray-600">
            Anexar o comprovante de pagamento neste formulário ou enviar o comprovante do pagamento
            da inscrição para o financeiro da Escola de Líderes com o seu nome, equipe e nível. ((34) 99651-1639 - Flaviane)
          </p>
        </div>

        
        <a href="/confirmar-inscricao"
          className="flex items-center justify-center gap-2 bg-white border border-[#7ABF6E]
                     text-[#2D6A2D] py-3 rounded-2xl font-semibold text-sm mb-6
                     hover:bg-green-50 transition"
        >
          Já tenho matrícula — Confirmar próximo nível
        </a>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-400">ou faça uma nova inscrição</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 flex flex-col gap-5">

          {/* Nome completo */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Nome completo <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={nomeCompleto}
              onChange={e => setNomeCompleto(e.target.value)}
              placeholder="Seu nome completo"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
            />
          </div>

          {/* Telefone */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Telefone de contato <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              value={telefone}
              onChange={e => setTelefone(e.target.value)}
              placeholder="(00) 00000-0000"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
            />
          </div>

          {/* Nome do líder */}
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

          {/* Célula/Equipe */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Célula <span className="text-red-500">*</span>
            </label>
            <select
              value={celula}
              onChange={e => setCelula(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] bg-white"
            >
              <option value="">Selecione sua célula...</option>
              {celulas.map(c => (
                <option key={c.id} value={c.nome}>{c.nome}</option>
              ))}
            </select>
          </div>

          <hr className="border-gray-100" />
          <p className="text-sm font-semibold text-[#2D6A2D] -mb-2">Local e turma</p>

          {/* Igreja/Setorial */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Local (Igreja/Setorial) <span className="text-red-500">*</span>
            </label>
            <select
              value={igrejaSel}
              onChange={e => { setIgrejaSel(e.target.value); setTurmaSel('') }}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] bg-white"
            >
              <option value="">Selecione o local...</option>
              {igrejas.map(i => (
                <option key={i.nome} value={i.nome}>{i.nome}</option>
              ))}
            </select>
          </div>

          {/* Turma/Nível */}
          {igrejaSel && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Nível e horário <span className="text-red-500">*</span>
              </label>
              <select
                value={turmaSel}
                onChange={e => setTurmaSel(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#7ABF6E] bg-white"
              >
                <option value="">Selecione o nível/horário...</option>
                {turmasDaIgreja.map(t => (
                  <option key={t.id} value={t.id}>{t.nome}</option>
                ))}
              </select>
            </div>
          )}

          <hr className="border-gray-100" />
          <p className="text-sm font-semibold text-[#2D6A2D] -mb-2">Informações adicionais</p>

          {/* Data do próximo encontro com Deus */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Data do próximo Encontro com Deus
            </label>
            <input
              type="date"
              value={dataEncontro}
              onChange={e => setDataEncontro(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-[#7ABF6E]"
            />
          </div>

          {/* Comprovante */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Comprovante de pagamento <span className="text-gray-400 font-normal">(opcional)</span>
            </label>
            <p className="text-xs text-gray-400 mb-2">Apenas PDF, JPG ou PNG. Máximo 10MB.</p>

            <label className={`flex flex-col items-center justify-center border-2 border-dashed
              rounded-xl p-5 cursor-pointer transition
              ${arquivo ? 'border-[#2D6A2D] bg-green-50' : 'border-gray-300 hover:border-[#7ABF6E]'}
              ${erroArquivo ? 'border-red-400 bg-red-50' : ''}
            `}>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleArquivo} className="hidden" />
              {arquivo ? (
                <div className="flex items-center gap-2">
                  <CheckCircle size={20} className="text-[#2D6A2D]" />
                  <span className="text-sm font-medium text-[#2D6A2D]">{arquivo.name}</span>
                  <button
                    type="button"
                    onClick={e => { e.preventDefault(); setArquivo(null) }}
                    className="text-gray-400 hover:text-red-500"
                  >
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
            {erroArquivo && (
              <p className="text-xs text-red-500 mt-1">{erroArquivo}</p>
            )}
          </div>

          {/* Erro */}
          {erro && (
            <div className="bg-red-100 text-red-600 border border-red-200 px-4 py-3 rounded-xl text-sm">
              {erro}
            </div>
          )}

          {/* Botão */}
          <button
            onClick={enviar}
            disabled={enviando}
            className="w-full bg-[#2D6A2D] text-white py-3 rounded-2xl font-semibold
                       text-sm hover:opacity-90 transition disabled:opacity-50"
          >
            {enviando ? 'Enviando...' : 'Enviar Inscrição'}
          </button>

        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          Escola de Líderes · Seus dados estão protegidos
        </p>
      </div>
    </div>
  )
}