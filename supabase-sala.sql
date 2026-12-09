-- Estudos 1.10 · Sala de estudo em dupla
-- Precisa do supabase-amigos.sql já rodado antes (usa a tabela amizades e a função e_amigo).
-- Cole tudo no Supabase › SQL Editor › New query e clique em Run.
-- Pode rodar mais de uma vez sem problema.
--
-- Como funciona:
--   * A tabela "salas" guarda só os convites: quem chamou (dono), quem foi chamado
--     (convidado) e a situação (pendente, aceita, recusada ou encerrada).
--   * Os cronômetros e o pomodoro NÃO passam por tabela: vão pelo Realtime do Supabase,
--     num canal privado chamado "sala:<id da sala>".
--       - presence: cada um diz "estou aqui" e o próprio estado (estudando o quê, desde quando,
--         pausado ou não, e a fase do pomodoro); quem entra atrasado já recebe tudo;
--       - broadcast: avisos rápidos entre os dois (ex.: "comecei o foco", "pausei").
--   * As regras de segurança (RLS) abaixo garantem que só os dois amigos daquela sala
--     conseguem convidar, entrar no canal, ver e mandar mensagens nele.

-- 1. Tabela -----------------------------------------------------------

-- convites e salas em dupla
create table if not exists public.salas (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null default auth.uid() references auth.users(id) on delete cascade,
  convidado uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pendente'
    check (status in ('pendente', 'aceita', 'recusada', 'encerrada')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (dono <> convidado)
);
-- para achar rápido os convites de cada pessoa
create index if not exists salas_convidado on public.salas (convidado, status);
create index if not exists salas_dono on public.salas (dono, status);

-- 2. Funções ----------------------------------------------------------

-- estou nesta sala, ela está aberta (aceita) e o outro ainda é meu amigo?
create or replace function public.na_sala(sala uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from salas s
    where s.id = sala
      and s.status = 'aceita'
      and auth.uid() in (s.dono, s.convidado)
      and public.e_amigo(case when s.dono = auth.uid() then s.convidado else s.dono end)
  );
$$;

-- posso usar este canal do Realtime? (só canais "sala:<id>" de uma sala em que estou)
create or replace function public.pode_usar_canal(topico text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if topico is null
     or topico !~ '^sala:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return public.na_sala(substr(topico, 6)::uuid);
end;
$$;

-- protege as mudanças num convite:
--   ninguém troca as pessoas nem a data;
--   só o convidado aceita ou recusa, e só um convite pendente de menos de 1 hora;
--   qualquer um dos dois pode encerrar; uma sala encerrada ou recusada não volta.
create or replace function public.salas_protege() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.dono <> old.dono or new.convidado <> old.convidado or new.criado_em <> old.criado_em then
    raise exception 'não pode trocar as pessoas nem a data da sala';
  end if;
  if new.status <> old.status then
    if old.status in ('recusada', 'encerrada') then
      raise exception 'esta sala já acabou';
    end if;
    if new.status = 'pendente' then
      raise exception 'um convite não volta a ficar pendente';
    end if;
    if new.status in ('aceita', 'recusada') then
      if old.status <> 'pendente' or auth.uid() <> old.convidado then
        raise exception 'só quem foi convidado pode aceitar ou recusar';
      end if;
      if old.criado_em < now() - interval '1 hour' then
        raise exception 'este convite expirou';
      end if;
    end if;
  end if;
  new.atualizado_em := now();
  return new;
end;
$$;
-- convite novo: a data é sempre a do servidor (assim ninguém burla a expiração de 1 hora)
create or replace function public.salas_novo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.criado_em := now();
  new.atualizado_em := now();
  return new;
end;
$$;
drop trigger if exists salas_novo on public.salas;
create trigger salas_novo before insert on public.salas
  for each row execute function public.salas_novo();

drop trigger if exists salas_protege on public.salas;
create trigger salas_protege before update on public.salas
  for each row execute function public.salas_protege();

-- 3. Segurança (RLS) da tabela -----------------------------------------
alter table public.salas enable row level security;

drop policy if exists "salas ver" on public.salas;
drop policy if exists "salas convidar" on public.salas;
drop policy if exists "salas mudar" on public.salas;
drop policy if exists "salas apagar" on public.salas;
-- cada um vê só as salas em que está
create policy "salas ver" on public.salas for select to authenticated
  using (auth.uid() in (dono, convidado));
-- só dá para convidar um amigo (amizade aceita), e o convite começa pendente
create policy "salas convidar" on public.salas for insert to authenticated
  with check (dono = auth.uid() and status = 'pendente' and public.e_amigo(convidado));
-- os dois podem mudar a situação (o gatilho salas_protege confere o resto)
create policy "salas mudar" on public.salas for update to authenticated
  using (auth.uid() in (dono, convidado)) with check (auth.uid() in (dono, convidado));
-- os dois podem apagar
create policy "salas apagar" on public.salas for delete to authenticated
  using (auth.uid() in (dono, convidado));

-- 4. Segurança do Realtime (canais privados "sala:<id>") ----------------
-- O Supabase confere estas regras quando alguém entra num canal privado:
--   select = receber mensagens e ver quem está lá; insert = mandar mensagens e dizer "estou aqui".
drop policy if exists "sala ouvir" on realtime.messages;
drop policy if exists "sala falar" on realtime.messages;
create policy "sala ouvir" on realtime.messages for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.pode_usar_canal(realtime.topic())
  );
create policy "sala falar" on realtime.messages for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.pode_usar_canal(realtime.topic())
  );

-- 5. Avisar o convite na hora ------------------------------------------
-- Coloca a tabela salas no Realtime, para o app do amigo saber do convite sem recarregar
-- (o Realtime respeita as regras acima: cada um só fica sabendo das próprias salas).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'salas'
  ) then
    alter publication supabase_realtime add table public.salas;
  end if;
end;
$$;

-- 6. Permissões -------------------------------------------------------
grant select, insert, update, delete on public.salas to authenticated;
grant execute on function public.na_sala(uuid) to authenticated;
grant execute on function public.pode_usar_canal(text) to authenticated;
