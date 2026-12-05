-- Estudos 1.4 · Amigos
-- Cole tudo no Supabase › SQL Editor › New query e clique em Run.
-- Pode rodar mais de uma vez sem problema.

-- 1. Tabelas ----------------------------------------------------------

-- @ de cada pessoa
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  usuario text not null unique check (usuario ~ '^[a-z0-9_.]{3,20}$'),
  nome text not null default '' check (char_length(nome) <= 40),
  criado_em timestamptz not null default now()
);

-- pedidos de amizade e amizades aceitas (+ meta em dupla)
create table if not exists public.amizades (
  de uuid not null references auth.users(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pendente' check (status in ('pendente', 'aceita')),
  meta_dupla_min int check (meta_dupla_min between 0 and 6000),
  criado_em timestamptz not null default now(),
  primary key (de, para),
  check (de <> para)
);
create unique index if not exists amizades_par on public.amizades (least(de, para), greatest(de, para));

-- o resumo que os amigos veem (tempo de hoje e da semana, nível, sequência, estudando agora)
create table if not exists public.resumos (
  id uuid primary key references auth.users(id) on delete cascade,
  dados jsonb not null default '{}',
  atualizado_em timestamptz not null default now()
);

-- reações (uma de cada emoji por amigo por dia)
create table if not exists public.reacoes (
  id bigint generated always as identity primary key,
  de uuid not null references auth.users(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  emoji text not null check (emoji in ('👏', '🔥', '💪', '❤️')),
  criado_em timestamptz not null default now(),
  unique (de, para, dia, emoji)
);

-- 2. Funções ----------------------------------------------------------

-- é meu amigo (amizade aceita)?
create or replace function public.e_amigo(outro uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from amizades
    where status = 'aceita'
      and ((de = auth.uid() and para = outro) or (para = auth.uid() and de = outro))
  );
$$;

-- tem amizade ou pedido entre nós?
create or replace function public.tem_ligacao(outro uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from amizades
    where (de = auth.uid() and para = outro) or (para = auth.uid() and de = outro)
  );
$$;

-- busca exata por @ (ninguém consegue listar todos os usuários)
create or replace function public.buscar_perfil(u text)
returns table (id uuid, usuario text, nome text)
language sql stable security definer set search_path = public as $$
  select p.id, p.usuario, p.nome from perfis p where p.usuario = lower(trim(u)) limit 1;
$$;

-- só quem recebeu o pedido pode aceitar; ninguém troca quem é quem
create or replace function public.amizades_protege() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.de <> old.de or new.para <> old.para then
    raise exception 'não pode trocar as pessoas da amizade';
  end if;
  if new.status <> old.status and (new.status <> 'aceita' or auth.uid() <> old.para) then
    raise exception 'só quem recebeu o pedido pode aceitar';
  end if;
  if new.meta_dupla_min is distinct from old.meta_dupla_min and old.status <> 'aceita' then
    raise exception 'a meta em dupla só vale para amizades aceitas';
  end if;
  return new;
end;
$$;
drop trigger if exists amizades_protege on public.amizades;
create trigger amizades_protege before update on public.amizades
  for each row execute function public.amizades_protege();

-- 3. Segurança (RLS) --------------------------------------------------
alter table public.perfis enable row level security;
alter table public.amizades enable row level security;
alter table public.resumos enable row level security;
alter table public.reacoes enable row level security;

drop policy if exists "perfis ver" on public.perfis;
drop policy if exists "perfis criar" on public.perfis;
drop policy if exists "perfis editar" on public.perfis;
create policy "perfis ver" on public.perfis for select to authenticated
  using (id = auth.uid() or public.tem_ligacao(id));
create policy "perfis criar" on public.perfis for insert to authenticated
  with check (id = auth.uid());
create policy "perfis editar" on public.perfis for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "amizades ver" on public.amizades;
drop policy if exists "amizades pedir" on public.amizades;
drop policy if exists "amizades mudar" on public.amizades;
drop policy if exists "amizades apagar" on public.amizades;
create policy "amizades ver" on public.amizades for select to authenticated
  using (auth.uid() in (de, para));
create policy "amizades pedir" on public.amizades for insert to authenticated
  with check (de = auth.uid() and status = 'pendente');
create policy "amizades mudar" on public.amizades for update to authenticated
  using (auth.uid() in (de, para)) with check (auth.uid() in (de, para));
create policy "amizades apagar" on public.amizades for delete to authenticated
  using (auth.uid() in (de, para));

drop policy if exists "resumos ver" on public.resumos;
drop policy if exists "resumos criar" on public.resumos;
drop policy if exists "resumos editar" on public.resumos;
create policy "resumos ver" on public.resumos for select to authenticated
  using (id = auth.uid() or public.e_amigo(id));
create policy "resumos criar" on public.resumos for insert to authenticated
  with check (id = auth.uid());
create policy "resumos editar" on public.resumos for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "reacoes ver" on public.reacoes;
drop policy if exists "reacoes mandar" on public.reacoes;
drop policy if exists "reacoes apagar" on public.reacoes;
create policy "reacoes ver" on public.reacoes for select to authenticated
  using (auth.uid() in (de, para));
create policy "reacoes mandar" on public.reacoes for insert to authenticated
  with check (de = auth.uid() and public.e_amigo(para));
create policy "reacoes apagar" on public.reacoes for delete to authenticated
  using (de = auth.uid());

-- 4. Permissões -------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update on public.perfis to authenticated;
grant select, insert, update, delete on public.amizades to authenticated;
grant select, insert, update on public.resumos to authenticated;
grant select, insert, delete on public.reacoes to authenticated;
grant execute on function public.e_amigo(uuid) to authenticated;
grant execute on function public.tem_ligacao(uuid) to authenticated;
grant execute on function public.buscar_perfil(text) to authenticated;
