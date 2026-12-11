create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- The first account to sign up becomes the admin; later accounts get no role.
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

create table public.cars (
  id uuid primary key default gen_random_uuid(),
  model text not null,
  license_plate text not null unique,
  daily_rate numeric(10,2) not null check (daily_rate >= 0),
  status text not null default 'available' check (status in ('available','rented','maintenance')),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.cars to authenticated;
grant all on public.cars to service_role;
alter table public.cars enable row level security;
create policy "Admins manage cars" on public.cars for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  days integer not null check (days > 0),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  status text not null default 'active' check (status in ('active','completed')),
  created_at timestamptz not null default now()
);
create index bookings_car_id_idx on public.bookings (car_id);
create index bookings_created_at_idx on public.bookings (created_at desc);
grant select, insert, update, delete on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "Admins manage bookings" on public.bookings for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- Books an available car in one step: total = days * daily_rate, car becomes rented.
create or replace function public.create_booking(
  _car_id uuid, _customer_name text, _customer_phone text, _days integer
) returns public.bookings language plpgsql security invoker set search_path = public as $$
declare
  _car public.cars;
  _booking public.bookings;
begin
  if _days is null or _days < 1 then raise exception 'days must be at least 1'; end if;
  if coalesce(trim(_customer_name), '') = '' or coalesce(trim(_customer_phone), '') = '' then
    raise exception 'customer name and phone are required';
  end if;
  select * into _car from public.cars where id = _car_id for update;
  if not found then raise exception 'car not found'; end if;
  if _car.status <> 'available' then raise exception 'car is not available'; end if;
  insert into public.bookings (car_id, customer_name, customer_phone, days, total_amount)
    values (_car_id, trim(_customer_name), trim(_customer_phone), _days, _days * _car.daily_rate)
    returning * into _booking;
  update public.cars set status = 'rented' where id = _car_id;
  return _booking;
end $$;
revoke execute on function public.create_booking(uuid, text, text, integer) from public, anon;
grant execute on function public.create_booking(uuid, text, text, integer) to authenticated, service_role;

-- When a car leaves the rented status, its active bookings are completed.
create or replace function public.complete_bookings_on_return()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if old.status = 'rented' and new.status <> 'rented' then
    update public.bookings set status = 'completed' where car_id = new.id and status = 'active';
  end if;
  return new;
end $$;
revoke execute on function public.complete_bookings_on_return() from public, anon;
create trigger cars_complete_bookings_on_return
  after update of status on public.cars for each row execute function public.complete_bookings_on_return();

insert into public.cars (model, license_plate, daily_rate, status) values
  ('Toyota Camry 2023', 'AA 1234 KA', 65, 'available'),
  ('Volkswagen Tiguan 2022', 'KA 5678 BC', 80, 'available'),
  ('Tesla Model 3 2023', 'AA 7777 EV', 120, 'available'),
  ('Skoda Octavia 2021', 'BC 4321 HX', 50, 'available'),
  ('BMW X5 2022', 'AA 0001 BM', 150, 'maintenance'),
  ('Renault Duster 2022', 'AI 9090 OP', 45, 'available');