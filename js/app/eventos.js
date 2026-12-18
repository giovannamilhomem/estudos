'use strict';
// =====================================================================
// app/eventos.js: Liga os toques às ações: cliques nos botões com data-a="..." (procura em
// acoes), mudanças em campos com data-input="..." e envios de formulários com data-form="...".
// =====================================================================

// no iPhone o efeito de "afundar" (:active) só aparece se a página escuta toques
document.addEventListener('touchstart', () => {}, { passive: true });
document.addEventListener('click', (e) => {
  const fundo = e.target.closest('[data-fundo]');
  if (fundo && e.target === fundo) {
    fecharModal();
    return;
  }
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const fn = acoes[el.dataset.a];
  if (fn) {
    e.preventDefault();
    desbloquearAudio();
    fn(el);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#modal-root').innerHTML) fecharModal();
});

document.addEventListener('change', (e) => {
  let el = e.target;
  let tipo = el.dataset.input;
  if (tipo === 'hora24') {
    const w = el.closest('[data-hora24]');
    if (!w) return;
    const sel = w.querySelectorAll('select');
    el = { value: sel[0].value + ':' + sel[1].value, dataset: w.dataset, checked: false };
    tipo = w.dataset.hora24;
  }
  // filtro por caderno na revisão do dia: começa de novo só com aquele caderno
  if (tipo === 'revisao-caderno') {
    comecarRevisaoDia(el.value);
    render();
    return;
  }
  if (tipo === 'tema-sw') {
    const escuro = el.checked;
    try {
      localStorage.setItem('estudos:tema', escuro ? 'escuro' : 'claro');
    } catch (er) {
      /* */
    }
    document.querySelectorAll('.tema-chk').forEach((x) => {
      x.checked = escuro;
    });
    setTimeout(() => {
      aplicarTema();
      if (!document.getElementById('gaveta').classList.contains('aberta')) render();
      else temaPendente = true;
    }, 380);
    return;
  }
  if (tipo === 'hb-ck') {
    const x = habitos().find((y) => y.id === el.dataset.id);
    if (!x) return;
    hbMarcar(x.id, diaKey(), el.checked ? hbAlvo(x) : -hbAlvo(x));
    hbAtualizarAnel();
    const sm = el.closest('.nm-l').querySelector('small');
    if (sm) sm.textContent = hbSubHoje(x);
    if (el.checked) {
      const c = hbFeitosHoje();
      if (c.f === c.t) toast('🎉 Todos os hábitos de hoje feitos');
    }
    return;
  }
  if (el.dataset.cfgPomo) {
    const k = el.dataset.cfgPomo;
    const lim = { foco: [1, 180], pausa: [1, 60], longa: [1, 90], ciclos: [2, 12] }[k];
    const v = clamp(parseInt(el.value, 10) || lim[0], lim[0], lim[1]);
    if (S.atual && S.atual.modo === 'pomodoro') avancarPomodoro(Date.now());
    S.config.pomodoro[k] = v;
    el.value = v;
    salvar();
    if (rota() === 'timer') render();
    return;
  }
  if (tipo === 'nome') {
    S.perfil.nome = el.value.trim().slice(0, 40);
    salvar();
    toast('Nome salvo');
  } else if (tipo === 'lemb-ativo' || tipo === 'lemb-hora') {
    const k = el.dataset.k,
      def = (LEMBRETES.find((x) => x[0] === k) || [])[3];
    if (!def) return;
    S.config[k] = S.config[k] || { ativo: false, hora: def };
    if (tipo === 'lemb-hora') S.config[k].hora = el.value || def;
    else S.config[k].ativo = el.checked;
    if (k === 'lembrete') S.avisos.lembrete = '';
    salvar();
    if (tipo === 'lemb-ativo')
      toast(
        el.checked
          ? Push.estado === 'ativo' || Push.estado === 'carregando'
            ? 'Lembrete ligado'
            : 'Ligado. Toque em "Ativar neste aparelho" para receber com o app fechado'
          : 'Lembrete desligado'
      );
  } else if (tipo === 'lembrete-hora') {
    S.config.lembrete.hora = el.value || '20:00';
    S.avisos.lembrete = '';
    salvar();
  } else if (tipo === 'lembrete-ativo') {
    S.config.lembrete.ativo = el.checked;
    S.avisos.lembrete = '';
    salvar();
    if (el.checked && 'Notification' in window && Notification.permission === 'default') {
      try {
        Notification.requestPermission();
      } catch (er) {
        /* */
      }
    }
    toast(el.checked ? 'Lembrete ligado' : 'Lembrete desligado');
  } else if (tipo === 'tela-ligada') {
    S.config.telaLigada = el.checked;
    salvar();
  } else if (tipo === 'alarme') {
    S.config.alarme = el.checked;
    salvar();
  } else if (tipo === 'prazo-feito') {
    const p = (S.prazos || []).find((x) => x.id === el.dataset.id);
    if (p) {
      p.feito = el.checked;
      p.atualizadoEm = Date.now();
      salvar();
      setTimeout(render, 260);
      if (p.feito) toast('Feito! ' + p.titulo);
    }
  } else if (tipo === 'tarefa') {
    const t = S.tarefas.find((x) => x.id === el.dataset.id);
    if (t) {
      t.feita = el.checked;
      t.atualizadoEm = Date.now();
      salvar();
      setTimeout(render, 260);
    }
  } else if (tipo === 'ag-previa') {
    const f = el.closest('form');
    if (f) previaAgenda(f);
  } else if (tipo === 'hb-emoji-proprio') {
    if (!rascHabito || !el.value.trim()) return;
    const em = primeiroEmoji(el.value);
    if (!em) {
      toast('Isso não parece um emoji');
      return;
    }
    rascHabito.emoji = em;
    rascHabito.img = '';
    el.value = '';
    hbAtualizarGrade();
  } else if (tipo === 'hb-img') {
    const f = el.files && el.files[0];
    el.value = '';
    if (!f || !rascHabito) return;
    lerImagemHabito(f)
      .then((img) => {
        if (!img) throw new Error('img');
        if (!rascHabito) return;
        rascHabito.img = img;
        hbAtualizarGrade();
      })
      .catch(() => toast('Não consegui abrir essa imagem'));
  } else if (tipo === 'importar-plano') {
    const f = el.files && el.files[0];
    if (!f) return;
    el.value = '';
    const rd = new FileReader();
    rd.onload = () => perguntarEImportar(String(rd.result || ''));
    rd.readAsText(f);
  } else if (tipo === 'restaurar') {
    const f = el.files && el.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const dados = JSON.parse(rd.result);
        if (!dados || !Array.isArray(dados.sessoes)) throw new Error('arquivo');
        confirmar(
          'Restaurar esta cópia? Ela vai se juntar aos dados atuais.',
          'Restaurar',
          true
        ).then((ok) => {
          if (!ok) return;
          S = mesclar(S, dados);
          S.atualizadoEm = Date.now();
          salvar();
          toast('Cópia restaurada');
          render();
        });
      } catch (er) {
        toast('Esse arquivo não parece uma cópia do app');
      }
    };
    rd.readAsText(f);
  }
});

document.addEventListener('submit', async (e) => {
  const f = e.target;
  const tipo = f.dataset.form;
  if (!tipo) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (tipo === 'prazo') {
    const r = rascPrazo || {};
    const titulo = String(fd.get('titulo') || '').trim();
    const data = String(fd.get('data') || '');
    if (!titulo || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      toast('Preencha o nome e a data');
      return;
    }
    S.prazos = S.prazos || [];
    let p = r.id ? S.prazos.find((x) => x.id === r.id) : null;
    const novo = !p;
    if (!p) {
      p = { id: uid(), criadoEm: Date.now(), feito: false };
      S.prazos.push(p);
    }
    Object.assign(p, {
      titulo: titulo.slice(0, 80),
      tipo: r.tipo || 'prova',
      data,
      hora: String(fd.get('hora') || ''),
      categoriaId: String(fd.get('cat') || ''),
      nota: String(fd.get('nota') || '').slice(0, 500),
      atualizadoEm: Date.now()
    });
    // 1.14: prazo criado numa página fica ligado a ela
    if (novo && r.paginaId) p.paginaId = r.paginaId;
    let n = 0;
    if (novo && fd.get('revisao')) n = criarRevisoes(p);
    salvar();
    fecharModal();
    render();
    toast(
      (novo ? 'Marcado' : 'Salvo') +
        (n ? ' · ' + n + (n === 1 ? ' revisão' : ' revisões') + ' no Planner' : '')
    );
    return;
  }
  if (tipo === 'habito') {
    const r = rascHabito || {};
    const nome = String(fd.get('nome') || '').trim();
    if (!nome) {
      toast('Dê um nome ao hábito');
      return;
    }
    const emDigitado = primeiroEmoji(String(fd.get('emojiProprio') || ''));
    if (emDigitado) {
      r.emoji = emDigitado;
      r.img = '';
    }
    let x = r.id ? habitos().find((y) => y.id === r.id) : null;
    const novo = !x;
    if (!x) {
      x = { id: uid(), criadoEm: Date.now(), marcas: {} };
      habitos().push(x);
    }
    Object.assign(x, {
      nome: nome.slice(0, 40),
      emoji: r.emoji || '✅',
      cor: r.cor || PALETA[0].cor,
      alvo: clamp(parseInt(fd.get('alvo'), 10) || 1, 1, 50),
      unidade: String(fd.get('unidade') || '')
        .trim()
        .slice(0, 16),
      freq: clamp(parseInt(fd.get('freq'), 10) || 7, 1, 7),
      atualizadoEm: Date.now()
    });
    if (hbImg(r)) x.img = r.img;
    else delete x.img;
    rascHabito = null;
    ui.plannerAba = 'habitos';
    salvar();
    fecharModal();
    render();
    toast(novo ? 'Hábito criado' : 'Salvo');
    return;
  }
  if (tipo === 'agendar-plano') {
    const g = { pend: tarefasDoAgendamento(f.dataset.base, f.dataset.modo) };
    if (!g.pend.length) {
      fecharModal();
      return;
    }
    const o = lerFormAgenda(f);
    const plano = calcAgenda(g.pend, o.inicio, o.dias, o.porDia);
    if (!plano.length) {
      toast(o.dias.length ? 'Escolha a data de início' : 'Escolha pelo menos um dia da semana');
      return;
    }
    plano.forEach((p) => p.tarefas.forEach((t) => agendarTarefa(t, p.data)));
    irParaDia(plano[0].data);
    salvar();
    fecharModal();
    ir('planner');
    toast(
      g.pend.length +
        (g.pend.length === 1
          ? f.dataset.modo === 'atrasadas'
            ? ' tarefa reagendada'
            : ' tarefa agendada'
          : f.dataset.modo === 'atrasadas'
            ? ' tarefas reagendadas'
            : ' tarefas agendadas') +
        ', até ' +
        dataCurta(plano[plano.length - 1].data)
    );
    return;
  }
  if (tipo === 'tarefa-editar') {
    const t = S.tarefas.find((x) => x.id === f.dataset.id);
    if (!t) {
      fecharModal();
      return;
    }
    const texto = String(fd.get('texto') || '').trim();
    if (!texto) {
      toast('Escreva a tarefa');
      return;
    }
    const bruto = String(fd.get('link') || '').trim(),
      link = limparLink(bruto);
    if (bruto && !link) {
      toast('Esse link não parece um endereço da internet (https://…)');
      return;
    }
    t.texto = texto.slice(0, 200);
    t.assuntoId = String(fd.get('assunto') || '');
    t.estMin = parseInt(fd.get('est'), 10) || 0;
    if (link) t.link = link;
    else delete t.link;
    t.atualizadoEm = Date.now();
    salvar();
    fecharModal();
    render();
    toast('Tarefa salva');
    return;
  }
  if (tipo === 'agendar-tarefa') {
    const t = S.tarefas.find((x) => x.id === f.dataset.id);
    const k = String(fd.get('data') || '');
    if (!t) {
      fecharModal();
      return;
    }
    if (!ehData(k)) {
      toast('Escolha uma data');
      return;
    }
    agendarTarefa(t, k);
    salvar();
    fecharModal();
    render();
    toast('Agendada para ' + (k === diaKey() ? 'hoje' : dataCurta(k)));
    return;
  }
  if (tipo === 'tarefa-dia') {
    // nova tarefa feita na tela do timer: hoje, com o assunto da sessão
    const texto = String(fd.get('texto') || '').trim();
    if (!texto) return;
    S.tarefas.push({
      id: uid(),
      texto: texto.slice(0, 200),
      data: diaKey(),
      feita: false,
      assuntoId: fd.get('assunto') || '',
      estMin: 0,
      atualizadoEm: Date.now()
    });
    salvar();
    render();
    const inp = $('[data-form="tarefa-dia"] [name=texto]');
    if (inp) inp.focus();
    return;
  }
  if (tipo === 'tarefa') {
    const texto = String(fd.get('texto') || '').trim();
    if (!texto) return;
    S.tarefas.push({
      id: uid(),
      texto: texto.slice(0, 200),
      data: ui.plannerDia || diaKey(),
      feita: false,
      assuntoId: fd.get('assunto') || '',
      estMin: parseInt(fd.get('est'), 10) || 0
    });
    salvar();
    render();
    const inp = $('[data-form="tarefa"] [name=texto]');
    if (inp) inp.focus();
  } else if (tipo === 'amigo-usuario') {
    if (await Amigos.escolherUsuario(fd.get('u'))) fecharModal();
  } else if (tipo === 'amigo-add') {
    await Amigos.adicionar(fd.get('u'));
  } else if (tipo === 'amigo-dupla') {
    const h = parseFloat(String(fd.get('h') || '').replace(',', '.')) || 0;
    fecharModal();
    await Amigos.metaDupla(f.dataset.id, clamp(Math.round(h * 60), 30, 6000));
  } else if (tipo === 'plano-texto') {
    await perguntarEImportar(String(fd.get('txt') || '').trim());
  } else if (tipo === 'nome') {
    const nome = String(fd.get('nome') || '').trim();
    if (!nome) return;
    S.perfil.nome = nome.slice(0, 40);
    salvar();
    render();
  } else if (tipo === 'assunto') {
    const nome = String(fd.get('nome') || '').trim();
    if (!nome) return;
    const c = S.categorias.find((x) => x.id === f.dataset.cat);
    if (!c) return;
    c.assuntos.push({ id: uid(), nome: nome.slice(0, 60) });
    salvar();
    fecharModal();
    render();
  } else if (tipo === 'meta') {
    const v = (suf) =>
      clamp(
        (parseInt(fd.get('h' + suf), 10) || 0) * 60 + (parseInt(fd.get('m' + suf), 10) || 0),
        0,
        1440
      );
    if (f.dataset.modo === 'dias') {
      S.metas.porDia = [0, 1, 2, 3, 4, 5, 6].map((i) => v(String(i)));
    } else {
      S.metas.porDia = null;
      S.metas.diariaMin = v('');
    }
    S.avisos.lembrete = '';
    salvar();
    fecharModal();
    render();
  } else if (tipo === 'sessao') {
    const s = S.sessoes.find((x) => x.id === f.dataset.id);
    if (!s) return;
    s.nota = String(fd.get('nota') || '').trim();
    s.atualizadoEm = Date.now();
    salvar();
    fecharModal();
    render();
    toast('Anotação salva');
  } else if (tipo === 'nova-senha') {
    const senha = String(fd.get('senha') || '');
    if (senha.length < 6) {
      toast('A senha precisa ter pelo menos 6 caracteres');
      return;
    }
    const { error } = await Sync.cli.auth.updateUser({ password: senha });
    fecharModal();
    toast(error ? 'Não foi possível trocar a senha' : 'Senha trocada');
  } else if (tipo === 'login') {
    await Sync.entrar(
      ui.loginAba === 'criar',
      String(fd.get('email') || '').trim(),
      String(fd.get('senha') || ''),
      String(fd.get('nome') || '').trim()
    );
  }
});

window.addEventListener('hashchange', () => {
  fecharModal();
  render();
  window.scrollTo(0, 0);
});
