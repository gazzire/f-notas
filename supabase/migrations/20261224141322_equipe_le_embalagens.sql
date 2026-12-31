-- O comprador precisa do tamanho das embalagens para ver a mesma sugestao. Nao ha valores aqui.
create policy ver on public.apelidos for select to authenticated using (restaurante_id = (select priv.meu_restaurante()));
