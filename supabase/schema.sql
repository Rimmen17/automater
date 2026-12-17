-- Automater (Siemens vending refill). Lives in Krarim's Supabase project (where Rimbak lives
-- in schema rimbak since 2026-12-06), own tables only. Admins log in with an Onterra account and are
-- listed in public.automat_admins (supabase/admin-accounts.sql, run 2026-12-06).
-- Everyone with the link may read products. Receipts: each phone keeps its own, and since 2026-12-17
-- every receipt is also sent to automat_receipts for the admins (supabase/receipts.sql).
-- Only accounts in automat_admins (public.automat_is_admin()) may change products and images.
begin;

create table public.automat_products (
  id uuid primary key default gen_random_uuid(),
  group_name text not null check (char_length(group_name) between 1 and 60),
  name text not null check (char_length(name) between 1 and 60),
  category text not null check (category in ('drikke', 'slik')),
  sort integer not null default 0,
  color text check (color ~ '^#[0-9a-fA-F]{6}$'),
  image_url text check (char_length(image_url) <= 500),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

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

alter table public.automat_products enable row level security;

grant select on public.automat_products to anon, authenticated;
grant insert, update, delete on public.automat_products to authenticated;

create policy "automat products readable" on public.automat_products for select using (true);
create policy "automat products admin insert" on public.automat_products for insert to authenticated with check (public.automat_is_admin());
create policy "automat products admin update" on public.automat_products for update to authenticated using (public.automat_is_admin()) with check (public.automat_is_admin());
create policy "automat products admin delete" on public.automat_products for delete to authenticated using (public.automat_is_admin());

-- Pictures: public bucket, only the admin uploads or deletes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('automater', 'automater', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);
create policy "automater images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'automater' and public.automat_is_admin());
create policy "automater images admin update" on storage.objects for update to authenticated using (bucket_id = 'automater' and public.automat_is_admin());
create policy "automater images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'automater' and public.automat_is_admin());

insert into public.automat_products (group_name, name, category, sort, color, image_url) values
('Ice tea','Lemon','drikke',7010,'#f2d230','img/ice-tea-lemon.jpg'),
('Ice tea','Peach','drikke',7020,'#f5a05a','img/ice-tea-peach.jpg'),
('Fisherman''s Friend','Hvid','slik',24010,'#e9e6df','img/fisherman-s-friend-hvid.jpg'),
('Fisherman''s Friend','Blå','slik',24020,'#2f6fd6','img/fisherman-s-friend-blaa.jpg'),
('Fisherman''s Friend','Grøn','slik',24030,'#2fa84f','img/fisherman-s-friend-groen.jpg'),
('Fisherman''s Friend','Sort','slik',24040,'#2b2b2b','img/fisherman-s-friend-sort.jpg'),
('Corny Big','Brun','slik',22010,'#7a4a2a','img/corny-big-brun.jpg'),
('Corny Big','Gul','slik',22020,'#f2c230','img/corny-big-gul.jpg'),
('Corny Big','Orange','slik',22030,'#f28a30','img/corny-big-orange.jpg'),
('Corny Big','Blå','slik',22040,'#2f6fd6','img/corny-big-blaa.jpg'),
('Konfekt mix','Original hit','slik',21010,'#b8603d','img/konfekt-mix-original-hit.jpg'),
('Konfekt mix','Klassisk mix','slik',21020,'#b8603d','img/konfekt-mix-klassisk-mix.jpg'),
('Konfekt mix','Lakrids','slik',21030,'#b8603d','img/konfekt-mix-lakrids.jpg'),
('Konfekt mix','Dracula','slik',21040,'#b8603d',null),
('Chips','Snack','slik',17010,'#b8603d','img/chips-snack.jpg'),
('Chips','Ostepops','slik',17020,'#b8603d','img/chips-ostepops.jpg'),
('Chips','American grill','slik',17030,'#b8603d','img/chips-american-grill.jpg'),
('Stimorol','Lyserød','slik',23010,'#f49ac1','img/stimorol-lyseroed.jpg'),
('Stimorol','Sort','slik',23020,'#2b2b2b','img/stimorol-sort.jpg'),
('Stimorol','Rød','slik',23030,'#d63031','img/stimorol-roed.jpg'),
('Stimorol','Blå','slik',23040,'#2f6fd6','img/stimorol-blaa.jpg'),
('Stimorol','Grøn','slik',23050,'#2fa84f','img/stimorol-groen.jpg'),
('Vitamindrik','Gul','drikke',11010,'#f2c230','img/vitamindrik-gul.jpg'),
('Vitamindrik','Orange','drikke',11020,'#f28a30','img/vitamindrik-orange.jpg'),
('Vitamindrik','Lilla','drikke',11030,'#8e44ad',null),
('Booster','Original','drikke',3010,'#2fa84f','img/booster-bister-groen.jpg'),
('Booster','Red berry','drikke',3020,'#c0203a','img/booster-red-berry.jpg'),
('Booster','Citrusboost','drikke',3030,'#f2d230','img/booster-citrusboost.jpg'),
('Booster','Pineapple','drikke',3040,'#f2c230',null),
('Booster','Twisted ice','drikke',3050,'#7fc8f0',null),
('Booster','Energi','drikke',3060,'#1d1d1d','img/booster-energi.jpg'),
('Booster','Lemon','drikke',3070,'#f2d230',null),
('Booster lille','Sort','drikke',5010,'#2b2b2b','img/booster-lille-sort.jpg'),
('Booster lille','Uden sukker','drikke',5020,'#2b2b2b','img/booster-lille-uden-sukker.jpg'),
('Booster lille','Med sukker','drikke',5030,'#d63031','img/booster-lille-med-sukker.jpg'),
('Faxe Kondi Sport','Grøn','drikke',8010,'#2fa84f','img/faxe-kondi-sport-groen.jpg'),
('Faxe Kondi Sport','Hvid','drikke',8020,'#e9e6df',null),
('Faxe Kondi Sport','Blå','drikke',8030,'#2f6fd6','img/faxe-kondi-sport-blaa.jpg'),
('Egekilde','Citrus','drikke',10010,'#f2d230','img/egekilde-citrus.jpg'),
('Red Bull','Red Bull','drikke',4010,'#3d7fb8','img/red-bull-red-bull.jpg'),
('Cocio','Cocio','drikke',6010,'#3d7fb8','img/cocio-cocio.jpg'),
('Cocio','Små brun','drikke',6020,'#7a4a2a','img/cocio-smaa-brun.jpg'),
('Toffee og Dumle','Toffee lakrids','slik',20010,'#b8603d','img/toffee-og-dumle-toffee-lakrids.jpg'),
('Toffee og Dumle','Dumle','slik',20020,'#b8603d','img/toffee-og-dumle-dumle.jpg'),
('Toffee og Dumle','Toffee blandet','slik',20030,'#b8603d','img/toffee-og-dumle-toffee-blandet.jpg'),
('Tørst','Rød','drikke',9010,'#d63031','img/toerst-roed.jpg'),
('Tørst','Grøn','drikke',9020,'#2fa84f','img/toerst-groen.jpg'),
('Tørst','Lilla','drikke',9030,'#8e44ad','img/toerst-lilla.jpg'),
('Pepsi','Pepsi flaske','drikke',1010,'#3d7fb8','img/pepsi-pepsi-flaske.jpg'),
('Pepsi','Pepsi glas','drikke',1020,'#3d7fb8',null),
('Pepsi','Pepsi Max flaske','drikke',1030,'#3d7fb8','img/pepsi-pepsi-max-flaske.jpg'),
('Pepsi','Pepsi Max glas','drikke',1040,'#3d7fb8','img/pepsi-pepsi-max-glas.jpg'),
('Pepsi','Pepsi lemon','drikke',1050,'#f2d230','img/pepsi-pepsi-lemon.jpg'),
('Pepsi','Pepsi lime','drikke',1060,'#7cc242','img/pepsi-pepsi-lime.jpg'),
('Faxe Kondi','Appelsin','drikke',2010,'#f28a30','img/faxe-kondi-appelsin.jpg'),
('Faxe Kondi','Eksotik','drikke',2020,'#f07a3a','img/faxe-kondi-eksotik.jpg'),
('Faxe Kondi','Med sukker','drikke',2030,'#d63031','img/faxe-kondi-med-sukker.jpg'),
('Faxe Kondi','Uden sukker','drikke',2040,'#2b2b2b','img/faxe-kondi-uden-sukker.jpg'),
('Faxe Kondi','Glas med sukker','drikke',2050,'#d63031',null),
('Faxe Kondi','Glas uden sukker','drikke',2060,'#2b2b2b',null),
('Faxe Kondi','Lemon','drikke',2070,'#f2d230','img/faxe-kondi-lemon.jpg'),
('Faxe Kondi','Pink','drikke',2080,'#ff5fa2','img/faxe-kondi-pink.jpg'),
('Elektrolyt','Elektrolyt','drikke',12010,'#3d7fb8','img/elektrolyt-elektrolyt.jpg'),
('Aqua d''Or','Appelsin','drikke',15010,'#f28a30',null),
('Arla Protein','Choko','drikke',13010,'#6b3f22','img/arla-protein-choko.jpg'),
('Arla Protein','Jordbær','drikke',13020,'#e0405a','img/arla-protein-jordbaer.jpg'),
('Frem','Blå','drikke',16010,'#2f6fd6',null),
('Frem','Abrikos','drikke',16020,'#f0a040',null),
('Frem','Rød','drikke',16030,'#d63031',null),
('Frem','Grøn','drikke',16040,'#2fa84f',null),
('Frem','Ananas','drikke',16050,'#f2c230',null),
('Slik','KitKat','slik',19010,'#b8603d','img/slik-kitkat.jpg'),
('Slik','Vingummi','slik',19020,'#b8603d','img/slik-vingummi.jpg'),
('Slik','Dracula','slik',19030,'#b8603d',null),
('Slik','Dumle pose','slik',19040,'#b8603d','img/slik-dumle-pose.jpg'),
('Slik','Werther''s','slik',19050,'#b8603d','img/slik-werther-s.jpg'),
('Slik','Chokolade','slik',19060,'#b8603d',null),
('Slik','Spunk grøn','slik',19070,'#2fa84f','img/slik-spunk-groen.jpg'),
('Slik','Lossepladsen','slik',19080,'#b8603d','img/slik-lossepladsen.jpg'),
('Slik','Matador mix','slik',19090,'#b8603d','img/slik-matador-mix.jpg'),
('Kakao','Kakao','drikke',14010,'#7a4a2a','img/kakao-kakao.jpg'),
('Gajol','Blå','slik',25010,'#2f6fd6','img/gajol-blaa.jpg'),
('Gajol','Gul','slik',25020,'#f2c230',null),
('Gajol','Sort','slik',25030,'#2b2b2b',null),
('Gajol','Grøn','slik',25040,'#2fa84f',null),
('Chips 2','Sour','slik',18010,'#b8603d','img/chips-2-sour.jpg'),
('Chips 2','Oste','slik',18020,'#b8603d','img/chips-2-oste.jpg'),
('Chips 2','Havsalt','slik',18030,'#b8603d','img/chips-2-havsalt.jpg'),
('Chips 2','America','slik',18040,'#b8603d','img/chips-2-america.jpg');

commit;
