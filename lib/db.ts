// lib/db.ts
// ============================================================
// Responsável pela conexão com o PostgreSQL.
// Usa um "Pool" de conexões — em vez de abrir e fechar
// uma conexão a cada requisição, mantém um conjunto de
// conexões reutilizáveis. Muito mais eficiente.
// ============================================================

import { Pool } from 'pg'

// Cria o pool de conexões usando a URL do banco
// que está no arquivo .env.local
const pool = new Pool({
  host:     process.env.PGHOST,
  port:     Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user:     process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: {
    rejectUnauthorized: false
    // Necessário para conectar ao Supabase via SSL
  }
})

// Função auxiliar para executar queries
// Equivalente à função q() que criamos no Python
export async function query(
  sql: string,           // O comando SQL
  params: any[] = []     // Os valores que substituem os $1, $2...
) {
  // No PostgreSQL com Node.js usamos $1, $2 em vez de %s
  // Ex: 'SELECT * FROM turmas WHERE id = $1'
  const result = await pool.query(sql, params)
  return result.rows
  // result.rows é a lista de resultados
  // equivalente ao fetchall() do Python
}

// Igual ao query() mas retorna só uma linha
// Equivalente ao one=True do Python
export async function queryOne(
  sql: string,
  params: any[] = []
) {
  const result = await pool.query(sql, params)
  return result.rows[0] || null
  // rows[0] = primeira linha
  // || null = retorna null se não encontrar nada
}

export default pool