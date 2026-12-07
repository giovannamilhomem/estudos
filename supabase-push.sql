-- Lembretes push (versão 1.8.2)
-- Cole tudo isto no Supabase em: SQL Editor > New query > Run.
-- Pode rodar de novo sem problema.
--
-- ANTES de rodar, troque COLE_AQUI_O_CRON_SEGREDO (lá embaixo) pelo
-- valor de CRON_SEGREDO que está no arquivo de chaves que o Claude criou.

-- 1) Aparelhos que aceitaram receber notificações (um por celular/computador)
create table if not exists public.push_inscricoes (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  fuso text not null default 'America/Sao_Paulo',
  criado_em timestamptz not null default now()
);
create index if not exists push_inscricoes_usuario on public.push_inscricoes (user_id);
alter table public.push_inscricoes enable row level security;

drop policy if exists "ver meus aparelhos" on public.push_inscricoes;
create policy "ver meus aparelhos" on public.push_inscricoes
  for select using (auth.uid() = user_id);
drop policy if exists "cadastrar meus aparelhos" on public.push_inscricoes;
create policy "cadastrar meus aparelhos" on public.push_inscricoes
  for insert with check (auth.uid() = user_id);
drop policy if exists "atualizar meus aparelhos" on public.push_inscricoes;
create policy "atualizar meus aparelhos" on public.push_inscricoes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "remover meus aparelhos" on public.push_inscricoes;
create policy "remover meus aparelhos" on public.push_inscricoes
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.push_inscricoes to authenticated;

-- 2) O que já foi avisado (para não mandar o mesmo lembrete duas vezes)
--    Só a função do servidor mexe aqui; ninguém de fora lê nem grava.
create table if not exists public.push_enviados (
  user_id uuid not null references auth.users (id) on delete cascade,
  chave text not null,
  enviado_em timestamptz not null default now(),
  primary key (user_id, chave)
);
alter table public.push_enviados enable row level security;

-- 3) Relógio: a cada 15 minutos chama a função "lembretes"
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('lembretes-push') where exists (select 1 from cron.job where jobname = 'lembretes-push');
select cron.schedule(
  'lembretes-push',
  '*/15 * * * *',
  $$
  select net.http_post(
    url := 'https://jcsdtvgtikqpctkspepc.supabase.co/functions/v1/lembretes',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', 'COLE_AQUI_O_CRON_SEGREDO'),
    body := '{}'::jsonb
  );
  $$
);

-- 4) Faxina: apaga registros de avisos com mais de 30 dias (uma vez por dia)
select cron.unschedule('lembretes-faxina') where exists (select 1 from cron.job where jobname = 'lembretes-faxina');
select cron.schedule('lembretes-faxina', '10 4 * * *', $$ delete from public.push_enviados where enviado_em < now() - interval '30 days' $$);
