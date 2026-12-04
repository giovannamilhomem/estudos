# Estudos: como colocar o app no ar

Este guia leva uns 20 minutos e não custa nada. São três partes:

1. **GitHub Pages**: deixa o app no ar com um endereço seu.
2. **Supabase**: cria o login e sincroniza o progresso entre iPhone, tablet e computador.
3. **Instalar**: põe o ícone na tela inicial.

Antes da parte 2, o app já funciona em "modo local", com tudo salvo só no aparelho em que você está usando.

---

## Parte 1: publicar no GitHub Pages

1. Descompacte o arquivo `estudos-app.zip` no computador.
2. Entre em github.com com a sua conta e clique em **New** (novo repositório).
   - **Repository name:** `estudos`
   - Deixe como **Public**. O GitHub Pages grátis só funciona em repositório público, mas os seus dados de estudo não ficam lá, ficam no Supabase.
   - Clique em **Create repository**.
3. Na página do repositório, clique em **uploading an existing file**.
4. Arraste **todos os arquivos e a pasta `icons`** de dentro da pasta descompactada (não arraste a pasta de fora). Clique em **Commit changes**.
5. Vá em **Settings › Pages**.
   - Em **Source**, escolha **Deploy from a branch**.
   - Em **Branch**, escolha **main** e **/(root)**, e clique em **Save**.
6. Espere 1 ou 2 minutos e recarregue a página. Vai aparecer o endereço do app, parecido com:
   `https://SEU-USUARIO.github.io/estudos/`

Pronto: o app já abre nesse endereço, em modo local.

---

## Parte 2: login e sincronização (Supabase)

### 2.1 Criar o projeto
1. Entre em supabase.com e clique em **Start your project**. Dá para entrar com a conta do GitHub.
2. Clique em **New project** e preencha:
   - **Name:** `estudos`
   - **Database Password:** crie uma senha e guarde. O app não usa essa senha, mas o Supabase pede.
   - **Region:** a mais perto de você, por exemplo **South America (São Paulo)**.
3. Clique em **Create new project** e espere uns 2 minutos.

### 2.2 Criar a tabela
1. No menu da esquerda, abra **SQL Editor** e clique em **New query**.
2. Abra o arquivo `supabase.sql`, copie tudo, cole no editor e clique em **Run**.
3. Deve aparecer **Success. No rows returned**.

### 2.3 Dizer ao Supabase onde o app mora
1. Vá em **Authentication › URL Configuration**.
2. Em **Site URL**, cole o endereço do seu app, por exemplo `https://SEU-USUARIO.github.io/estudos/`.
3. Em **Redirect URLs**, adicione o mesmo endereço e salve.
4. Opcional: se não quiser confirmar o e-mail ao criar conta, vá em **Authentication › Sign In / Providers › Email** e desligue **Confirm email**.

### 2.4 Copiar as chaves para o app
1. Vá em **Project Settings › API** (em alguns painéis o nome é **API Keys** ou **Data API**).
2. Copie dois valores:
   - **Project URL**, que começa com `https://` e termina com `.supabase.co`
   - a chave **anon public** (pode estar com o nome **publishable**)
3. No GitHub, abra o arquivo `config.js` do repositório e clique no lápis (**Edit**).
4. Cole os valores entre as aspas:
   ```js
   supabaseUrl: "https://abcdxyz.supabase.co",
   supabaseKey: "eyJhbGciOi...ou sb_publishable_..."
   ```
5. Clique em **Commit changes** e espere 1 minuto para o GitHub atualizar.

Essa chave foi feita para ficar no app, então não tem problema ela aparecer no GitHub. Quem protege os seus dados são as regras do `supabase.sql`: cada pessoa só enxerga os próprios dados.

Na próxima vez que abrir o app, aparece a tela de **Entrar / Criar conta**. Use o mesmo e-mail e senha em todos os aparelhos.

**Atenção:** se você já tinha estudado em modo local antes de ligar o Supabase, faça antes uma cópia em **Ajustes › Baixar cópia**. Depois de entrar na conta, restaure em **Ajustes › Restaurar**.

---

## Parte 3: instalar na tela inicial

- **iPhone ou iPad:** abra o endereço no **Safari**, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
- **Android ou tablet Android:** abra no **Chrome**, toque no menu **⋮** e depois em **Instalar app** (ou **Adicionar à tela inicial**).
- **Computador:** no Chrome ou no Edge, clique no ícone de instalar que aparece no fim da barra de endereço.

Depois de instalado, abra o app pelo ícone e toque em **Ajustes › Permitir notificações** para receber os avisos do pomodoro.

---

## Como atualizar quando eu te mandar uma versão nova

1. No GitHub, clique em **Add file › Upload files** e arraste os arquivos novos. O GitHub substitui os antigos.
2. **Não suba o `config.js` novo por cima do seu**, porque ele está sem as suas chaves. Se subir sem querer, é só colar as chaves de novo.
3. Feche e abra o app duas vezes para ele pegar a versão nova.

---

## Coisas que é bom saber

- **O timer não para se você fechar o app.** Ele guarda a hora em que começou, então o tempo continua certo quando você volta. Os avisos sonoros só tocam com o app aberto.
- **O lembrete da meta** aparece quando você abre o app depois do horário marcado. Lembretes que chegam com o app fechado vão exigir uma peça extra no servidor, que dá para fazer numa etapa futura.
- **O Supabase grátis pode pausar o projeto** se ninguém usar o app por cerca de uma semana. Se o login parar de funcionar, entre no painel do Supabase e clique em **Restore project**. Os dados continuam lá.
- **Cópia de segurança:** de vez em quando, use **Ajustes › Baixar cópia**.

## O que vem nas próximas etapas

- **Etapa 2, dupla:** ver ao vivo o que o outro está estudando, pomodoro juntos, meta do casal, ranking e reações.
- **Etapa 3, cadernos:** texto, escrita à mão, PDFs, imagens, arquivos, áudio, flashcards, questionários, mapa mental, capas com emoji e mais.
