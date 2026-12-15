'use strict';
// =====================================================================
// app/amigos.js: Amigos: adicionar pelo @, quem está estudando agora, reações, ranking da semana
// e meta em dupla (usa as funções do Supabase em supabase-amigos.sql).
// =====================================================================

const EMOJIS = ['👏', '🔥', '💪', '❤️'];
const AMG = {
  eu: null,
  lista: [],
  perfis: {},
  resumos: {},
  reacoes: [],
  enviadasHoje: {},
  carregado: false,
  carregando: false,
  erro: '',
  ultimo: 0,
  pubT: null
};

// esvazia os dados dos amigos (ao sair da conta)
function resetAmigos() {
  Object.assign(AMG, {
    eu: null,
    lista: [],
    perfis: {},
    resumos: {},
    reacoes: [],
    enviadasHoje: {},
    carregado: false,
    carregando: false,
    erro: '',
    ultimo: 0
  });
}
// meu id de usuário
const meuId = () => (Sync.user ? Sync.user.id : '');
// na amizade, o id da outra pessoa
const outroDe = (row) => (row.de === meuId() ? row.para : row.de);
// dá para usar amigos? (precisa de conta e Supabase)
const amigosOk = () => SYNC_ATIVO && !!Sync.user && !!Sync.cli;

// mensagem de erro mais clara
function erroAmigos(e) {
  const m = String((e && e.message) || e || '');
  if (/does not exist|schema cache|relation|function/i.test(m))
    return 'A parte de amigos ainda não foi ligada no Supabase. Rode o arquivo supabase-amigos.sql (veja o GUIA).';
  if (/permission denied/i.test(m))
    return 'Faltam permissões no Supabase. Rode de novo o arquivo supabase-amigos.sql.';
  if (/fetch|network/i.test(m)) return 'Sem internet agora.';
  return 'Não deu certo: ' + m.slice(0, 120);
}

// o que os amigos veem sobre mim
function meuResumo() {
  const now = Date.now();
  const hoje = diaKey(now);
  const seg = segunda(new Date(now));
  const semSessoes = somaSeg(sessoesEntre(seg.getTime(), addDias(seg, 7).getTime()));
  const nv = nivelDe(resumoXP().xp);
  const a = S.atual;
  let agora = null;
  if (a && a.rodando && !a.aguardando) {
    const cat = S.categorias.find((c) => c.id === a.categoriaId);
    agora = {
      pub: now,
      base: Math.round(estudadoAgora(now)),
      fase: a.fase,
      cat: cat ? cat.nome : '',
      cor: cat ? cat.cor : ''
    };
  }
  return {
    v: 1,
    nome: S.perfil.nome || '',
    nivel: nv.nivel,
    titulo: nv.titulo,
    seq: sequenciaAtual(),
    dia: hoje,
    hojeSeg: totalDiaSeg(hoje, false),
    semana: diaKey(seg),
    semanaSeg: semSessoes,
    agora
  };
}
// segundos "ao vivo" de um resumo (só conta tempo de foco, e no máximo 6h depois do último envio)
function vivoDe(r) {
  const a = r && r.agora;
  if (!a || (a.fase !== 'foco' && a.fase !== 'livre')) return 0;
  const idade = (Date.now() - a.pub) / 1000;
  if (idade < 0 || idade > 6 * 3600) return 0;
  return (a.base || 0) + (a.fase === 'foco' ? Math.min(idade, faseDur('foco')) : idade);
}
// o amigo está estudando agora?
const estudandoAgora = (r) => !!(r && r.agora && Date.now() - r.agora.pub < 6 * 3600e3);
// tempo de hoje do amigo
const hojeDe = (r) => (r && r.dia === diaKey() ? (r.hojeSeg || 0) + vivoDe(r) : 0);
// tempo da semana do amigo
const semanaDe = (r) =>
  r && r.semana === semanaKey(Date.now()) ? (r.semanaSeg || 0) + vivoDe(r) : 0;
// meu tempo da semana
const minhaSemana = () => {
  const seg = segunda(new Date());
  return somaSeg(sessoesEntre(seg.getTime(), addDias(seg, 7).getTime())) + vivoSeg();
};

const Amigos = {
  async carregar(silencioso) {
    if (!amigosOk() || AMG.carregando) return;
    AMG.carregando = true;
    try {
      const eu = meuId();
      if (AMG.eu) this.publicar(true);
      const rp = await Sync.cli.from('perfis').select('id,usuario,nome').eq('id', eu).maybeSingle();
      if (rp.error) throw rp.error;
      AMG.eu = rp.data || null;
      const ra = await Sync.cli.from('amizades').select('*');
      if (ra.error) throw ra.error;
      AMG.lista = ra.data || [];
      // 1.13: para a conquista "Turma"
      registrarMaximo('amigos', amigosAceitos().length);
      const ids = AMG.lista.map(outroDe);
      AMG.perfis = {};
      AMG.resumos = {};
      if (ids.length) {
        const [pp, rr] = await Promise.all([
          Sync.cli.from('perfis').select('id,usuario,nome').in('id', ids),
          Sync.cli.from('resumos').select('id,dados').in('id', ids)
        ]);
        if (pp.error) throw pp.error;
        (pp.data || []).forEach((p) => {
          AMG.perfis[p.id] = p;
        });
        (rr.data || []).forEach((r) => {
          AMG.resumos[r.id] = r.dados || {};
        });
      }
      const desde = diaKey(addDias(new Date(), -6));
      const rc = await Sync.cli
        .from('reacoes')
        .select('id,de,para,dia,emoji,criado_em')
        .gte('dia', desde)
        .order('id', { ascending: false })
        .limit(200);
      if (rc.error) throw rc.error;
      AMG.reacoes = (rc.data || []).filter((x) => x.para === eu);
      AMG.enviadasHoje = {};
      (rc.data || [])
        .filter((x) => x.de === eu)
        .forEach((x) => {
          AMG.enviadasHoje[x.para + '|' + x.dia + '|' + x.emoji] = true;
        });
      AMG.erro = '';
      AMG.ultimo = Date.now();
      this.avisarReacoes();
    } catch (e) {
      AMG.erro = erroAmigos(e);
    }
    AMG.carregado = true;
    AMG.carregando = false;
    const r = rota();
    if (r === 'amigos' || (r === 'inicio' && !silencioso)) renderSuave();
    else if (r === 'inicio') {
      const el = $('#card-amigos');
      if (el) el.outerHTML = cardAmigosInicio();
    }
  },
  avisarReacoes() {
    const k = BASE_CHAVE + ':reacao-vista:' + meuId();
    let vista = 0;
    try {
      vista = parseInt(localStorage.getItem(k), 10) || 0;
    } catch (e) {
      /* */
    }
    const novas = AMG.reacoes.filter((x) => x.id > vista);
    if (!novas.length) return;
    try {
      localStorage.setItem(k, String(novas[0].id));
    } catch (e) {
      /* */
    }
    if (!vista && novas.length > 3) return; // primeira vez neste aparelho: não enche de avisos
    const x = novas[0];
    const p = AMG.perfis[x.de];
    toast(
      (p ? p.nome || '@' + p.usuario : 'Um amigo') +
        ' mandou ' +
        x.emoji +
        (novas.length > 1 ? ' (+' + (novas.length - 1) + ')' : '')
    );
  },
  publicar(ja) {
    if (!amigosOk()) return;
    clearTimeout(AMG.pubT);
    AMG.pubT = setTimeout(
      async () => {
        try {
          await Sync.cli
            .from('resumos')
            .upsert({ id: meuId(), dados: meuResumo(), atualizado_em: new Date().toISOString() });
        } catch (e) {
          /* tenta de novo no próximo envio */
        }
      },
      ja ? 0 : 800
    );
  },
  async escolherUsuario(u) {
    u = String(u || '')
      .trim()
      .toLowerCase()
      .replace(/^@/, '');
    if (!/^[a-z0-9_.]{3,20}$/.test(u)) {
      toast('Use de 3 a 20 letras minúsculas, números, _ ou .');
      return false;
    }
    const { error } = await Sync.cli
      .from('perfis')
      .upsert({ id: meuId(), usuario: u, nome: (S.perfil.nome || '').slice(0, 40) });
    if (error) {
      toast(
        /duplicate|unique/i.test(error.message)
          ? '@' + u + ' já é de outra pessoa'
          : erroAmigos(error)
      );
      return false;
    }
    this.publicar(true);
    toast('Agora você é @' + u);
    await this.carregar();
    return true;
  },
  async adicionar(u) {
    u = String(u || '')
      .trim()
      .toLowerCase()
      .replace(/^@/, '');
    if (!u) return;
    if (AMG.eu && u === AMG.eu.usuario) {
      toast('Esse é o seu próprio @');
      return;
    }
    const { data, error } = await Sync.cli.rpc('buscar_perfil', { u });
    if (error) {
      toast(erroAmigos(error));
      return;
    }
    const p = (data || [])[0];
    if (!p) {
      toast('Não achei @' + u + '. Confira com a pessoa.');
      return;
    }
    const ja = AMG.lista.find((x) => outroDe(x) === p.id);
    if (ja) {
      if (ja.status === 'aceita') toast('Vocês já são amigos');
      else if (ja.para === meuId()) await this.aceitar(ja.de);
      else toast('Pedido já enviado. Falta @' + u + ' aceitar.');
      return;
    }
    const r = await Sync.cli.from('amizades').insert({ de: meuId(), para: p.id });
    if (r.error) {
      toast(erroAmigos(r.error));
      return;
    }
    toast('Pedido enviado para @' + p.usuario);
    await this.carregar();
  },
  async aceitar(de) {
    const r = await Sync.cli
      .from('amizades')
      .update({ status: 'aceita' })
      .eq('de', de)
      .eq('para', meuId());
    if (r.error) {
      toast(erroAmigos(r.error));
      return;
    }
    this.publicar(true);
    toast('Amizade aceita');
    await this.carregar();
  },
  async remover(outro) {
    const row = AMG.lista.find((x) => outroDe(x) === outro);
    if (!row) return;
    const r = await Sync.cli.from('amizades').delete().eq('de', row.de).eq('para', row.para);
    if (r.error) {
      toast(erroAmigos(r.error));
      return;
    }
    await this.carregar();
  },
  async metaDupla(outro, min) {
    const row = AMG.lista.find((x) => outroDe(x) === outro);
    if (!row) return;
    const r = await Sync.cli
      .from('amizades')
      .update({ meta_dupla_min: min || null })
      .eq('de', row.de)
      .eq('para', row.para);
    if (r.error) {
      toast(erroAmigos(r.error));
      return;
    }
    toast(min ? 'Meta em dupla salva' : 'Meta em dupla desligada');
    await this.carregar();
  },
  async reagir(outro, emoji) {
    const r0 = AMG.resumos[outro] || {};
    const dia = r0.dia === diaKey() ? r0.dia : diaKey();
    const k = outro + '|' + dia + '|' + emoji;
    if (AMG.enviadasHoje[k]) {
      toast('Você já mandou ' + emoji + ' hoje');
      return;
    }
    AMG.enviadasHoje[k] = true;
    AMG.ultimaReacao = k;
    AMG.ultimaReacaoEm = Date.now();
    render();
    const r = await Sync.cli.from('reacoes').insert({ de: meuId(), para: outro, dia, emoji });
    if (!r.error) contar('reacoes'); // 1.13: conquista "Torcida"
    if (r.error && !/duplicate|unique/i.test(r.error.message)) {
      delete AMG.enviadasHoje[k];
      render();
      toast(erroAmigos(r.error));
      return;
    }
    const p = AMG.perfis[outro];
    toast(emoji + ' enviado para ' + (p ? p.nome || '@' + p.usuario : 'seu amigo'));
  }
};

// nome para mostrar do amigo
const nomeAmigo = (id) => {
  const p = AMG.perfis[id];
  const r = AMG.resumos[id];
  return (r && r.nome) || (p && p.nome) || (p ? '@' + p.usuario : 'Amigo');
};
// primeira letra do nome (para o avatar)
const inicial = (n) =>
  esc(
    (
      String(n || '?')
        .replace(/^@/, '')
        .charAt(0) || '?'
    ).toUpperCase()
  );
// bolinha com a inicial
function avatar(nome, cor, tam) {
  return (
    '<span class="avatar" style="width:' +
    (tam || 40) +
    'px;height:' +
    (tam || 40) +
    'px;background:' +
    (cor || '#ECE9FF') +
    '">' +
    inicial(nome) +
    '</span>'
  );
}
// ids dos amigos aceitos
const amigosAceitos = () => AMG.lista.filter((x) => x.status === 'aceita').map(outroDe);

// linha "estudando agora" do amigo
function linhaAgora(r, id) {
  if (!estudandoAgora(r)) return '';
  const a = r.agora;
  const pausa = a.fase !== 'foco' && a.fase !== 'livre';
  return (
    '<div class="agora-amigo"><span class="dot vivo"></span><span style="flex:1">' +
    (pausa ? 'No intervalo' : 'Estudando agora') +
    (a.cat ? ' · ' + esc(a.cat) : '') +
    '</span>' +
    (pausa
      ? ''
      : '<span class="display" data-amigo-vivo="' +
        esc(id) +
        '">' +
        fmtRelogio(vivoDe(r)) +
        '</span>') +
    '</div>'
  );
}

// a tela Amigos
function telaAmigos() {
  let h =
    '<div class="row between"><div class="row"><a class="icon-btn" href="#inicio" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1>Amigos</h1></div>' +
    (amigosOk() && AMG.eu
      ? '<button class="icon-btn" data-a="amigos-atualizar" aria-label="Atualizar">' +
        svg(I.refresh) +
        '</button>'
      : '') +
    '</div>';
  if (!SYNC_ATIVO)
    return (
      h + '<div class="card vazio">Os amigos ainda não estão disponíveis nesta versão do app.</div>'
    );
  if (semConta())
    return (
      h +
      '<div class="card col vazio">Para ter amigos, crie uma conta.' +
      '<button class="btn peq" style="align-self:center" data-a="criar-conta">Criar conta</button></div>'
    );
  if (!Sync.user)
    return (
      h +
      '<div class="card vazio">Sem conexão agora. Os amigos aparecem quando a internet voltar.</div>'
    );
  if (!AMG.carregado) {
    Amigos.carregar();
    return (
      h +
      '<div class="vazio carregando">' +
      '<span class="giro grande" aria-hidden="true">' +
      '</span>Carregando seus amigos…</div>'
    );
  }
  if (AMG.erro) h += '<div class="aviso" role="alert">' + esc(AMG.erro) + '</div>';
  if (!AMG.eu) {
    if (AMG.erro) return h;
    return (
      h +
      '<form class="card col" data-form="amigo-usuario">' +
      '<div class="bold">Escolha seu @</div>' +
      '<div class="small muted">É como seus amigos vão te achar. Eles veem só o resumo: tempo de hoje e da semana, nível, sequência e se você está estudando agora.</div>' +
      '<label class="campo">Seu @<input name="u" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="ex.: giovanna.estuda" pattern="@?[a-zA-Z0-9_.]{3,20}" required>' +
      '</label><button class="btn bloco" type="submit">Salvar</button></form>'
    );
  }
  const eu = meuId();
  const aceitos = amigosAceitos();
  const recebidos = AMG.lista.filter((x) => x.status === 'pendente' && x.para === eu);
  const enviados = AMG.lista.filter((x) => x.status === 'pendente' && x.de === eu);

  h +=
    '<form class="card col" data-form="amigo-add"><div class="row between">' +
    '<span class="bold">Adicionar amigo</span>' +
    '<button type="button" class="link small" data-a="amigo-meu-usuario">Você é @' +
    esc(AMG.eu.usuario) +
    '</button></div>' +
    '<div class="row">' +
    '<input name="u" aria-label="@ do amigo" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="@ do amigo" class="campo-linha" style="flex:1;min-width:0" required>' +
    '<button class="btn peq" type="submit">Adicionar</button></div></form>';

  h += cardConvitesSala();

  if (recebidos.length) {
    h +=
      '<div class="card col"><div class="bold">Pedidos para você</div>' +
      recebidos
        .map(
          (x) =>
            '<div class="lista-item">' +
            avatar(nomeAmigo(x.de), '#FBE3ED', 36) +
            '<span style="flex:1"><b>' +
            esc(nomeAmigo(x.de)) +
            '</b><br><span class="small muted">@' +
            esc((AMG.perfis[x.de] || {}).usuario || '') +
            '</span></span>' +
            '<button class="btn peq" data-a="amigo-aceitar" data-id="' +
            esc(x.de) +
            '">Aceitar</button>' +
            '<button class="icon-btn" style="background:var(--bg)" data-a="amigo-recusar" data-id="' +
            esc(x.de) +
            '" aria-label="Recusar">' +
            svg(I.x, 18) +
            '</button></div>'
        )
        .join('') +
      '</div>';
  }

  const hoje = diaKey();
  const recHoje = AMG.reacoes.filter((x) => x.dia === hoje);
  if (recHoje.length) {
    const por = {};
    recHoje.forEach((x) => {
      (por[x.de] = por[x.de] || []).push(x.emoji);
    });
    h +=
      '<div class="card col" style="gap:6px"><div class="bold">Reações de hoje para você</div>' +
      Object.keys(por)
        .map(
          (id) =>
            '<div class="row small"><span style="flex:1">' +
            esc(nomeAmigo(id)) +
            '</span><span style="font-size:20px">' +
            por[id].join(' ') +
            '</span></div>'
        )
        .join('') +
      '</div>';
  }

  // metas em dupla
  AMG.lista
    .filter((x) => x.status === 'aceita' && x.meta_dupla_min)
    .forEach((x) => {
      const id = outroDe(x);
      const meta = x.meta_dupla_min * 60;
      const mio = minhaSemana(),
        dele = semanaDe(AMG.resumos[id]);
      const tot = mio + dele;
      h +=
        '<div class="card col dupla"><div class="row between"><span class="bold">Meta em dupla com ' +
        esc(nomeAmigo(id)) +
        '</span><button class="link small" data-a="amigo-dupla" data-id="' +
        esc(id) +
        '">Editar</button></div>' +
        '<div class="display" style="font-size:26px">' +
        fmtDur(tot) +
        ' <span class="small muted" style="font-family:inherit">de ' +
        fmtDur(meta) +
        ' na semana</span></div>' +
        '<div class="barra dupla-barra"><div style="width:' +
        (100 * Math.min(1, mio / meta)).toFixed(1) +
        '%;background:var(--roxo,#5B4BDB)"></div><div style="width:' +
        (100 * Math.min(1 - Math.min(1, mio / meta), dele / meta)).toFixed(1) +
        '%;background:#C2417A"></div></div>' +
        '<div class="row small" style="gap:14px"><span>' +
        '<span class="dot" style="background:#5B4BDB"></span> Você ' +
        fmtDur(mio) +
        '</span><span><span class="dot" style="background:#C2417A"></span> ' +
        esc(nomeAmigo(id)) +
        ' ' +
        fmtDur(dele) +
        '</span>' +
        (tot >= meta
          ? '<span class="pill verde" style="margin-left:auto">Batida!</span>'
          : '<span class="muted" style="margin-left:auto">faltam ' +
            fmtDur(meta - tot) +
            '</span>') +
        '</div></div>';
    });

  if (!aceitos.length) {
    h +=
      '<div class="card vazio-convite">' +
      '<span class="vc-ic" aria-hidden="true">' +
      svg(I.amigos, 28) +
      '</span>' +
      '<span class="bold">Chame alguém para estudar junto</span>' +
      '<span class="small muted">Mande um pedido pelo @ da pessoa. Quando ela aceitar, aparece aqui o resumo do dia dela e o ranking da semana.</span>' +
      '<button class="btn peq" data-a="focar-amigo">+ Adicionar amigo</button>' +
      '</div>';
  } else {
    // ranking da semana
    const linhas = aceitos
      .map((id) => ({ id, nome: nomeAmigo(id), seg: semanaDe(AMG.resumos[id]) }))
      .concat([{ id: eu, nome: 'Você', seg: minhaSemana(), eu: true }])
      .sort((a, b) => b.seg - a.seg);
    const max = Math.max(1, linhas[0].seg);
    h +=
      '<div class="card col" style="gap:10px"><div class="row between">' +
      '<span class="bold">Ranking da semana</span>' +
      '<span class="tiny muted">segunda a domingo</span></div>' +
      linhas
        .map(
          (l, i) =>
            '<div class="rank' +
            (l.eu ? ' eu' : '') +
            '"><span class="pos">' +
            (i === 0 && l.seg > 0
              ? '<span class="rank-1">' + svg(I.trofeu, 18) + '</span>'
              : i + 1) +
            '</span><span class="rank-nome">' +
            esc(l.nome) +
            '</span><span class="rank-barra"><span style="width:' +
            ((100 * l.seg) / max).toFixed(1) +
            '%"></span></span><span class="small bold" data-rank-id="' +
            esc(l.id) +
            '">' +
            fmtDur(l.seg) +
            '</span></div>'
        )
        .join('') +
      '</div>';

    // cartões dos amigos (quem está estudando primeiro)
    const ordem = aceitos
      .slice()
      .sort(
        (a, b) =>
          (estudandoAgora(AMG.resumos[b]) ? 1 : 0) - (estudandoAgora(AMG.resumos[a]) ? 1 : 0) ||
          hojeDe(AMG.resumos[b]) - hojeDe(AMG.resumos[a])
      );
    h += '<h2>Seus amigos</h2>';
    ordem.forEach((id) => {
      const r = AMG.resumos[id] || {};
      const row = AMG.lista.find((x) => outroDe(x) === id);
      const p = AMG.perfis[id] || {};
      const diaR = r.dia === hoje ? r.dia : hoje;
      h +=
        '<div class="card col amigo"><div class="row">' +
        avatar(nomeAmigo(id), estudandoAgora(r) ? '#DDF3EC' : '#ECE9FF') +
        '<span style="flex:1"><b>' +
        esc(nomeAmigo(id)) +
        '</b><br><span class="small muted">@' +
        esc(p.usuario || '') +
        (r.nivel
          ? ' · <span class="amigo-nivel">' +
            desenhoNivel(r.nivel, 16) +
            'Nv ' +
            r.nivel +
            ' ' +
            esc(tituloDoNivel(r.nivel)) +
            '</span>'
          : '') +
        '</span></span>' +
        (r.seq ? '<span class="pill amarelo">' + svg(I.flame, 14) + r.seq + '</span>' : '') +
        '</div>' +
        linhaAgora(r, id) +
        (r.v
          ? '<div class="grid2 small"><div><span class="muted">Hoje</span><br><b data-amigo-hoje="' +
            esc(id) +
            '">' +
            fmtDur(hojeDe(r)) +
            '</b></div><div><span class="muted">Semana</span><br><b>' +
            fmtDur(semanaDe(r)) +
            '</b></div></div>'
          : '<div class="small muted">Ainda não abriu o app desde que vocês viraram amigos.</div>') +
        // sala em dupla (1.10): chamar para estudar junto, ou voltar para a sala com este amigo
        '<button class="btn peq claro" data-a="sala-convidar" data-id="' +
        esc(id) +
        '">' +
        svg(I.amigos, 16) +
        (SALA.atual && SALA.atual.outro === id ? 'Voltar para a sala' : 'Estudar junto') +
        '</button>' +
        '<div class="row reacoes">' +
        EMOJIS.map(
          (em) =>
            '<button class="reagir' +
            (em === '❤️' ? ' coracao' : '') +
            (AMG.enviadasHoje[id + '|' + diaR + '|' + em] ? ' on' : '') +
            (AMG.ultimaReacao === id + '|' + diaR + '|' + em &&
            Date.now() - AMG.ultimaReacaoEm < 800
              ? ' pop'
              : '') +
            '" data-a="amigo-reagir" data-id="' +
            esc(id) +
            '" data-v="' +
            em +
            '" aria-label="Mandar ' +
            em +
            '">' +
            (em === '❤️' ? CORACAO : em) +
            '</button>'
        ).join('') +
        '<button class="link small" style="margin-left:auto" data-a="amigo-menu" data-id="' +
        esc(id) +
        '">' +
        (row && row.meta_dupla_min ? 'Dupla ✓' : 'Mais') +
        '</button></div></div>';
    });
  }

  if (enviados.length) {
    h +=
      '<div class="card col"><div class="bold">Esperando aceitar</div>' +
      enviados
        .map(
          (x) =>
            '<div class="lista-item small"><span style="flex:1">@' +
            esc((AMG.perfis[x.para] || {}).usuario || '…') +
            '</span><button class="link" data-a="amigo-cancelar" data-id="' +
            esc(x.para) +
            '">Cancelar</button></div>'
        )
        .join('') +
      '</div>';
  }
  h +=
    '<div class="tiny muted" style="text-align:center">Seus amigos veem só o resumo: tempo de hoje e da semana, nível, sequência e a categoria que você está estudando agora.</div>';
  return h;
}

// cartão pequeno no Início
function cardAmigosInicio() {
  if (!amigosOk()) return '';
  if (!AMG.carregado) return '<span id="card-amigos"></span>';
  if (AMG.erro) return '<span id="card-amigos"></span>';
  if (!AMG.eu)
    return (
      '<a id="card-amigos" href="#amigos" class="card pad-s row">' +
      '<span class="pill rosa" style="padding:4px 8px">Novo</span>' +
      '<span style="flex:1" class="small">Estude junto com amigos: escolha seu @</span>' +
      svg(I.chevR, 18) +
      '</a>'
    );
  const ac = amigosAceitos();
  const pend = AMG.lista.filter((x) => x.status === 'pendente' && x.para === meuId()).length;
  const agora = ac.filter((id) => estudandoAgora(AMG.resumos[id]));
  const rec = AMG.reacoes.filter((x) => x.dia === diaKey()).length;
  let txt;
  if (pend) txt = pend + (pend === 1 ? ' pedido de amizade' : ' pedidos de amizade');
  else if (agora.length)
    txt =
      agora.map(nomeAmigo).slice(0, 2).join(' e ') +
      (agora.length > 2 ? ' e mais ' + (agora.length - 2) : '') +
      (agora.length === 1 ? ' está' : ' estão') +
      ' estudando agora';
  else if (ac.length) {
    const pos =
      ac.map((id) => semanaDe(AMG.resumos[id])).filter((s) => s > minhaSemana()).length + 1;
    txt = 'Você está em ' + pos + 'º no ranking da semana';
  } else txt = 'Adicione amigos pelo @';
  return (
    '<a id="card-amigos" href="#amigos" class="card pad-s row">' +
    (agora.length ? '<span class="dot vivo"></span>' : svg(I.amigos, 20)) +
    '<span style="flex:1" class="small">' +
    esc(txt) +
    (rec ? ' · ' + rec + ' reaç' + (rec === 1 ? 'ão' : 'ões') + ' hoje' : '') +
    '</span>' +
    svg(I.chevR, 18) +
    '</a>'
  );
}

// atualiza o tempo ao vivo dos amigos estudando
function atualizarAmigosVivo() {
  document.querySelectorAll('[data-amigo-vivo]').forEach((el) => {
    const r = AMG.resumos[el.dataset.amigoVivo];
    if (r) el.textContent = fmtRelogio(vivoDe(r));
  });
  document.querySelectorAll('[data-amigo-hoje]').forEach((el) => {
    const r = AMG.resumos[el.dataset.amigoHoje];
    if (r) el.textContent = fmtDur(hojeDe(r));
  });
}

// ações dos botões desta parte
Object.assign(acoes, {
  'amigos-atualizar': () => {
    Amigos.carregar();
    toast('Atualizando…');
  },
  'amigo-aceitar': (el) => Amigos.aceitar(el.dataset.id),
  'amigo-recusar': async (el) => {
    if (await confirmar('Recusar o pedido de ' + nomeAmigo(el.dataset.id) + '?', 'Recusar'))
      Amigos.remover(el.dataset.id);
  },
  'amigo-cancelar': (el) => Amigos.remover(el.dataset.id),
  'amigo-reagir': (el) => Amigos.reagir(el.dataset.id, el.dataset.v),
  'amigo-menu': (el) => {
    const id = el.dataset.id,
      row = AMG.lista.find((x) => outroDe(x) === id) || {};
    abrirModal(
      topoJanela(esc(nomeAmigo(id))) +
        '<button class="btn bloco claro" data-a="amigo-dupla" data-id="' +
        esc(id) +
        '">' +
        (row.meta_dupla_min
          ? 'Editar meta em dupla (' + fmtDur(row.meta_dupla_min * 60) + ')'
          : 'Criar meta em dupla') +
        '</button>' +
        '<button class="btn bloco contorno" data-a="amigo-remover" data-id="' +
        esc(id) +
        '">Desfazer amizade</button>'
    );
  },
  'amigo-dupla': (el) => {
    const id = el.dataset.id,
      row = AMG.lista.find((x) => outroDe(x) === id) || {};
    abrirModal(
      topoJanela('Meta em dupla') +
        '<div class="small muted">O tempo de vocês dois na semana é somado. ' +
        esc(nomeAmigo(id)) +
        ' vê e pode editar a mesma meta.</div>' +
        '<form class="col" data-form="amigo-dupla" data-id="' +
        esc(id) +
        '">' +
        '<label class="campo">Horas por semana, somando os dois<input name="h" type="number" inputmode="decimal" min="0.5" max="100" step="0.5" value="' +
        (row.meta_dupla_min ? row.meta_dupla_min / 60 : 10) +
        '" required></label><button class="btn bloco" type="submit">Salvar</button></form>' +
        (row.meta_dupla_min
          ? '<button class="btn bloco contorno" data-a="amigo-dupla-off" data-id="' +
            esc(id) +
            '">Desligar meta em dupla</button>'
          : '')
    );
  },
  'amigo-dupla-off': (el) => {
    fecharModal();
    Amigos.metaDupla(el.dataset.id, 0);
  },
  'amigo-remover': async (el) => {
    const id = el.dataset.id;
    if (
      await confirmar(
        'Desfazer a amizade com ' + nomeAmigo(id) + '? Vocês param de ver o resumo um do outro.',
        'Desfazer'
      )
    ) {
      Amigos.remover(id);
      toast('Amizade desfeita');
    }
  },
  'amigo-meu-usuario': () =>
    abrirModal(
      topoJanela('Seu @') +
        '<div class="small muted">Mande seu @ para quem quiser adicionar você.</div>' +
        '<form class="col" data-form="amigo-usuario">' +
        '<label class="campo">Seu @<input name="u" autocapitalize="none" autocorrect="off" spellcheck="false" value="' +
        esc(AMG.eu ? AMG.eu.usuario : '') +
        '" required></label><button class="btn bloco" type="submit">Salvar</button></form>'
    ),
  'focar-amigo': () => {
    const inp = $('[data-form="amigo-add"] input');
    if (inp) {
      inp.scrollIntoView({ block: 'center', behavior: 'smooth' });
      inp.focus({ preventScroll: true });
    }
  }
});
