-- Cole tudo isto no Supabase em: SQL Editor > New query > Run.
-- Pode rodar de novo sem problema (não apaga nada que já existe).
-- Cada pessoa só lê e grava os próprios dados.

-- 1) Progresso geral (timer, metas, categorias, lista de cadernos)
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

-- 2) Páginas dos cadernos (texto, escrita à mão, flashcards...)
create table if not exists public.paginas (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  caderno_id text not null,
  dados jsonb not null,
  atualizado_em bigint not null default 0,
  apagado boolean not null default false
);
create index if not exists paginas_usuario_data on public.paginas (user_id, atualizado_em);
alter table public.paginas enable row level security;

drop policy if exists "ler minhas paginas" on public.paginas;
create policy "ler minhas paginas" on public.paginas
  for select using (auth.uid() = user_id);
drop policy if exists "criar minhas paginas" on public.paginas;
create policy "criar minhas paginas" on public.paginas
  for insert with check (auth.uid() = user_id);
drop policy if exists "atualizar minhas paginas" on public.paginas;
create policy "atualizar minhas paginas" on public.paginas
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Permissões das tabelas para quem está logado
-- (projetos novos do Supabase não liberam as tabelas sozinhos)
grant usage on schema public to authenticated;
grant select, insert, update on public.estados to authenticated;
grant select, insert, update on public.paginas to authenticated;

-- 3) Arquivos (PDFs, imagens, áudios) — pasta privada por pessoa
insert into storage.buckets (id, name, public, file_size_limit)
values ('arquivos', 'arquivos', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "ver meus arquivos" on storage.objects;
create policy "ver meus arquivos" on storage.objects
  for select to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "enviar meus arquivos" on storage.objects;
create policy "enviar meus arquivos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "trocar meus arquivos" on storage.objects;
create policy "trocar meus arquivos" on storage.objects
  for update to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "apagar meus arquivos" on storage.objects;
create policy "apagar meus arquivos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
