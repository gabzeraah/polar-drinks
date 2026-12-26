-- Execute este SQL no SQL Editor do seu projeto Supabase.
create table if not exists public.drinks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Com álcool','Sem álcool')),
  ingredients text not null,
  price numeric(10,2) not null check (price >= 0),
  photo_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.drinks enable row level security;

-- Qualquer visitante pode ver somente produtos ativos.
create policy "Public can view active drinks"
on public.drinks for select
using (active = true);

-- Usuários autenticados podem administrar os produtos.
create policy "Authenticated users can manage drinks"
on public.drinks for all
to authenticated
using (true)
with check (true);

-- Crie um bucket público chamado drink-photos em Storage.
-- Políticas do bucket: leitura pública; upload/update/delete somente autenticados.
