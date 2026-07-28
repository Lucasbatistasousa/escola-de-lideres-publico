'use client'

import { useState, useEffect } from 'react'
import { Church, Plus, X, UserPlus } from 'lucide-react'
import { useRouter } from 'next/navigation'

type Igreja = {
  id: number
  nome: string
  ativo: number
  criado_em: string
  diretor_nome: string | null
}

type UsuarioEncontrado = {
  id: number
  nome: string
  email: string
}

export default function IgrejasPage() {
  const router = useRouter()
  const [igrejas, setIgrejas]         = useState<Igreja[]>([])
  const [loading, setLoading]         = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [erro, setErro]               = useState('')
  const [sucesso, setSucesso]         = useState('')

  // Formulário nova igreja
  const [nomeIgreja, setNomeIgreja]     = useState('')
  const [nomeDiretor, setNomeDiretor]   = useState('')
  const [emailDiretor, setEmailDiretor] = useState('')
  const [senhaDiretor, setSenhaDiretor] = useState('')

  // Modal vincular usuário
  const [modalVinculo, setModalVinculo]         = useState(false)
  const [igrejaSelecionada, setIgrejaSelecionada] = useState<Igreja | null>(null)
  const [emailBusca, setEmailBusca]             = useState('')
  const [usuarioEncontrado, setUsuarioEncontrado] = useState<UsuarioEncontrado | null>(null)
  const [perfilVinculo, setPerfilVinculo]       = useState('diretor')
  const [buscando, setBuscando]                 = useState(false)
  const [vinculando, setVinculando]             = useState(false)
  const [erroVinculo, setErroVinculo]           = useState('')
  const [sucessoVinculo, setSucessoVinculo]     = useState('')

  useEffect(() => {
    async function verificar() {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      if (data.perfil !== 'superadmin') {
        router.push('/')
        return
      }
      carregarIgrejas()
    }
    verificar()
  }, [])

  async function carregarIgrejas() {
    const res = await fetch('/api/igrejas')
    const data = await res.json()
    setIgrejas(data)
    setLoading(false)
  }

  async function criarIgreja(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    const res = await fetch('/api/igrejas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome_igreja   : nomeIgreja,
        nome_diretor  : nomeDiretor,
        email_diretor : emailDiretor,
        senha_diretor : senhaDiretor,
      })
    })

    const data = await res.json()

    if (!res.ok) {
      setErro(data.erro)
      return
    }

    setSucesso('Igreja criada com sucesso!')
    setModalAberto(false)
    setNomeIgreja(''); setNomeDiretor('')
    setEmailDiretor(''); setSenhaDiretor('')
    carregarIgrejas()
    setTimeout(() => setSucesso(''), 3000)
  }

  async function deletarIgreja(id: number, nome: string) {
    if (!confirm(`Deletar a igreja "${nome}" e todos os dados?`)) return
    await fetch(`/api/igrejas/${id}`, { method: 'DELETE' })
    carregarIgrejas()
  }

  function abrirModalVinculo(igreja: Igreja) {
    setIgrejaSelecionada(igreja)
    setEmailBusca('')
    setUsuarioEncontrado(null)
    setPerfilVinculo('diretor')
    setErroVinculo('')
    setSucessoVinculo('')
    setModalVinculo(true)
  }

  async function buscarUsuario() {
    if (!emailBusca.trim()) return
    setBuscando(true)
    setErroVinculo('')
    setUsuarioEncontrado(null)

    const res = await fetch(`/api/usuarios?email=${encodeURIComponent(emailBusca)}`)
    const data = await res.json()

    if (!res.ok || !data || (Array.isArray(data) && data.length === 0)) {
      setErroVinculo('Nenhum usuário encontrado com esse email.')
    } else {
      const usuario = Array.isArray(data) ? data[0] : data
      setUsuarioEncontrado(usuario)
    }
    setBuscando(false)
  }

  async function vincularUsuario() {
    if (!usuarioEncontrado || !igrejaSelecionada) return
    setVinculando(true)
    setErroVinculo('')

    const res = await fetch(`/api/igrejas/${igrejaSelecionada.id}/vincular`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usuario_id: usuarioEncontrado.id,
        perfil: perfilVinculo,
      }),
    })

    const data = await res.json()

    if (res.ok) {
      setSucessoVinculo(`${usuarioEncontrado.nome} vinculado como ${perfilVinculo}!`)
      setUsuarioEncontrado(null)
      setEmailBusca('')
      carregarIgrejas()
    } else {
      setErroVinculo(data.erro || 'Erro ao vincular usuário.')
    }
    setVinculando(false)
  }

  return (
    <div>

      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <a href="/" className="text-sm text-gray-400 hover:text-verde-escuro transition">
            ← Voltar para Início
          </a>
          <h1 className="text-2xl font-bold text-marrom mt-1">Igrejas</h1>
          <p className="text-gray-500 text-sm mt-1">
            Gerencie as igrejas cadastradas no sistema
          </p>
        </div>
        <button
          onClick={() => setModalAberto(true)}
          className="flex items-center gap-2 bg-verde-escuro text-white
                     px-4 py-2 rounded-lg font-semibold text-sm
                     hover:bg-opacity-90 transition">
          <Plus size={16} />
          Nova Igreja
        </button>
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
      ) : igrejas.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Church size={48} className="mx-auto mb-4 opacity-30" />
          <div className="font-semibold text-lg">Nenhuma igreja cadastrada</div>
          <p className="text-sm mt-1">
            Clique em <strong>+ Nova Igreja</strong> para começar
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {igrejas.map(igreja => {
            const partes = igreja.criado_em?.split('-') || []
            const dataFmt = partes.length === 3
              ? `${partes[2]}/${partes[1]}/${partes[0]}`
              : igreja.criado_em

            return (
              <div key={igreja.id}
                className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-verde-escuro text-lg">
                      {igreja.nome}
                    </div>
                    <div className="text-sm text-gray-400 mt-1">
                      {igreja.diretor_nome
                        ? `Diretor: ${igreja.diretor_nome}`
                        : 'Sem diretor cadastrado'}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      Criada em {dataFmt}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full
                      ${igreja.ativo
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-500'}`}>
                      {igreja.ativo ? 'Ativa' : 'Inativa'}
                    </span>
                    <button
                      onClick={() => abrirModalVinculo(igreja)}
                      title="Vincular usuário"
                      className="text-verde-escuro hover:text-verde-claro transition">
                      <UserPlus size={18} />
                    </button>
                    <button
                      onClick={() => deletarIgreja(igreja.id, igreja.nome)}
                      className="text-red-400 hover:text-red-600 transition">
                      <X size={18} />
                    </button>
                  </div>
                </div>

              </div>
            )
          })}
        </div>
      )}

      {/* Modal nova igreja */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black bg-opacity-40
                        flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md
                          max-h-screen overflow-y-auto">

            <h2 className="text-xl font-bold text-marrom mb-6">Nova Igreja</h2>

            {erro && (
              <div className="bg-red-100 text-red-700 border border-red-300
                              px-4 py-3 rounded-lg text-sm mb-4">
                {erro}
              </div>
            )}

            <form onSubmit={criarIgreja} className="flex flex-col gap-4">

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Nome da Igreja
                </label>
                <input type="text" value={nomeIgreja}
                  onChange={e => setNomeIgreja(e.target.value)}
                  required placeholder="Ex: Monte Sião Central"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
              </div>

              <hr className="border-gray-100" />
              <p className="text-sm font-semibold text-gray-500">Dados do Diretor</p>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Nome do Diretor
                </label>
                <input type="text" value={nomeDiretor}
                  onChange={e => setNomeDiretor(e.target.value)}
                  required placeholder="Ex: João da Silva"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Email do Diretor
                </label>
                <input type="email" value={emailDiretor}
                  onChange={e => setEmailDiretor(e.target.value)}
                  required placeholder="joao@igreja.com"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1">
                  Senha do Diretor
                </label>
                <input type="password" value={senhaDiretor}
                  onChange={e => setSenhaDiretor(e.target.value)}
                  required placeholder="Mínimo 6 caracteres"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro" />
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

      {/* Modal vincular usuário */}
      {modalVinculo && igrejaSelecionada && (
        <div className="fixed inset-0 bg-black bg-opacity-40
                        flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">

            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-marrom">Vincular Usuário</h2>
              <button onClick={() => setModalVinculo(false)}
                className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <p className="text-sm text-gray-500 mb-5">
              Igreja: <span className="font-semibold text-gray-700">{igrejaSelecionada.nome}</span>
            </p>

            {/* Busca por email */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-600 mb-1">
                Email do usuário
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={emailBusca}
                  onChange={e => setEmailBusca(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && buscarUsuario()}
                  placeholder="email@exemplo.com"
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-verde-claro"
                />
                <button
                  onClick={buscarUsuario}
                  disabled={buscando}
                  className="bg-verde-escuro text-white px-4 py-2 rounded-lg text-sm
                             disabled:opacity-50 hover:opacity-90 transition">
                  {buscando ? '...' : 'Buscar'}
                </button>
              </div>
            </div>

            {/* Usuário encontrado */}
            {usuarioEncontrado && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-3 pb-3 border-b border-green-200 mb-3">
                  <div className="w-9 h-9 rounded-full bg-[#2D6A2D] flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm font-bold">
                      {usuarioEncontrado.nome.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{usuarioEncontrado.nome}</p>
                    <p className="text-xs text-gray-500">{usuarioEncontrado.email}</p>
                  </div>
                </div>

                <div className="mt-0">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Perfil nesta igreja
                  </label>
                  <select
                    value={perfilVinculo}
                    onChange={e => setPerfilVinculo(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-verde-claro bg-white">
                    <option value="diretor">Diretor</option>
                    <option value="coordenador">Coordenador</option>
                    <option value="secretaria">Secretaria</option>
                    <option value="professor">Professor</option>
                  </select>
                </div>

                <button
                  onClick={vincularUsuario}
                  disabled={vinculando}
                  className="mt-3 w-full bg-verde-escuro text-white py-2 rounded-xl
                             text-sm font-semibold disabled:opacity-50 hover:opacity-90 transition">
                  {vinculando ? 'Vinculando...' : 'Confirmar Vínculo'}
                </button>
              </div>
            )}

            {erroVinculo && (
              <div className="bg-red-100 text-red-600 border border-red-200
                              px-4 py-3 rounded-xl text-sm mt-2">
                {erroVinculo}
              </div>
            )}
            {sucessoVinculo && (
              <div className="bg-green-100 text-green-700 border border-green-200
                              px-4 py-3 rounded-xl text-sm mt-2">
                {sucessoVinculo}
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  )
}