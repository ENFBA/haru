# Haru — estudo com identidade retrô groovy

Aplicação web React + Vite + Supabase, criada do zero.

## Estrutura
- `src/main.jsx`: telas e interações.
- `src/style.css`: identidade visual e responsividade.
- `src/supabase.js`: conexão Supabase.
- `supabase/schema.sql`: tabelas, trigger e RLS.
- `.env.example`: variáveis necessárias.

## Configuração do Supabase
1. Crie um projeto no Supabase.
2. Abra **SQL Editor** → **New query**.
3. Abra `supabase/schema.sql`, copie todo o conteúdo e cole no editor.
4. Clique em **Run**.
5. Em **Project Settings → API**, copie Project URL e anon/public key.
6. Crie `.env` na raiz, usando `.env.example` como modelo e preenchendo os valores.

Nunca coloque `service_role` no frontend. Use somente a chave pública anon/publishable.

## Executar localmente
Instale Node.js LTS. No terminal aberto na pasta do projeto:
```bash
npm install
npm run dev
```

## Publicar
Envie o projeto ao GitHub e importe o repositório na Vercel.
Configure na Vercel as variáveis:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Depois faça Deploy.

## Estado desta primeira versão
A interface inicial, navegação, importação CSV com pré-visualização e autenticação Supabase estão preparadas. A tela de estudo possui interação demonstrativa; FSRS real, sincronização offline completa, estatísticas reais, criação/edição completa de decks e histórico serão implementados em etapas seguintes. Os dados de exemplo exibidos nos cards não são dados reais.
