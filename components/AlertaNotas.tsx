'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, Clock } from 'lucide-react'

type Alerta = {
  turma_id: number
  turma_nome: string
  prazo_notas: string
  dias_restantes: number
  vencido: boolean
  notas_pendentes: number
}

export default function AlertaNotas() {
  const [alertas, setAlertas] = useState<Alerta[]>([])

  useEffect(() => {
    fetch('/api/professor/alertas')
      .then(r => r.json())
      .then(data => setAlertas(data.alertas || []))
      .catch(() => {})
  }, [])

  if (alertas.length === 0) return null

  function formatarData(data: string) {
    const [ano, mes, dia] = data.split('T')[0].split('-')
    return `${dia}/${mes}/${ano}`
  }

  return (
    <div className="flex flex-col gap-3 mb-6">
      {alertas.map(a => (
        <div key={a.turma_id}
          className={`flex items-center justify-between gap-3 px-5 py-4 rounded-2xl border
            ${a.vencido
              ? 'bg-red-50 border-red-200'
              : 'bg-yellow-50 border-yellow-200'}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {a.vencido
              ? <AlertTriangle size={20} className="text-red-500 shrink-0" />
              : <Clock size={20} className="text-yellow-600 shrink-0" />
            }
            <div className="min-w-0">
              <p className={`text-sm font-semibold truncate ${a.vencido ? 'text-red-700' : 'text-yellow-700'}`}>
                {a.vencido
                  ? `Prazo de notas vencido — ${a.turma_nome}`
                  : `Prazo de notas se aproximando — ${a.turma_nome}`}
              </p>
              <p className={`text-xs ${a.vencido ? 'text-red-500' : 'text-yellow-600'}`}>
                {a.notas_pendentes} nota(s) pendente(s) · Prazo: {formatarData(a.prazo_notas)}
                {a.vencido
                  ? ` (vencido há ${Math.abs(a.dias_restantes)} dia(s))`
                  : ` (faltam ${a.dias_restantes} dia(s))`}
              </p>
            </div>
          </div>
          <Link
            href={`/turmas/${a.turma_id}/atividades`}
            className={`text-xs font-semibold px-3 py-2 rounded-xl whitespace-nowrap shrink-0 transition
              ${a.vencido
                ? 'bg-red-600 text-white hover:opacity-90'
                : 'bg-yellow-500 text-white hover:opacity-90'}`}
          >
            Lançar Notas
          </Link>
        </div>
      ))}
    </div>
  )
}