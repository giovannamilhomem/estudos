// Um Supabase de mentira, só para os testes (entra no lugar do supabase-js baixado da internet).
// Cada aba do navegador é uma pessoa: o id dela vem de sessionStorage['__usuario'].
// As abas conversam entre si por um BroadcastChannel, que faz o papel do servidor:
// as mudanças na tabela salas, os avisos do Realtime (postgres_changes) e o presence.
// Não confere as regras de segurança (RLS): isso foi testado no próprio SQL (passo 3).

const PESSOAS = {
  'aaaaaaaa-0000-4000-8000-00000000000a': { usuario: 'gigi', nome: 'Gi' },
  'bbbbbbbb-0000-4000-8000-00000000000b': { usuario: 'leo', nome: 'Leo' }
};
const [A, B] = Object.keys(PESSOAS);
const eu = sessionStorage.getItem('__usuario');

// o "banco": cada aba tem uma cópia; as mudanças em salas vão para as outras abas
const banco = {
  perfis: Object.keys(PESSOAS).map((id) => ({ id, ...PESSOAS[id] })),
  amizades: [{ de: A, para: B, status: 'aceita', meta_dupla_min: null, criado_em: '2026-12-01T10:00:00Z' }],
  resumos: [],
  reacoes: [],
  salas: []
};
const tabela = (t) => (banco[t] = banco[t] || []);
const bus = new BroadcastChannel('supabase-falso');
const canais = new Set();

const novoId = () =>
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));
const agoraISO = () => new Date().toISOString();

// guarda uma linha de salas (vinda desta aba ou de outra)
function guardarSala(linha) {
  const s = tabela('salas');
  const i = s.findIndex((x) => x.id === linha.id);
  if (i >= 0) s[i] = linha;
  else s.push(linha);
}

// avisa os canais desta aba que ouvem mudanças da tabela
function entregarMudanca(table, eventType, nova) {
  canais.forEach((ch) =>
    ch.ouvintes.forEach((o) => {
      if (o.tipo !== 'postgres_changes' || o.filtro.table !== table) return;
      const f = o.filtro.filter;
      if (f) {
        const [col, val] = f.split('=eq.');
        if (String(nova[col]) !== val) return;
      }
      setTimeout(() => o.cb({ eventType, new: nova, old: {} }), 0);
    })
  );
}
function mudou(table, eventType, nova) {
  entregarMudanca(table, eventType, nova);
  if (table === 'salas') bus.postMessage({ k: 'pg', table, eventType, nova });
}

// ---------- consultas: from('tabela').select().eq()... ----------
class Consulta {
  constructor(t) {
    this.t = t;
    this.op = 'select';
    this.filtros = [];
    this.devolver = false;
    this.um = null;
    this.lim = null;
  }
  select() {
    if (this.op === 'select') this.op = 'select';
    else this.devolver = true;
    return this;
  }
  insert(v) { this.op = 'insert'; this.valor = v; return this; }
  upsert(v) { this.op = 'upsert'; this.valor = v; return this; }
  update(v) { this.op = 'update'; this.valor = v; return this; }
  delete() { this.op = 'delete'; return this; }
  eq(c, v) { this.filtros.push((r) => r[c] === v); return this; }
  neq(c, v) { this.filtros.push((r) => r[c] !== v); return this; }
  in(c, l) { this.filtros.push((r) => l.includes(r[c])); return this; }
  gte(c, v) { this.filtros.push((r) => r[c] >= v); return this; }
  gt(c, v) { this.filtros.push((r) => r[c] > v); return this; }
  lte(c, v) { this.filtros.push((r) => r[c] <= v); return this; }
  lt(c, v) { this.filtros.push((r) => r[c] < v); return this; }
  is(c, v) { this.filtros.push((r) => (r[c] == null) === (v == null)); return this; }
  or() { return this; }
  match(o) { Object.keys(o).forEach((c) => this.eq(c, o[c])); return this; }
  order() { return this; }
  range() { return this; }
  limit(n) { this.lim = n; return this; }
  single() { this.um = 'single'; return this; }
  maybeSingle() { this.um = 'maybe'; return this; }
  then(ok, falha) { return Promise.resolve().then(() => this.rodar()).then(ok, falha); }
  rodar() {
    const linhas = tabela(this.t);
    const passa = (r) => this.filtros.every((f) => f(r));
    let res = [];
    if (this.op === 'select') res = linhas.filter(passa);
    else if (this.op === 'insert') {
      res = [].concat(this.valor).map((v) => {
        const linha = { ...v };
        if (this.t === 'salas')
          Object.assign(linha, {
            id: novoId(),
            dono: eu,
            status: 'pendente',
            criado_em: agoraISO(),
            atualizado_em: agoraISO()
          });
        linhas.push(linha);
        mudou(this.t, 'INSERT', linha);
        return linha;
      });
    } else if (this.op === 'upsert') {
      res = [].concat(this.valor).map((v) => {
        const i = linhas.findIndex((x) => v.id != null && x.id === v.id);
        if (i >= 0) Object.assign(linhas[i], v);
        else linhas.push({ ...v });
        return v;
      });
    } else if (this.op === 'update') {
      res = linhas.filter(passa).map((r) => {
        Object.assign(r, this.valor);
        if (this.t === 'salas') r.atualizado_em = agoraISO();
        mudou(this.t, 'UPDATE', { ...r });
        return r;
      });
    } else if (this.op === 'delete') {
      res = linhas.filter(passa);
      banco[this.t] = linhas.filter((r) => !passa(r));
    }
    if (this.lim != null) res = res.slice(0, this.lim);
    res = res.map((r) => ({ ...r }));
    if (this.um) {
      if (!res.length && this.um === 'single') return { data: null, error: { message: 'nenhuma linha' } };
      return { data: res[0] || null, error: null };
    }
    return { data: this.op === 'select' || this.devolver ? res : null, error: null };
  }
}

// ---------- Realtime: canais com postgres_changes, presence e broadcast ----------
class Canal {
  constructor(nome, opcoes) {
    this.nome = nome;
    this.chave = (opcoes && opcoes.config && opcoes.config.presence && opcoes.config.presence.key) || eu;
    this.ouvintes = [];
    this.estados = {}; // presence: chave -> [estado]
    this.meu = null;
    this.ligado = false;
  }
  on(tipo, filtro, cb) {
    this.ouvintes.push({ tipo, filtro, cb });
    return this;
  }
  subscribe(cb) {
    canais.add(this);
    this.ligado = true;
    bus.postMessage({ k: 'pres-ola', topico: this.nome });
    setTimeout(() => cb && cb('SUBSCRIBED'), 0);
    return this;
  }
  track(estado) {
    this.meu = estado;
    this.estados[this.chave] = [estado];
    bus.postMessage({ k: 'pres', topico: this.nome, chave: this.chave, estado });
    this.sync();
    return Promise.resolve('ok');
  }
  presenceState() {
    return JSON.parse(JSON.stringify(this.estados));
  }
  send() {
    return Promise.resolve('ok');
  }
  sync() {
    this.ouvintes
      .filter((o) => o.tipo === 'presence' && o.filtro.event === 'sync')
      .forEach((o) => setTimeout(() => o.cb(), 0));
  }
  sair() {
    canais.delete(this);
    this.ligado = false;
    if (this.meu) bus.postMessage({ k: 'pres-sai', topico: this.nome, chave: this.chave });
  }
}

// o que chega das outras abas
bus.onmessage = (e) => {
  const m = e.data;
  if (m.k === 'pg') {
    guardarSala(m.nova);
    entregarMudanca(m.table, m.eventType, m.nova);
  } else if (m.k === 'banco-ola') bus.postMessage({ k: 'banco', salas: tabela('salas') });
  else if (m.k === 'banco') m.salas.forEach(guardarSala);
  else {
    canais.forEach((ch) => {
      if (ch.nome !== m.topico) return;
      if (m.k === 'pres') {
        ch.estados[m.chave] = [m.estado];
        ch.sync();
      } else if (m.k === 'pres-sai') {
        delete ch.estados[m.chave];
        ch.sync();
      } else if (m.k === 'pres-ola' && ch.meu)
        bus.postMessage({ k: 'pres', topico: ch.nome, chave: ch.chave, estado: ch.meu });
    });
  }
};
// pede às outras abas as salas que já existem
bus.postMessage({ k: 'banco-ola' });
addEventListener('pagehide', () => canais.forEach((ch) => ch.sair()));

export function createClient() {
  const pessoa = PESSOAS[eu] || { nome: '' };
  const sessao = eu
    ? { access_token: 'falso-' + eu, user: { id: eu, email: pessoa.usuario + '@teste', user_metadata: { nome: pessoa.nome } } }
    : null;
  return {
    auth: {
      getSession: async () => ({ data: { session: sessao }, error: null }),
      getUser: async () => ({ data: { user: sessao && sessao.user }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null })
    },
    from: (t) => new Consulta(t),
    rpc: async () => ({ data: [], error: null }),
    channel: (nome, opcoes) => new Canal(nome, opcoes),
    removeChannel: (ch) => {
      ch.sair();
      return Promise.resolve('ok');
    },
    realtime: { setAuth() {} },
    storage: {
      from: () => ({
        upload: async () => ({ data: {}, error: null }),
        download: async () => ({ data: null, error: { message: 'sem arquivo' } }),
        remove: async () => ({ data: [], error: null }),
        createSignedUrl: async () => ({ data: null, error: { message: 'sem arquivo' } })
      })
    },
    functions: { invoke: async () => ({ data: null, error: null }) }
  };
}
