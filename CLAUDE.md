# Estudos: contexto do projeto

App de estudos tipo YPT (Yeolpumta), feito pela Giovanna (@gigi no app) com o Claude.
Escreva sempre em **português do Brasil**. Ela está aprendendo a programar: explique de forma simples, passo a passo, sem jargão.

- Site: https://estudos.estudosmil.workers.dev
- Repositório: github.com/giovannamilhomem/estudos (publicado por um Cloudflare Worker a partir da branch principal)
- Versão atual: **1.11.2** (constante `VERSAO` em `js/app/estado.js`; o mesmo número fica em `version.json` e no nome do cache em `sw.js`)
- Usuários: a Giovanna e o namorado Leonardo (@leonardo), que usam juntos. Ela pensa em divulgar no Reddit.

## Regras importantes

- **Nunca** coloque nem faça commit da secret key do Supabase (`sb_secret_...`) ou da senha do banco. A publishable key em `config.js` é pública de propósito; quem protege os dados são as regras RLS no Supabase.
- Faça commit ou push só quando ela pedir. No chat, ela subia os arquivos no GitHub ela mesma.
- **Como escolher o número da versão (versionamento semântico):**
  - último número (1.9.x): só correções, ajustes pequenos e refatorações que não mudam o que o app faz;
  - número do meio (1.x.0): funções novas; o último volta a zero;
  - primeiro número (x.0.0): mudanças enormes, como app nativo, visual totalmente novo ou mudança no formato dos dados.
  Daqui para frente, escolha a versão por essa regra. Uma versão já publicada não muda: o que vier depois vai na próxima.
- Ao mudar de versão, atualize as três coisas juntas: `VERSAO` em `js/app/estado.js`, `version.json` e o nome do cache em `sw.js`. Isso faz aparecer o aviso "Nova versão — Atualizar" para quem já usa (só aparece quando a versão remota é maior que a local).
- Componentes visuais vindos do Uiverse.io levam o crédito do autor num comentário no código.
- Tudo precisa funcionar no iPhone (larguras de 320 a 390px, sem rolagem lateral), no modo claro e no escuro.

## Como o app é feito

JavaScript puro, sem framework e sem etapa de build. É um PWA instalável.

| Arquivo | O que tem |
|---|---|
| `index.html` | Casca da página; script inline que aplica o tema antes de desenhar; no fim, a lista dos `<script>` em ordem |
| `js/base.js` | Ferramentas usadas por todos (`$`, `$$`, `esc`, `uid`, `pad`, `clamp`, datas, `fmtDur`, `svg`, `CK_SVG`) e o objeto `acoes` |
| `js/cadernos/` | Cadernos e páginas, em 14 arquivos: `constantes` (ícones, capas, linguagens, `acoesCaderno`), `banco` (IndexedDB), `sincronizacao`, `telas`, `codigo` (editor, Ver a página, Rodar), `texto-seguro` (`limparHTML` e cores), `mapa-mental`, `exportar` (PDF e Markdown), `escrita-a-mao` (canvas, S-Pen, laço, zoom até 8x), `pdfs`, `janelas`, `flashcards`, `editor-texto` (barra de formatação, atalhos), `eventos` (liga os toques e monta `window.EstudosCadernos`) |
| `js/app/` | O resto do app, em 26 arquivos: `visual` (PALETA, tema, ícones `I`), `estado` (`VERSAO`, estado `S`, salvar, `mesclar`), `consultas`, `conquistas`, `cronometro` (timer, pomodoro, relógio de placas), `interface` (rotas, `render()`, toast, modais, `topoJanela`, `confirmar`), `inicio`, `habitos`, `planner`, `planos` (A agendar, importar), `plano` (tela de um plano `#plano?b=<base>`, exportar Markdown, agendar ou desagendar o que falta), `calendario`, `prazos`, `semana`, `revisao` (revisão do dia dos flashcards, tela `#revisao`), `estatisticas`, `amigos`, `sala` (sala de estudo em dupla: convite, canal `sala:<id>` do Realtime, cronômetros lado a lado, tela `#sala`, e o pomodoro junto: um "relógio combinado" com versão `v` no presence, copiado para `S.atual` com `salaPomo`, `salaCfg` e `salaOffset`; `cfgPomodoro()` no cronômetro usa as durações da sala), `ajustes`, `lembretes` (push), `sincronizacao` (login e Supabase), `boasvindas` (3 passos na primeira vez, `bvMostrar`; "sem conta" no site com contas, `semConta()`; `levarDadosParaConta` copia os dados para a conta nova), `eventos` (cliques, `data-input`, `data-form`), `componentes`, `menu` (gaveta, menu que esconde, alfinete), `iniciar` (tick, aviso de versão, `iniciar()`) |
| `style.css` | Todo o visual; variáveis de tema em `:root` e em `html[data-tema-atual="escuro"]` |
| `sw.js` | Service worker com estratégia network-first; a lista `ARQUIVOS` tem todos os arquivos de `js/` |
| `config.js` | URL do Supabase e publishable key |
| `supabase.sql`, `supabase-amigos.sql` | Tabelas, RLS e funções (amigos, resumos, reações) |
| `supabase-sala.sql` | Sala de estudo em dupla (1.10): tabela `salas` (convites: pendente, aceita, recusada, encerrada; expiram em 1 h), funções `na_sala` e `pode_usar_canal`, e RLS em `realtime.messages` para os canais privados `sala:<id>` (presence e broadcast), só entre amigos (`e_amigo`) |
| `supabase-push.sql`, `supabase/functions/lembretes/index.ts` | Lembretes push: inscrições dos aparelhos, pg_cron a cada 15 min e a Edge Function que manda os avisos (web-push com VAPID; a chave privada e o `CRON_SEGREDO` ficam só nos Secrets do Supabase e em `../chaves-push-NAO-SUBIR.txt`, nunca no repositório) |
| `lib/` | pdf.js, highlight.js e html2canvas (este último gera o PDF no iPhone), com as licenças |
| `testes/` | Testes com Playwright: `fluxos.spec.js` (usa o app de verdade), `telas.spec.js` (compara o HTML das telas com as "fotos" em `telas.spec.js-snapshots/`), `sala.spec.js` (duas abas, duas contas, com o Supabase de mentira `supabase-falso.js`), `apoio.js` (dados de exemplo, relógio fixo em 08/12/2026) e `servidor.js` |
| `GUIA.md` | Guia de uso e novidades de cada versão, para a Giovanna e para o Leonardo |

Como o código está organizado (desde a 1.9.1):
- São vários `<script>` comuns carregados em ordem pelo `index.html` (não são módulos ES): tudo o que um arquivo cria no primeiro nível fica visível para os arquivos de baixo. A ordem importa: `base.js`, depois `js/cadernos/*`, depois `js/app/*`; o último (`app/iniciar.js`) chama `iniciar()`. Um arquivo novo entra no `index.html` **e** no `ARQUIVOS` do `sw.js`.
- Cada arquivo começa com `'use strict';` e um cabeçalho que diz o que tem nele. Não pode haver dois nomes iguais no primeiro nível em arquivos diferentes.
- As ações dos botões ficam em `acoes` (criado em `base.js`) e `acoesCaderno` (em `cadernos/constantes.js`); cada arquivo junta as suas no fim com `Object.assign(acoes, { ... })`.
- Os cadernos chamam as funções do app direto (`salvar()`, `toast()`, `S`...). Os nomes deles que coincidiam ganharam outro nome (`renderCadernos`, `iniciarCadernos`, `uiCaderno`), mas `window.EstudosCadernos` e `window.EstudosCore` continuam existindo com as mesmas chaves (os testes usam).
- O topo das janelas (título + X) é feito por `topoJanela(titulo, { fechar, estiloTitulo })`.

Padrões do código:
- Rotas por hash (`#planner`, `#cadernos/...`). Telas são funções que devolvem HTML em string, e `render()` redesenha tudo.
- Eventos por delegação: `data-a="acao"` (app), `data-c="acao"` (cadernos), `data-input` para `change` e `data-form` para `submit`.
- Estado `S` no localStorage; páginas e arquivos dos cadernos no IndexedDB.
- Sincronização com Supabase (auth, tabelas estados e paginas, bucket arquivos). A junção dos dados usa "o mais novo ganha" por item, união por id e lápides em `S.removidos`.
- Cores das categorias e hábitos vêm de `PALETA`; use `tons(cor)` para pegar os tons claro e escuro (já adaptados ao modo escuro).

## Como testar

Sem build. Testes automáticos: na pasta `testes/`, `npm install` (uma vez) e depois `npx playwright test`. Eles sobem um servidor próprio (porta 8770), rodam em iPhone 320 (claro), 375 (escuro), 390 (claro) e PC, sem Supabase ("modo local"), e conferem que não há erro de JavaScript nem rolagem lateral. Se uma tela mudar de propósito (ex.: o número da versão em Ajustes), atualize as fotos com `npx playwright test telas.spec.js --update-snapshots` e confira a diferença antes. Para olhar à mão, sirva a pasta (`npx http-server` ou o `testes/servidor.js`; o `python` deste PC é o do msys e não aceita caminhos do Windows) e confira sempre que `document.documentElement.scrollWidth` é igual à largura da tela.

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
- 1.9.1: refatoração, sem mudar nada no uso: `app.js` e `cadernos.js` divididos em 37 arquivos na pasta `js/` (scripts comuns em ordem), funções repetidas juntadas em `js/base.js`, `topoJanela()` no topo das janelas, linhas longas quebradas e comentários em português, código sem uso removido; testes Playwright em `testes/`; no menu escondido, o botão "Mostrar o menu na lateral" virou um alfinete (`.gaveta-pino`, ícone `I.fixar`) no canto da gaveta.
- 1.10.0: revisão espaçada dos flashcards (cada cartão guarda `revisarEm` e `intervalo`; `agendarCartao` com Errei amanhã, Difícil mantém, Acertei 1, 3, 7, 14, 30 dias; `cartoesParaHoje()` e `responderCartao()` em `cadernos/flashcards.js`; cartão no Início e tela `#revisao` com filtro por caderno, em `app/revisao.js`) e sala de estudo em dupla (`supabase-sala.sql`; `app/sala.js`: botão "Estudar junto" em Amigos, convite com Aceitar/Recusar, tela `#sala` com os dois cronômetros pelo presence do canal privado `sala:<id>`, pomodoro junto com relógio combinado e versão `v`; testes em `testes/sala.spec.js` com o Supabase de mentira `testes/supabase-falso.js`).
- 1.11.0: menu revisado (barra Início, Planner, Cadernos, Amigos, Estatísticas; Conquistas no ☰, na barra de nível e em Estatísticas; `abaDe` acende Estatísticas em Conquistas e Amigos na sala), atalhos no Início (`atalhosInicio`, ação `atalho-habitos`), menu ☰ com ícone em cada item; emojis da interface viraram ícones de linha (novos em `I`: habito, prazo, resumo, cartoes, desfazer, lapis, documento, ferramenta, microfone, caixa, alfinete; tipos de prazo guardam a chave do ícone e `iconePrazo(t)` desenha na cor); duas colunas no Início e no Planner (`duasColunas(esq, dir)` em `base.js`, classe `dupla` na tela, container query `@container (min-width: 860px)`; outras telas com no máximo 760px no PC); Início com o nível dentro do cartão roxo (`.hero-junto`), avisos discretos (`avisoDiscreto`) que somem depois de vistos, campo do nome só em Ajustes; tela do plano (`app/plano.js`), exportar Markdown (`mdPlano`, usa `salvarArquivoTexto`), "Agendar" em todos os planos (modo `todas` em `tarefasDoAgendamento`) e "Desagendar o que falta"; boas-vindas (`app/boasvindas.js`) com "Continuar sem conta" também no login; textos sem "GUIA" e "Supabase"; testes novos do menu, do Início, do plano e das boas-vindas (também no site com contas, em `sala.spec.js`).
- 1.11.1: `levarDadosParaConta` grava a cópia com `atualizadoEm` 0 (numa conta que já existia, a nuvem ganha; antes as boas-vindas trocavam as categorias e a meta da conta); `guardarSeSumiram(velho, S)` no `puxar` guarda, por aparelho, categorias usadas que sumiram na junção, e `cartaoRecuperar()` (Início e Ajustes) devolve com "Recuperar" (ações `recuperar-categorias` e `descartar-perdidas`, em `boasvindas.js`).
- 1.11.2: rejeição da palma na escrita à mão (`escrita-a-mao.js`): `vigiarCaneta` ouve os eventos de caneta na janela (encostada, pairando, `CANETA_FOLGA` 500 ms depois); `canetaEmUso()` e `ehPalma(e)` (toque acima de `PALMA_PX` 40) fazem o `ligarCaneta` ignorar o toque (`ignorados`): sem rolar, sem pinça, sem riscar; traço de caneta nunca é cancelado por toque (`tracoDeDedo`), e o risco da palma some quando a caneta encosta.

## Ideias e pendências (ela pediu para manter em mente)

- **Apoio financeiro (depois):** cartão "Apoie o Estudos" em Ajustes e no menu, com Apoia.se (público brasileiro) e talvez Ko-fi (gringos do Reddit). App 100% grátis; agradecimento simbólico, como um selo de apoiador ou uma cor extra.
- **Antes de divulgar:** política de privacidade (LGPD), botão "Apagar minha conta", conferir limites do plano grátis do Supabase, versão em inglês.
- Adiados: plantinha que cresce com o nível (ela ainda não gostou), confete, tarefas recorrentes, app nativo de iPhone com Capacitor (precisa do Apple Developer Program, US$ 99 por ano). (Relógio de placas e lembretes push já foram feitos na 1.8.2.)
- Itens do Uiverse que ela ainda pode mandar: efeito de botão, barra de progresso, campo de texto, card.
