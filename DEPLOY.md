# 🚀 Strivon — Publicar no Vercel + Supabase

Guia para colocar o app no ar e testar no celular, com login real e sincronização.

> **Importante:** o app funciona em 2 modos.
> - **Sem chaves do Supabase** → roda 100% local (dados ficam só naquele aparelho). Ótimo pra testar a interface já.
> - **Com chaves do Supabase** → login/cadastro reais + dados sincronizados entre dispositivos.

---

## Parte 1 — Supabase (login + banco)

1. Crie uma conta em https://supabase.com e clique em **New project**.
   - Dê um nome (ex: `strivon`), defina uma senha de banco e escolha a região mais próxima (ex: South America / São Paulo).
2. Espere o projeto criar (~2 min).
3. **Crie a tabela e a segurança (RLS):**
   - Menu lateral → **SQL Editor** → **New query**.
   - Abra o arquivo `supabase/schema.sql` deste projeto, copie **tudo** e cole.
   - Clique em **Run**. Deve aparecer "Success".
4. **Desligue a confirmação de email** (pra testar sem precisar confirmar email a cada cadastro):
   - Menu → **Authentication** → **Providers** → **Email**.
   - Desmarque **"Confirm email"** e salve.
   - *(Em produção, deixe ligado.)*
5. **Pegue suas chaves:**
   - Menu → **Project Settings** (engrenagem) → **API**.
   - Copie **Project URL** e a chave **anon public**.
6. **Cole as chaves no app:** abra `js/config.js` e preencha:
   ```js
   window.STRIVON_CONFIG = {
     SUPABASE_URL: 'https://SEU-PROJETO.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...sua-chave-anon...'
   };
   ```
   > A chave **anon public** pode ficar exposta no front com segurança — o RLS do `schema.sql` garante que cada usuário só acessa os próprios dados.

Pronto: ao abrir o app agora, o cadastro/login passam a ser reais e os dados sincronizam.

---

## Parte 2 — Vercel (hospedagem)

O Strivon é um site estático (PWA) — não precisa de build. Qualquer uma das opções funciona.

### Opção A — Pelo site da Vercel (mais fácil, recomendado)
1. Crie conta em https://vercel.com (pode entrar com GitHub).
2. Suba a pasta `strivon` para um repositório no GitHub
   *(ou use "Deploy" arrastando a pasta no painel, se disponível na sua conta).*
3. No painel da Vercel → **Add New… → Project** → importe o repositório.
4. Em **Framework Preset** escolha **Other**. Deixe Build Command **vazio** e Output Directory **vazio** (a raiz já é o site).
5. Clique **Deploy**. Em ~30s você recebe uma URL tipo `https://strivon.vercel.app`.

### Opção B — Pelo terminal (Vercel CLI)
```bash
npm i -g vercel
cd strivon
vercel        # siga as perguntas; aceite os padrões
vercel --prod # publica em produção
```

### Testar no celular 📱
- Abra a URL da Vercel no navegador do celular.
- No Chrome/Android: menu → **Instalar app** / **Adicionar à tela inicial**.
- No Safari/iPhone: botão compartilhar → **Adicionar à Tela de Início**.
- Vai abrir em tela cheia, como um app nativo.

---

## Atualizar depois de mudanças
- **Opção A (GitHub):** dê `git push` — a Vercel publica sozinha.
- **Opção B (CLI):** rode `vercel --prod` de novo.
- Como é PWA com cache, se não vir a mudança no celular, feche e reabra o app (o `sw.js` tem versão de cache que força a atualização).

---

## Resumo rápido
1. Supabase: criar projeto → rodar `schema.sql` → desligar confirm email → copiar URL + anon key.
2. Colar as chaves em `js/config.js`.
3. Vercel: importar a pasta → Deploy → abrir a URL no celular.
