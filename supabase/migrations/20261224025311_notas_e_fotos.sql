create table public.notas (
  id uuid primary key,
  dono uuid not null default auth.uid() references auth.users(id) on delete cascade,
  criada_em timestamptz not null,
  conferida_em timestamptz,
  loja text,
  valor numeric(12,2),
  data date
);
create index notas_dono on public.notas(dono);
alter table public.notas enable row level security;
revoke all on public.notas from anon;
create policy "cada um ve e altera as proprias notas" on public.notas
  for all to authenticated
  using (dono = (select auth.uid()))
  with check (dono = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 15728640, array['image/jpeg','image/png','image/webp','image/heic']);
create policy "cada um ve e altera as proprias fotos" on storage.objects
  for all to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
