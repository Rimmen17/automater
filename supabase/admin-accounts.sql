-- 2026-12-06: Automater gets its own admin login (Onterra account, name@onterra.example), separate from Rimbak.
-- Admins are listed in public.automat_admins; public.automat_is_admin() replaces rimbak.is_admin().
begin;

create table public.automat_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.automat_admins enable row level security;  -- no policies: only read through the function below

create function public.automat_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.automat_admins a where a.user_id = auth.uid());
$$;
revoke all on function public.automat_is_admin() from public;
grant execute on function public.automat_is_admin() to anon, authenticated;

drop policy "automat products admin insert" on public.automat_products;
drop policy "automat products admin update" on public.automat_products;
drop policy "automat products admin delete" on public.automat_products;
drop policy "automater images admin insert" on storage.objects;
drop policy "automater images admin update" on storage.objects;
drop policy "automater images admin delete" on storage.objects;

create policy "automat products admin insert" on public.automat_products for insert to authenticated with check (public.automat_is_admin());
create policy "automat products admin update" on public.automat_products for update to authenticated using (public.automat_is_admin()) with check (public.automat_is_admin());
create policy "automat products admin delete" on public.automat_products for delete to authenticated using (public.automat_is_admin());
create policy "automater images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'automater' and public.automat_is_admin());
create policy "automater images admin update" on storage.objects for update to authenticated using (bucket_id = 'automater' and public.automat_is_admin());
create policy "automater images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'automater' and public.automat_is_admin());

commit;
