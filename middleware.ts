// middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const secret = new TextEncoder().encode(process.env.JWT_SECRET)

// Rotas acessíveis por qualquer um, logado ou não — nunca redireciona
const rotasPublicas = [
    '/login',
    '/api/auth/login',
    '/api/auth/logout',
    '/inscricao',
    '/api/inscricao',
    '/api/celulas',
    '/minhas-notas',
    '/api/aluno/',
    '/confirmar-inscricao',
    '/api/confirmar-inscricao'
]

// Rotas que só fazem sentido pra quem NÃO está logado — afasta quem já tem sessão
const rotasSomenteDeslogado = [
    '/login',
]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  if (pathname.startsWith('/api/auth/logout')) {
    return NextResponse.next()
  }

  const eRotaPublica = rotasPublicas.some(rota => pathname.startsWith(rota))
  const eRotaSomenteDeslogado = rotasSomenteDeslogado.some(rota => pathname.startsWith(rota))

  const token = request.cookies.get('token')?.value

  // Se está logado e tenta acessar uma rota exclusiva de quem não está logado (ex: /login)
  if (eRotaSomenteDeslogado && token) {
    try {
      await jwtVerify(token, secret)
      return NextResponse.redirect(new URL('/', request.url))
    } catch {
      // Token inválido — deixa acessar o login mesmo assim
    }
  }

  // Se não está logado e tenta acessar rota protegida
  if (!eRotaPublica && !token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Se tem token mas está expirado, e a rota não é pública
  if (!eRotaPublica && token) {
    try {
      await jwtVerify(token, secret)
    } catch {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}