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

### 2.4 Colar a chave no app
O endereço do seu projeto (`https://jcsdtvgtikqpctkspepc.supabase.co`) já vem preenchido no `config.js`. Falta só a chave:

1. No Supabase, vá em **Project Settings › API Keys**.
2. Em **Publishable key**, clique no botão de copiar ao lado de `sb_publishable_...`.
   **Nunca use a Secret key** (`sb_secret_...`).
3. No GitHub, abra o arquivo `config.js` do repositório e clique no lápis (**Edit**).
4. Cole a chave entre as aspas da linha `supabaseKey`:
   ```js
   supabaseKey: "sb_publishable_...a chave inteira..."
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

Depois de instalado, abra o app pelo ícone e vá em **Ajustes › Lembretes › Ativar neste aparelho**.

---

## Parte 4: lembretes push (faça uma vez só)

Os lembretes chegam mesmo com o app fechado. Quem manda o aviso é o Supabase, a cada 15 minutos. Para isso funcionar, faça estes passos uma vez no painel do Supabase.

Você vai precisar do arquivo **chaves-push-NAO-SUBIR.txt** (fica na pasta "app estudos", fora da pasta do repositório). Ele tem três linhas: `VAPID_PUBLIC`, `VAPID_PRIVATE` e `CRON_SEGREDO`. **Nunca suba esse arquivo para o GitHub nem mande para ninguém.**

### 4.1 Guardar as chaves no Supabase
1. No painel do Supabase, abra **Edge Functions** e depois **Secrets**.
2. Crie três secrets, copiando nome e valor do arquivo de chaves:
   - `VAPID_PUBLIC`
   - `VAPID_PRIVATE`
   - `CRON_SEGREDO`

### 4.2 Criar a função "lembretes"
1. Ainda em **Edge Functions**, toque em **Deploy a new function** e escolha **Via Editor**.
2. Dê o nome **lembretes** (exatamente assim, minúsculo).
3. Apague o código de exemplo e cole todo o conteúdo do arquivo `supabase/functions/lembretes/index.ts`.
4. Toque em **Deploy function**.
5. Abra a função, vá em **Details** (ou **Settings**) e **desligue** a opção **Enforce JWT Verification** (ou "Verify JWT"). Salve. Sem isso, o relógio do Supabase não consegue chamar a função.

### 4.3 Criar as tabelas e o relógio
1. Abra o arquivo `supabase-push.sql` num editor de texto.
2. Troque `COLE_AQUI_O_CRON_SEGREDO` pelo valor de `CRON_SEGREDO` do arquivo de chaves (mantenha as aspas simples em volta).
3. No Supabase, vá em **SQL Editor › New query**, cole tudo e toque em **Run**.

### 4.4 Testar
1. Abra o app instalado (no iPhone, precisa ser pelo ícone da tela inicial, com iOS 16.4 ou mais novo).
2. Vá em **Ajustes › Lembretes › Ativar neste aparelho** e aceite as notificações.
3. Toque em **Mandar um teste**. Em alguns segundos deve chegar "Tudo certo! 🌱".
4. Ligue os lembretes que quiser (Estudar, Provas e prazos, Hábitos) e escolha o horário de cada um.

Cada pessoa ativa em cada aparelho dela (o Leonardo ativa no celular dele). Os horários e os lembretes ligados valem para todos os aparelhos da mesma conta. O aviso chega em até 15 minutos depois do horário escolhido.

---

## Como atualizar quando eu te mandar uma versão nova

1. No GitHub, clique em **Add file › Upload files** e arraste os arquivos novos. O GitHub substitui os antigos.
2. **Não suba o `config.js` novo por cima do seu**, porque ele está sem a sua chave. Se subir sem querer, é só colar a chave de novo.
3. Se a versão nova trouxer um `supabase.sql` diferente, rode ele de novo no **SQL Editor** (pode rodar quantas vezes quiser, ele não apaga nada).
4. Feche e abra o app duas vezes para ele pegar a versão nova.

---

## Coisas que é bom saber

- **O timer não para se você fechar o app.** Ele guarda a hora em que começou, então o tempo continua certo quando você volta. Os avisos sonoros só tocam com o app aberto.
- **O lembrete da meta** aparece quando você abre o app depois do horário marcado. Lembretes que chegam com o app fechado vão exigir uma peça extra no servidor, que dá para fazer numa etapa futura.
- **O Supabase grátis pode pausar o projeto** se ninguém usar o app por cerca de uma semana. Se o login parar de funcionar, entre no painel do Supabase e clique em **Restore project**. Os dados continuam lá.
- **Cópia de segurança:** de vez em quando, use **Ajustes › Baixar cópia**.

## Pomodoro e Planner

- **Fim do pomodoro:** toca um alarme e aparece a escolha: **Iniciar intervalo**, **Pular intervalo e começar outro pomodoro** ou **Encerrar sessão**. No fim do intervalo, você escolhe se começa o próximo pomodoro ou fica mais 5 minutos de intervalo.
- **Som do alarme:** no iPhone, o alarme só toca com o app aberto na tela. Ele toca mesmo no modo silencioso, desde que o volume esteja alto. Se a tela estiver bloqueada, o aviso aparece quando você voltar ao app. Em **Ajustes** dá para testar ou desligar o alarme.
- **Tarefas atrasadas:** as que você não fez em dias anteriores aparecem no dia de hoje com a etiqueta "de ontem" (ou a data).
- **▶ na tarefa:** abre o cronômetro no assunto da tarefa. Ao encerrar a sessão, o app pergunta se você concluiu a tarefa.
- **Tempo estimado:** cada tarefa pode ter um tempo, e o Planner mostra quanto do dia já está planejado.
- **Meta por dia da semana:** em **Meta do dia › Editar › Uma por dia**.

## Novidades da versão 1.5

- **Ícone novo** (broto com relógio). No iPhone, apague o app da tela inicial e adicione de novo para o ícone trocar.
- **Provas e prazos:** Planner › "Provas e prazos" (ou "+ Prova ou prazo" no dia). Escolha o tipo (prova, trabalho acadêmico, projeto, tarefa de casa, apresentação, entrega), a data e, se quiser, a hora e a categoria. Aparece no Início com a contagem ("Amanhã", "Em 8 dias"), com um pontinho no dia da semana do Planner, e o app avisa 7, 3 e 1 dia antes e no dia. Ao criar, pode gerar tarefas de preparação no Planner.
- **Resumo da semana:** aparece no Início no domingo (semana atual) e na segunda e terça (semana passada). Também em Estatísticas › Semana › "Ver o resumo desta semana". Tem o botão "Compartilhar imagem" (formato de story).
- **Mapa mental:** Inserir › Mapa mental. Escreva em lista (uma ideia por linha; "Dentro →" ou Tab põe uma ideia dentro da outra) e veja como mapa. Toque numa ideia para editar, mudar a cor ou criar outra ligada a ela. Arraste para mudar de lugar; "Reorganizar" volta ao automático. No menu "…": virar flashcards e salvar como imagem.
- **Escrever à mão:** caneta, lápis, caneta-tinteiro, marca-texto, formas (linha, seta, retângulo, círculo, balão, com ou sem preenchimento), texto digitado na folha, laço (circula para mover, pintar, duplicar ou apagar), borracha de traço inteiro ou só onde passar, adesivos (emojis e etiquetas como IMPORTANTE e REVISAR), 12 cores e qualquer outra cor no círculo colorido, 5 espessuras. "Forma auto": desenhe um círculo, retângulo ou linha e segure a caneta parada no fim, que ele vira uma forma perfeita. Cor do papel no menu "⋮" da folha.
- **Zoom até 800%** na escrita (botões − e + ou pinça com dois dedos). Com zoom alto, o app desenha só a parte da folha que aparece na tela, por isso a escrita e os PDFs continuam nítidos.
- **Seleção (laço):** modo **Livre** (contorne com o dedo ou a caneta, como o laço do Photoshop) ou **Retângulo**. Depois, arraste para mover, puxe a bolinha do canto para aumentar ou diminuir, ou use Pintar, Duplicar e Apagar. Dá para desfazer tudo.
- **S-Pen e Apple Pencil:** quando a caneta é usada pela primeira vez, só ela passa a escrever e o dedo rola a página. O botão lateral da S-Pen apaga enquanto está apertado.
- **Texto digitado:** riscado, texto normal (Aa), título grande (H1) e subtítulo (H2), lista com marcadores e numerada, recuo das listas, lista suspensa, citação, cor do texto, marca-texto colorido e limpar formatação.

## Novidades da versão 1.14.0

- **Tela do assunto:** toque no nome de um assunto (em "Suas categorias", no Início, ou no assunto de uma página) para ver tudo dele num lugar só: o botão "Começar a estudar", o tempo de hoje, da semana e o total, as tarefas (atrasadas e de hoje, próximas, a agendar e feitas), as páginas ligadas a ele, os cadernos da categoria, os planos e as últimas sessões. Dá para criar uma tarefa para hoje ali mesmo.
- **Assunto da página:** no topo de cada página de caderno, "+ Assunto" liga a página a um assunto. Depois, o nome vira um atalho para a tela do assunto, e o lápis troca.
- **Botão + nas páginas:** o botão redondo no canto abre um leque para cima:
  - **Estudar:** começa a sessão no assunto da página (se ela não tiver, pergunta qual antes);
  - **Tarefa:** cria uma tarefa ligada à página, no dia que você escolher;
  - **Assunto:** escolhe ou troca o assunto;
  - **Prazo:** cria uma prova ou prazo ligado à página (as tarefas de preparação também);
  - **Mais:** lembrar de revisar em 1, 3 ou 7 dias (a página aparece em "Seu dia", no Início, com o botão Revisei), fixar no topo do caderno, mover para outro caderno, duplicar e apagar.
  O botão some enquanto você escreve e volta logo depois.
- **Data que abre o calendário:** no Planner, na tela do assunto e na tela do plano, a data da tarefa virou um botão. Ele fica amarelo quando é para hoje e vermelho quando está atrasada. Tocar nele abre "Mudar a data", com Hoje, Amanhã, +1 semana, o calendário e "Tirar a data" (a tarefa volta para "A agendar").
- **Tarefa ligada a uma página** mostra o nome da página; tocar abre a página.
- **Planos de estudo no menu:** uma aba com todos os planos (progresso, semana, atrasadas, a agendar e a próxima data), com Importar e **+ Criar**. Para criar, escreva as tarefas uma por linha; uma linha que começa com # abre uma semana nova.
- **Na tela do plano:**
  - segure ⋮⋮ e arraste para mudar a ordem dentro da semana;
  - o ⋯ de cada tarefa tem mudar a data, subtarefa, editar, subir, descer, devolver para "A agendar" e apagar (com Desfazer);
  - **subtarefas:** o contador "1/3" aparece também no Planner, no "Seu dia" e no cronômetro;
  - "Nova tarefa no plano", no fim, escolhendo a semana.
- **Menu ☰ em todas as telas:** no celular e no tablet, o botão do menu agora fica flutuando no canto de cima, em todas as telas (antes só aparecia no Início).

## Novidades da versão 1.13.2

- **Remover pendentes** de um plano não apaga mais as tarefas de outro plano com nome parecido (por exemplo, os planos "a" e "a-b").
- **Plano removido não volta mais** quando os aparelhos sincronizam. Se você importar o mesmo arquivo de novo, ele volta normalmente.

## Novidades da versão 1.13.1

- **Menu ☰ sem estilo no tablet:** às vezes o app atualizava o código, mas continuava com o visual da versão anterior guardado no aparelho. Aí o menu abria com ícones enormes e um X cinza. Agora o app sempre confere o visual com o site, e o botão **Atualizar** apaga as cópias velhas antes de recarregar.

## Novidades da versão 1.13.0

- **Um desenho para cada nível:** do nível 1 (Semente) ao 20 (Mundo verde), cada fase tem um desenho de linha. Depois da Floresta lendária vêm Fruto, Pomar, Primavera, Verão, Outono, Inverno, Jardim secreto, Árvore da vida e Mundo verde. O desenho aparece em Conquistas (no quadrado amarelo), no cartão roxo do Início, no rodapé do menu e ao lado de cada amigo no ranking.
- **Subiu de nível?** Abre uma janelinha com o desenho da fase nova crescendo ("Você virou Árvore jovem!").
- **Níveis mais longos depois do 11:** até o nível 11 nada muda. Do 11 em diante, cada nível pede 250 XP a mais que o anterior (800, 1.050, 1.300...). Ninguém perde nível.
- **27 conquistas novas** (42 no total), em grupos: tempo de estudo, planner e tarefas, hábitos, flashcards, cadernos, provas e prazos e amigos. As que dependem de uma contagem mostram quanto falta ("62 de 100"). Cada medalha vale **+25 XP**, inclusive as antigas: na primeira vez que você abrir a 1.13, o app soma o XP de todas as que você já tem.
- **Colar imagens nos cadernos:** colou um print ou uma foto numa página? Vira um bloco de Imagem logo abaixo. Texto copiado de um site com imagens: o texto entra onde está o cursor e as imagens viram blocos depois.
- **Imagens nos flashcards:** a frente e o verso podem ter uma imagem (galeria, câmera ou colar). Na revisão ela aparece grande, e tocar nela abre em tela cheia. Também sai no PDF.
- **Importar flashcards:** em Cadernos › Importar (ou em Ajustes). Aceita o arquivo do Estudos e o texto do Anki ou do Quizlet, mostra uma prévia e não repete cartões. Veja "Importar flashcards" mais abaixo.

## Novidades da versão 1.12.2

- Os títulos (nas notas, nas telas e nos cartões) ganharam um pouco mais de espaço entre as palavras. A fonte deles deixava as palavras quase grudadas, como "O que éVersionamento".
- **Um menu só:** o menu fixo na lateral (no PC) e o menu que abre pelo ☰ agora são iguais. Os dois têm as 5 telas principais, o grupo "Atalhos" (Hábitos, Provas e prazos, Revisar flashcards, Conquistas, Resumo da semana e Ajustes), o nível e o interruptor de sol e lua. Fixar ou esconder só muda se ele fica parado na lateral ou se abre por cima da tela. No celular, a barra de baixo continua igual.

## Novidades da versão 1.12.1

- **Correção nos tópicos dos cadernos:** apertar Tab num tópico novo às vezes jogava o subtópico para cima do tópico anterior, que perdia a bolinha. Agora o subtópico sempre fica embaixo do texto. As notas que já tinham ficado assim se consertam sozinhas na próxima vez que você mexer nelas.
- O aviso "Semana passada" no Início não aparece mais quando a semana não teve estudo (antes mostrava "0min em 0 dias").

## Novidades da versão 1.12.0

- **Tarefas durante o timer:** embaixo do cronômetro e do pomodoro aparece o cartão "Tarefas de hoje". Toque na caixinha para marcar como feita, ou escreva em "+ Nova tarefa" para anotar algo que surgiu: ela entra no Planner de hoje, já no assunto que você está estudando. As tarefas desse assunto ficam em destaque no topo, e as feitas vão para o fim, riscadas.
- **Seu dia no Início:** no lugar do texto "tarefas para hoje", o cartão "Seu dia" mostra quantas tarefas você já fez (com uma barrinha), as que faltam separadas por assunto, com o tempo previsto e o botão ▶ para começar a estudar. Dá para marcar como feita ali mesmo. Mostra até 5; "Ver todas" abre o Planner.

## Novidades da versão 1.11.2

- **Escrita à mão: a palma não atrapalha mais.** Enquanto a caneta está encostada ou perto da tela (e por meio segundo depois), os toques de dedo são ignorados: a mão apoiada não rola a página, não dá zoom e não corta o traço. Toques grandes, como a palma, também são ignorados, com ou sem "Só caneta". Sem a caneta por perto, o dedo continua rolando a página e a pinça continua dando zoom.

## Novidades da versão 1.11.1

- **Correção:** entrar numa conta que já existe depois de passar pelas boas-vindas não troca mais as suas categorias e a sua meta pelas escolhidas nas boas-vindas.
- **Recuperar categorias:** se, ao sincronizar, sumirem deste aparelho categorias que você já usou, o Início e os Ajustes mostram o aviso "Encontrei categorias que sumiram" com o botão **Recuperar**. As sessões e as tarefas não mudam.

## Novidades da versão 1.11.0

**Menu revisado e ícones**

- A barra do menu agora tem **Início, Planner, Cadernos, Amigos e Estatísticas**. **Conquistas** saiu da barra, mas continua no menu ☰, na barra de nível do Início e no botão "Ver conquistas" em Estatísticas.
- No topo do Início há atalhos: **Hábitos** (abre o Planner já na aba Hábitos, mostrando quantos estão feitos hoje), **Provas e prazos** (com quantos vêm aí) e **Revisar** (só quando há flashcards para hoje). No iPhone pequeno, "Provas e prazos" aparece como "Prazos".
- O menu ☰ ganhou um ícone em cada tela e entradas próprias para Hábitos e Revisar flashcards.
- Os emojis que serviam de ícone na interface (tipos de prova e prazo, resumo da semana, sequência, ranking, sala em dupla) viraram ícones de linha, no mesmo estilo do menu. Os emojis que você escolhe (hábitos, adesivos, capas) continuam iguais.

**Duas colunas no PC e Início mais limpo**

- No PC, o Início e o Planner usam duas colunas: no Início, o resumo do dia de um lado e as categorias do outro; no Planner, a semana e as metas de um lado e as tarefas do dia e os planos do outro. Com o menu escondido, as colunas aparecem antes e ocupam mais espaço. As outras telas ficam com uma largura confortável de ler. No celular e no tablet nada muda.
- No Início, o nível foi para dentro do cartão roxo de "Estudado hoje", e o botão "Começar a estudar" continua em destaque.
- Os avisos ("Seus dados estão só neste aparelho" e o resumo da semana) viraram uma linha fina no fim da coluna e somem quando você fecha ou depois que você abre (Ajustes ou o resumo). O resumo volta na semana seguinte.
- O campo do nome saiu do Início: o nome fica em Ajustes (e nas boas-vindas).

**Detalhes do plano, exportar e agendar**

- Toque no nome de um plano (em "Seus planos", no Planner, ou em Ajustes) para ver o plano completo: o progresso, a categoria e todas as tarefas, agrupadas por semana (ou por data). Cada tarefa mostra se está feita, agendada, atrasada ou a agendar, o assunto, o tempo e o material. Dá para marcar como feita, abrir o material e ir para o dia da tarefa no Planner.
- **Exportar** gera um arquivo Markdown (.md) com o plano, o progresso e as tarefas em lista de tarefas (`- [x]` feitas, `- [ ]` não feitas), com a data e o link do material. No iPhone, abre o compartilhar ou mostra o texto para copiar.
- **Agendar** aparece em todos os planos, inclusive nos que já vêm com datas: ele reorganiza só as tarefas não feitas, na ordem do plano. As feitas não mudam. **Desagendar o que falta** manda as não feitas de volta para "A agendar".

**Boas-vindas**

- Quem abre o app pela primeira vez vê 3 passos: o nome, as categorias e matérias (com sugestões para tocar, como Faculdade, ENEM e vestibular, Concurso e Idiomas) e a meta do dia. As categorias de exemplo prontas não aparecem mais para quem começa agora.
- No fim: **Criar conta para sincronizar** ou **Continuar sem conta** (tudo fica só no aparelho). Quem cria a conta depois leva junto o que já preencheu. A tela de login também ganhou "Continuar sem conta", e em Ajustes dá para criar a conta quando quiser.
- Quem já usa o app não vê as boas-vindas. Quem já tem conta e abriu num aparelho novo toca em "Já tem conta? Entrar".
- Os textos do app não falam mais em "GUIA" nem em "Supabase".

## Novidades da versão 1.10.0

**Revisão de flashcards (revisão espaçada)**

- Cada flashcard dos cadernos (os comuns e os de código) agora tem uma agenda: o app lembra quando ele deve voltar.
- Ao revisar, depois de virar o cartão você responde **Errei**, **Difícil** ou **Acertei**:
  - **Errei:** o cartão volta amanhã;
  - **Difícil:** ele volta depois do mesmo intervalo de agora;
  - **Acertei:** o intervalo aumenta: 1, 3, 7, 14 e 30 dias.
- No Início aparece o cartão **"X cartões para revisar hoje"** (só quando há cartões). Ele abre a revisão do dia com os cartões de todos os cadernos. No topo dá para escolher um caderno só, e no fim aparece quantos você acertou.
- Os flashcards que você já tinha continuam lá e entram como "para revisar hoje". A agenda vai para os outros aparelhos junto com as páginas.

**Sala de estudo em dupla**

- Em **Amigos**, cada amigo tem o botão **"Estudar junto"**. Ele recebe o convite na hora e pode aceitar ou recusar; o convite vale por 1 hora.
- Na sala, os dois cronômetros ficam lado a lado, ao vivo, com o nome e a matéria de cada um ("Estudando", "Pausado", "No intervalo" ou "Fora do app agora").
- **Pomodoro junto:** um dos dois toca em "Pomodoro junto" e o outro entra no mesmo ciclo. O foco e as pausas acontecem ao mesmo tempo nos dois, e se um pausar, pular ou começar o intervalo, o outro acompanha. Valem as durações de quem começou.
- Se alguém sair da sala ou perder a internet, o outro continua sozinho, sem perder nada.
- Cada um continua com a própria sessão: sair da sala não apaga nada, e cada um salva a sua no diário como sempre.
- **Uma vez só, no Supabase:** abra SQL Editor › New query, cole todo o arquivo `supabase-sala.sql` e clique em **Run** (precisa do `supabase-amigos.sql` já rodado antes). Pode rodar de novo sem problema.

## Novidades da versão 1.9.1

- A 1.9.1 organizou o código por dentro (em arquivos menores, com comentários) e não muda nada no uso; a única diferença à vista é que, com o menu escondido, para fixá-lo de novo você toca no alfinete no canto de cima do menu ☰ (no lugar do botão "Mostrar o menu na lateral").

## Novidades da versão 1.9.0

- **Esconder o menu (PC e tablet):** no fim do menu da lateral (ou na ponta da barra de baixo, no tablet) tem o botão **Esconder menu**. Escondido, a tela fica toda para o conteúdo e o botão ☰ aparece no topo de todas as telas, para abrir o menu por cima. Para voltar, abra o ☰ e toque em **Mostrar o menu na lateral** (ou **Mostrar a barra de baixo**). A escolha fica guardada só naquele aparelho. No celular nada muda.
- **Ver a página (cadernos):** nos blocos de código de HTML, CSS ou JavaScript tem o botão **Ver a página**. Ele junta todos esses blocos da página num site só e mostra o resultado ali mesmo, numa caixinha isolada do app. Mudou o código? Toque em **Atualizar**. O que o `console.log` mostra e os erros do JavaScript aparecem embaixo, com o número da linha.
- **Material em cada tarefa:** toque no nome de uma tarefa no Planner para editar o texto, o assunto, o tempo e o **link do material**. Com link, aparece o botão **Abrir material**. O arquivo de plano também aceita `"link"` em cada tarefa (veja "Importar plano de estudos").
- **Adiar:** tarefas não feitas de hoje (ou atrasadas) ganham **Adiar para amanhã**, com "Desfazer". No dia de hoje, **Levar as não feitas para amanhã** muda todas de uma vez. Tarefas de plano continuam no plano; só muda o dia.
- **Seus planos:** no fim do Planner, um cartão com o progresso de cada plano importado (feitas, semana do plano e atrasadas) e o botão **Reagendar atrasadas**, com prévia.
- **Começar a estudar:** o cartão roxo "Estudado hoje", no Início, tem um botão que continua a última matéria que você estudou (ou abre a escolha, se ainda não houver sessão). Se já tem uma sessão aberta, ele vira **Voltar à sessão**.
- **Lembretes em 24 horas:** a hora dos lembretes (no Planner e em Ajustes) agora é escolhida em duas listas, hora e minutos, sempre no formato 24 horas (ex.: 20:00), em qualquer idioma do navegador. A linha do lembrete da meta no Planner foi reorganizada para não quebrar de um jeito estranho no celular.
- **Telas vazias com convite:** "Para estudar hoje" sem tarefas, cadernos sem nenhum caderno ou sem páginas e amigos sem ninguém agora mostram um convite com botão (ex.: **Planeje sua primeira tarefa** › **+ Nova tarefa**).

## Novidades da versão 1.8.5

- **Linguagem do código na exportação:** no PDF, os blocos de código (e os desafios) mostram o mesmo nome da tela, como "HTML", "JavaScript" e "Terminal"; antes o HTML aparecia como "XML". No Markdown, o HTML sai como `html`, que os editores reconhecem.

## Novidades da versão 1.8.4

- **Título dentro de lista:** transformar um item de lista em H1 ou H2 deixava uma bolinha a mais embaixo. Agora o título fica dentro do item, com os sub-itens no lugar. Páginas que já tinham ficado assim se arrumam sozinhas ao abrir.

## Novidades da versão 1.8.3

- **Marca-texto legível:** no modo escuro, o texto marcado ficava claro em cima do amarelo. Agora a letra fica sempre escura por cima do marca-texto.
- **Colar sem as cores do site:** ao colar um texto no caderno, ficam o negrito, o itálico, as listas e os títulos, mas as cores de letra e de fundo do site de origem saem. Código colado (como do ChatGPT) mantém as linhas e o recuo.
- **Atalhos de digitação (como no Notion):** no começo de uma linha, digite o sinal e um espaço:
  - `- ` ou `* ` → lista com marcadores
  - `1. ` → lista numerada
  - `# ` → título grande (H1) e `## ` → subtítulo (H2)
  - `> ` → lista suspensa
  - `" ` → citação
  - `--- ` → linha divisória (no iPhone, que troca `--` por travessão, `— ` também serve)

  Enter numa citação vazia volta para o texto normal.
- **Menu:** nas telas "A agendar" e "Provas e prazos" a aba Planner fica marcada, e no "Resumo da semana" a aba Início.
- **Virar bloco de código:** selecione as linhas de um código no texto (ou só ponha o cursor na linha) e toque no botão com `<>` dentro de um quadrado. As linhas saem do texto e viram um bloco de código com cores; o texto de antes e o de depois continuam em volta. O app tenta adivinhar a linguagem (HTML, CSS, JavaScript, Python, SQL...); se errar, troque no topo do bloco.
- **Linha divisória:** botão com um traço na barra de texto, para separar partes da página. Sai também no PDF e no Markdown.
- **A barra mostra o que está ligado:** onde o cursor está, os botões ficam acesos (fundo branco): negrito, itálico, sublinhado, riscado, texto normal, H1, H2, listas, lista suspensa, citação e código.
- **Cores legíveis na tela:** texto colorido que ficaria difícil de ler no tema atual (letra clarinha no modo claro, letra escura no modo escuro) aparece num tom mais forte ou mais claro da mesma cor. A cor que você escolheu continua guardada; muda só o jeito de mostrar.
- **Cores no PDF:** texto colado de sites no modo escuro (como código do ChatGPT) vinha com letra clarinha e sumia no papel branco. No PDF, essas cores agora ficam mais escuras, mantendo o tom. Texto com fundo escuro ganha letra branca.
- **Texto normal (Aa):** volta a linha para texto comum, tirando título, citação ou lista.
- **Recuo das listas:** os botões de setinha diminuem ou aumentam o recuo de um item, criando sub-itens (na lista numerada eles viram a, b, c). No computador, Tab e Shift+Tab fazem o mesmo.
- **Lista suspensa (toggle):** como no Notion. A linha vira um título com uma setinha; toque na setinha para abrir ou fechar o conteúdo. Enter no título entra no conteúdo; Enter numa linha vazia no fim sai da lista; apagar no começo do título desfaz a lista. H1 e H2 também funcionam no título. No PDF ela sai aberta; no Markdown vira um bloco que abre e fecha.

## Novidades da versão 1.8.2

- **Ícones dos hábitos:** 36 ícones para escolher, ou use o seu: um emoji do teclado ou uma imagem (PNG, JPG, ICO…).
- **Relógio de placas no timer:** os números viram como num flip clock, com uma barrinha de progresso embaixo.
- **Lembretes push:** em Ajustes › Lembretes, escolha receber aviso para estudar (se a meta não foi batida), de provas e prazos chegando e dos hábitos que faltam no dia, cada um no seu horário. Chegam com o app fechado (veja a Parte 4 para configurar o Supabase uma vez).

## Novidades da versão 1.8.1

- **Calendário novo:** para escolher uma data (agendar tarefa, começar um plano, provas e prazos), o app agora mostra o próprio calendário, nas cores do app e no modo claro e escuro. Hoje fica com contorno roxo, o dia escolhido fica todo roxo, e os dias que já têm tarefa ou prova ganham uma bolinha. Embaixo aparece quanta coisa já tem hoje e no dia escolhido.
- **Botões com relevo:** os botões do app parecem teclas e afundam quando você toca.
- **Desfazer ao apagar tarefa:** tocou no X sem querer? Aparece **Desfazer** no aviso por 5 segundos.
- **Modo escuro:** o botão vermelho das confirmações (como Apagar) ficava ilegível; agora tem texto claro. E confirmações que não apagam nada (Importar plano, Restaurar, Desagendar) usam o botão roxo.

## Novidades da versão 1.8.0

- **Planos sem datas:** dá para importar um plano em que as tarefas não têm dia, só a ordem (semana e sessão). Elas vão para a nova área **A agendar**, no Planner, agrupadas por plano e por semana.
- **Agendar o plano todo:** escolha a data de início, os dias da semana (por exemplo seg, qua e sex) e quantas tarefas por dia. Antes de confirmar, aparece a prévia de qual tarefa cai em cada dia.
- **Agendar uma tarefa:** mande para o dia selecionado no Planner ou escolha uma data. E **Desagendar** devolve a tarefa para "A agendar".
- **Ajustes:** cada plano importado mostra quantas tarefas já foram agendadas e quantas faltam.
- **Sincronização das tarefas:** marcar como feita, agendar ou desagendar num aparelho não é mais desfeito por uma mudança em outra coisa no outro aparelho; em cada tarefa vale a mudança mais recente.
- **PDF no iPhone:** o app monta o PDF sozinho. Toque em **Exportar**, espere preparar e toque em **Salvar PDF**; no compartilhar, escolha **Salvar em Arquivos**. No iPhone, o texto do PDF sai como imagem (não dá para selecionar); para ter o texto, use o Markdown.

## Novidades da versão 1.7.4

- **Modo escuro no Planner:** os campos para adicionar tarefa (nome, assunto e tempo) e o campo de adicionar amigo ficam escuros e legíveis no modo escuro, inclusive a lista de opções.

## Novidades da versão 1.7.3

- **Exportar no iPhone:** baixar páginas e cadernos agora funciona no app instalado. No **Markdown**, abre direto a tela de compartilhar (se o iPhone não deixar salvar, aparece o texto com o botão **Copiar tudo**). No **PDF**, toque em Exportar, espere preparar e toque em **Abrir PDF**; na tela que abrir, toque em compartilhar e escolha **Salvar em Arquivos**.
- **Checklist no PDF e no Markdown:** os itens das checklists voltaram a aparecer (antes saíam como "undefined").
- **Nova tela de login:** cartão com campos arredondados e ícones, botões Entrar e Criar conta lado a lado. Segue o modo claro e o escuro.

## Novidades da versão 1.7.2

- **Menu com animação:** ao trocar entre Início, Planner, Cadernos, Estatísticas e Conquistas, o fundo roxo da aba escolhida desliza até ela. No computador ele desliza no menu da lateral; no celular, na barra de baixo.

## Novidades da versão 1.7.1

- **Cadernos no modo escuro:** o nome do caderno, a categoria e o número de páginas na etiqueta branca da capa voltaram a aparecer em letra escura, fáceis de ler.

## Novidades da versão 1.7

- **Hábitos no Planner:** nova aba "Hábitos" ao lado de "Dia a dia". Cada hábito tem a grade do ano, com uma bolinha por dia (cheia quando cumpriu, mais clara quando fez só uma parte).
- Hábitos podem ser de sim/não ("Acordar cedo") ou de quantidade ("8 copos de água"), todo dia ou X vezes por semana.
- Toque na grade para abrir o calendário do mês e marcar dias que ficaram para trás. Lá aparecem a porcentagem do ano, a sequência e os dias cumpridos.
- **Compartilhar ano:** gera uma imagem no tamanho de story com todos os hábitos.

## Novidades da versão 1.6

- **Modo escuro:** Ajustes › botão de sol e lua (também no rodapé do menu). Até você mexer nele, o app segue o modo do aparelho.
- **Menu lateral:** botão de três tracinhos no Início, com todas as telas (inclusive Provas e prazos, Resumo da semana e Amigos).
- **Exportar:** botão ⬇ na página ou no caderno. PDF (pela tela de impressão › Salvar como PDF) ou Markdown (.md).
- **Instalar o app:** cartão em Ajustes, aparece quando o app ainda não está instalado.

## Novidades da versão 1.5.2

- **Modo claro ou escuro:** Ajustes › Aparência › Automático (segue o aparelho), Claro ou Escuro. A escolha vale para cada aparelho.
- **Elementos novos do Uiverse.io:** caixa de marcar animada, interruptores em Ajustes, play/pause girando, rodinha de carregamento, coração nas reações, abas com fundo que desliza, dicas com o nome dos botões (segure o dedo no botão) e estampa Grade nas capas.

## Amigos (versão 1.4)

**Uma vez só, no Supabase:** abra SQL Editor › New query, cole todo o arquivo `supabase-amigos.sql`, clique em **Run**. Pode rodar de novo sem problema.

**No app:** toque no ícone de pessoas no Início (ao lado da engrenagem), escolha seu @ e adicione amigos pelo @ deles. A pessoa precisa aceitar o pedido.

O que os amigos veem: só o resumo — tempo de hoje e da semana, nível, sequência e a categoria que você está estudando agora. Nada de assuntos, anotações, cadernos ou tarefas.

- **Estudando agora:** aparece com o tempo correndo enquanto o cronômetro está ligado.
- **Reações:** 👏 🔥 💪 ❤️, uma de cada por amigo por dia.
- **Ranking da semana:** de segunda a domingo.
- **Meta em dupla:** no cartão do amigo, toque em Mais › Criar meta em dupla. O tempo dos dois é somado; os dois veem e podem editar.

## Importar plano de estudos

Em **Ajustes › Importar plano de estudos**, escolha um arquivo `.estudos.json` (ou cole o texto dele). O app cria a categoria, os assuntos, a meta semanal e as tarefas de cada dia. Importar de novo não duplica nada. Para desistir de um plano, use **Remover pendentes**: as tarefas já feitas ficam.

**Plano sem datas:** a tarefa pode vir sem `"data"`. Nesse caso use `"semana"` e `"sessao"` (números, opcionais) para dizer a ordem:

```json
{
  "tipo": "estudos-plano",
  "id": "meu-plano",
  "nome": "Meu plano",
  "categoria": { "nome": "Faculdade" },
  "tarefas": [
    { "semana": 1, "sessao": 1, "assunto": "Fundamentos", "estMin": 45, "texto": "Ler artigo X", "link": "https://exemplo.com/artigo-x" },
    { "semana": 1, "sessao": 2, "assunto": "Fundamentos", "estMin": 30, "texto": "Resumo do artigo X" }
  ]
}
```

As tarefas sem data vão para **Planner › A agendar**. Lá dá para:

- **Agendar o plano todo:** escolha o dia de começar, os dias da semana e quantas tarefas por dia. O app mostra a prévia antes de confirmar e distribui na ordem (semana, depois sessão).
- **Agendar uma tarefa:** toque em **Agendar** e mande para o dia selecionado no Planner ou escolha outra data.
- **Desagendar:** no Planner, toque em **↩ Desagendar** embaixo da tarefa para devolvê-la a "A agendar". Na tela A agendar, **Desagendar as não feitas** devolve todas de uma vez.

Tarefa sem data não aparece como atrasada nem conta no "Para estudar hoje". Em **Ajustes**, cada plano mostra quantas tarefas já foram agendadas e quantas faltam.

**Material da tarefa (`"link"`, opcional):** qualquer tarefa, com ou sem data, pode trazer um `"link"` para o material (vídeo, PDF, aula). No Planner, ele vira o botão **Abrir material**, que abre numa aba nova. Só valem endereços `https://` ou `http://`; um endereço sem o começo, como `exemplo.com/aula`, vira `https://exemplo.com/aula`. Dá para pôr ou trocar o link depois, tocando no nome da tarefa no Planner.

**Progresso do plano:** no fim do Planner, o cartão **Seus planos** mostra, para cada plano, quantas tarefas já foram feitas, em que semana do plano você está e quantas estão atrasadas. **Reagendar atrasadas** abre a mesma janela do "Agendar o plano todo" (a partir de quando, dias da semana, quantas por dia e prévia); as tarefas continuam no plano, só muda o dia.

## Importar flashcards (versão 1.13)

Em **Cadernos › Importar** (ou **Ajustes › Importar flashcards**), escolha um arquivo ou cole o texto. O app mostra quantos cartões achou e os 3 primeiros; você escolhe o caderno (ou **+ Caderno novo**) e o nome da página, e ele cria uma página com um bloco de flashcards. Os cartões entram na revisão do dia como novos. Importar de novo no mesmo caderno não repete os cartões que já estão lá.

**Do Anki:** Arquivo › Exportar › **Notas em texto simples (.txt)**. O texto vem certinho, mas sem as imagens e sem negrito e cores. Cartões de omissão (`{{c1::Camberra}} é a capital da Austrália`) viram "[...] é a capital da Austrália" na frente e "Camberra" no verso.

**Do Quizlet ou à mão:** um cartão por linha, a frente e o verso separados por Tab ou por ponto e vírgula:

```
O que é mitose?;Divisão celular que gera 2 células iguais
Capital da Austrália;Camberra
```

**O arquivo do Estudos** (`.estudos.json`) pode trazer o link de uma imagem na frente e no verso (o app baixa e guarda uma cópia; se o site não deixar, o cartão entra sem a imagem e o app avisa). `"codigo": true` faz os cartões serem de código.

```json
{
  "tipo": "estudos-flashcards",
  "nome": "Biologia celular",
  "codigo": false,
  "cartoes": [
    { "frente": "O que é mitose?", "verso": "Divisão celular que gera 2 células iguais" },
    { "frente": "Que organela é esta?", "verso": "Mitocôndria", "imagemFrente": "https://exemplo.com/mitocondria.png" }
  ]
}
```

**Texto pronto para pedir a uma IA:**

> Faça 30 flashcards sobre [assunto] para eu estudar. Responda só com um JSON neste formato, sem nada antes nem depois: `{ "tipo": "estudos-flashcards", "nome": "[assunto]", "cartoes": [ { "frente": "pergunta", "verso": "resposta curta" } ] }`. Frentes curtas e diretas, uma ideia por cartão.

## Cadernos

- **Capa:** cada caderno tem nome, categoria, cor, estampa (ou uma foto sua) e um emoji como ícone.
- **Páginas:** cada página mistura blocos: texto digitado, folha para escrever à mão, PDF, imagem, foto, qualquer arquivo, áudio gravado, link, checklist, tabela, flashcards e questionário.
- **Escrever à mão:** toque em **Escrever** no topo da página. Tem caneta, marca-texto, borracha, adesivos (emoji), desfazer e refazer.
  - No iPad com Apple Pencil, ligue o botão da mãozinha: só a caneta escreve e o dedo rola a página.
- **PDF:** cada página do PDF vira uma folha onde você escreve por cima.
- **Zoom na folha:** use a pinça com dois dedos (dois dedos também arrastam a folha), os botões **− 100% +** na barra ou Ctrl + rodinha do mouse no computador. Tocar em **100%** volta ao normal.
- **Programação:** em **Inserir › Programação** tem:
  - **Código:** cores por linguagem, números de linha e botão Copiar. Python e JavaScript também têm o botão Rodar.
  - **Desafio de código:** você escreve o enunciado e a saída esperada, e o botão Conferir diz se o código está certo (+10 XP).
  - **Flashcards de código.**
  - No texto, o botão `</>` marca um trecho como código.
  - Na primeira vez que você rodar Python, o app baixa uns 10 MB. Depois fica rápido.
- **Questionários e flashcards** dão XP uma vez por dia cada um.
- **Onde ficam os arquivos:** com o Supabase ligado, PDFs, fotos e áudios ficam na sua conta, até 50 MB por arquivo. No plano grátis cabe 1 GB no total.

## O que vem nas próximas etapas

- **Dupla:** ver ao vivo o que o outro está estudando, pomodoro juntos, meta do casal, ranking e reações.
- **Mapa mental** dentro dos cadernos.
