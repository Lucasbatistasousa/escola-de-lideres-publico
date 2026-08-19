# Escola de Líderes

Sistema de gestão de turmas para escolas de liderança em igrejas — controle de alunos, chamadas, notas, inscrições, formatura e eventos especiais (TCN e Escola de Profissões).

Sistema real, em uso em produção por uma organização religiosa, com suporte a múltiplas unidades (matriz + filiais) com dados completamente isolados entre si.

> Este repositório é uma cópia do projeto original para fins de portfólio. Alguns dados e identificadores foram generalizados/removidos.

---

## Stack Técnica

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 15 (App Router), TypeScript |
| Estilização | Tailwind CSS v4 |
| Banco de dados | PostgreSQL via Supabase (pooler/session) |
| Autenticação | JWT com cookie httpOnly (`jose`) |
| Storage | Supabase Storage (bucket `comprovantes`) |
| Deploy | Vercel (branch `main`) |
| PWA | `@ducanh2912/next-pwa` |

---

## Padrões de Código

- Rotas de API em `app/api/...`, páginas em `app/(dashboard)/...`
- Banco: `lib/db.ts` com funções `query` e `queryOne`
- Auth: `lib/auth.ts` com `getUsuarioLogado`, `criarToken`, `podeGerenciarAlunos`, `podeGerenciarUsuarios`, `podeGerenciarIgrejas`, `eSuperadmin`, `eProfessor`
- Banco usa `ativo = 1/0` (inteiro), **não** boolean
- Componentes client sempre com `'use client'` no topo
- **Nunca** usar tag `<form>` — ações via `onClick` nos botões
- Permissão sempre verificada em **duas camadas**: na rota de API **e** na página (via `fetch('/api/auth/me')`)
- Next.js 15: rotas dinâmicas de API recebem `params` como `Promise` — sempre `const { id } = await params`

### Cores do projeto

| Cor | Hex | Uso |
|---|---|---|
| Verde escuro | `#2D6A2D` | Cor primária, navbar, botões |
| Verde claro | `#7ABF6E` | Destaques, badges positivos |
| Marrom | `#6B4C2A` | Títulos secundários |

---

## Banco de Dados

### Núcleo do sistema

```sql
igrejas (id, nome, ativo, criado_em)

usuarios (id, nome, email, senha, perfil)
-- perfil: 'superadmin' | 'usuario'

usuario_igrejas (id, usuario_id, igreja_id, perfil, ativo)
-- perfil: 'diretor' | 'coordenador' | 'secretaria' | 'professor'

turmas (id, nome, igreja_id, nivel, dia_semana, prazo_notas, ativo, tipo)
-- nivel: 1 a 4
-- dia_semana: 'domingo' | 'segunda' | 'terca' | 'quarta' | 'quinta' | 'sexta' | 'sabado'
-- tipo: 'nivel' | 'evento' (planejado/opcional — ver seção Eventos)

alunos (id, nome, turma_id, celula, codigo_matricula, telefone, status, turma_destino_id)
-- status: 'cursando' | 'pendente_confirmacao' | 'aguardando_formatura' | 'formado'
-- codigo_matricula: sequencial, começa em 1001

materias (id, nome, ativo, criado_em)

professor_turmas (id, professor_id, turma_id, materia_id, ativo)
-- UNIQUE(professor_id, turma_id, materia_id)

chamadas (id, turma_id, professor_id, data, horario, materia_id)
-- chave lógica: turma + data + horario + materia_id

presencas (id, chamada_id, aluno_id, presente, tipo)
-- tipo: 'normal' | 'reposicao'
-- presente: 1 = presente/reposição, 0 = falta

atividades (id, turma_id, professor_id, nome, pontuacao_max, criado_em)
-- matéria descoberta via professor_turmas (professor_id + turma_id)

notas (id, atividade_id, aluno_id, nota)

questionarios (id, aluno_id, professor_id, descricao, data_entrega)

periodos_inscricao (id, nome, data_inicio, data_fim, ativo, criado_em)

inscricoes (id, periodo_id, turma_id, nome_completo, telefone, telefone_normalizado,
            nome_lider, celula, data_encontro, comprovante_url, comprovante_nome,
            status_pagamento, criado_em)
-- status_pagamento: 'pendente' | 'pago' | 'isento'

equipes (id, nome, ativo, criado_em)

promocoes (id, aluno_id, turma_origem_id, turma_destino_id, pontos_obtidos, pontos_minimos, aprovado, criado_em)

log_consultas_matricula (id, codigo_buscado, encontrado, ip, criado_em)
```

### Eventos (TCN / Escola de Profissões)

Módulo isolado, sem tocar em `turmas`/`alunos`/`chamadas` originais. Sem cobrança/pagamento.

```sql
eventos (id, nome, igreja_id, tipo, data_evento, ativo, criado_em)
-- tipo: 'tcn' | 'escola_profissoes'
-- data_evento: data em que o evento efetivamente acontece
-- 1 linha por edição (ex: "TCN 2026 - Nível 1")

periodos_inscricao_evento (id, evento_id, nome, data_inicio, data_fim, ativo, criado_em)
-- prazo de inscrição daquela edição do evento

participantes_evento (id, evento_id, periodo_id, codigo_matricula, nivel_snapshot,
                       nome, telefone, telefone_normalizado, celula, criado_em)
-- codigo_matricula: nullable — reaproveitado do aluno (se ele já tiver matrícula), null = visitante
-- nivel_snapshot: nível do aluno no momento da inscrição (foto do momento)
-- SEM unique global em codigo_matricula: mesma matrícula pode aparecer em várias edições

-- bloqueia duplicidade de matrícula dentro da MESMA edição
CREATE UNIQUE INDEX participantes_evento_unico
  ON participantes_evento (evento_id, codigo_matricula) WHERE codigo_matricula IS NOT NULL;

-- bloqueia duplicidade de visitante (mesmo telefone) dentro da mesma edição
CREATE UNIQUE INDEX participantes_evento_visitante_unico
  ON participantes_evento (evento_id, telefone_normalizado) WHERE codigo_matricula IS NULL;

chamadas_evento (id, evento_id, responsavel_id, data, horario, criado_em)

presencas_evento (id, chamada_evento_id, participante_id, presente)
-- presente: 1 = presente, 0 = falta
-- UNIQUE(chamada_evento_id, participante_id)
```

---

## Autenticação e Permissões

### Token JWT

Contém: `id`, `nome`, `email`, `perfil`, `igreja_atual`, `perfil_atual`

- `perfil` — global (`'superadmin'` ou `'usuario'`)
- `perfil_atual` — papel na igreja selecionada (`'diretor'`, `'coordenador'`, `'secretaria'`, `'professor'`)
- Usuário com múltiplas igrejas vê tela de seleção ao logar

### Perfis

| Perfil | Escopo |
|---|---|
| **Superadmin** | Acesso total, gerencia igrejas |
| **Diretor** | Acesso completo na própria igreja, incluindo usuários |
| **Coordenador** | Igual diretor, sem gerenciar igrejas |
| **Secretaria** | Turmas, alunos, chamadas, notas, inscrições, professores na turma, equipes, matérias, eventos. Não gerencia usuários nem igrejas |
| **Professor** | Só as turmas designadas. Faz chamada, cria atividades/notas próprias. Não vê atividades de outros professores da mesma turma. Não edita chamada antiga nem encerra nível, nem exclui chamadas |

---

## Rotas de API

```
POST /api/auth/login|logout|me|selecionar-igreja|minha-conta
GET  /api/auth/minhas-igrejas
POST /api/usuarios/[id]/resetar-senha

GET/POST        /api/igrejas
POST            /api/igrejas/[id]/vincular
GET/POST        /api/usuarios

GET/PATCH/DELETE /api/turmas/[id]
POST            /api/turmas/[id]/encerrar-nivel
GET/POST        /api/turmas/[id]/alunos
DELETE          /api/alunos/[id]

GET/POST/DELETE /api/turmas/[id]/professores       -- requer professor_id + materia_id
GET/POST/DELETE /api/turmas/[id]/chamada           -- ?data=&horario=&materia_id=
GET             /api/turmas/[id]/minhas-materias
GET             /api/turmas/[id]/historico          -- { materias: [...] } separado por matéria
GET/POST/DELETE /api/turmas/[id]/atividades
GET/POST        /api/turmas/[id]/atividades/notas
GET/POST        /api/turmas/[id]/questionarios
GET             /api/turmas/[id]/exportar/chamadas|questionarios

GET/POST/DELETE /api/periodos
GET             /api/inscricoes
POST            /api/inscricoes/[id]/pagamento
POST            /api/inscricoes/[id]/comprovante
GET/POST        /api/inscricao                     -- público
POST            /api/inscricao/upload
GET/POST        /api/confirmar-inscricao            -- público, usa código de matrícula
GET             /api/aluno/notas                    -- público, ?codigo=

GET/POST        /api/alunos/formatura               -- ?status=

GET/POST/DELETE /api/equipes
GET/POST/DELETE /api/celulas                        -- alias de equipes
GET/POST/DELETE /api/materias
GET/POST/DELETE /api/materias/[id]

GET             /api/professor/alertas               -- alerta de prazo de notas
GET             /api/admin/log-consultas

-- Eventos (TCN / Escola de Profissões)
GET/POST        /api/eventos
GET/POST        /api/inscricao-evento                -- público
GET             /api/eventos/[id]/participantes
GET/POST/DELETE /api/eventos/[id]/chamada            -- ?data=
```

---

## Páginas

### Públicas
- `/login`
- `/inscricao` — formulário público com botão "Já tenho matrícula"
- `/confirmar-inscricao` — confirmação de próximo nível pelo código de matrícula
- `/minhas-notas` — aluno consulta notas, frequência por matéria e questionários
- `/selecionar-igreja`
- `/inscricao-evento` — inscrição pública no TCN/Escola de Profissões (com ou sem matrícula)

### Dashboard
- `/` — home com alerta de prazo de notas para professor
- `/turmas` — lista com Alunos, Chamada, Histórico, Questionários, Professores, Atividades
- `/turmas/[id]/alunos` — lista e adiciona alunos (matrícula manual opcional)
- `/turmas/[id]/chamada` — seletor de matéria (pula se só 1), Presente/Falta/Reposição, modo edição
- `/turmas/[id]/historico` — abas por matéria, frequência separada, editar/**excluir** chamada
- `/turmas/[id]/questionarios` — registra entrega de questionários
- `/turmas/[id]/professores` — designa professor + matéria (múltiplas por professor)
- `/turmas/[id]/atividades` — professor vê só as próprias; gestão vê agrupado; Encerrar Nível (só gestão)
- `/inscricoes` — filtros, status pagamento, comprovantes, upload manual
- `/formatura` — abas: Pendente de Confirmação / Aguardando Formatura / Formados
- `/usuarios` — CRUD + reset de senha
- `/igrejas` — CRUD + vincular usuários
- `/minha-conta` — trocar senha
- `/celulas` — cadastro de equipes/células
- `/materias` — cadastro de matérias
- `/eventos` — lista e criação de eventos (TCN/Escola de Profissões), com data do evento e prazo de inscrição
- `/eventos/[id]/participantes` — lista de inscritos, sem controle de pagamento
- `/eventos/[id]/chamada` — chamada agrupada por nível (1° a 4°) + Visitantes

---

## Navbar

- Links diretos: Início, Turmas, Inscrições, Formatura
- Dropdown **Cadastros**: Usuários (diretor/coordenador), Igrejas (superadmin), Células, Matérias, Eventos
- Trocar Igreja, Nome + badge de perfil (→ Minha Conta), Sair
- Breakpoint `lg` (1024px); dropdown fecha ao clicar fora (`useRef` + `useEffect`)

---

## Lógica de Negócio

### Encerrar Nível
- Só gestão (não professor)
- Avaliação por matéria, separadamente, por aluno:
  - **Pontuação:** soma de notas das atividades vinculadas ao professor daquela matéria (via `professor_turmas`) — mínimo 70 pts
  - **Faltas:** máximo 2 faltas na matéria (reposição não conta como falta)
- Aluno só passa se atingir os dois critérios **em cada matéria**
- Aprovado nível 1–3 → `status='pendente_confirmacao'` + `turma_destino_id` (mesmo dia, mesma igreja, nível+1)
- Aprovado nível 4 → `status='aguardando_formatura'`
- Reprovado → permanece na turma

### Confirmação de próximo nível
- `/confirmar-inscricao` com código de matrícula, só com período de inscrição aberto
- Ao confirmar: `turma_id = turma_destino_id`, `status = 'cursando'`, gera inscrição no painel

### Chamada por matéria
- Chave: turma + data + horario + materia_id
- Professor com 1 matéria → pula seletor; 2+ → escolhe
- Gestão → sempre vê seletor com todas as matérias
- **Exclusão de chamada:** só gestão (`podeGerenciarAlunos`) pode excluir, via botão na aba Histórico — usado para corrigir chamadas duplicadas feitas por engano por professores

### Atividades por professor/matéria
- Professor vê/cria só as próprias atividades
- Gestão vê agrupado por professor
- Matéria descoberta via JOIN com `professor_turmas`

### Inscrição de nível
- Bloqueio de duplicidade: `telefone_normalizado` dentro do mesmo período
- Código de matrícula sequencial a partir de 1001
- Aluno vai direto à turma escolhida

### Alerta de notas
- Banner na home do professor quando prazo vencendo/vencido com notas pendentes
- Calculado em `/api/professor/alertas` (só para `perfil_atual = 'professor'`)

### Eventos (TCN / Escola de Profissões)
- Cada igreja tem suas próprias edições de TCN e Escola de Profissões — módulo totalmente isolado de `turmas`/`alunos`/`chamadas`
- **Sem cobrança/pagamento** — só inscrição e controle de presença
- Cada nível concluído gera uma **nova edição** (nova linha em `eventos`), então o aluno confirma inscrição de novo a cada vez
- Inscrição via `/inscricao-evento`:
  - **Aluno já matriculado:** informa o código de matrícula → sistema busca em `alunos` (`WHERE tipo='nivel' AND igreja_id = ...`), copia nome/telefone/matrícula/nível para `participantes_evento` (`nivel_snapshot`) — **não gera matrícula nova**
  - **Visitante:** preenche nome/telefone manualmente, sem matrícula (`codigo_matricula = null`)
- Duplicidade bloqueada **por edição** (`evento_id` + matrícula, ou `evento_id` + telefone para visitante) — mesma pessoa pode se inscrever de novo em edições futuras
- Prazo de inscrição = `periodos_inscricao_evento.data_inicio/data_fim`; fora do prazo, a página pública mostra "nenhum período aberto"
- Chamada do evento (`/eventos/[id]/chamada`) agrupa participantes por `nivel_snapshot` (1° a 4° Nível) e por último "Visitantes" (`nivel_snapshot = null`)

---

## Variáveis de Ambiente

```
PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD
JWT_SECRET
NEXT_PUBLIC_SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

---

## Roadmap / Pendências

Funcionalidades solicitadas mas ainda não implementadas:

1. **Materiais Complementares** — professor adiciona links/arquivos por turma; aluno acessa em `/minhas-notas`. Nova tabela `materiais_complementares`. Decisão pendente: onde aparece na interface do professor.