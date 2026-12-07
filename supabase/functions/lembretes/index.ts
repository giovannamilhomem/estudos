// Função "lembretes" do Supabase (Edge Function) — versão 1.8.2
//
// O relógio do banco (pg_cron, ver supabase-push.sql) chama esta função a cada 15 minutos.
// Ela olha o progresso de cada pessoa que ativou as notificações e, na hora escolhida
// em Ajustes, manda um push para os aparelhos dela:
//   - Estudar: quanto falta para a meta do dia
//   - Provas e prazos: o que é hoje, amanhã, daqui a 3 ou 7 dias
//   - Hábitos: os que ainda faltam hoje
//
// Também aceita um "teste" vindo do app (botão "Mandar um teste" em Ajustes).
//
// Secrets que precisam existir no Supabase (Edge Functions > Secrets):
//   VAPID_PUBLIC, VAPID_PRIVATE, CRON_SEGREDO
// (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o próprio Supabase já coloca.)

import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resposta = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// lê um secret tirando espaços e quebras de linha que vêm junto ao copiar e colar
const env = (nome: string) => (Deno.env.get(nome) || '').trim();
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
webpush.setVapidDetails('https://estudos.estudosmil.workers.dev', env('VAPID_PUBLIC'), env('VAPID_PRIVATE'));

type Inscricao = { endpoint: string; user_id: string; p256dh: string; auth: string; fuso: string };
type Aviso = { titulo: string; corpo: string; url: string; tag: string; chave: string };

// ---------- datas no fuso da pessoa ----------
function agoraNoFuso(fuso: string, quando = new Date()) {
  let tz = fuso;
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { tz = 'America/Sao_Paulo'; }
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(quando).map((x) => [x.type, x.value]));
  return { dia: p.year + '-' + p.month + '-' + p.day, min: Number(p.hour) * 60 + Number(p.minute), tz };
}
const diaDe = (ms: number, tz: string) => agoraNoFuso(tz, new Date(ms)).dia;
const utc = (k: string) => { const [a, m, d] = k.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const diasEntre = (de: string, ate: string) => Math.round((utc(ate) - utc(de)) / 86400000);
const somaDias = (k: string, n: number) => new Date(utc(k) + n * 86400000).toISOString().slice(0, 10);
const diaSemana = (k: string) => (new Date(utc(k)).getUTCDay() + 6) % 7; // 0 = segunda
const ehData = (k: unknown) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
function fmtDur(seg: number) {
  const m = Math.round(seg / 60), h = Math.floor(m / 60), r = m % 60;
  return h ? h + 'h' + (r ? ' ' + r + 'min' : '') : r + 'min';
}
// está dentro das 2 horas depois do horário escolhido?
function naHora(hora: unknown, minAgora: number) {
  const [hh, mm] = String(hora || '').split(':').map(Number);
  if (!Number.isFinite(hh)) return false;
  const alvo = hh * 60 + (mm || 0);
  return minAgora >= alvo && minAgora < alvo + 120;
}

const TIPOS: Record<string, [string, string]> = {
  prova: ['Prova', '📝'], trabalho: ['Trabalho', '📄'], projeto: ['Projeto', '🛠️'], casa: ['Tarefa de casa', '🏠'],
  apresentacao: ['Apresentação', '🎤'], entrega: ['Entrega', '📦'], outro: ['Prazo', '📌'],
};

// ---------- o que avisar para uma pessoa ----------
// deno-lint-ignore no-explicit-any
function avisosDe(S: any, fuso: string): Aviso[] {
  const { dia, min, tz } = agoraNoFuso(fuso);
  const cfg = S.config || {};
  const lista: Aviso[] = [];

  // 1) Estudar: falta quanto para a meta do dia?
  const L = cfg.lembrete || {};
  if (L.ativo && naHora(L.hora || '20:00', min) && !S.atual) {
    const m = S.metas || {};
    const metaMin = Array.isArray(m.porDia) && m.porDia.length === 7 ? (m.porDia[diaSemana(dia)] || 0) : (m.diariaMin || 0);
    if (metaMin > 0) {
      const feito = (S.sessoes || []).filter((s: { inicio: number }) => diaDe(s.inicio, tz) === dia)
        .reduce((t: number, s: { duracaoSeg?: number }) => t + (s.duracaoSeg || 0), 0);
      const falta = metaMin * 60 - feito;
      if (falta > 0) lista.push({ titulo: 'Hora de estudar 📚', corpo: 'Faltam ' + fmtDur(falta) + ' para a sua meta de hoje.', url: './#timer', tag: 'estudo', chave: 'estudo:' + dia });
    }
  }

  // 2) Provas e prazos: hoje, amanhã, em 3 ou 7 dias
  const P = cfg.lembretePrazo || {};
  if (P.ativo && naHora(P.hora || '09:00', min)) {
    // deno-lint-ignore no-explicit-any
    const perto = (S.prazos || []).filter((p: any) => !p.feito && ehData(p.data) && [0, 1, 3, 7].includes(diasEntre(dia, p.data)))
      .sort((a: { data: string }, b: { data: string }) => a.data.localeCompare(b.data));
    if (perto.length) {
      // deno-lint-ignore no-explicit-any
      const linha = (p: any) => {
        const d = diasEntre(dia, p.data), t = TIPOS[p.tipo] || TIPOS.outro;
        return t[1] + ' ' + p.titulo + ': ' + (d === 0 ? 'é hoje' + (p.hora ? ' às ' + p.hora : '') : d === 1 ? 'é amanhã' : 'faltam ' + d + ' dias');
      };
      lista.push({
        titulo: perto.length === 1 ? (TIPOS[perto[0].tipo] || TIPOS.outro)[0] + ' chegando' : perto.length + ' provas e prazos chegando',
        corpo: perto.slice(0, 4).map(linha).join('\n') + (perto.length > 4 ? '\n+ ' + (perto.length - 4) + ' outros' : ''),
        url: './#prazos', tag: 'prazos', chave: 'prazos:' + dia,
      });
    }
  }

  // 3) Hábitos que ainda faltam hoje
  const H = cfg.lembreteHabito || {};
  if (H.ativo && naHora(H.hora || '21:00', min)) {
    const seg = somaDias(dia, -diaSemana(dia));
    // deno-lint-ignore no-explicit-any
    const faltam = (S.habitos || []).filter((h: any) => {
      const alvo = Math.max(1, h.alvo || 1), q = (k: string) => (h.marcas && h.marcas[k]) || 0;
      if (q(dia) >= alvo) return false;
      if (h.freq && h.freq < 7) { // x vezes por semana: só lembra se ainda não bateu a semana
        let feitos = 0; for (let i = 0; i <= diaSemana(dia); i++) if (q(somaDias(seg, i)) >= alvo) feitos++;
        return feitos < h.freq;
      }
      return true;
    });
    if (faltam.length) {
      // deno-lint-ignore no-explicit-any
      const nomes = faltam.slice(0, 5).map((h: any) => (h.img ? '' : (h.emoji || '✅') + ' ') + h.nome).join(', ') + (faltam.length > 5 ? '…' : '');
      lista.push({ titulo: faltam.length === 1 ? 'Falta 1 hábito hoje' : 'Faltam ' + faltam.length + ' hábitos hoje', corpo: nomes, url: './#planner', tag: 'habitos', chave: 'habitos:' + dia });
    }
  }
  return lista;
}

// ---------- mandar para os aparelhos ----------
async function enviar(insc: Inscricao[], aviso: Omit<Aviso, 'chave'>) {
  let ok = 0;
  for (const i of insc) {
    try {
      await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, JSON.stringify(aviso), { TTL: 3600 });
      ok++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) await db.from('push_inscricoes').delete().eq('endpoint', i.endpoint); // aparelho desativou
      else console.error('push falhou', st, String(e));
    }
  }
  return ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  // Teste pedido pelo app: manda só para quem pediu
  const body = await req.json().catch(() => ({}));
  if (body && body.teste) {
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data, error } = await db.auth.getUser(jwt);
    if (error || !data.user) return resposta({ erro: 'entre na sua conta' }, 401);
    const { data: insc } = await db.from('push_inscricoes').select('*').eq('user_id', data.user.id);
    if (!insc || !insc.length) return resposta({ enviados: 0 });
    const n = await enviar(insc, { titulo: 'Tudo certo! 🌱', corpo: 'Os lembretes do Estudos vão chegar assim.', url: './#ajustes', tag: 'teste' });
    return resposta({ enviados: n });
  }

  // Chamada do relógio (pg_cron): precisa do segredo
  if (!env('CRON_SEGREDO') || (req.headers.get('x-cron') || '').trim() !== env('CRON_SEGREDO')) return resposta({ erro: 'não autorizado' }, 401);

  const { data: todas, error } = await db.from('push_inscricoes').select('*');
  if (error) return resposta({ erro: error.message }, 500);
  const porPessoa = new Map<string, Inscricao[]>();
  for (const i of todas || []) { const l = porPessoa.get(i.user_id) || []; l.push(i); porPessoa.set(i.user_id, l); }

  let enviados = 0;
  for (const [uid, insc] of porPessoa) {
    const { data: est } = await db.from('estados').select('dados').eq('user_id', uid).maybeSingle();
    if (!est || !est.dados) continue;
    for (const av of avisosDe(est.dados, insc[0].fuso)) {
      // marca como enviado; se já estava marcado, não manda de novo
      const { error: dup } = await db.from('push_enviados').insert({ user_id: uid, chave: av.chave });
      if (dup) continue;
      const { chave: _c, ...msg } = av;
      enviados += await enviar(insc, msg);
    }
  }
  return resposta({ pessoas: porPessoa.size, enviados });
});
