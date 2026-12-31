-- Cada pessoa usa a própria chave. O app grava, mas nunca lê de volta; só o servidor lê.
create table public.chaves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chave text not null
);
alter table public.chaves enable row level security;
revoke all on public.chaves from anon, authenticated;

create function public.salvar_chave(nova text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  if coalesce(trim(nova), '') = '' then delete from public.chaves where user_id = auth.uid(); return; end if;
  if length(trim(nova)) > 200 then raise exception 'chave inválida'; end if;
  insert into public.chaves(user_id, chave) values (auth.uid(), trim(nova))
    on conflict (user_id) do update set chave = excluded.chave;
end $$;
create function public.tem_chave() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.chaves where user_id = auth.uid()) $$;
revoke execute on function public.salvar_chave(text), public.tem_chave() from public, anon;
grant execute on function public.salvar_chave(text), public.tem_chave() to authenticated;

drop function public.ia_liberada();
drop table public.ia_dono;

-- Fotos ficam na pasta do restaurante, para não sumirem se alguém sair da equipe.
drop policy equipe_fotos on storage.objects;
create policy equipe_fotos on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select priv.meu_restaurante())::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select priv.meu_restaurante())::text);

-- Quem foi removido não volta pelo convite antigo.
create function priv.apagar_convite() returns trigger language plpgsql security definer set search_path = '' as
$$ begin delete from public.convites where email = old.email and restaurante_id = old.restaurante_id; return old; end $$;
create trigger sair after delete on public.membros for each row execute function priv.apagar_convite();

-- Convite também vale para quem já tinha entrado, desde que o restaurante dele esteja vazio.
create or replace function public.entrar_no_restaurante() returns uuid language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  meu_email text := lower(auth.jwt() ->> 'email');
  atual uuid;
  convite uuid;
begin
  if eu is null then raise exception 'sem login'; end if;
  select restaurante_id into atual from public.membros where user_id = eu;
  select restaurante_id into convite from public.convites where email = meu_email;
  if atual is not null and convite is not null and atual <> convite
     and exists(select 1 from public.restaurantes where id = atual and dono = eu)
     and (select count(*) from public.membros where restaurante_id = atual) = 1
     and not exists(select 1 from public.notas where restaurante_id = atual)
     and not exists(select 1 from public.produtos where restaurante_id = atual) then
    delete from public.restaurantes where id = atual;
    atual := null;
  end if;
  if atual is not null then return atual; end if;
  if convite is null then insert into public.restaurantes(dono) values (eu) returning id into convite; end if;
  insert into public.membros(user_id, restaurante_id, email) values (eu, convite, meu_email);
  return convite;
end $$;
