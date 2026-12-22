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
('Pepsi','Pepsi flaske','drikke',1010,'#3d7fb8','img/pepsi-pepsi-flaske.jpg'),
('Pepsi','Pepsi glas','drikke',1020,'#3d7fb8','img/pepsi-pepsi-glas.jpg'),
('Pepsi','Pepsi Max flaske','drikke',1030,'#3d7fb8','img/pepsi-pepsi-max-flaske.jpg'),
('Pepsi','Pepsi Max glas','drikke',1040,'#3d7fb8','img/pepsi-pepsi-max-glas.jpg'),
('Pepsi','Pepsi Max dåse','drikke',1045,'#2b2b2b','img/pepsi-pepsi-max-daase.jpg'),
('Pepsi','Pepsi lemon','drikke',1050,'#f2d230','img/pepsi-pepsi-lemon.jpg'),
('Pepsi','Pepsi lime','drikke',1060,'#7cc242','img/pepsi-pepsi-lime.jpg'),
('Faxe Kondi','Appelsin','drikke',2010,'#f28a30','img/faxe-kondi-appelsin.jpg'),
('Faxe Kondi','Eksotik','drikke',2020,'#f07a3a','img/faxe-kondi-eksotik.jpg'),
('Faxe Kondi','Med sukker','drikke',2030,'#d63031','img/faxe-kondi-med-sukker.jpg'),
('Faxe Kondi','Uden sukker','drikke',2040,'#2b2b2b','img/faxe-kondi-uden-sukker.jpg'),
('Faxe Kondi','Glas med sukker','drikke',2050,'#d63031','img/faxe-kondi-glas-med-sukker.jpg'),
('Faxe Kondi','Glas uden sukker','drikke',2060,'#2b2b2b','img/faxe-kondi-glas-uden-sukker.jpg'),
('Faxe Kondi','Lemon','drikke',2070,'#f2d230','img/faxe-kondi-lemon.jpg'),
('Faxe Kondi','Pink','drikke',2080,'#ff5fa2','img/faxe-kondi-pink.jpg'),
('Booster','Original','drikke',3010,'#2fa84f','img/booster-original.jpg'),
('Booster','Red berry','drikke',3020,'#c0203a','img/booster-red-berry.jpg'),
('Booster','Citrusboost','drikke',3030,'#f2d230','img/booster-citrusboost.jpg'),
('Booster','Pineapple','drikke',3040,'#f2c230','img/booster-pineapple.jpg'),
('Booster','Twisted ice','drikke',3050,'#7fc8f0','img/booster-twisted-ice.jpg'),
('Booster','Energi','drikke',3060,'#1d1d1d','img/booster-energi.jpg'),
('Booster','Lemon','drikke',3070,'#f2d230','img/booster-lemon.jpg'),
('Red Bull','Red Bull','drikke',4010,'#3d7fb8','img/red-bull-red-bull.jpg'),
('Booster lille','Sort','drikke',5010,'#2b2b2b','img/booster-lille-sort.jpg'),
('Booster lille','Uden sukker','drikke',5020,'#2b2b2b','img/booster-lille-uden-sukker.jpg'),
('Booster lille','Med sukker','drikke',5030,'#d63031','img/booster-lille-med-sukker.jpg'),
('Cocio','Cocio','drikke',5525,'#3d7fb8','img/cocio-cocio.jpg'),
('Cocio','Cocio','drikke',6022,'#7a4a2a','img/cocio-smaa-brun.jpg'),
('Cocio','Ice Coffee Espresso','drikke',6030,'#7a4a2a','img/cocio-ice-coffee-espresso.jpg'),
('Cocio','Ice Coffee Vanilje','drikke',6040,'#e9dcc0','img/cocio-ice-coffee-vanilje.jpg'),
('Ice tea','Lemon','drikke',6520,'#f2d230','img/ice-tea-lemon.jpg'),
('Ice tea','Peach','drikke',7020,'#f5a05a','img/ice-tea-peach.jpg'),
('Faxe Kondi Sport','Grøn','drikke',8010,'#2fa84f','img/faxe-kondi-sport-groen.jpg'),
('Faxe Kondi Sport','Hvid','drikke',8020,'#e9e6df','img/faxe-kondi-sport-hvid.jpg'),
('Faxe Kondi Sport','Blå','drikke',8030,'#2f6fd6','img/faxe-kondi-sport-razz.jpg'),
('Tørst','Rød','drikke',9010,'#d63031','img/toerst-roed.jpg'),
('Tørst','Grøn','drikke',9020,'#2fa84f','img/toerst-groen.jpg'),
('Tørst','Lilla','drikke',9030,'#8e44ad','img/toerst-lilla.jpg'),
('Egekilde','Citrus','drikke',10010,'#f2d230','img/egekilde-citrus.jpg'),
('Egekilde','Hvid med brus','drikke',10020,'#e9e6df','img/egekilde-hvid.jpg'),
('Vitamindrik','Gul','drikke',11010,'#f2c230','img/vitamindrik-gul.jpg'),
('Vitamindrik','Orange','drikke',11020,'#f28a30','img/vitamindrik-orange.jpg'),
('Vitamindrik','Lilla','drikke',11030,'#8e44ad','img/vitamindrik-lilla.jpg'),
('Vitamindrik','Rød','drikke',11040,'#d63031','img/vitamindrik-roed.jpg'),
('Vitamindrik','Klar','drikke',11050,'#e9e6df','img/vitamindrik-klar.jpg'),
('Elektrolyt','Elektrolyt','drikke',12010,'#3d7fb8','img/elektrolyt-elektrolyt.jpg'),
('Arla Protein','Choko','drikke',13010,'#6b3f22','img/arla-protein-choko.jpg'),
('Arla Protein','Jordbær','drikke',13020,'#e0405a','img/arla-protein-jordbaer.jpg'),
('Juice og kakao','Blandet juice og kakao','drikke',14005,'#f28a30','img/mix-juice-kakao.jpg'),
('Juice og kakao','Æblejuice','drikke',14007,'#7cc242','img/juice-aeble.jpg'),
('Juice og kakao','Appelsinjuice','drikke',14010,'#f28a30','img/juice-appelsin.jpg'),
('Juice og kakao','Kakao','drikke',14015,'#7a4a2a','img/kakao-kakao.jpg'),
('Aqua d''Or','Appelsin','drikke',15010,'#f28a30','img/aqua-d-or-appelsin.jpg'),
('Aqua d''Or','Fersken','drikke',15020,'#f5a05a','img/aqua-d-or-fersken.jpg'),
('Frem','Blå','drikke',16010,'#2f6fd6','img/frem-blaa.jpg'),
('Frem','Abrikos','drikke',16020,'#f0a040','img/frem-abrikos.jpg'),
('Frem','Rød','drikke',16030,'#d63031','img/frem-roed.jpg'),
('Frem','Grøn','drikke',16040,'#2fa84f','img/frem-groen.jpg'),
('Frem','Ananas','drikke',16050,'#f2c230','img/frem-ananas.jpg'),
('Chips','Snack','slik',17010,'#b8603d','img/chips-snack.jpg'),
('Chips','Ostepops','slik',17020,'#b8603d','img/chips-ostepops.jpg'),
('Chips','American grill','slik',17030,'#b8603d','img/chips-american-grill.jpg'),
('Chips 2','Sour','slik',18010,'#b8603d','img/chips-2-sour.jpg'),
('Chips 2','Oste','slik',18020,'#b8603d','img/chips-2-oste.jpg'),
('Chips 2','Havsalt','slik',18030,'#b8603d','img/chips-2-havsalt.jpg'),
('Chips 2','America','slik',18040,'#b8603d','img/chips-2-america.jpg'),
('Chokolade','Blandet chokolade','slik',19005,'#7a4a2a','img/mix-chokolade.jpg'),
('Chokolade','KitKat','slik',19010,'#b8603d','img/chokolade-kitkat.jpg'),
('Chokolade','Snickers','slik',19020,'#7a4a2a','img/chokolade-snickers.jpg'),
('Chokolade','Mars','slik',19030,'#7a4a2a','img/chokolade-mars.jpg'),
('Chokolade','Twix','slik',19040,'#7a4a2a','img/chokolade-twix.jpg'),
('Chokolade','Lion','slik',19050,'#7a4a2a','img/chokolade-lion.jpg'),
('Chokolade','Yankie','slik',19060,'#7a4a2a','img/chokolade-yankie.jpg'),
('Chokolade','Holly','slik',19070,'#7a4a2a','img/chokolade-holly.jpg'),
('Chokolade','Dumle Snacks','slik',19080,'#7a4a2a','img/chokolade-dumle-snacks.jpg'),
('Chokolade','M&M''s Choco','slik',19090,'#7a4a2a','img/chokolade-mms-choco.jpg'),
('Chokolade','M&M''s Peanut','slik',19100,'#b8603d','img/chokolade-mms-peanut.jpg'),
('Slikposer','Blandede slikposer','slik',19505,'#b8603d','img/mix-slikposer.jpg'),
('Slikposer','Vingummi','slik',19510,'#b8603d','img/slik-vingummi.jpg'),
('Slikposer','Dracula','slik',19520,'#b8603d','img/slik-dracula.jpg'),
('Slikposer','Dumle pose','slik',19530,'#b8603d','img/slik-dumle-pose.jpg'),
('Slikposer','Werther''s','slik',19540,'#b8603d','img/slik-werther-s.jpg'),
('Slikposer','Lossepladsen','slik',19550,'#b8603d','img/slik-lossepladsen.jpg'),
('Slikposer','Matador mix','slik',19560,'#b8603d','img/slik-matador-mix.jpg'),
('Slikposer','Skipper mix','slik',19570,'#2f6fd6','img/slikposer-skipper-mix.jpg'),
('Slikposer','Nørregade','slik',19580,'#d98032','img/mix-noerregade.jpg'),
('Slikposer','Guld Karameller','slik',19590,'#7a4a2a','img/slikposer-guld-karameller.jpg'),
('Slikposer','Toffee lakrids','slik',19600,'#b8603d','img/toffee-og-dumle-toffee-lakrids.jpg'),
('Slikposer','Toffee blandet','slik',19610,'#b8603d','img/toffee-og-dumle-toffee-blandet.jpg'),
('Slikposer','Dumle','slik',19620,'#b8603d','img/toffee-og-dumle-dumle.jpg'),
('Slik','Spunk grøn','slik',19900,'#2fa84f','img/slik-spunk-groen.jpg'),
('Slik','Spunk sort','slik',19910,'#2b2b2b','img/slik-spunk-sort.jpg'),
('Slik','Super Flyers','slik',19920,'#2f6fd6','img/slik-super-flyers.jpg'),
('Konfekt mix','Konfekt mix','slik',21005,'#ff5fa2','img/konfekt-mix-konfekt-mix.jpg'),
('Konfekt mix','Original hit','slik',21010,'#b8603d','img/konfekt-mix-original-hit.jpg'),
('Konfekt mix','Klassisk mix','slik',21020,'#b8603d','img/konfekt-mix-klassisk-mix.jpg'),
('Konfekt mix','Lakrids','slik',21030,'#b8603d','img/konfekt-mix-lakrids.jpg'),
('Konfekt mix','Karamel hits','slik',21040,'#7a4a2a','img/konfekt-mix-karamel-hits.jpg'),
('Corny Big','Brun','slik',22010,'#7a4a2a','img/corny-big-brun.jpg'),
('Corny Big','Gul','slik',22020,'#f2c230','img/corny-big-gul.jpg'),
('Corny Big','Orange','slik',22030,'#f28a30','img/corny-big-orange.jpg'),
('Corny Big','Blå','slik',22040,'#2f6fd6','img/corny-big-blaa.jpg'),
('Stimorol','Lyserød','slik',23010,'#f49ac1','img/stimorol-lyseroed.jpg'),
('Stimorol','Sort','slik',23020,'#2b2b2b','img/stimorol-sort.jpg'),
('Stimorol','Rød','slik',23030,'#d63031','img/stimorol-roed.jpg'),
('Stimorol','Blå','slik',23040,'#2f6fd6','img/stimorol-blaa.jpg'),
('Stimorol','Grøn','slik',23050,'#2fa84f','img/stimorol-groen.jpg'),
('Fisherman''s Friend','Hvid','slik',24010,'#e9e6df','img/fisherman-s-friend-hvid.jpg'),
('Fisherman''s Friend','Blå','slik',24020,'#2f6fd6','img/fisherman-s-friend-blaa.jpg'),
('Fisherman''s Friend','Grøn','slik',24030,'#2fa84f','img/fisherman-s-friend-groen.jpg'),
('Fisherman''s Friend','Sort','slik',24040,'#2b2b2b','img/fisherman-s-friend-sort.jpg'),
('Fisherman''s Friend','Lyserød','slik',24050,'#ff5fa2','img/fisherman-s-friend-lyseroed.jpg'),
('Gajol','Blå','slik',25010,'#2f6fd6','img/gajol-blaa.jpg'),
('Gajol','Gul','slik',25020,'#f2c230','img/gajol-gul.jpg'),
('Gajol','Sort','slik',25030,'#2b2b2b','img/gajol-sort.jpg'),
('Gajol','Grøn','slik',25040,'#2fa84f','img/gajol-groen.jpg');

commit;
