alter table public.membros add column permissoes text[] not null default '{contar}' check (permissoes <@ array['conferir','contar','comprar','estoque','precos','equipe']);
alter table public.convites add column permissoes text[] not null default '{contar}' check (permissoes <@ array['conferir','contar','comprar','estoque','precos','equipe']);
update public.membros set permissoes = case papel when 'admin' then array['conferir','contar','comprar','estoque','precos','equipe'] when 'comprador' then array['comprar','estoque','precos'] else array['contar'] end;
update public.convites set permissoes = case papel when 'admin' then array['conferir','contar','comprar','estoque','precos','equipe'] when 'comprador' then array['comprar','estoque','precos'] else array['contar'] end;
grant update (permissoes) on public.membros to authenticated;

create function priv.minhas() returns text[] language sql stable security definer set search_path = '' as
$$ select coalesce((select permissoes from public.membros where user_id = auth.uid()), '{}') $$;
create function priv.pode(p text) returns boolean language sql stable security definer set search_path = '' as
$$ select p = any(priv.minhas()) $$;
grant execute on all functions in schema priv to authenticated;

alter policy admin on public.produtos
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('conferir')))
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('conferir')));
alter policy admin on public.apelidos
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('conferir')))
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('conferir')));
alter policy ver on public.precos
  using (restaurante_id = (select priv.meu_restaurante()) and ((select priv.pode('precos')) or (select priv.pode('conferir'))));
alter policy gravar on public.precos
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('conferir')))
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('conferir')));
alter policy gravar on public.movimentos
  with check (restaurante_id = (select priv.meu_restaurante()) and ((select priv.pode('conferir')) or ((select priv.pode('contar')) and tipo in ('contagem','perda'))));
alter policy corrigir on public.movimentos
  using (restaurante_id = (select priv.meu_restaurante()) and ((select priv.pode('conferir')) or ((select priv.pode('contar')) and tipo in ('contagem','perda'))))
  with check (restaurante_id = (select priv.meu_restaurante()) and ((select priv.pode('conferir')) or ((select priv.pode('contar')) and tipo in ('contagem','perda'))));
alter policy compras on public.lista
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('comprar')))
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('comprar')));
alter policy notas_por_funcao on public.notas
  using (restaurante_id = (select priv.meu_restaurante()) and ((select priv.pode('conferir')) or conferida_em is null))
  with check (restaurante_id = (select priv.meu_restaurante()) and ((select priv.pode('conferir')) or (conferida_em is null and valor is null)));
alter policy equipe_fotos on storage.objects
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select priv.meu_restaurante())::text and ((select priv.pode('conferir')) or owner_id = (select auth.uid())::text));

-- Quem cuida da equipe so entrega permissoes que ele mesmo tem, e nunca mexe em si nem no dono.
alter policy admin_remove on public.membros
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('equipe')) and user_id <> (select auth.uid()) and not priv.criador(user_id));
alter policy admin_define on public.membros
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('equipe')) and user_id <> (select auth.uid()) and not priv.criador(user_id))
  with check (restaurante_id = (select priv.meu_restaurante()) and permissoes <@ (select priv.minhas()));
alter policy admin_convida on public.convites
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('equipe')))
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.pode('equipe')) and permissoes <@ (select priv.minhas()));
alter policy admin_altera on public.restaurantes
  using (id = (select priv.meu_restaurante()) and (select priv.pode('equipe'))) with check (id = (select priv.meu_restaurante()));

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
    insert into public.restaurantes(dono) values (eu) returning id into convite;
    dadas := array['conferir','contar','comprar','estoque','precos','equipe'];
  end if;
  insert into public.membros(user_id, restaurante_id, email, permissoes) values (eu, convite, meu_email, dadas);
  return convite;
end $$;

alter table public.membros drop column papel;
alter table public.convites drop column papel;
drop function priv.meu_papel();
