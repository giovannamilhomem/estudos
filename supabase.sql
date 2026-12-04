-- Cole tudo isto no Supabase em: SQL Editor > New query > Run.
-- Cria a tabela onde fica o progresso de cada pessoa e as regras de segurança
-- (cada pessoa só lê e grava os próprios dados).

create table if not exists public.estados (
  user_id uuid primary key references auth.users (id) on delete cascade,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

alter table public.estados enable row level security;

drop policy if exists "ler os proprios dados" on public.estados;
create policy "ler os proprios dados" on public.estados
  for select using (auth.uid() = user_id);

drop policy if exists "criar os proprios dados" on public.estados;
create policy "criar os proprios dados" on public.estados
  for insert with check (auth.uid() = user_id);

drop policy if exists "atualizar os proprios dados" on public.estados;
create policy "atualizar os proprios dados" on public.estados
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
