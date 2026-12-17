# Haru — seu cantinho de estudos

React + Vite + Supabase. Visual retrô/groovy igual à referência (login, início, biblioteca, estudar, flashcards, importar CSV, estatísticas, configurações e versão celular).

## Rodar
```bash
npm install
npm run dev
```
Sem `.env` o app abre em **modo demonstração** (botão Entrar), com os dados de exemplo da referência.

## Conectar ao Supabase
1. Rode `supabase/schema.sql` no SQL Editor (se o banco já existia, rode só o `alter table ... is_deleted` do final do arquivo).
2. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Login com Google/Apple: ative cada provedor em Authentication > Providers.
Conectado, tudo vem da sua conta: decks, cartões, tempo estudado, sequência e estatísticas (calculados das suas revisões e sessões).

## Imagens
`src/assets/` (gato, logo, casa na árvore) foram recortadas da imagem de referência e ficam um pouco suaves. Troque pelos arquivos originais em alta resolução, com os mesmos nomes.
