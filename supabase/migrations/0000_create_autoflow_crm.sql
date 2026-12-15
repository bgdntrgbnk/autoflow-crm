-- AutoFlow CRM — повна схема бази даних
-- Запусти цей файл у Supabase SQL Editor щоб розгорнути проект з нуля.

-- ── Roles ────────────────────────────────────────────────────────────────────

create table if not exists public.user_roles (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid references auth.users(id) on delete cascade not null,
  role     text not null check (role = 'admin'),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all    on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

-- The first account to sign up becomes admin; later accounts get no role.
create or replace function public.grant_first_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
revoke execute on function public.grant_first_admin() from public, anon, authenticated;
create trigger on_auth_user_created_grant_first_admin
  after insert on auth.users for each row execute function public.grant_first_admin();

-- Convenience wrapper used by the app.
create or replace function public.is_crm_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  )
$$;
revoke execute on function public.is_crm_admin() from public, anon;
grant  execute on function public.is_crm_admin() to authenticated, service_role;

-- ── Cars ─────────────────────────────────────────────────────────────────────

create table if not exists public.cars (
  id           uuid    primary key default gen_random_uuid(),
  model        text    not null,
  plate_number text    not null unique,
  daily_rate   numeric(10,2) not null check (daily_rate >= 0),
  status       text    not null default 'available'
                 check (status in ('available', 'rented', 'maintenance'))
);
grant select, insert, update, delete on public.cars to authenticated;
grant all on public.cars to service_role;
alter table public.cars enable row level security;
create policy "Admins manage cars" on public.cars for all to authenticated
  using  ((select public.is_crm_admin()))
  with check ((select public.is_crm_admin()));

-- ── Bookings ─────────────────────────────────────────────────────────────────

create table if not exists public.bookings (
  id           uuid    primary key default gen_random_uuid(),
  car_id       uuid    not null references public.cars(id) on delete cascade,
  client_name  text    not null,
  client_phone text    not null,
  days         integer not null check (days > 0),
  total_price  numeric(12,2) not null check (total_price >= 0),
  status       text    not null default 'active'
                 check (status in ('active', 'completed')),
  created_at   timestamptz not null default now()
);
create index bookings_car_id_idx    on public.bookings (car_id);
create index bookings_created_at_idx on public.bookings (created_at desc);
grant select, insert, update, delete on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "Admins manage bookings" on public.bookings for all to authenticated
  using  ((select public.is_crm_admin()))
  with check ((select public.is_crm_admin()));

-- ── Seed data ────────────────────────────────────────────────────────────────

insert into public.cars (model, plate_number, daily_rate, status) values
  ('Toyota Camry 2023',      'AA 1234 KA', 65,  'available'),
  ('Volkswagen Tiguan 2022', 'KA 5678 BC', 80,  'available'),
  ('Tesla Model 3 2023',     'AA 7777 EV', 120, 'available'),
  ('Skoda Octavia 2021',     'BC 4321 HX', 50,  'available'),
  ('BMW X5 2022',            'AA 0001 BM', 150, 'maintenance'),
  ('Renault Duster 2022',    'AI 9090 OP', 45,  'available');
