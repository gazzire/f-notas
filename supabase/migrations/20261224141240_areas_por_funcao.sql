alter table public.membros add column papel text not null default 'cozinha' check (papel in ('admin','comprador','cozinha'));
alter table public.convites add column papel text not null default 'cozinha' check (papel in ('admin','comprador','cozinha'));

create function priv.meu_papel() returns text language sql stable security definer set search_path = '' as
$$ select papel from public.membros where user_id = auth.uid() $$;
create function priv.criador(u uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.restaurantes where dono = u) $$;
grant execute on all functions in schema priv to authenticated;

-- Precos separados: a cozinha conta o estoque sem ver valores.
alter table public.movimentos drop column preco;
create table public.precos (
  id uuid primary key references public.movimentos(id) on delete cascade,
  restaurante_id uuid not null default priv.meu_restaurante() references public.restaurantes(id) on delete cascade,
  valor numeric not null
);
alter table public.precos enable row level security;
revoke all on public.precos from anon;
create policy ver on public.precos for select to authenticated using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) in ('admin','comprador'));
create policy gravar on public.precos for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin')
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin');

drop policy equipe on public.produtos;
create policy ver on public.produtos for select to authenticated using (restaurante_id = (select priv.meu_restaurante()));
create policy admin on public.produtos for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin')
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin');

drop policy equipe on public.apelidos;
create policy admin on public.apelidos for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin')
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin');

drop policy equipe on public.movimentos;
create policy ver on public.movimentos for select to authenticated using (restaurante_id = (select priv.meu_restaurante()));
create policy gravar on public.movimentos for insert to authenticated
  with check (restaurante_id = (select priv.meu_restaurante()) and ((select priv.meu_papel()) = 'admin' or ((select priv.meu_papel()) = 'cozinha' and tipo in ('contagem','perda'))));
create policy corrigir on public.movimentos for update to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and ((select priv.meu_papel()) = 'admin' or ((select priv.meu_papel()) = 'cozinha' and tipo in ('contagem','perda'))))
  with check (restaurante_id = (select priv.meu_restaurante()) and ((select priv.meu_papel()) = 'admin' or ((select priv.meu_papel()) = 'cozinha' and tipo in ('contagem','perda'))));

drop policy equipe on public.lista;
create policy compras on public.lista for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) in ('admin','comprador'))
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) in ('admin','comprador'));

-- Quem nao e administrador so mexe em nota ainda nao conferida (sem valores).
drop policy equipe on public.notas;
create policy notas_por_funcao on public.notas for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and ((select priv.meu_papel()) = 'admin' or conferida_em is null))
  with check (restaurante_id = (select priv.meu_restaurante()) and ((select priv.meu_papel()) = 'admin' or (conferida_em is null and valor is null)));

drop policy equipe_fotos on storage.objects;
create policy equipe_fotos on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select priv.meu_restaurante())::text and ((select priv.meu_papel()) = 'admin' or owner_id = (select auth.uid())::text))
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select priv.meu_restaurante())::text);

drop policy dono_remove on public.membros;
create policy admin_remove on public.membros for delete to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin' and user_id <> (select auth.uid()) and not priv.criador(user_id));
grant update (papel) on public.membros to authenticated;
create policy admin_define on public.membros for update to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin' and user_id <> (select auth.uid()) and not priv.criador(user_id))
  with check (restaurante_id = (select priv.meu_restaurante()));
drop policy dono_convida on public.convites;
create policy admin_convida on public.convites for all to authenticated
  using (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin')
  with check (restaurante_id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin');
drop policy dono_altera on public.restaurantes;
create policy admin_altera on public.restaurantes for update to authenticated
  using (id = (select priv.meu_restaurante()) and (select priv.meu_papel()) = 'admin') with check (id = (select priv.meu_restaurante()));
drop function priv.sou_dono();

create or replace function public.entrar_no_restaurante() returns uuid language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  meu_email text := lower(auth.jwt() ->> 'email');
  atual uuid;
  convite uuid;
  funcao text;
begin
  if eu is null then raise exception 'sem login'; end if;
  select restaurante_id into atual from public.membros where user_id = eu;
  select restaurante_id, papel into convite, funcao from public.convites where email = meu_email;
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
    funcao := 'admin';
  end if;
  insert into public.membros(user_id, restaurante_id, email, papel) values (eu, convite, meu_email, funcao);
  return convite;
end $$;
