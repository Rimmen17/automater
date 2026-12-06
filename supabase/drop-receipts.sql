-- 2026-12-06: receipts moved to each phone's local storage (Christian: only one person fills the
-- machines). The shared table and its open insert/delete rules are no longer needed.
drop table public.automat_receipts;
