'use strict';
// =====================================================================
// app/lembretes.js: Lembretes: o da meta do dia (com o app aberto), os lembretes push (chegam
// com o app fechado; quem manda é o Supabase) e o campo de hora em 24 h.
// =====================================================================

// avisa se chegou a hora do lembrete e a meta do dia não foi batida
function checarLembrete() {
  const L = S.config.lembrete;
  const hoje = diaKey();
  if (!L.ativo || !metaMin(hoje)) return;
  if (S.avisos.lembrete === hoje) return;
  const agora = new Date();
  const [hh, mm] = (L.hora || '20:00').split(':').map(Number);
  if (agora.getHours() * 60 + agora.getMinutes() < hh * 60 + mm) return;
  const falta = metaSeg(hoje) - totalDiaSeg(hoje, true);
  S.avisos.lembrete = hoje;
  gravarLocal();
  if (falta <= 0) return;
  const msg = 'Faltam ' + fmtDur(falta) + ' para a sua meta de hoje';
  if (Push.estado !== 'ativo') notificar('Lembrete de estudo', msg); // com push ativo, o aviso vem do servidor
  toast(msg);
}

// Cartão "Lembretes" em Ajustes
const LEMBRETES = [
  ['lembrete', 'Estudar', 'se a meta do dia não estiver batida', '20:00'],
  ['lembretePrazo', 'Provas e prazos', 'no dia, na véspera, 3 e 7 dias antes', '09:00'],
  ['lembreteHabito', 'Hábitos', 'os que ainda faltam no dia', '21:00']
];
// hora sempre em 24 horas (1.9.0): duas listas (hora e minutos) em vez do input type=time,
// que mostra AM/PM conforme o idioma do navegador. Minutos de 15 em 15, como o servidor dos lembretes
function campoHora(valor, tipo, k, rotulo) {
  const p = String(valor || '20:00').split(':');
  const hh = pad(clamp(parseInt(p[0], 10) || 0, 0, 23)),
    mm = pad(clamp(parseInt(p[1], 10) || 0, 0, 59));
  const mins = ['00', '15', '30', '45'];
  if (mins.indexOf(mm) < 0) {
    mins.push(mm);
    mins.sort();
  }
  return (
    '<span class="hora24" data-hora24="' +
    tipo +
    '"' +
    (k ? ' data-k="' + k + '"' : '') +
    ' role="group" aria-label="' +
    esc(rotulo) +
    '">' +
    '<select data-input="hora24" aria-label="Hora">' +
    Array.from({ length: 24 }, (_, i) => pad(i))
      .map((x) => '<option' + (x === hh ? ' selected' : '') + '>' + x + '</option>')
      .join('') +
    '</select>' +
    '<b aria-hidden="true">:</b><select data-input="hora24" aria-label="Minutos">' +
    mins.map((x) => '<option' + (x === mm ? ' selected' : '') + '>' + x + '</option>').join('') +
    '</select></span>'
  );
}
// cartão "Lembretes" dos Ajustes
function cartaoLembretes() {
  const e = Push.estado;
  const permitir =
    '<button class="btn peq claro" style="align-self:flex-start" data-a="permitir-notif">Permitir notificações</button>';
  const topo =
    {
      carregando: '<div class="small muted">Verificando este aparelho…</div>',
      'sem-conta':
        '<div class="small muted">Para receber lembretes com o app fechado, entre na sua conta. Sem conta, os avisos só aparecem com o app aberto.</div>' +
        permitir,
      instalar:
        '<div class="small muted">No iPhone, os lembretes só chegam com o app instalado na tela inicial: toque em Compartilhar › Adicionar à Tela de Início, abra o app por lá e volte aqui.</div>',
      'sem-suporte':
        '<div class="small muted">Este navegador não recebe notificações com o app fechado. Os avisos aparecem quando o app está aberto.</div>' +
        permitir,
      negado:
        '<div class="small muted">As notificações estão bloqueadas para o Estudos. Libere nos ajustes do aparelho (no iPhone: Ajustes › Notificações › Estudos) e volte aqui.</div>',
      inativo:
        '<div class="small muted">Receba os lembretes mesmo com o app fechado. Ative em cada aparelho em que quiser receber.</div>' +
        '<button class="btn peq" style="align-self:flex-start" data-a="push-ativar">' +
        svg(I.bell, 16) +
        ' Ativar neste aparelho</button>',
      ativo:
        '<div class="small lemb-ok">' +
        svg(I.bell, 16) +
        ' Ativos neste aparelho</div><div class="row" style="flex-wrap:wrap">' +
        '<button class="btn peq claro" data-a="push-testar">Mandar um teste</button>' +
        '<button class="link" data-a="push-desativar">Desativar aqui</button>' +
        '</div>'
    }[e] || '';
  return (
    '<div class="card col"><div class="bold">Lembretes</div>' +
    topo +
    LEMBRETES.map(([k, nome, desc, padrao]) => {
      const c = S.config[k] || { ativo: false, hora: padrao };
      return (
        '<div class="lemb-linha"><span class="lemb-txt"><b>' +
        nome +
        '</b><span class="small muted">' +
        desc +
        '</span></span>' +
        '<span class="lemb-hora">' +
        campoHora(c.hora || padrao, 'lemb-hora', k, 'Horário do lembrete: ' + nome) +
        '</span>' +
        '<span class="sw">' +
        '<input type="checkbox" class="check" role="switch" data-input="lemb-ativo" data-k="' +
        k +
        '"' +
        (c.ativo ? ' checked' : '') +
        ' aria-label="Lembrete: ' +
        nome +
        '"><span class="sw-trilho" aria-hidden="true"></span></span></div>'
      );
    }).join('') +
    '</div>'
  );
}

// ---------- Lembretes push (chegam com o app fechado; quem manda é a função "lembretes" do Supabase, a cada 15 minutos — ver supabase-push.sql) ----------
const Push = {
  estado: 'carregando', // carregando | ativo | inativo | negado | sem-suporte | instalar | sem-conta
  suportado() {
    return (
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window &&
      !!CFG.vapidPublica
    );
  },
  chaveVapid() {
    const b = CFG.vapidPublica.replace(/-/g, '+').replace(/_/g, '/'),
      s = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
    return Uint8Array.from(s, (c) => c.charCodeAt(0));
  },
  fuso() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
    } catch (e) {
      return 'America/Sao_Paulo';
    }
  },
  async registro() {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) throw new Error('sem service worker');
    return reg;
  },
  async inscricao() {
    return (await this.registro()).pushManager.getSubscription();
  },
  async guardar(sub) {
    const j = sub.toJSON();
    const { error } = await Sync.cli
      .from('push_inscricoes')
      .upsert({
        endpoint: j.endpoint,
        user_id: Sync.user.id,
        p256dh: j.keys.p256dh,
        auth: j.keys.auth,
        fuso: this.fuso()
      });
    if (error) throw error;
  },
  mudar(e) {
    if (this.estado !== e) {
      this.estado = e;
      if (rota() === 'ajustes') render();
    }
  },
  // confere como está este aparelho (ao abrir o app e ao entrar na conta)
  async checar() {
    if (!SYNC_ATIVO || !Sync.user) return this.mudar('sem-conta');
    if (!this.suportado())
      return this.mudar(ehIOS() && !appInstalado() ? 'instalar' : 'sem-suporte');
    if (Notification.permission === 'denied') return this.mudar('negado');
    if (!(await navigator.serviceWorker.getRegistration().catch(() => null)))
      return this.mudar('sem-suporte');
    try {
      const sub = await this.inscricao();
      if (sub && Notification.permission === 'granted') {
        this.mudar('ativo');
        this.guardar(sub).catch(() => {
          /* tenta na próxima */
        });
      } else this.mudar('inativo');
    } catch (e) {
      this.mudar('inativo');
    }
  },
  // precisa ser chamado direto do toque no botão (o iPhone exige)
  async ativar() {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        this.mudar(perm === 'denied' ? 'negado' : 'inativo');
        toast('Notificações não permitidas');
        return;
      }
      const reg = await this.registro();
      let sub = await reg.pushManager.getSubscription();
      if (!sub)
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.chaveVapid()
        });
      await this.guardar(sub);
      this.mudar('ativo');
      toast('Lembretes ativados neste aparelho');
    } catch (e) {
      console.error(e);
      toast(
        /push_inscricoes|relation|schema/i.test(String((e && e.message) || e))
          ? 'Falta configurar os lembretes no Supabase (veja o GUIA)'
          : 'Não consegui ativar agora. Tente de novo.'
      );
    }
  },
  async desativar(calado) {
    if (!this.suportado()) return;
    const sub = await this.inscricao().catch(() => null);
    if (sub) {
      if (Sync.cli && Sync.user)
        await Sync.cli
          .from('push_inscricoes')
          .delete()
          .eq('endpoint', sub.endpoint)
          .then(
            () => {},
            () => {}
          );
      await sub.unsubscribe().catch(() => {});
    }
    this.mudar('inativo');
    if (!calado) toast('Lembretes desativados neste aparelho');
  },
  async testar() {
    try {
      const { data, error } = await Sync.cli.functions.invoke('lembretes', {
        body: { teste: true }
      });
      if (error) throw error;
      toast(
        data && data.enviados
          ? 'Teste enviado! Deve chegar em alguns segundos.'
          : 'Nenhum aparelho ativado ainda'
      );
    } catch (e) {
      console.error(e);
      toast('O teste falhou. Confira a função "lembretes" no Supabase.');
    }
  }
};

// ações dos botões desta parte
Object.assign(acoes, {
  'push-ativar': () => Push.ativar(),
  'push-desativar': () => Push.desativar(),
  'push-testar': () => Push.testar(),
  'permitir-notif': async () => {
    try {
      if (!('Notification' in window)) {
        toast(
          'Este navegador não permite notificações aqui. No iPhone, instale o app na tela inicial primeiro.'
        );
        return;
      }
      const r = await Notification.requestPermission();
      toast(r === 'granted' ? 'Notificações ligadas' : 'Notificações não permitidas');
    } catch (e) {
      toast('Não foi possível pedir permissão');
    }
  }
});
