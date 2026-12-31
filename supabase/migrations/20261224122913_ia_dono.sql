create table public.ia_dono (
  unico boolean primary key default true check (unico),
  dono uuid not null default auth.uid() references auth.users(id) on delete cascade
);
alter table public.ia_dono enable row level security;
revoke all on public.ia_dono from anon;
revoke update, delete, truncate on public.ia_dono from authenticated;
create policy "ver se sou o dono" on public.ia_dono for select to authenticated using (dono = (select auth.uid()));
create policy "o primeiro vira o dono" on public.ia_dono for insert to authenticated with check (dono = (select auth.uid()));
