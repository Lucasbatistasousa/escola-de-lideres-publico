// lib/auth.ts
// ============================================================
// Responsável pela autenticação do usuário.
// No Flask usávamos Flask-Login + sessões no servidor.
// Aqui usamos JWT (JSON Web Token) — um token assinado
// que fica salvo no cookie do navegador.
//
// Como funciona o JWT:
// 1. Usuário faz login → servidor gera um token com os dados
// 2. Token é salvo no cookie
// 3. A cada requisição o servidor lê o cookie e verifica o token
// ============================================================

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

// Converte a string do JWT_SECRET para o formato que o jose espera
const secret = new TextEncoder().encode(process.env.JWT_SECRET)

// Tipo que define os dados do usuário logado
// Equivalente à classe Usuario no auth.py do Python
export type UsuarioLogado = {
  id: number
  nome: string
  email: string
  perfil: string          // 'superadmin' ou 'usuario'
  igreja_atual: number | null
  perfil_atual: string | null  // 'diretor', 'coordenador', etc
}

// Cria e assina o token JWT com os dados do usuário
export async function criarToken(usuario: UsuarioLogado) {
  return await new SignJWT({ ...usuario })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')  // token válido por 7 dias
    .sign(secret)
}

// Lê e verifica o token do cookie
// Retorna os dados do usuário ou null se não estiver logado
export async function getUsuarioLogado(): Promise<UsuarioLogado | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value

    if (!token) return null

    const { payload } = await jwtVerify(token, secret)
    return payload as unknown as UsuarioLogado
  } catch {
    return null
  }
}

// Verifica as permissões — equivalente aos métodos
// pode_gerenciar_alunos(), e_professor(), etc do Python
export function podeGerenciarAlunos(usuario: UsuarioLogado) {
  if (usuario.perfil === 'superadmin') return true
  return ['diretor', 'coordenador', 'secretaria'].includes(usuario.perfil_atual || '')
}

export function podeGerenciarUsuarios(usuario: UsuarioLogado) {
  if (usuario.perfil === 'superadmin') return true
  return ['diretor', 'coordenador', 'secretaria'].includes(usuario.perfil_atual || '')
}

export function podeGerenciarIgrejas(usuario: UsuarioLogado) {
  return usuario.perfil === 'superadmin'
}

export function eProfessor(usuario: UsuarioLogado) {
  return usuario.perfil_atual === 'professor'
}

export function eSuperadmin(usuario: UsuarioLogado) {
  return usuario.perfil === 'superadmin'
}