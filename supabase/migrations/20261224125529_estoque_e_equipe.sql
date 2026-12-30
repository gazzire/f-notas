create schema if not exists priv;

create table public.restaurantes (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Meu restaurante',
  dono uuid not null references auth.users(id) on delete cascade,
  dia_compra int not null default 1 check (dia_compra between 0 and 6)
);
create table public.membros (
  user_id uuid primary key references auth.users(id) on delete cascade,
  restaurante_id uuid not null references public.restaurantes(id) on delete cascade,
  email text not null
);
create table public.convites (
  email text primary key check (email = lower(email)),
  restaurante_id uuid not null references public.restaurantes(id) on delete cascade
);

create function priv.meu_restaurante() returns uuid language sql stable security definer set search_path = '' as
$$ select restaurante_id from public.membros where user_id = auth.uid() $$;
create function priv.sou_dono() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.restaurantes where dono = auth.uid() and id = priv.meu_restaurante()) $$;
grant usage on schema priv to authenticated;
grant execute on all functions in schema priv to authenticated;

-- Primeira entrada: aceita o convite do e-mail ou cria um restaurante.
create function public.entrar_no_restaurante() returns uuid language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  meu_email text := lower(auth.jwt() ->> 'email');
  r uuid;
begin
  if eu is null then raise exception 'sem login'; end if;
  select restaurante_id into r from public.membros where user_id = eu;
  if r is not null then return r; end if;
  select restaurante_id into r from public.convites where email = meu_email;
  if r is null then insert into public.restaurantes(dono) values (eu) returning id into r; end if;
  insert into public.membros(user_id, restaurante_id, email) values (eu, r, meu_email);
  return r;
end $$;
revoke execute on function public.entrar_no_restaurante() from public, anon;
grant execute on function public.entrar_no_restaurante() to authenticated;

create table public.produtos (
  id uuid primary key,
  restaurante_id uuid not null default priv.meu_restaurante() references public.restaurantes(id) on delete cascade,
  nome text not null,
  unidade text not null default 'un',
  minimo numeric not null default 0 check (minimo >= 0)
);
create table public.apelidos (
  id uuid primary key,
  restaurante_id uuid not null default priv.meu_restaurante() references public.restaurantes(id) on delete cascade,
  produto_id uuid not null references public.produtos(id) on delete cascade,
  fornecedor text not null default '',
  texto text not null,
  fator numeric not null default 1 check (fator > 0)
);
create table public.movimentos (
  id uuid primary key,
  restaurante_id uuid not null default priv.meu_restaurante() references public.restaurantes(id) on delete cascade,
  produto_id uuid not null references public.produtos(id) on delete cascade,
  tipo text not null check (tipo in ('compra','contagem','perda')),
  quantidade numeric not null check (quantidade >= 0),
  preco numeric,
  fornecedor text,
  nota_id uuid,
  quando timestamptz not null default now()
);
create table public.lista (
  id uuid primary key,
  restaurante_id uuid not null default priv.meu_restaurante() references public.restaurantes(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete cascade,
  texto text,
  quantidade numeric,
  marcado boolean not null default false,
  removido boolean not null default false
);

do $$
declare t text;
begin
  foreach t in array array['produtos','apelidos','movimentos','lista'] loop
    execute format('create index on public.%I (restaurante_id)', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create policy equipe on public.%I for all to authenticated using (restaurante_id = (select priv.meu_restaurante())) with check (restaurante_id = (select priv.meu_restaurante()))', t);
  end loop;
end $$;

alter table public.restaurantes enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;
revoke all on public.restaurantes, public.membros, public.convites from anon;
revoke insert, update, delete, truncate on public.restaurantes, public.membros from authenticated;
grant update (nome, dia_compra) on public.restaurantes to authenticated;
grant delete on public.membros to authenticated;
create policy ver on public.restaurantes for select to authenticated using (id = (select priv.meu_restaurante()));
create policy dono_altera on public.restaurantes for update to authenticated using (dono = (select auth.uid())) with check (dono = (select auth.uid()));
create policy ver on public.membros for select to authenticated using (restaurante_id = (select priv.meu_restaurante()));
create policy dono_remove on public.membros for delete to authenticated using (restaurante_id = (select priv.meu_restaurante()) and (select priv.sou_dono()) and user_id <> (select auth.uid()));
create policy dono_convida on public.convites for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.sou_dono()))
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.sou_dono()));

-- Notas e fotos passam a ser da equipe.
alter table public.notas add column restaurante_id uuid not null default priv.meu_restaurante() references public.restaurantes(id) on delete cascade;
drop policy "cada um ve e altera as proprias notas" on public.notas;
create policy equipe on public.notas for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante())) with check (restaurante_id = (select priv.meu_restaurante()));
drop policy "cada um ve e altera as proprias fotos" on storage.objects;
create policy equipe_fotos on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] in (select user_id::text from public.membros where restaurante_id = (select priv.meu_restaurante())))
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] in (select user_id::text from public.membros where restaurante_id = (select priv.meu_restaurante())));

-- A IA vale para a equipe do primeiro dono que a usar.
create function public.ia_liberada() returns boolean language plpgsql security definer set search_path = '' as $$
declare d uuid;
begin
  select r.dono into d from public.restaurantes r where r.id = priv.meu_restaurante();
  if d is null then return false; end if;
  if d = auth.uid() then insert into public.ia_dono(dono) values (d) on conflict do nothing; end if;
  return exists(select 1 from public.ia_dono where dono = d);
end $$;
revoke execute on function public.ia_liberada() from public, anon;
grant execute on function public.ia_liberada() to authenticated;
