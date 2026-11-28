create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'customer'
    check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists email text;
update public.profiles as profile
set email = auth_user.email
from auth.users as auth_user
where profile.id = auth_user.id
  and profile.email is distinct from auth_user.email;

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Users can read their own profile" on public.profiles;
drop policy if exists "Users and admins can read profiles" on public.profiles;
drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Users and admins can read profiles"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));
create policy "Admins can update profiles"
  on public.profiles
  for update
  to authenticated
  using ((select public.is_admin()))
  with check (
    (select public.is_admin())
    and (id <> (select auth.uid()) or role = 'admin')
  );

revoke all on table public.profiles from anon, authenticated;
revoke update (id, email, full_name, role)
  on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, role) on table public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'customer'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.handle_user_email_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute procedure public.handle_user_email_update();

create table if not exists public.categories (
  id text primary key,
  name text not null unique,
  icon text not null default '▣',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null references public.categories (id)
    on update cascade on delete restrict,
  brand text not null,
  description text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  previous_price numeric(12, 2) check (previous_price >= 0),
  badge text,
  image_url text,
  pin_url text,
  accent text not null default 'slate',
  stock integer not null default 0 check (stock >= 0),
  specs jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  shipping_address text not null default '',
  items_summary text not null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  currency text not null default 'USD' check (currency in ('USD', 'KHR')),
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  shipping_fee numeric(12, 2) not null default 0 check (shipping_fee >= 0),
  total numeric(12, 2) not null check (total >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  provider text not null default 'manual',
  reference text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'refunded')),
  currency text not null default 'USD' check (currency in ('USD', 'KHR')),
  amount numeric(12, 2) not null check (amount >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id text primary key default 'default' check (id = 'default'),
  store_name text not null default 'Cambo',
  support_email text not null default '',
  support_phone text not null default '',
  exchange_rate_khr numeric(12, 2) not null default 4100
    check (exchange_rate_khr > 0),
  free_shipping_threshold_usd numeric(12, 2) not null default 100
    check (free_shipping_threshold_usd >= 0),
  delivery_fee_usd numeric(12, 2) not null default 0
    check (delivery_fee_usd >= 0),
  catalog_initialized boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.categories (id, name, icon, sort_order)
values
  ('GPU', 'Graphics cards', '▣', 1),
  ('CPU', 'Processors', '▦', 2),
  ('Motherboard', 'Motherboards', '▧', 3),
  ('Memory', 'Memory', '▥', 4),
  ('Case', 'Cases', '▯', 5),
  ('PSU', 'Power supplies', '◧', 6),
  ('Laptop', 'Laptops', '▱', 7),
  ('Monitor', 'Displays', '▭', 8)
on conflict (id) do nothing;

insert into public.store_settings (id)
values ('default')
on conflict (id) do nothing;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.store_settings enable row level security;

revoke all on table public.categories, public.products,
  public.orders, public.payments, public.store_settings
  from anon, authenticated;
grant select on table public.categories, public.products to anon;
grant select, insert, update, delete on table public.categories,
  public.products, public.orders, public.payments, public.store_settings
  to authenticated;
grant select on table public.store_settings to anon;

drop policy if exists "Public can read active categories" on public.categories;
drop policy if exists "Admins can manage categories" on public.categories;
create policy "Public can read active categories"
  on public.categories for select to anon, authenticated
  using (is_active);
create policy "Admins can manage categories"
  on public.categories for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Public can read active products" on public.products;
drop policy if exists "Admins can manage products" on public.products;
create policy "Public can read active products"
  on public.products for select to anon, authenticated
  using (
    is_active
    and exists (
      select 1
      from public.categories
      where categories.id = products.category
        and categories.is_active
    )
  );
create policy "Admins can manage products"
  on public.products for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can manage orders" on public.orders;
create policy "Admins can manage orders"
  on public.orders for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can manage payments" on public.payments;
create policy "Admins can manage payments"
  on public.payments for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Public can read store settings" on public.store_settings;
drop policy if exists "Admins can manage store settings" on public.store_settings;
create policy "Public can read store settings"
  on public.store_settings for select to anon, authenticated
  using (true);
create policy "Admins can manage store settings"
  on public.store_settings for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Promote a trusted account manually in the Supabase SQL Editor:
-- update public.profiles
-- set role = 'admin'
-- where id = (select id from auth.users where email = 'admin@example.com');
