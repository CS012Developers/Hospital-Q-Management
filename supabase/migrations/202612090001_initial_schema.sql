create extension if not exists pgcrypto;

create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  name_kn text not null default '',
  address text not null default '',
  address_kn text not null default '',
  area text not null default '',
  area_kn text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text unique,
  role text not null check (role in ('patient', 'staff', 'admin')),
  username text unique,
  hospital_id uuid references public.hospitals(id) on delete set null,
  language text not null default 'en' check (language in ('en', 'kn')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  created_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  code text not null,
  name text not null,
  name_kn text not null default '',
  avg_consult_minutes integer not null default 10 check (avg_consult_minutes > 0),
  reported_delay_minutes integer not null default 0 check (reported_delay_minutes >= 0),
  room text not null default '',
  capacity integer not null default 12 check (capacity > 0),
  unique (hospital_id, code),
  unique (id, hospital_id)
);

alter table public.profiles
  add column if not exists department_id uuid references public.departments(id) on delete set null;

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  name text not null,
  name_kn text not null default '',
  specialization text not null default '',
  specialization_kn text not null default '',
  status text not null default 'Present' check (status in ('Present', 'Absent', 'On leave')),
  timings jsonb not null default '[{"from":"09:00","to":"13:00"},{"from":"16:00","to":"18:00"}]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  department_id uuid not null references public.departments(id) on delete restrict,
  doctor_id uuid not null references public.doctors(id) on delete restrict,
  appointment_date date not null,
  slot_time text not null check (slot_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  priority text not null default 'none' check (priority in ('none', 'elderly', 'pregnant', 'special_needs')),
  status text not null default 'booked' check (status in ('booked', 'waiting', 'called', 'in_consultation', 'completed', 'no_show', 'cancelled')),
  token_number integer not null check (token_number > 0),
  token_code text not null,
  travel_minutes integer not null default 20 check (travel_minutes >= 0),
  patient_age integer check (patient_age is null or patient_age between 1 and 120),
  reported_delay_minutes integer not null default 0 check (reported_delay_minutes >= 0),
  created_at timestamptz not null default now(),
  called_at timestamptz,
  completed_at timestamptz,
  no_show_at timestamptz,
  unique (hospital_id, department_id, appointment_date, token_number),
  unique (hospital_id, department_id, appointment_date, token_code),
  foreign key (department_id, hospital_id) references public.departments(id, hospital_id)
);

create table if not exists public.token_counters (
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,
  appointment_date date not null,
  last_number integer not null default 0,
  primary key (hospital_id, department_id, appointment_date)
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists appointments_queue_idx
  on public.appointments (hospital_id, department_id, appointment_date, status, slot_time, token_number);
create index if not exists appointments_patient_idx on public.appointments (patient_id, appointment_date desc);

create or replace function public.current_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.current_hospital_id()
returns uuid language sql stable security definer set search_path = public
as $$ select hospital_id from public.profiles where id = auth.uid() $$;

create or replace function public.current_department_id()
returns uuid language sql stable security definer set search_path = public
as $$ select department_id from public.profiles where id = auth.uid() $$;

alter table public.profiles enable row level security;
alter table public.hospitals enable row level security;
alter table public.departments enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;
alter table public.token_counters enable row level security;
alter table public.feedback enable row level security;

drop policy if exists "profiles read own, hospital staff, or admin" on public.profiles;
create policy "profiles read own, hospital staff, or admin" on public.profiles for select to authenticated
using (id = auth.uid() or public.current_role() = 'admin' or (public.current_role() = 'staff' and hospital_id = public.current_hospital_id()));
drop policy if exists "profiles update own preferences" on public.profiles;
create policy "profiles update own preferences" on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid() and role = public.current_role() and hospital_id is not distinct from public.current_hospital_id() and department_id is not distinct from public.current_department_id());
drop policy if exists "admin manages profiles" on public.profiles;
create policy "admin manages profiles" on public.profiles for all to authenticated
using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

drop policy if exists "authenticated reads hospitals" on public.hospitals;
create policy "authenticated reads hospitals" on public.hospitals for select to authenticated using (true);
drop policy if exists "admin manages hospitals" on public.hospitals;
create policy "admin manages hospitals" on public.hospitals for all to authenticated
using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
drop policy if exists "authenticated reads departments" on public.departments;
create policy "authenticated reads departments" on public.departments for select to authenticated using (true);
drop policy if exists "staff manages own hospital departments" on public.departments;
create policy "staff manages own hospital departments" on public.departments for all to authenticated
using (public.current_role() = 'admin' or (public.current_role() = 'staff' and hospital_id = public.current_hospital_id()))
with check (public.current_role() = 'admin' or (public.current_role() = 'staff' and hospital_id = public.current_hospital_id()));
drop policy if exists "authenticated reads doctors" on public.doctors;
create policy "authenticated reads doctors" on public.doctors for select to authenticated using (true);
drop policy if exists "staff manages own hospital doctors" on public.doctors;
create policy "staff manages own hospital doctors" on public.doctors for all to authenticated
using (public.current_role() = 'admin' or (public.current_role() = 'staff' and exists (select 1 from public.departments d where d.id = department_id and d.hospital_id = public.current_hospital_id())))
with check (public.current_role() = 'admin' or (public.current_role() = 'staff' and exists (select 1 from public.departments d where d.id = department_id and d.hospital_id = public.current_hospital_id())));

drop policy if exists "patients see own appointments" on public.appointments;
create policy "patients see own appointments" on public.appointments for select to authenticated
using (patient_id = auth.uid() or public.current_role() = 'admin' or (public.current_role() = 'staff' and hospital_id = public.current_hospital_id()));
drop policy if exists "patients create own appointments" on public.appointments;
create policy "patients create own appointments" on public.appointments for insert to authenticated
with check (patient_id = auth.uid() and public.current_role() = 'patient');
drop policy if exists "staff and admins update appointments" on public.appointments;
create policy "staff and admins update appointments" on public.appointments for update to authenticated
using (public.current_role() = 'admin' or (public.current_role() = 'staff' and hospital_id = public.current_hospital_id()))
with check (public.current_role() = 'admin' or (public.current_role() = 'staff' and hospital_id = public.current_hospital_id()));
drop policy if exists "staff and admins remove appointments" on public.appointments;
create policy "staff and admins remove appointments" on public.appointments for delete to authenticated
using (public.current_role() = 'admin' or (public.current_role() = 'staff' and hospital_id = public.current_hospital_id()));
drop policy if exists "token counters unavailable directly" on public.token_counters;
create policy "token counters unavailable directly" on public.token_counters for all to authenticated using (false) with check (false);

drop policy if exists "patients submit own feedback" on public.feedback;
create policy "patients submit own feedback" on public.feedback for insert to authenticated
with check (exists (select 1 from public.appointments a where a.id = appointment_id and a.patient_id = auth.uid() and a.status = 'completed'));
drop policy if exists "patients and staff read authorized feedback" on public.feedback;
create policy "patients and staff read authorized feedback" on public.feedback for select to authenticated
using (exists (select 1 from public.appointments a where a.id = appointment_id and (a.patient_id = auth.uid() or public.current_role() = 'admin' or (public.current_role() = 'staff' and a.hospital_id = public.current_hospital_id()))));

-- Table privileges are required in addition to RLS policies. These grants
-- expose only the operations currently used by the app; RLS still decides
-- which rows each authenticated user may read or modify.
grant select on public.hospitals, public.departments, public.doctors, public.appointments, public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant insert, update, delete on public.doctors to authenticated;
grant update on public.appointments to authenticated;
grant insert on public.feedback to authenticated;

create or replace function public.get_public_queue(p_appointment_date date)
returns table (
  id uuid, hospital_id uuid, department_id uuid, appointment_date date, slot_time text,
  priority text, status text, token_number integer, token_code text, reported_delay_minutes integer,
  created_at timestamptz
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.current_role() not in ('patient', 'staff', 'admin') then
    raise exception 'Sign in required';
  end if;
  return query select a.id, a.hospital_id, a.department_id, a.appointment_date, a.slot_time,
    a.priority, a.status, a.token_number, a.token_code, a.reported_delay_minutes, a.created_at
  from public.appointments a where a.appointment_date = p_appointment_date;
end;
$$;
revoke all on function public.get_public_queue(date) from public;
grant execute on function public.get_public_queue(date) to authenticated;

create or replace function public.create_appointment(
  p_hospital_id uuid, p_department_id uuid, p_doctor_id uuid,
  p_appointment_date date, p_slot_time text, p_priority text,
  p_travel_minutes integer default 20, p_patient_age integer default null
)
returns public.appointments language plpgsql security definer set search_path = public
as $$
declare
  next_number integer;
  dept_code text;
  created public.appointments;
begin
  if auth.uid() is null or public.current_role() <> 'patient' then raise exception 'Patient account required'; end if;
  if not exists (select 1 from public.departments d where d.id = p_department_id and d.hospital_id = p_hospital_id) then raise exception 'Department does not belong to this hospital'; end if;
  if not exists (select 1 from public.doctors d where d.id = p_doctor_id and d.department_id = p_department_id and d.status = 'Present') then raise exception 'Doctor is not available'; end if;
  insert into public.token_counters (hospital_id, department_id, appointment_date, last_number)
  values (p_hospital_id, p_department_id, p_appointment_date, 1)
  on conflict (hospital_id, department_id, appointment_date)
  do update set last_number = public.token_counters.last_number + 1
  returning last_number into next_number;
  select code into dept_code from public.departments where id = p_department_id;
  insert into public.appointments (patient_id, hospital_id, department_id, doctor_id, appointment_date, slot_time, priority, status, token_number, token_code, travel_minutes, patient_age)
  values (auth.uid(), p_hospital_id, p_department_id, p_doctor_id, p_appointment_date, p_slot_time, p_priority, 'waiting', next_number, dept_code || '-' || lpad(next_number::text, 3, '0'), p_travel_minutes, p_patient_age)
  returning * into created;
  return created;
end;
$$;
revoke all on function public.create_appointment(uuid, uuid, uuid, date, text, text, integer, integer) from public;
grant execute on function public.create_appointment(uuid, uuid, uuid, date, text, text, integer, integer) to authenticated;

create or replace function public.create_walk_in(
  p_patient_id uuid, p_hospital_id uuid, p_department_id uuid, p_doctor_id uuid,
  p_appointment_date date, p_slot_time text, p_patient_age integer default null
)
returns public.appointments language plpgsql security definer set search_path = public
as $$
declare next_number integer; dept_code text; created public.appointments;
begin
  if public.current_role() not in ('staff', 'admin') then raise exception 'Staff account required'; end if;
  if public.current_role() = 'staff' and p_hospital_id <> public.current_hospital_id() then raise exception 'Hospital access denied'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_patient_id and p.role = 'patient') then raise exception 'Patient profile required'; end if;
  if not exists (select 1 from public.departments d where d.id = p_department_id and d.hospital_id = p_hospital_id) then raise exception 'Department does not belong to this hospital'; end if;
  if not exists (select 1 from public.doctors d where d.id = p_doctor_id and d.department_id = p_department_id and d.status = 'Present') then raise exception 'Doctor is not available'; end if;
  insert into public.token_counters (hospital_id, department_id, appointment_date, last_number)
  values (p_hospital_id, p_department_id, p_appointment_date, 1)
  on conflict (hospital_id, department_id, appointment_date)
  do update set last_number = public.token_counters.last_number + 1
  returning last_number into next_number;
  select code into dept_code from public.departments where id = p_department_id;
  insert into public.appointments (patient_id, hospital_id, department_id, doctor_id, appointment_date, slot_time, priority, status, token_number, token_code, patient_age)
  values (p_patient_id, p_hospital_id, p_department_id, p_doctor_id, p_appointment_date, p_slot_time, 'none', 'waiting', next_number, dept_code || '-' || lpad(next_number::text, 3, '0'), p_patient_age)
  returning * into created;
  return created;
end;
$$;
revoke all on function public.create_walk_in(uuid, uuid, uuid, uuid, date, text, integer) from public;
grant execute on function public.create_walk_in(uuid, uuid, uuid, uuid, date, text, integer) to authenticated;

create or replace function public.set_appointment_status(p_appointment_id uuid, p_status text)
returns public.appointments language plpgsql security definer set search_path = public
as $$
declare updated public.appointments;
begin
  if p_status not in ('waiting', 'called', 'in_consultation', 'completed', 'no_show', 'cancelled') then
    raise exception 'Unsupported appointment status';
  end if;
  update public.appointments a
  set status = p_status,
      called_at = case when p_status = 'called' then coalesce(a.called_at, now()) else a.called_at end,
      completed_at = case when p_status = 'completed' then now() else a.completed_at end,
      no_show_at = case when p_status = 'no_show' then now() else a.no_show_at end
  where a.id = p_appointment_id
    and (
      public.current_role() = 'admin'
      or (public.current_role() = 'staff' and a.hospital_id = public.current_hospital_id())
      or (p_status = 'waiting' and a.patient_id = auth.uid() and a.status = 'no_show')
    )
  returning a.* into updated;
  if updated.id is null then raise exception 'Appointment not found or access denied'; end if;
  return updated;
end;
$$;
revoke all on function public.set_appointment_status(uuid, text) from public;
grant execute on function public.set_appointment_status(uuid, text) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.appointments;
exception when duplicate_object then null;
end $$;

-- Patients cannot read other patients' appointment rows under RLS. Send only
-- queue scope metadata so their clients know when to refresh the safe snapshot.
drop policy if exists "authenticated users receive queue refresh broadcasts" on realtime.messages;
create policy "authenticated users receive queue refresh broadcasts"
  on realtime.messages for select to authenticated
  using (
    extension = 'broadcast'
    and realtime.topic() = 'carequeue:queue-updates'
  );

create or replace function public.broadcast_queue_refresh()
returns trigger
language plpgsql
security definer
set search_path = public, realtime
as $$
begin
  perform realtime.send(
    jsonb_build_object(
      'hospital_id', case when tg_op = 'DELETE' then old.hospital_id else new.hospital_id end,
      'department_id', case when tg_op = 'DELETE' then old.department_id else new.department_id end,
      'appointment_date', case when tg_op = 'DELETE' then old.appointment_date::text else new.appointment_date::text end
    ),
    'queue_changed',
    'carequeue:queue-updates',
    true
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists appointments_queue_broadcast on public.appointments;
create trigger appointments_queue_broadcast
  after insert or update or delete on public.appointments
  for each row execute function public.broadcast_queue_refresh();

-- The seed script uses the server-only service_role key; table ownership alone
-- does not guarantee SQL privileges when tables were created in the SQL Editor.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.hospitals,
  public.profiles,
  public.departments,
  public.doctors,
  public.appointments,
  public.token_counters,
  public.feedback
to service_role;
