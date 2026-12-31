create or replace function public.entrar_no_restaurante() returns uuid language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  meu_email text := lower(auth.jwt() ->> 'email');
  atual uuid;
  convite uuid;
  dadas text[];
begin
  if eu is null then raise exception 'sem login'; end if;
  select restaurante_id into atual from public.membros where user_id = eu;
  select restaurante_id, permissoes into convite, dadas from public.convites where email = meu_email;
  if atual is not null and convite is not null and atual <> convite
     and exists(select 1 from public.restaurantes where id = atual and dono = eu)
     and (select count(*) from public.membros where restaurante_id = atual) = 1
     and not exists(select 1 from public.notas where restaurante_id = atual)
     and not exists(select 1 from public.produtos where restaurante_id = atual) then
    delete from public.restaurantes where id = atual;
    atual := null;
  end if;
  if atual is not null then return atual; end if;
  if convite is null then
    -- A cópia é particular: só o primeiro a entrar cria restaurante; os outros, por convite.
    if exists(select 1 from public.restaurantes) then raise exception 'sem convite'; end if;
    insert into public.restaurantes(dono) values (eu) returning id into convite;
    dadas := array['conferir','contar','comprar','estoque','precos','equipe'];
  end if;
  insert into public.membros(user_id, restaurante_id, email, permissoes) values (eu, convite, meu_email, dadas);
  return convite;
end $$;

-- Quem não é de nenhuma equipe também não grava chave.
create or replace function public.salvar_chave(nova text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  if coalesce(trim(nova), '') = '' then delete from public.chaves where user_id = auth.uid(); return; end if;
  if not exists(select 1 from public.membros where user_id = auth.uid()) then raise exception 'sem convite'; end if;
  if length(trim(nova)) > 200 then raise exception 'chave inválida'; end if;
  insert into public.chaves(user_id, chave) values (auth.uid(), trim(nova))
    on conflict (user_id) do update set chave = excluded.chave;
end $$;
