import type { Metadata } from 'next'

export const metadata: Metadata = {
  manifest: '/manifest-aluno.json',
}

export default function MinhasNotasLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}