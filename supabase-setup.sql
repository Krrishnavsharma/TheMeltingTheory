-- Run once in Supabase: SQL Editor > New query > paste > Run.

create table public.orders (
  id uuid primary key,
  code text not null check (length(code) < 20),
  created_at timestamptz not null default now(),
  source text not null check (source in ('online','counter')),
  name text check (length(name) <= 80),
  phone text check (length(phone) <= 15),
  address text check (length(address) <= 300),
  wanted_date date,
  note text check (length(note) <= 300),
  items jsonb not null check (jsonb_typeof(items) = 'array' and length(items::text) < 5000),
  subtotal int not null check (subtotal >= 0),
  discount int not null default 0 check (discount >= 0),
  total int not null check (total >= 0),
  payment text not null default '' check (payment in ('','Cash','UPI')),
  paid boolean not null default false,
  status text not null default 'new' check (status in ('new','confirmed','done','cancelled'))
);

create table public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session text not null check (length(session) <= 50),
  type text not null check (type in ('view','dwell','add','remove','checkout','order')),
  product_id text not null check (length(product_id) <= 40),
  ms int not null default 0 check (ms between 0 and 600000)
);

-- Only people listed here can read orders and insights.
create table public.owners (user_id uuid primary key references auth.users on delete cascade);

create function public.is_owner() returns boolean
language sql security definer set search_path = '' stable
as $$ select exists (select 1 from public.owners where user_id = auth.uid()) $$;

alter table public.orders enable row level security;
alter table public.events enable row level security;
alter table public.owners enable row level security;

grant insert on public.orders, public.events to anon;
grant select, insert, update, delete on public.orders, public.events to authenticated;

-- Visitors may only add a fresh, unpaid online order. They cannot read any.
create policy "visitors place orders" on public.orders for insert to anon
  with check (source = 'online' and status = 'new' and not paid and discount = 0 and payment = '');
create policy "owner manages orders" on public.orders for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

create policy "visitors add events" on public.events for insert to anon with check (true);
create policy "owner reads events" on public.events for select to authenticated using (public.is_owner());

-- AFTER creating the owner's login (Authentication > Users > Add user), run:
-- insert into public.owners (user_id) select id from auth.users where email = 'OWNER_EMAIL_HERE';
