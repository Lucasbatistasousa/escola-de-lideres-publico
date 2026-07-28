'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Building2, ChevronRight, LogOut } from 'lucide-react'

type Igreja = {
  id: number
  nome: string
  perfil: string
}

const labelPerfil: Record<string, string> = {
  diretor: 'Diretor',
  coordenador: 'Coordenador',
  secretaria: 'Secretaria',
  professor: 'Professor',
  superadmin: 'Super Admin',
}

export default function SelecionarIgrejaPage() {
  const router = useRouter()
  const [igrejas, setIgrejas] = useState<Igreja[]>([])
  const [carregando, setCarregando] = useState(true)
  const [selecionando, setSelecionando] = useState<number | null>(null)

  useEffect(() => {
    async function carregar() {
      const res = await fetch('/api/auth/me')
      if (!res.ok) {
        router.push('/login')
        return
      }
      const usuario = await res.json()

      if (usuario.perfil === 'superadmin') {
        const resIgrejas = await fetch('/api/igrejas')
        const dados = await resIgrejas.json()
        setIgrejas(
          dados.map((i: { id: number; nome: string }) => ({
            ...i,
            perfil: 'superadmin',
          }))
        )
      } else {
        const resIgrejas = await fetch('/api/auth/minhas-igrejas')
        if (!resIgrejas.ok) {
          router.push('/login')
          return
        }
        const dados = await resIgrejas.json()
        setIgrejas(dados)
      }

      setCarregando(false)
    }
    carregar()
  }, [router])

  async function selecionar(igreja_id: number) {
    setSelecionando(igreja_id)
    const res = await fetch('/api/auth/selecionar-igreja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ igreja_id }),
    })
    if (res.ok) {
      router.push('/')
    } else {
      alert('Erro ao selecionar igreja.')
      setSelecionando(null)
    }
  }

  async function sair() {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.replace('/login')
  }

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Carregando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md">

        {/* Cabeçalho */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#2D6A2D] mb-4 p-5">
            <Building2 className="text-white w-full h-full" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Selecionar Igreja</h1>
          <p className="text-gray-500 mt-1">Escolha a igreja que deseja acessar</p>
        </div>

        {/* Lista de igrejas */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          {igrejas.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              Nenhuma igreja vinculada à sua conta.
            </div>
          ) : (
            igrejas.map((igreja, index) => (
              <button
                key={igreja.id}
                onClick={() => selecionar(igreja.id)}
                disabled={selecionando !== null}
                className={`
                  w-full flex items-center justify-between px-6 py-5 text-left
                  hover:bg-gray-50 transition-colors p-5
                  ${index !== igrejas.length - 1 ? 'border-b border-gray-100' : ''}
                  ${selecionando === igreja.id ? 'opacity-60' : ''}
                `}
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <Building2 size={18} className="text-[#2D6A2D]" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{igreja.nome}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {labelPerfil[igreja.perfil] ?? igreja.perfil}
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-gray-400 flex-shrink-0" />
              </button>
            ))
          )}
        </div>

        {/* Botão sair */}
        <button
          onClick={sair}
          className="mt-6 w-full flex items-center justify-center gap-2 text-gray-500 hover:text-red-500 transition-colors p-5"
        >
          <LogOut size={16} />
          <span className="text-sm">Sair da conta</span>
        </button>

      </div>
    </div>
  )
}