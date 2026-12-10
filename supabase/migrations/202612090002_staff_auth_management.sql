alter table public.profiles
  add column if not exists active boolean not null default true;

-- Grant table-level access; the existing RLS policies continue to restrict
-- which profile rows authenticated clients may read or change.
grant select on public.hospitals, public.departments, public.doctors, public.appointments, public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant insert, update, delete on public.doctors to authenticated;
grant update on public.appointments to authenticated;
grant insert on public.feedback to authenticated;

create index if not exists profiles_staff_active_idx
  on public.profiles (role, active)
  where role = 'staff';
