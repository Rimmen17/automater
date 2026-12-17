-- 2026-12-17: every receipt is also sent to the shared table, so the admins see all of them
-- ("Totale kvitteringer") and how many of each product was sold this month, quarter and year
-- (Christian, 2026-12-17; replaces the 2026-12-06 decision to keep receipts only on the phone).
-- Phones still keep their own copy, so the app works without signal; unsent receipts wait on the
-- phone and go up when there is signal again.
-- Anyone with the link may add a receipt (no login, as before). Only Automater admins
-- (public.automat_is_admin()) can read or delete them. Nobody can change one after it is sent.
begin;

create table public.automat_receipts (
  id uuid primary key,                                  -- made on the phone, so a resend is a no-op
  created_at timestamptz not null check (created_at > '2026-01-01' and created_at < now() + interval '1 day'),
  items jsonb not null check (
    jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 200
    and pg_column_size(items) < 32000),
  received_at timestamptz not null default now()
);
create index automat_receipts_created_idx on public.automat_receipts (created_at desc);

alter table public.automat_receipts enable row level security;
revoke all on public.automat_receipts from anon, authenticated;
grant insert on public.automat_receipts to anon, authenticated;
grant select, delete on public.automat_receipts to authenticated;

create policy "automat receipts anyone adds" on public.automat_receipts
  for insert to anon, authenticated with check (true);
create policy "automat receipts admin reads" on public.automat_receipts
  for select to authenticated using (public.automat_is_admin());
create policy "automat receipts admin deletes" on public.automat_receipts
  for delete to authenticated using (public.automat_is_admin());

commit;

select count(*) as receipts from public.automat_receipts;
