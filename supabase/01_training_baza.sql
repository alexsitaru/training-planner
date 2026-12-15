-- =====================================================================
-- Training Planner – datele contului (antrenamente + exerciții cu desene)
-- Același proiect Supabase ca AutoLaZi, Caietul Meseriaș și Match Analyst (cont unic).
-- Un rând pe cont, ca la autolazi_data. Se poate rula din nou fără să șteargă date.
-- =====================================================================
create table if not exists public.tp_date (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,   -- {v, sessions:[], exercises:[], deleted:{id:ms}}
  updated_at timestamptz not null default now()
);
alter table public.tp_date enable row level security;

drop policy if exists "tp - citeste datele tale" on public.tp_date;
drop policy if exists "tp - adauga datele tale" on public.tp_date;
drop policy if exists "tp - modifica datele tale" on public.tp_date;
drop policy if exists "tp - sterge datele tale" on public.tp_date;
create policy "tp - citeste datele tale" on public.tp_date for select using (auth.uid() = user_id);
create policy "tp - adauga datele tale" on public.tp_date for insert with check (auth.uid() = user_id);
create policy "tp - modifica datele tale" on public.tp_date for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tp - sterge datele tale" on public.tp_date for delete using (auth.uid() = user_id);

-- data modificării o pune serverul; limită de mărime (desenele sunt mici, 5 MB ajung pentru sute de exerciții)
create or replace function public._tp_inainte() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if pg_column_size(new.data) > 5000000 then raise exception 'Date prea mari' using errcode = 'P0001'; end if;
  return new;
end; $$;
drop trigger if exists tp_inainte on public.tp_date;
create trigger tp_inainte before insert or update on public.tp_date
  for each row execute function public._tp_inainte();

-- Planul la aplicația 'training'. Planurile nu sunt pornite încă:
-- PERIOADA DE TEST: fără abonament, oricine are 'test' (tot deschis). La lansare se schimbă în 'free'.
create or replace function public.tp_info() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'plan', coalesce((select s.plan from app_subscriptions s where s.user_id = auth.uid() and s.app = 'training'
                      and (s.valid_until is null or s.valid_until > now())), 'test'),
    'valabil_pana', (select s.valid_until from app_subscriptions s where s.user_id = auth.uid() and s.app = 'training'
                      and (s.valid_until is null or s.valid_until > now())));
$$;
revoke all on function public.tp_info() from public, anon;
grant execute on function public.tp_info() to authenticated;
