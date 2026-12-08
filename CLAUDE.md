# Estudos: contexto do projeto

App de estudos tipo YPT (Yeolpumta), feito pela Giovanna (@gigi no app) com o Claude.
Escreva sempre em **português do Brasil**. Ela está aprendendo a programar: explique de forma simples, passo a passo, sem jargão.

- Site: https://estudos.estudosmil.workers.dev
- Repositório: github.com/giovannamilhomem/estudos (publicado por um Cloudflare Worker a partir da branch principal)
- Versão atual: **1.9.0** (constante `VERSAO` em app.js; o mesmo número fica em `version.json` e no nome do cache em `sw.js`)
- Usuários: a Giovanna e o namorado Leonardo (@leonardo), que usam juntos. Ela pensa em divulgar no Reddit.

## Regras importantes

- **Nunca** coloque nem faça commit da secret key do Supabase (`sb_secret_...`) ou da senha do banco. A publishable key em `config.js` é pública de propósito; quem protege os dados são as regras RLS no Supabase.
- Faça commit ou push só quando ela pedir. No chat, ela subia os arquivos no GitHub ela mesma.
- **Como escolher o número da versão (versionamento semântico):**
  - último número (1.9.x): só correções, ajustes pequenos e refatorações que não mudam o que o app faz;
  - número do meio (1.x.0): funções novas; o último volta a zero;
  - primeiro número (x.0.0): mudanças enormes, como app nativo, visual totalmente novo ou mudança no formato dos dados.
  Daqui para frente, escolha a versão por essa regra. Uma versão já publicada não muda: o que vier depois vai na próxima.
- Ao mudar de versão, atualize as três coisas juntas: `VERSAO` em app.js, `version.json` e o nome do cache em `sw.js`. Isso faz aparecer o aviso "Nova versão — Atualizar" para quem já usa (só aparece quando a versão remota é maior que a local).
- Componentes visuais vindos do Uiverse.io levam o crédito do autor num comentário no código.
- Tudo precisa funcionar no iPhone (larguras de 320 a 390px, sem rolagem lateral), no modo claro e no escuro.

## Como o app é feito

JavaScript puro, sem framework e sem etapa de build. É um PWA instalável.

| Arquivo | O que tem |
|---|---|
| `index.html` | Casca da página; script inline que aplica o tema antes de desenhar |
| `app.js` | Estado, timer e pomodoro, telas (Início, Planner, Estatísticas, Conquistas, Ajustes, Amigos, Prazos, Resumo da semana), hábitos, sincronização, amigos, tema |
| `cadernos.js` | Cadernos e páginas: blocos de texto, escrita à mão (canvas, S-Pen, laço, zoom até 8x), PDFs, mapa mental, flashcards, exportar para PDF e Markdown |
| `style.css` | Todo o visual; variáveis de tema em `:root` e em `html[data-tema-atual="escuro"]` |
| `sw.js` | Service worker com estratégia network-first |
| `config.js` | URL do Supabase e publishable key |
| `supabase.sql`, `supabase-amigos.sql` | Tabelas, RLS e funções (amigos, resumos, reações) |
| `supabase-push.sql`, `supabase/functions/lembretes/index.ts` | Lembretes push: inscrições dos aparelhos, pg_cron a cada 15 min e a Edge Function que manda os avisos (web-push com VAPID; a chave privada e o `CRON_SEGREDO` ficam só nos Secrets do Supabase e em `../chaves-push-NAO-SUBIR.txt`, nunca no repositório) |
| `lib/` | pdf.js, highlight.js e html2canvas (este último gera o PDF no iPhone), com as licenças |
| `GUIA.md` | Guia de uso e novidades de cada versão, para a Giovanna e para o Leonardo |

Padrões do código:
- Rotas por hash (`#planner`, `#cadernos/...`). Telas são funções que devolvem HTML em string, e `render()` redesenha tudo.
- Eventos por delegação: `data-a="acao"` (app.js), `data-c="acao"` (cadernos.js), `data-input` para `change` e `data-form` para `submit`.
- Estado `S` no localStorage; páginas e arquivos dos cadernos no IndexedDB.
- Sincronização com Supabase (auth, tabelas estados e paginas, bucket arquivos). A junção dos dados usa "o mais novo ganha" por item, união por id e lápides em `S.removidos`.
- Cores das categorias e hábitos vêm de `PALETA`; use `tons(cor)` para pegar os tons claro e escuro (já adaptados ao modo escuro).

## Como testar

Sem build. Sirva a pasta com `python3 -m http.server` e teste com Playwright em larguras de iPhone (320, 375, 390), nos dois temas. Sem Supabase (`config.js` vazio), o app roda em "modo local". Confira sempre que `document.documentElement.scrollWidth` é igual à largura da tela.

## Histórico resumido

- 1.3–1.4: importar plano de estudos, amigos (@usuário, "estudando agora", reações, ranking, meta em dupla), pomodoro que espera você tocar para começar a pausa.
- 1.5: mapa mental, ícone do broto com relógio, provas e prazos, resumo da semana em imagem, canetas, adesivos, laço e zoom na escrita à mão.
- 1.6: componentes do Uiverse nas cores do app, modo claro e escuro (só o interruptor de sol e lua em Ajustes), menu lateral, botão de instalar, exportar PDF e Markdown.
- 1.6.1: correção da largura no iPhone.
- 1.7: aba Hábitos no Planner, com a vista "Hoje" (checklist neumórfico, abre primeiro) e a vista "Ano" (grade de bolinhas), calendário do mês para marcar dias passados e imagem para compartilhar o ano.
- 1.7.1: texto legível na etiqueta branca das capas de caderno no modo escuro.
- 1.7.2: fundo roxo que desliza até a aba ativa no menu principal (vertical no PC, horizontal no celular); o menu é montado uma vez e só troca a aba ativa.
- 1.7.3: exportar cadernos no iPhone (Markdown abre o compartilhar na hora do toque, com opção de copiar o texto; PDF em dois toques: preparar e "Abrir PDF"), checklist volta a sair no PDF e no Markdown, e nova tela de login com o formulário do Uiverse (Praashoo7) nas cores do app.
- 1.7.4: campos "Nova tarefa", "Sem assunto", "Tempo" e "@ do amigo" seguem o modo escuro (classe `.campo-linha`; antes tinham fundo branco fixo no código).
- 1.8.0: planos sem datas (tarefas com `aAgendar`, `semana`, `sessao` e `ordem`, sem `data`) vão para a tela `#agendar` (A agendar); agendar o plano todo com prévia, agendar ou desagendar uma tarefa; progresso dos planos em Ajustes; `mesclar()` usa `atualizadoEm` por tarefa; PDF no iPhone gerado no app com html2canvas e botão "Salvar PDF".
- 1.8.1: calendário próprio para escolher data (Uiverse, dexter-st; funções `cdt*` em app.js) no lugar do `input type=date` em agendar tarefa, agendar plano e provas e prazos; botão de confirmar legível no modo escuro e roxo quando não apaga nada (`confirmar(texto, botao, neutro)`); "Desfazer" ao apagar tarefa (a remoção só vale depois de 5 s, para não sincronizar antes); botões `.btn` com relevo que afunda ao tocar (Uiverse, elijahgummer; cor da lateral em `--btn-lado`).
- 1.8.2: ícones de hábito (36 na grade, emoji próprio do teclado via `primeiroEmoji`, ou imagem cortada em 80×80 guardada em `x.img`; mostrar sempre com `hbIcone(x)`); relógio de placas (flip clock) no timer no lugar do anel (`flipMostrar`, barrinha `#t-barra`); lembretes push (objeto `Push` e cartão "Lembretes" em Ajustes; `S.config.lembrete`, `lembretePrazo`, `lembreteHabito`; o servidor manda pela Edge Function `lembretes` chamada pelo pg_cron a cada 15 min; o Supabase já está configurado).
- 1.8.3: menu acende a aba de origem em agendar e prazos (Planner) e semana (Início), via `abaDe` em `renderNav`; virar bloco de código (`virarCodigo` divide o bloco de texto em antes, código e depois; `textoComLinhas`, `adivinharLang`); linha divisória (`<hr>` liberado no `limparHTML`, `inserirDivisor`, atalho `--- `); botões da barra de texto acesos conforme o cursor (`marcarBarra`, no `selectionchange`); atalhos de digitação no começo da linha (`ATALHOS_MD` e `atalhoMd`, no `beforeinput` do espaço; `tirarCaixaDaLista` tira a <div> que o Chrome põe em volta da lista nova); colar no texto passa por `htmlColado` (tira cores e fundos com `limparHTML(html, true)`, `<pre>` vira linhas, H1 de fora vira H2 e os outros H3); marca-texto com letra sempre escura (também no `span` com fundo que o Chrome cria ao editar; `mark` com fundo escuro ganha letra branca em `limparHTML`); na tela, `ajustarCoresTela` põe a cor legível na variável `--cl` (o CSS usa com !important; `limparHTML` não guarda), refeito ao renderizar, ao digitar e ao trocar o tema; no PDF, `ajustarContraste` escurece cores de texto ilegíveis no papel branco (`corLegivel`, contraste 4.5); na barra de texto, "Aa" (texto normal), recuo das listas (`recuoLista`, sub-listas dentro do `li`; Tab/Shift+Tab no PC) e lista suspensa (`div.tg` > `.tg-t` + `.tg-c`, classe `fechado`; `limparHTML` só deixa passar as classes de `CLASSES_TG`; Enter e apagar tratados no `beforeinput`). O cursor fica no lugar ao virar lista ou título (`posTexto`/`irParaPos`).
- 1.8.4: H1/H2 num item de lista vão dentro do `li` (feito à mão em `formatarTexto2`; o `formatBlock` do Chrome quebrava a lista e deixava uma bolinha a mais); `arrumarListas` (chamado no fim do `limparHTML`) conserta listas já quebradas.
- 1.8.5: exportação usa `nomeLang` (rótulo de LINGUAGENS) no PDF e `mdLang` (xml→html, plaintext→text) no Markdown, sem mudar o id interno.
- 1.9.0: menu que dá para esconder no PC e no tablet (classe `menu-recolhido` no `<html>`, guardada em `localStorage['estudos-menu-recolhido']`, sem sincronizar; também aplicada no script inline do index.html; botão `.nav-recolher` no menu, botão flutuante `#gaveta-flut` que abre a gaveta, "Mostrar o menu" em `.gaveta-fixar`); "Ver a página" nos blocos de código xml/css/javascript (`montarDocPagina` junta os blocos num documento, iframe `sandbox="allow-scripts allow-forms"`, console e erros com a linha do bloco via `postMessage` `__estudosVp`; `vpAbertos` guarda quais caixas estão abertas); campo `link` na tarefa (`limparLink`, só http/https; `modalTarefa` edita texto, assunto, tempo e link ao tocar no nome; `importarPlano` aceita `link`); adiar (`adiarTarefas`, com Desfazer; "Levar as não feitas para amanhã"); cartão "Seus planos" no fim do Planner (`progressoPlano`, `cartaoPlanos`) e "Reagendar atrasadas" (`modalAgendarPlano(base, 'atrasadas')`, `tarefasDoAgendamento`); botão "Começar a estudar" no cartão roxo (`botaoComecar`, `ultimoAssunto`); hora dos lembretes em 24 h com `campoHora` (duas listas; o `change` traduz `data-input="hora24"` para o tipo de `data-hora24`); telas vazias com convite (`.vazio-convite`).

## Ideias e pendências (ela pediu para manter em mente)

- **Apoio financeiro (depois):** cartão "Apoie o Estudos" em Ajustes e no menu, com Apoia.se (público brasileiro) e talvez Ko-fi (gringos do Reddit). App 100% grátis; agradecimento simbólico, como um selo de apoiador ou uma cor extra.
- **Antes de divulgar:** política de privacidade (LGPD), botão "Apagar minha conta", conferir limites do plano grátis do Supabase, versão em inglês.
- Adiados: plantinha que cresce com o nível (ela ainda não gostou), confete, tarefas recorrentes, app nativo de iPhone com Capacitor (precisa do Apple Developer Program, US$ 99 por ano). (Relógio de placas e lembretes push já foram feitos na 1.8.2.)
- Itens do Uiverse que ela ainda pode mandar: efeito de botão, barra de progresso, campo de texto, card.
