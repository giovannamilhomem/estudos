'use strict';
// =====================================================================
// app/sincronizacao.js: Login e sincronização com o Supabase: a tela de entrar e criar conta,
// puxar e enviar o estado S, e juntar com o que veio de outro aparelho.
// =====================================================================

// a tela de entrar e criar conta
function telaLogin() {
  const criar = ui.loginAba === 'criar';
  // formulário baseado em Uiverse.io, por Praashoo7 (nas cores do app)
  const ICONE_ARROBA =
    '<path d="M13.106 7.222c0-2.967-2.249-5.032-5.482-5.032-3.35 0-5.646 2.318-5.646 5.702 0 3.493 2.235 5.708 5.762 5.708.862 0 1.689-.123 2.304-.335v-.862c-.43.199-1.354.328-2.29.328-2.926 0-4.813-1.88-4.813-4.798 0-2.844 1.921-4.881 4.594-4.881 2.735 0 4.608 1.688 4.608 4.156 0 1.682-.554 2.769-1.416 2.769-.492 0-.772-.28-.772-.76V5.206H8.923v.834h-.11c-.266-.595-.881-.964-1.6-.964-1.4 0-2.378 1.162-2.378 2.823 0 1.737.957 2.906 2.379 2.906.8 0 1.415-.39 1.709-1.087h.11c.081.67.703 1.148 1.503 1.148 1.572 0 2.57-1.415 2.57-3.643zm-7.177.704c0-1.197.54-1.907 1.456-1.907.93 0 1.524.738 1.524 1.907S8.308 9.84 7.371 9.84c-.895 0-1.442-.725-1.442-1.914z"/>';
  const ICONE_CADEADO =
    '<path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2zm3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/>';
  const ICONE_PESSOA =
    '<path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 6s-1 0-1-1 1-4 6-4 6 3 6 4-1 1-1 1H3z"/>';
  const campo = (icone, input) =>
    '<label class="login-campo"><svg class="login-ic" viewBox="0 0 16 16" aria-hidden="true">' +
    icone +
    '</svg>' +
    input +
    '</label>';
  return (
    '<div class="login"><form class="login-form" data-form="login">' +
    '<div class="login-topo"><div class="login-logo">' +
    svg(I.broto, 34) +
    '</div><h1 class="login-titulo">Estudos</h1>' +
    '<p class="login-sub">' +
    (criar
      ? 'Crie sua conta para salvar seu progresso.'
      : 'Cronômetro, metas e XP. Sozinha ou em dupla.') +
    '</p></div>' +
    (ui.loginErro ? '<div class="erro" role="alert">' + esc(ui.loginErro) + '</div>' : '') +
    (ui.loginInfo ? '<div class="aviso" role="status">' + esc(ui.loginInfo) + '</div>' : '') +
    (criar
      ? campo(
          ICONE_PESSOA,
          '<input name="nome" autocomplete="given-name" placeholder="Seu nome" aria-label="Seu nome" required>'
        )
      : '') +
    campo(
      ICONE_ARROBA,
      '<input name="email" type="email" autocomplete="email" placeholder="E-mail" aria-label="E-mail" required>'
    ) +
    campo(
      ICONE_CADEADO,
      '<input name="senha" type="password" autocomplete="' +
        (criar ? 'new-password' : 'current-password') +
        '" minlength="6" placeholder="Senha" aria-label="Senha" required>'
    ) +
    '<div class="login-btns">' +
    '<button class="login-btn1" type="submit" ' +
    (ui.carregando ? 'disabled' : '') +
    '>' +
    (ui.carregando
      ? '<span class="giro" aria-hidden="true"></span>' + (criar ? 'Criando…' : 'Entrando…')
      : criar
        ? 'Criar conta'
        : 'Entrar') +
    '</button>' +
    '<button class="login-btn2" type="button" data-a="login-aba" data-v="' +
    (criar ? 'entrar' : 'criar') +
    '">' +
    (criar ? 'Já tenho conta' : 'Criar conta') +
    '</button>' +
    '</div>' +
    (!criar
      ? '<button type="button" class="login-esqueci" data-a="esqueci">Esqueci a senha</button>'
      : '<div class="login-fim"></div>') +
    '</form>' +
    // 1.11: dá para usar sem conta (fica tudo só neste aparelho)
    '<button type="button" class="login-sem-conta" data-a="usar-sem-conta">Continuar sem conta</button>' +
    '</div>'
  );
}

// ---------- Sincronização (Supabase) ----------
const Sync = {
  cli: null,
  user: null,
  offline: false,
  status: 'parado',
  ultimo: 0,
  t: null,
  enviando: false,
  textoStatus() {
    if (this.status === 'erro')
      return (
        'Não conseguiu sincronizar agora' +
        (this.erro ? ' (' + this.erro + ')' : '') +
        '. Vai tentar de novo sozinho.'
      );
    if (this.status === 'enviando') return 'Sincronizando…';
    return this.ultimo ? 'Sincronizado às ' + fmtHora(this.ultimo) : 'Ainda não sincronizado';
  },
  async iniciar() {
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      this.cli = mod.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true }
      });
      const { data } = await this.cli.auth.getSession();
      this.user = data && data.session ? data.session.user : null;
      this.cli.auth.onAuthStateChange((ev, sess) => {
        const antes = this.user ? this.user.id : null;
        this.user = sess ? sess.user : null;
        if (ev === 'PASSWORD_RECOVERY') {
          setTimeout(() => this.novaSenha(), 300);
        }
        if ((this.user ? this.user.id : null) !== antes) this.trocouUsuario();
      });
    } catch (e) {
      // sem internet: usa o último usuário deste aparelho
      const ult = localStorage.getItem(BASE_CHAVE + ':ultimo-usuario');
      if (ult) {
        this.offline = true;
        this.user = null;
        chave = BASE_CHAVE + ':' + ult;
        S = carregar();
        if (window.EstudosCadernos) window.EstudosCadernos.iniciar(ult);
      }
    }
  },
  trocouUsuario() {
    resetAmigos();
    if (this.user) {
      chave = BASE_CHAVE + ':' + this.user.id;
      levarDadosParaConta(this.user.id);
      marcaLocal(CHAVE_SEM_CONTA, null);
      try {
        localStorage.setItem(BASE_CHAVE + ':ultimo-usuario', this.user.id);
      } catch (e) {
        /* */
      }
      S = carregar();
      const nome = (this.user.user_metadata || {}).nome;
      if (!S.perfil.nome && nome) S.perfil.nome = nome;
      if (window.EstudosCadernos) window.EstudosCadernos.iniciar(this.user.id);
      render();
      this.puxar();
      Push.checar();
    } else if (!this.offline) {
      S = estadoInicial();
      render();
    }
  },
  async entrar(criar, email, senha, nome) {
    if (!this.cli) {
      ui.loginErro = 'Sem conexão com o servidor. Verifique a internet.';
      render();
      return;
    }
    ui.carregando = true;
    ui.loginErro = '';
    ui.loginInfo = '';
    render();
    try {
      if (criar) {
        const { data, error } = await this.cli.auth.signUp({
          email,
          password: senha,
          options: { data: { nome }, emailRedirectTo: location.origin + location.pathname }
        });
        if (error) throw error;
        if (!data.session) {
          ui.loginAba = 'entrar';
          ui.loginInfo = 'Conta criada! Abra o e-mail de confirmação e depois entre aqui.';
        }
      } else {
        const { error } = await this.cli.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      }
    } catch (e) {
      const m = String((e && e.message) || '');
      ui.loginErro = /invalid login/i.test(m)
        ? 'E-mail ou senha incorretos.'
        : /confirm/i.test(m)
          ? 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).'
          : /registered|exists/i.test(m)
            ? 'Esse e-mail já tem conta. Use Entrar.'
            : /password/i.test(m)
              ? 'A senha precisa ter pelo menos 6 caracteres.'
              : 'Não deu certo: ' + m;
    }
    ui.carregando = false;
    render();
  },
  novaSenha() {
    abrirModal(
      '<h2>Escolha uma nova senha</h2>' +
        '<form class="col" data-form="nova-senha">' +
        '<label class="campo">Nova senha<input name="senha" type="password" minlength="6" autocomplete="new-password" required>' +
        '</label><button class="btn bloco" type="submit">Trocar senha</button>' +
        '</form>'
    );
  },
  async sair() {
    try {
      await Push.desativar(true);
    } catch (e) {
      /* */
    } // não manda lembretes desta conta para este aparelho
    try {
      await this.cli.auth.signOut();
    } catch (e) {
      /* */
    }
    try {
      localStorage.removeItem(BASE_CHAVE + ':ultimo-usuario');
    } catch (e) {
      /* */
    }
    this.user = null;
    this.offline = false;
    resetAmigos();
    render();
  },
  agendar() {
    if (!this.cli || !this.user) return;
    clearTimeout(this.t);
    this.t = setTimeout(() => this.enviar(), 1500);
  },
  async enviar() {
    if (!this.cli || !this.user) return;
    if (this.enviando) {
      this.agendar();
      return;
    }
    this.enviando = true;
    this.status = 'enviando';
    this.mostrar();
    try {
      const { error } = await this.cli
        .from('estados')
        .upsert({ user_id: this.user.id, dados: S, atualizado_em: new Date().toISOString() });
      if (error) throw error;
      this.status = 'ok';
      this.ultimo = Date.now();
      this.erro = '';
      Amigos.publicar();
    } catch (e) {
      this.status = 'erro';
      this.erro = String((e && e.message) || e).slice(0, 120);
    }
    this.enviando = false;
    this.mostrar();
  },
  async puxar(manual) {
    if (!this.cli || !this.user) {
      if (manual) toast('Sem conexão agora');
      return;
    }
    try {
      const { data, error } = await this.cli
        .from('estados')
        .select('dados')
        .eq('user_id', this.user.id)
        .maybeSingle();
      if (error) throw error;
      if (data && data.dados) {
        const antes = JSON.stringify(S);
        const velho = S;
        S = mesclar(S, data.dados);
        guardarSeSumiram(velho, S);
        gravarLocal();
        if (JSON.stringify(S) !== antes) {
          if (!document.activeElement.matches('input,textarea,select,[contenteditable]'))
            renderSuave();
        }
        if (JSON.stringify(S) !== JSON.stringify(normalizar(data.dados))) await this.enviar();
        else {
          this.status = 'ok';
          this.ultimo = Date.now();
        }
      } else {
        await this.enviar();
      }
      if (window.EstudosCadernos) window.EstudosCadernos.sincronizar();
      if (manual) toast('Sincronizado');
    } catch (e) {
      this.status = 'erro';
      this.erro = String((e && e.message) || e).slice(0, 120);
      if (manual) toast('Não conseguiu sincronizar: ' + this.erro);
    }
    this.mostrar();
  },
  mostrar() {
    const el = $('#sync-status');
    if (el)
      el.innerHTML =
        (this.status === 'enviando' ? '<span class="giro" aria-hidden="true"></span> ' : '') +
        esc(this.textoStatus());
  }
};

// ações dos botões desta parte
Object.assign(acoes, {
  'sincronizar': async () => {
    await Sync.puxar(true);
    render();
  },
  'sair': async () => {
    if (!(await confirmar('Sair desta conta neste aparelho?', 'Sair'))) return;
    await Sync.sair();
  },
  'login-aba': (el) => {
    ui.loginAba = el.dataset.v;
    ui.loginErro = '';
    ui.loginInfo = '';
    render();
  },
  'esqueci': async () => {
    const email = (($('[name=email]') || {}).value || '').trim();
    if (!email) {
      ui.loginErro = 'Escreva seu e-mail primeiro.';
      render();
      return;
    }
    try {
      await Sync.cli.auth.resetPasswordForEmail(email, {
        redirectTo: location.origin + location.pathname
      });
      ui.loginErro = '';
      ui.loginInfo = 'Se o e-mail tiver conta, chega um link para trocar a senha.';
    } catch (e) {
      ui.loginErro = 'Não deu para enviar agora. Tente de novo.';
    }
    render();
  }
});
