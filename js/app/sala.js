'use strict';
// =====================================================================
// app/sala.js: Sala de estudo em dupla. Convidar um amigo ("Estudar junto"), receber o convite
// (aceitar ou recusar), entrar na sala e ver os dois cronômetros lado a lado, ao vivo. Usa a
// tabela salas e os canais privados "sala:<id>" do Realtime do Supabase (veja supabase-sala.sql).
// Cada um continua com a própria sessão: a sala só mostra; não muda nem apaga nada do estado S.
// =====================================================================

// tudo o que a sala precisa lembrar
const SALA = {
  ouvindo: '', // id do usuário cujos convites estamos ouvindo ('' = ninguém)
  canalConvites: null, // canal do Realtime que avisa convites novos e respostas
  convites: [], // convites pendentes para mim (linhas da tabela salas)
  enviado: null, // convite que eu mandei e ainda espera resposta
  atual: null, // a sala aberta: { id, outro }
  canal: null, // canal do Realtime da sala aberta
  outro: null, // o que o outro mostra (presence): nome, matéria, cronômetro...
  ultimoEnvio: '', // o último estado que eu mandei (para só mandar quando mudar)
  ultimoVigia: 0,
  pomo: null // o relógio do pomodoro junto mais novo que eu conheço (veja "pomodoro junto")
};
// um convite vale por 1 hora (o banco também confere)
const CONVITE_VALIDADE = 3600e3;
// onde guardo a sala aberta, para voltar a ela se o app fechar e abrir de novo
const chaveSala = () => BASE_CHAVE + ':sala:' + meuId();

// ---------- ligar e desligar (ao entrar e ao sair da conta) ----------

// chamado pelo tick: liga a sala para o usuário certo (ou desliga, se saiu da conta)
function vigiarSala() {
  const now = Date.now();
  if (now - SALA.ultimoVigia < 2000) return;
  SALA.ultimoVigia = now;
  const quem = amigosOk() ? meuId() : '';
  if (quem !== SALA.ouvindo) {
    desligarSala();
    if (quem) ligarSala(quem);
  }
  if (SALA.atual) enviarMeuEstado();
}

// começa a ouvir meus convites e volta para a sala que estava aberta
async function ligarSala(quem) {
  SALA.ouvindo = quem;
  await prepararRealtime();
  // avisa na hora: convite novo para mim, ou resposta a um convite que eu mandei
  const aoMudar = (ev) => aoMudarSala(ev.new || {}, ev.eventType);
  SALA.canalConvites = Sync.cli
    .channel('salas-' + quem)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'salas', filter: 'convidado=eq.' + quem },
      aoMudar
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'salas', filter: 'dono=eq.' + quem },
      aoMudar
    )
    .subscribe();
  await carregarConvites();
  // a sala que estava aberta antes de fechar o app
  let guardada = null;
  try {
    guardada = localStorage.getItem(chaveSala());
  } catch (e) {
    /* */
  }
  if (guardada && !SALA.atual) {
    const r = await Sync.cli.from('salas').select('*').eq('id', guardada).maybeSingle();
    if (r.data && r.data.status === 'aceita') entrarNaSala(r.data);
    else esquecerSala();
  }
}

// para de ouvir tudo (ao sair da conta)
function desligarSala() {
  if (SALA.canalConvites) Sync.cli.removeChannel(SALA.canalConvites);
  if (SALA.canal) Sync.cli.removeChannel(SALA.canal);
  Object.assign(SALA, {
    ouvindo: '',
    canalConvites: null,
    convites: [],
    enviado: null,
    atual: null,
    canal: null,
    outro: null,
    ultimoEnvio: '',
    pomo: null
  });
}

// o Realtime precisa saber quem eu sou para deixar entrar nos canais privados
async function prepararRealtime() {
  try {
    const { data } = await Sync.cli.auth.getSession();
    if (data && data.session) Sync.cli.realtime.setAuth(data.session.access_token);
  } catch (e) {
    /* tenta mesmo assim */
  }
}

// busca os convites pendentes para mim (da última hora)
async function carregarConvites() {
  const desde = new Date(Date.now() - CONVITE_VALIDADE).toISOString();
  const r = await Sync.cli
    .from('salas')
    .select('*')
    .eq('convidado', meuId())
    .eq('status', 'pendente')
    .gte('criado_em', desde);
  SALA.convites = (r.data || []).filter(conviteValido);
  if (SALA.convites.length) avisarConvite(SALA.convites[0]);
  // um convite que eu mandei e foi aceito com o meu app fechado (nos últimos 10 minutos)
  const recente = new Date(Date.now() - 10 * 60e3).toISOString();
  const ac = await Sync.cli
    .from('salas')
    .select('*')
    .eq('dono', meuId())
    .eq('status', 'aceita')
    .gte('atualizado_em', recente);
  const aceita = (ac.data || [])[0];
  if (aceita && !SALA.atual) entrarNaSala(aceita);
}

// o convite ainda vale? (pendente e com menos de 1 hora)
const conviteValido = (x) =>
  x.status === 'pendente' && Date.now() - new Date(x.criado_em).getTime() < CONVITE_VALIDADE;

// ---------- convites ----------

// alguma sala minha mudou (convite novo, aceito, recusado ou encerrado)
function aoMudarSala(linha, tipo) {
  if (!linha.id || tipo === 'DELETE') return;
  const eu = meuId();
  if (linha.convidado === eu) {
    // convites para mim
    SALA.convites = SALA.convites.filter((x) => x.id !== linha.id);
    if (conviteValido(linha)) {
      SALA.convites.unshift(linha);
      avisarConvite(linha);
    }
  }
  if (linha.dono === eu && (SALA.enviado ? SALA.enviado.id === linha.id : !SALA.atual)) {
    // resposta ao convite que eu mandei
    if (linha.status === 'aceita' && (!SALA.atual || SALA.atual.id !== linha.id))
      entrarNaSala(linha);
    else if (linha.status === 'recusada' && SALA.enviado) {
      SALA.enviado = null;
      toast(nomeAmigo(linha.convidado) + ' não pode agora');
      if (rota() === 'sala') render();
    }
  }
  // o outro saiu da sala
  if (SALA.atual && SALA.atual.id === linha.id && linha.status === 'encerrada') {
    toast(nomeAmigo(SALA.atual.outro) + ' saiu da sala');
    fecharSala();
    if (rota() === 'sala') ir('amigos');
  }
  if (rota() === 'amigos' || rota() === 'inicio') renderSuave();
}

// mostra o convite: uma janela (ou só um aviso, se já tiver uma janela aberta)
function avisarConvite(x) {
  if (SALA.atual) return;
  if ($('#modal-root').innerHTML) {
    toast(nomeAmigo(x.dono) + ' te chamou para estudar junto');
    return;
  }
  abrirModal(
    // o X fecha e redesenha a tela, para o cartão do convite aparecer no lugar da janela
    topoJanela('Estudar junto', { fechar: 'data-a="sala-fechar-convite"' }) +
      '<div class="row" style="gap:12px">' +
      avatar(nomeAmigo(x.dono), '#ECE9FF', 44) +
      '<span><b>' +
      esc(nomeAmigo(x.dono)) +
      '</b> te chamou para estudar junto.<br><span class="small muted">Vocês veem o cronômetro um do outro; cada um salva a própria sessão.</span></span></div>' +
      botoesConvite(x)
  );
}

// os botões Aceitar e Recusar de um convite
function botoesConvite(x) {
  return (
    '<div class="grid2">' +
    '<button class="btn contorno" data-a="sala-recusar" data-id="' +
    esc(x.id) +
    '">Recusar</button>' +
    '<button class="btn" data-a="sala-aceitar" data-id="' +
    esc(x.id) +
    '">Aceitar</button></div>'
  );
}

// cartão do convite (no Início e em Amigos), enquanto ele estiver valendo
function cardConvitesSala() {
  const x = SALA.convites.find(conviteValido);
  if (!x || SALA.atual) return '';
  return (
    '<div class="card col sala-convite">' +
    '<div class="row" style="gap:10px">' +
    avatar(nomeAmigo(x.dono), '#ECE9FF', 36) +
    '<span style="flex:1"><b>' +
    esc(nomeAmigo(x.dono)) +
    '</b> te chamou para estudar junto</span></div>' +
    botoesConvite(x) +
    '</div>'
  );
}

// manda um convite para um amigo
async function convidarParaSala(outro) {
  if (SALA.atual || SALA.enviado) {
    ir('sala');
    return;
  }
  const r = await Sync.cli.from('salas').insert({ convidado: outro }).select().single();
  if (r.error) {
    toast(erroSala(r.error));
    return;
  }
  SALA.enviado = r.data;
  ir('sala');
}

// mensagem de erro mais clara
function erroSala(e) {
  const m = String((e && e.message) || e || '');
  if (/does not exist|schema cache|relation/i.test(m))
    return 'A sala em dupla ainda não foi ligada no Supabase (rode o supabase-sala.sql).';
  if (/expirou/.test(m)) return 'Este convite expirou.';
  if (/row-level security|policy/i.test(m)) return 'Só dá para estudar junto com amigos.';
  return erroAmigos(e);
}

// ---------- a sala aberta ----------

// entra na sala: abre o canal privado e diz "estou aqui" com o meu estado
function entrarNaSala(linha) {
  if (SALA.canal) Sync.cli.removeChannel(SALA.canal);
  const eu = meuId();
  const outro = linha.dono === eu ? linha.convidado : linha.dono;
  SALA.atual = { id: linha.id, outro };
  SALA.enviado = null;
  SALA.outro = null;
  SALA.ultimoEnvio = '';
  SALA.pomo = null;
  SALA.convites = SALA.convites.filter((x) => x.id !== linha.id);
  try {
    localStorage.setItem(chaveSala(), linha.id);
  } catch (e) {
    /* */
  }
  const canal = Sync.cli.channel('sala:' + linha.id, {
    config: { private: true, presence: { key: eu } }
  });
  // presence: sempre que alguém entra, sai ou muda o estado, pega o do outro
  canal.on('presence', { event: 'sync' }, () => {
    const lista = canal.presenceState()[outro];
    SALA.outro = lista && lista.length ? lista[lista.length - 1] : null;
    // o outro mexeu no pomodoro junto: copia o relógio dele
    if (SALA.outro && SALA.outro.pomo && maisNovo(SALA.outro.pomo, SALA.pomo))
      aplicarPomo(SALA.outro.pomo);
    if (rota() === 'sala') renderSuave();
  });
  canal.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      SALA.ultimoEnvio = '';
      enviarMeuEstado();
    }
  });
  SALA.canal = canal;
  if (rota() === 'sala') render();
  else ir('sala');
}

// sai da sala (sem mexer na sessão de ninguém)
async function sairDaSala() {
  const s = SALA.atual;
  fecharSala();
  if (s) await Sync.cli.from('salas').update({ status: 'encerrada' }).eq('id', s.id);
}

// fecha o canal e esquece a sala
function fecharSala() {
  if (SALA.canal) Sync.cli.removeChannel(SALA.canal);
  SALA.canal = null;
  SALA.atual = null;
  SALA.outro = null;
  SALA.pomo = null;
  // o pomodoro continua sozinho, com as mesmas durações até o fim da sessão
  if (S.atual && S.atual.salaPomo) {
    S.atual.salaPomo = null;
    salvar();
  }
  esquecerSala();
}
// apaga a sala guardada no aparelho
function esquecerSala() {
  try {
    localStorage.removeItem(chaveSala());
  } catch (e) {
    /* */
  }
}

// o que eu mostro para o outro: nome, matéria e o cronômetro
// (vai o tempo estudado e a hora do envio; o aparelho do outro conta o resto sozinho)
function meuEstadoSala() {
  const a = S.atual;
  const info = a ? acharAssunto(a.assuntoId) : null;
  const est = {
    nome: S.perfil.nome || (AMG.eu ? '@' + AMG.eu.usuario : ''),
    assunto: info ? info.assunto.nome : '',
    cat: info ? info.cat.nome : '',
    cor: info ? info.cat.cor : '',
    sessao: !!a,
    rodando: !!(a && a.rodando && !a.aguardando),
    fase: a ? a.fase : '',
    base: 0,
    max: null,
    pub: 0,
    pomo: pomoJunto() ? SALA.pomo : null
  };
  if (a) {
    const now = Date.now();
    est.base = Math.round(estudadoAgora(now));
    est.pub = now;
    // no foco do pomodoro, o tempo para no fim da fase
    if (a.fase === 'foco') est.max = Math.round(est.base + faseDur('foco') - faseDecorrida(now));
  }
  return est;
}

// manda meu estado para a sala, mas só quando algo mudou (começar, pausar, trocar de matéria...)
function enviarMeuEstado() {
  if (!SALA.canal) return;
  const est = meuEstadoSala();
  // a "assinatura" ignora o relógio: só o que muda de verdade
  const assinatura = JSON.stringify([
    est.nome,
    est.assunto,
    est.sessao,
    est.rodando,
    est.fase,
    est.pomo && est.pomo.v
  ]);
  if (assinatura === SALA.ultimoEnvio) return;
  SALA.ultimoEnvio = assinatura;
  SALA.canal.track(est);
}

// segundos estudados de alguém da sala, contando até agora
function segundosSala(est) {
  if (!est || !est.sessao) return 0;
  let t = est.base || 0;
  if (est.rodando && (est.fase === 'foco' || est.fase === 'livre') && est.pub) {
    t += Math.max(0, (Date.now() - est.pub) / 1000);
    if (est.max != null) t = Math.min(t, est.max);
  }
  return t;
}

// a frase embaixo do cronômetro
function situacaoSala(est, online) {
  if (!online) return 'Fora do app agora';
  if (!est || !est.sessao) return 'Ainda não começou';
  if (!est.rodando) return 'Pausado';
  if (est.fase !== 'foco' && est.fase !== 'livre') return 'No intervalo';
  return 'Estudando';
}

// um lado da sala (eu ou o outro)
function ladoSala(quem, nome, est, online) {
  const estudando = online && est && est.rodando && (est.fase === 'foco' || est.fase === 'livre');
  return (
    '<div class="card col sala-lado' +
    (estudando ? ' vivo' : '') +
    '">' +
    avatar(nome, estudando ? '#DDF3EC' : '#ECE9FF', 40) +
    '<b class="sala-nome">' +
    esc(nome) +
    '</b><span class="small muted sala-materia">' +
    esc(est && est.assunto ? est.assunto : '—') +
    '</span><span class="display sala-tempo" data-sala-vivo="' +
    quem +
    '">' +
    fmtRelogio(segundosSala(est)) +
    '</span><span class="tiny sala-situacao">' +
    (estudando ? '<span class="dot vivo"></span>' : '') +
    situacaoSala(est, online) +
    '</span></div>'
  );
}

// a tela #sala
function telaSala() {
  let h =
    '<div class="row"><a class="icon-btn" href="#amigos" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1>Sala em dupla</h1></div>';
  // esperando o amigo aceitar
  if (SALA.enviado) {
    return (
      h +
      '<div class="card col" style="align-items:center;text-align:center;gap:10px">' +
      '<span class="giro grande" aria-hidden="true"></span>' +
      '<span>Esperando <b>' +
      esc(nomeAmigo(SALA.enviado.convidado)) +
      '</b> aceitar o convite…</span>' +
      '<span class="small muted">O convite vale por 1 hora.</span></div>' +
      '<button class="btn bloco contorno" data-a="sala-cancelar">Cancelar convite</button>'
    );
  }
  // nenhuma sala aberta
  if (!SALA.atual) {
    return (
      h +
      '<div class="card vazio">Nenhuma sala aberta. Em Amigos, toque em "Estudar junto" no cartão de um amigo.</div>' +
      '<a class="btn bloco" href="#amigos">Ir para Amigos</a>'
    );
  }
  // os dois lados
  const outro = SALA.atual.outro;
  h +=
    '<div class="sala-lados">' +
    ladoSala('eu', 'Você', meuEstadoSala(), true) +
    ladoSala('outro', nomeAmigo(outro), SALA.outro, !!SALA.outro) +
    '</div>';
  h += painelPomoSala();
  // meu cronômetro: começar ou voltar para a sessão (é a mesma sessão de sempre)
  h += S.atual
    ? '<a class="btn bloco claro" href="#timer">Abrir meu cronômetro</a>'
    : '<button class="btn bloco" data-a="comecar-estudar">Começar a estudar</button>';
  h +=
    '<button class="btn bloco contorno" data-a="sala-sair">Sair da sala</button>' +
    '<div class="tiny muted" style="text-align:center">Sair da sala não apaga nada: cada um continua com a própria sessão e salva no diário como sempre.</div>';
  return h;
}

// atualiza só os números da sala (chamado pelo tick)
function atualizarSalaVivo() {
  const eu = $('[data-sala-vivo="eu"]');
  if (eu) eu.textContent = fmtRelogio(segundosSala(meuEstadoSala()));
  const ou = $('[data-sala-vivo="outro"]');
  if (ou) ou.textContent = fmtRelogio(segundosSala(SALA.outro));
  const po = $('[data-sala-pomo]');
  if (po) po.textContent = textoPomoSala();
}

// ---------- pomodoro junto (passo 5) ----------
// O pomodoro da sala é um "relógio combinado": a fase (foco, pausa ou pausa longa), quando ela
// começou, se está rodando, quantos pomodoros já foram e as durações (as de quem começou).
// Quem mexe (começa, pausa, pula...) põe o relógio no próprio "estou aqui" (presence), com um
// número de versão (v) que sempre cresce; o outro copia o relógio mais novo para a própria sessão.
// Como os dois ficam com o mesmo relógio, as trocas de fase caem juntas sozinhas, sem mensagem.
// Se o outro sair ou a internet cair, cada um continua com o relógio que já tem.
// O tempo estudado continua de cada um: salaOffset guarda a diferença entre o total da pessoa
// e o foco somado do relógio combinado (relogio.foco).

// minha sessão está no pomodoro junto desta sala?
const pomoJunto = () =>
  !!(S.atual && SALA.atual && S.atual.modo === 'pomodoro' && S.atual.salaPomo === SALA.atual.id);

// segundos passados na fase do relógio combinado
const decorridaDe = (P, now) =>
  P.faseAcum + (P.rodando && P.faseInicio ? (now - P.faseInicio) / 1000 : 0);

// o relógio p é mais novo que o q? (versão maior; empate: o mais recente e depois o id,
// para os dois aparelhos escolherem o mesmo)
function maisNovo(p, q) {
  if (!q) return true;
  if (p.v !== q.v) return p.v > q.v;
  if (p.em !== q.em) return p.em > q.em;
  return p.por > q.por;
}

// monta o relógio combinado a partir da minha sessão
function relogioDaSessao() {
  const a = S.atual;
  return {
    v: ((SALA.pomo && SALA.pomo.v) || 0) + 1,
    por: meuId(),
    em: Date.now(),
    cfg: a.salaCfg,
    foco: a.estudadoSeg - (a.salaOffset || 0),
    fase: a.fase,
    faseInicio: a.faseInicio,
    faseAcum: a.faseAcum,
    rodando: a.rodando,
    aguardando: a.aguardando || null,
    pomodoros: a.pomodoros
  };
}

// eu mexi no pomodoro (comecei, pausei, pulei, comecei o intervalo...): passa o relógio para a sala
function compartilharPomo() {
  const a = S.atual;
  if (!SALA.atual || !a || a.modo !== 'pomodoro') return;
  a.salaFora = null;
  if (a.salaPomo !== SALA.atual.id) {
    // o outro já está num pomodoro junto? então eu entro no dele
    if (SALA.outro && SALA.outro.pomo) {
      aplicarPomo(SALA.outro.pomo, true);
      return;
    }
    // se não, começo um, com as minhas durações
    a.salaPomo = SALA.atual.id;
    a.salaCfg = Object.assign({}, S.config.pomodoro);
    a.salaOffset = a.estudadoSeg;
  }
  SALA.pomo = relogioDaSessao();
  salvar();
  enviarMeuEstado();
}

// copia o relógio combinado para a minha sessão (entrando no pomodoro junto, se preciso)
function aplicarPomo(P, pedi) {
  if (!SALA.atual) return;
  let a = S.atual;
  // quem saiu do pomodoro junto (trocou para o cronômetro livre) não é puxado de volta
  if (a && a.salaFora === SALA.atual.id && !pedi) return;
  const now = Date.now();
  const nome = nomeAmigo(SALA.atual.outro);
  if (!a) {
    // sem sessão: começa uma no último assunto estudado
    const u = ultimoAssunto();
    if (!u) {
      SALA.pomo = P;
      toast(nome + ' começou um pomodoro. Escolha uma matéria para entrar junto.');
      return;
    }
    iniciarSessao(u.assunto.id, 'pomodoro');
    a = S.atual;
    toast('Pomodoro junto com ' + nome + ' (' + u.assunto.nome + ')');
  } else if (a.modo !== 'pomodoro') {
    trocarModo('pomodoro');
    toast('Pomodoro junto com ' + nome);
  }
  if (a.salaPomo !== SALA.atual.id) {
    // entrando agora: guarda a diferença, para o meu tempo estudado continuar o mesmo
    avancarPomodoro(now);
    const parcial = P.fase === 'foco' ? Math.min(decorridaDe(P, now), 60 * P.cfg.foco) : 0;
    a.salaOffset = estudadoAgora(now) - P.foco - parcial;
    a.salaPomo = SALA.atual.id;
    a.salaFora = null;
  }
  Object.assign(a, {
    salaCfg: P.cfg,
    fase: P.fase,
    faseInicio: P.faseInicio,
    faseAcum: P.faseAcum,
    rodando: P.rodando,
    aguardando: P.aguardando,
    pomodoros: P.pomodoros,
    estudadoSeg: a.salaOffset + P.foco
  });
  SALA.pomo = P;
  // a fase começou do outro lado: para o alarme e fecha a janela de "acabou o foco"
  if (!a.aguardando) {
    Alarme.parar();
    if ($('#modal-root [data-fim-pomodoro]')) fecharModal();
  }
  if (a.rodando) pedirTelaLigada();
  salvar();
  enviarMeuEstado();
  if (rota() === 'timer' || rota() === 'sala') render();
}

// saí do pomodoro junto (troquei para o cronômetro livre): sigo sozinha
function sairDoPomoJunto() {
  const a = S.atual;
  if (!a || !SALA.atual || a.salaPomo !== SALA.atual.id) return;
  a.salaPomo = null;
  a.salaCfg = null;
  a.salaFora = SALA.atual.id;
  salvar();
  enviarMeuEstado();
}

// a frase do pomodoro junto, com o tempo que falta
function textoPomoSala() {
  const a = S.atual;
  if (!pomoJunto()) return '';
  if (a.aguardando)
    return a.fase === 'foco' ? 'Intervalo acabou' : 'Foco acabou · hora do intervalo';
  const resta = fmtRelogio(Math.max(0, faseDur(a.fase) - faseDecorrida(Date.now())));
  const nomeFase = a.fase === 'foco' ? 'Foco' : a.fase === 'longa' ? 'Pausa longa' : 'Pausa';
  return nomeFase + ' · faltam ' + resta + (a.rodando ? '' : ' · pausado');
}

// o quadro do pomodoro na sala
function painelPomoSala() {
  if (pomoJunto())
    return (
      '<div class="card row sala-pomo"><span class="sala-pomo-ic" aria-hidden="true">' +
      svg(I.tomate, 22) +
      '</span>' +
      '<span style="flex:1"><b>Pomodoro junto</b><br><span class="small" data-sala-pomo>' +
      textoPomoSala() +
      '</span></span></div>'
    );
  const doOutro = SALA.outro && SALA.outro.pomo;
  return (
    '<button class="btn bloco amarelo btn-ic" data-a="sala-pomo">' +
    svg(I.tomate, 18) +
    (doOutro ? 'Entrar no pomodoro de ' + esc(nomeAmigo(SALA.atual.outro)) : 'Pomodoro junto') +
    '</button>'
  );
}

// depois das ações do cronômetro, passa a mudança para a sala (se eu estiver numa)
const ACOES_DO_POMODORO = [
  'pausar',
  'pular',
  'pomo-intervalo',
  'pomo-foco',
  'pomo-mais',
  'modo',
  'play',
  'comecar-estudar',
  'play-tarefa'
];
ACOES_DO_POMODORO.forEach((nome) => {
  const original = acoes[nome];
  acoes[nome] = (el) => {
    original(el);
    if (!SALA.atual || !S.atual) return;
    if (S.atual.modo === 'pomodoro') {
      // na sala, o pomodoro é junto; só não puxa quem saiu dele (a não ser que escolha de novo)
      if (nome === 'modo' || S.atual.salaFora !== SALA.atual.id) compartilharPomo();
    } else sairDoPomoJunto();
  };
});

// ações dos botões desta parte
Object.assign(acoes, {
  'sala-convidar': (el) => convidarParaSala(el.dataset.id),
  // começa um pomodoro junto (ou entra no do outro)
  'sala-pomo': () => {
    const doOutro = SALA.outro && SALA.outro.pomo;
    if (doOutro) aplicarPomo(doOutro, true);
    else {
      if (!S.atual) {
        const u = ultimoAssunto();
        if (!u) {
          toast('Escolha uma matéria primeiro');
          ir('timer');
          return;
        }
        iniciarSessao(u.assunto.id, 'pomodoro');
      } else if (S.atual.modo !== 'pomodoro') trocarModo('pomodoro');
      compartilharPomo();
    }
    render();
  },
  'sala-fechar-convite': () => {
    fecharModal();
    renderSuave();
  },
  'sala-aceitar': async (el) => {
    const id = el.dataset.id;
    fecharModal();
    const r = await Sync.cli
      .from('salas')
      .update({ status: 'aceita' })
      .eq('id', id)
      .select()
      .single();
    SALA.convites = SALA.convites.filter((x) => x.id !== id);
    if (r.error) {
      toast(erroSala(r.error));
      renderSuave();
      return;
    }
    entrarNaSala(r.data);
  },
  'sala-recusar': async (el) => {
    const id = el.dataset.id;
    fecharModal();
    SALA.convites = SALA.convites.filter((x) => x.id !== id);
    renderSuave();
    await Sync.cli.from('salas').update({ status: 'recusada' }).eq('id', id);
  },
  'sala-cancelar': async () => {
    const x = SALA.enviado;
    SALA.enviado = null;
    ir('amigos');
    if (x) await Sync.cli.from('salas').update({ status: 'encerrada' }).eq('id', x.id);
  },
  'sala-sair': async () => {
    await sairDaSala();
    ir('amigos');
  }
});
