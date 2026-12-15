'use strict';
// =====================================================================
// app/ajustes.js: A tela Ajustes (nome, tema, alarme, pomodoro, lembretes, planos, conta) e a
// cópia de segurança (baixar e restaurar).
// =====================================================================

// a tela Ajustes
function telaAjustes() {
  const p = S.config.pomodoro;
  let h =
    '<div class="row"><a class="icon-btn" href="#inicio" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1>Ajustes</h1></div>';
  if (!appInstalado())
    h +=
      '<div class="card row" style="gap:14px">' +
      botaoBaixar('instalar', 'Instalar o app neste aparelho') +
      '<span style="flex:1"><span class="bold">Instalar o app</span><br>' +
      '<span class="small muted">Fica com ícone na tela inicial, abre em tela cheia e funciona sem internet.</span>' +
      '</span></div>';
  h +=
    '<div class="card row between"><span class="bold">Modo escuro</span>' + botaoTema() + '</div>';
  h +=
    '<div class="card col"><label class="campo">Seu nome<input data-input="nome" value="' +
    esc(S.perfil.nome) +
    '" placeholder="Seu nome ou apelido" autocomplete="given-name"></label></div>';
  h += cartaoRecuperar();
  h += '<div class="card col"><div class="bold">Conta e sincronização</div>';
  if (SYNC_ATIVO && semConta()) {
    h +=
      '<div class="small">Sem conta: tudo fica salvo só neste aparelho. Crie uma conta para usar o mesmo progresso em todos os aparelhos e estudar junto com amigos.</div>' +
      '<button class="btn peq" style="align-self:flex-start" data-a="criar-conta">Criar conta</button>';
  } else if (SYNC_ATIVO) {
    h +=
      '<div class="small">' +
      (Sync.user
        ? 'Conectada como <b>' + esc(Sync.user.email) + '</b>'
        : 'Sem conexão agora (usando os dados salvos neste aparelho).') +
      '</div>' +
      '<div class="small muted" id="sync-status">' +
      (Sync.status === 'enviando' ? '<span class="giro" aria-hidden="true"></span> ' : '') +
      esc(Sync.textoStatus()) +
      '</div>' +
      '<div class="row">' +
      '<button class="btn peq claro" data-a="sincronizar">Sincronizar agora</button>' +
      '<button class="btn peq contorno" data-a="sair">Sair</button></div>';
  } else {
    h +=
      '<div class="small">Tudo fica salvo só neste aparelho e navegador. As contas ainda não estão disponíveis nesta versão do app.</div>';
  }
  h += '</div>';
  h +=
    '<div class="card col"><div class="bold">Pomodoro padrão</div><div class="grid2">' +
    [
      ['foco', 'Foco (min)', 1, 180],
      ['pausa', 'Pausa (min)', 1, 60],
      ['longa', 'Pausa longa (min)', 1, 90],
      ['ciclos', 'Pausa longa a cada', 2, 12]
    ]
      .map(
        (c) =>
          '<label class="campo">' +
          c[1] +
          '<input type="number" inputmode="numeric" min="' +
          c[2] +
          '" max="' +
          c[3] +
          '" value="' +
          p[c[0]] +
          '" data-cfg-pomo="' +
          c[0] +
          '"></label>'
      )
      .join('') +
    '</div>' +
    '<label class="row" style="font-size:14px">' +
    '<span style="flex:1">Manter a tela ligada durante a sessão</span>' +
    '<span class="sw">' +
    '<input type="checkbox" class="check" role="switch" data-input="tela-ligada" ' +
    (S.config.telaLigada ? 'checked' : '') +
    '><span class="sw-trilho" aria-hidden="true"></span></span></label>' +
    '<label class="row" style="font-size:14px">' +
    '<span style="flex:1">Tocar alarme no fim do pomodoro e do intervalo</span>' +
    '<span class="sw">' +
    '<input type="checkbox" class="check" role="switch" data-input="alarme" ' +
    (S.config.alarme !== false ? 'checked' : '') +
    '><span class="sw-trilho" aria-hidden="true"></span></span></label>' +
    '<button class="btn peq claro" style="align-self:flex-start" data-a="testar-alarme">Testar alarme</button>' +
    '</div>';
  h += cartaoLembretes();
  // 1.13: importar flashcards (a janela fica em cadernos/importar-flashcards.js)
  h +=
    '<div class="card col">' +
    '<div class="bold">Importar flashcards</div>' +
    '<div class="small muted">Cria uma página com os cartões num caderno. Aceita o arquivo do ' +
    'Estudos (.estudos.json) e o texto exportado pelo Anki ou pelo Quizlet.</div>' +
    '<button class="btn peq claro" style="align-self:flex-start" data-c="fc-importar-abrir">' +
    'Importar flashcards</button></div>';
  h +=
    '<div class="card col">' +
    '<div class="bold">Importar plano de estudos</div>' +
    '<div class="small muted">Coloca no Planner as tarefas de um plano (arquivo .estudos.json) e cria a categoria, os assuntos e a meta semanal dele. Tarefas sem data vão para "A agendar", no Planner.</div>' +
    '<div class="row" style="flex-wrap:wrap">' +
    '<label class="btn peq claro">Escolher arquivo<input type="file" accept="application/json,.json" data-input="importar-plano" class="sr-only">' +
    '</label>' +
    '<button class="btn peq contorno" data-a="colar-plano">Colar texto do plano</button>' +
    '</div>' +
    (S.planos || [])
      .map((pl) => {
        const ts = S.tarefas.filter((t) => (planoDaTarefa(t) || {}).base === pl.base);
        const falta = ts.filter(semAgenda).length,
          agendadas = ts.length - falta;
        return (
          '<div class="row between small" style="border-top:1px solid var(--line-2);padding-top:8px;align-items:flex-start;gap:8px">' +
          '<span style="min-width:0"><a class="pl-nome" href="' +
          linkPlano(pl) +
          '"><b>' +
          esc(pl.nome) +
          '</b>' +
          svg(I.chevR, 14) +
          '</a><br><span class="muted">' +
          ts.filter((t) => t.feita).length +
          ' de ' +
          ts.length +
          ' tarefas feitas</span>' +
          (ts.some((t) => t.aAgendar)
            ? '<br><span class="muted">' +
              agendadas +
              (agendadas === 1 ? ' agendada' : ' agendadas') +
              ' · ' +
              (falta ? (falta === 1 ? 'falta 1' : 'faltam ' + falta) : 'nenhuma faltando') +
              '</span>' +
              (falta ? ' <a class="link" href="#agendar">Agendar</a>' : '')
            : '') +
          '</span><button class="link" data-a="remover-plano" data-id="' +
          esc(pl.base) +
          '" style="flex-shrink:0">Remover pendentes</button></div>'
        );
      })
      .join('') +
    '</div>';
  h +=
    '<div class="card col"><div class="bold">Cópia de segurança</div>' +
    '<div class="small muted">Baixe um arquivo com tudo (sessões, metas, categorias) e restaure quando quiser.</div>' +
    '<div class="row">' +
    '<button class="btn peq claro" data-a="backup">Baixar cópia</button>' +
    '<label class="btn peq contorno">Restaurar<input type="file" accept="application/json,.json" data-input="restaurar" class="sr-only">' +
    '</label></div></div>';
  h += '<div class="small muted" style="text-align:center">Estudos · versão ' + VERSAO + '</div>';
  return h;
}

// ações dos botões desta parte
Object.assign(acoes, {
  'backup': () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'estudos-backup-' + diaKey() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
});
