-- 2026-12-22: 28 new products, shared groups Chokolade, Slikposer, Juice og kakao, new pictures.
begin;
do $$ begin if (select count(*) from public.automat_products) <> 88 then raise exception 'expected 88 products'; end if; end $$;
update public.automat_products set image_url='img/pepsi-pepsi-flaske.jpg' where id='11e9cd87-0343-42dd-bef9-4b553381a3f8';
update public.automat_products set image_url='img/pepsi-pepsi-glas.jpg' where id='4800a2e6-4ebd-4a12-9895-7d78362bfe10';
update public.automat_products set image_url='img/pepsi-pepsi-max-flaske.jpg' where id='3adad17d-4711-49c7-b894-5e0391a7f052';
update public.automat_products set image_url='img/pepsi-pepsi-max-glas.jpg' where id='34b48af4-afe6-4dcc-a8af-588ff64c5310';
update public.automat_products set image_url='img/pepsi-pepsi-lemon.jpg' where id='3c4ac79c-27e6-4a24-85af-8ba16bb88f59';
update public.automat_products set image_url='img/pepsi-pepsi-lime.jpg' where id='55c926d9-d821-498e-9042-6dcd4b9d27a7';
update public.automat_products set image_url='img/faxe-kondi-appelsin.jpg' where id='b645dc86-1dc3-4229-b4f8-6ad56eef7f6d';
update public.automat_products set image_url='img/faxe-kondi-eksotik.jpg' where id='21cbdbd8-8fb2-4926-9eb4-e29d1644d520';
update public.automat_products set image_url='img/faxe-kondi-med-sukker.jpg' where id='efa8a585-cb52-4afb-95b2-d4771db1493e';
update public.automat_products set image_url='img/faxe-kondi-uden-sukker.jpg' where id='82cbba0b-455e-452f-b8de-2c40eba9c227';
update public.automat_products set image_url='img/faxe-kondi-glas-med-sukker.jpg' where id='fc0409ef-cc32-4b6b-89fb-6f653643dd25';
update public.automat_products set image_url='img/faxe-kondi-glas-uden-sukker.jpg' where id='912e17d9-b224-49ce-860f-597e4404bcea';
update public.automat_products set image_url='img/faxe-kondi-lemon.jpg' where id='6f3ee992-5167-4ddd-970d-d491cb5ec527';
update public.automat_products set image_url='img/faxe-kondi-pink.jpg' where id='440ed644-b063-4a0e-80fd-b0757c2c6a9e';
update public.automat_products set image_url='img/booster-original.jpg' where id='46f70804-cac1-4c3e-8c6d-a137e16e02eb';
update public.automat_products set image_url='img/booster-red-berry.jpg' where id='7720504f-8579-4198-849f-44e7d959a321';
update public.automat_products set image_url='img/booster-citrusboost.jpg' where id='ed8b0263-c53f-40ac-b7e6-df1f01acb925';
update public.automat_products set image_url='img/booster-pineapple.jpg' where id='143fb5b7-bcef-4964-a7f1-08eda4e5b99c';
update public.automat_products set image_url='img/booster-twisted-ice.jpg' where id='19800424-83f2-4c4e-bd32-e7bbef315705';
update public.automat_products set image_url='img/booster-energi.jpg' where id='86663582-3b94-483c-8e9e-3653a08dc374';
update public.automat_products set image_url='img/booster-lemon.jpg' where id='d684efeb-69df-4e30-a13c-3e00f8498bab';
update public.automat_products set image_url='img/red-bull-red-bull.jpg' where id='ee75a29b-60e0-4230-870d-2940d1941bab';
update public.automat_products set image_url='img/booster-lille-sort.jpg' where id='4b6c4356-52cb-4b37-8a84-6237015af5f8';
update public.automat_products set image_url='img/booster-lille-uden-sukker.jpg' where id='2400a193-abb6-4f31-9bdd-1ca9ba603c13';
update public.automat_products set image_url='img/booster-lille-med-sukker.jpg' where id='d7b7ebef-60cb-4117-896f-bd03add11a68';
update public.automat_products set image_url='img/cocio-cocio.jpg' where id='2602d722-9817-4e5f-a1e1-abc3201d1995';
update public.automat_products set image_url='img/cocio-smaa-brun.jpg' where id='80288a88-67e1-4f06-809c-790b1aca2188';
update public.automat_products set image_url='img/ice-tea-lemon.jpg' where id='516140f6-9b83-48fe-864b-e52d297f58e4';
update public.automat_products set image_url='img/ice-tea-peach.jpg' where id='abd7c11e-16fa-40f0-95ea-d3069946330d';
update public.automat_products set image_url='img/faxe-kondi-sport-groen.jpg' where id='ef776d0d-61bd-4d66-b844-7ff3cbdc2256';
update public.automat_products set image_url='img/faxe-kondi-sport-hvid.jpg' where id='52a8c266-3dc7-4d64-90ac-be27424f4896';
update public.automat_products set image_url='img/faxe-kondi-sport-razz.jpg' where id='a915c9f9-f9b0-4939-84c9-cee167ec0d00';
update public.automat_products set image_url='img/toerst-roed.jpg' where id='aae0420f-97f5-48a7-a0e7-d52d924290c3';
update public.automat_products set image_url='img/toerst-groen.jpg' where id='b24beda5-10ad-4529-9f61-cfce046df335';
update public.automat_products set image_url='img/toerst-lilla.jpg' where id='87cc7775-a99e-43b5-b7fc-18e8541e4f10';
update public.automat_products set image_url='img/egekilde-citrus.jpg' where id='4a55127b-73dc-4343-bf80-e2e2084cba55';
update public.automat_products set image_url='img/vitamindrik-gul.jpg' where id='0de5fe68-4121-486e-8f13-676f9151d275';
update public.automat_products set image_url='img/vitamindrik-orange.jpg' where id='a994e7a2-3b86-432c-923f-e74d3337ed63';
update public.automat_products set image_url='img/vitamindrik-lilla.jpg' where id='22436804-2920-43fc-b4ab-9722dba1ce83';
update public.automat_products set image_url='img/elektrolyt-elektrolyt.jpg' where id='6f0debd4-90bb-4ed8-b763-8ff013248524';
update public.automat_products set image_url='img/arla-protein-choko.jpg' where id='b157b410-925a-4a0c-a44d-6f810d24e7ee';
update public.automat_products set image_url='img/arla-protein-jordbaer.jpg' where id='8fba9df6-f4df-4023-80dd-1621e5bc930a';
update public.automat_products set image_url='img/kakao-kakao.jpg', group_name='Juice og kakao', sort=14015, active=true where id='ddf081d0-fe35-4edf-af52-b537ff70e0df';
update public.automat_products set image_url='img/aqua-d-or-appelsin.jpg' where id='be90a35c-092d-40bb-885c-61a027009fb5';
update public.automat_products set image_url='img/frem-blaa.jpg' where id='c33167d3-3fb6-415b-844c-2773b63e7ed2';
update public.automat_products set image_url='img/frem-abrikos.jpg' where id='010330d5-aa2b-49e8-b764-e2e820e601a3';
update public.automat_products set image_url='img/frem-roed.jpg' where id='5d2fa701-bf1a-4a0e-a867-6314614fef3d';
update public.automat_products set image_url='img/frem-groen.jpg' where id='b583281c-9c37-4bf4-8e4c-d325cdbbd68a';
update public.automat_products set image_url='img/frem-ananas.jpg' where id='1df343e1-e784-482d-8f0e-232e1d2f5085';
update public.automat_products set image_url='img/chips-snack.jpg' where id='1b0db5ce-f244-47f9-a1db-1dfbeb16d217';
update public.automat_products set image_url='img/chips-ostepops.jpg' where id='28bc4b40-0f4d-4ac1-bab1-62712e61ab92';
update public.automat_products set image_url='img/chips-american-grill.jpg' where id='1a832665-701a-4a64-b807-00961fb221a0';
update public.automat_products set image_url='img/chips-2-sour.jpg' where id='c132fb29-69bf-4947-894f-622ff73e31ce';
update public.automat_products set image_url='img/chips-2-oste.jpg' where id='7b95b079-9d31-408a-9d1a-2b90656d5e41';
update public.automat_products set image_url='img/chips-2-havsalt.jpg' where id='e5f9c3e6-e263-4272-8464-92675d43486d';
update public.automat_products set image_url='img/chips-2-america.jpg' where id='026c37ec-7720-4a41-97d6-91dea6763112';
update public.automat_products set image_url='img/chokolade-kitkat.jpg', group_name='Chokolade', sort=19010 where id='6f1bf4c1-41c2-4a62-94d8-f6f035d7416a';
update public.automat_products set image_url='img/slik-vingummi.jpg', group_name='Slikposer', sort=19510 where id='d49e77c6-2027-49a6-bfc0-cddfddc76d55';
update public.automat_products set image_url='img/slik-dracula.jpg', group_name='Slikposer', sort=19520 where id='de4cf89c-ff2c-4d16-ae59-acb140c5a3e9';
update public.automat_products set image_url='img/slik-dumle-pose.jpg', group_name='Slikposer', sort=19530 where id='1dedf864-1db8-4c15-918c-ff492206d480';
update public.automat_products set image_url='img/slik-werther-s.jpg', group_name='Slikposer', sort=19540 where id='5a070608-d303-4d99-b3b6-c895b3c7c325';
update public.automat_products set image_url='img/slik-spunk-groen.jpg', group_name='Slik', sort=19900 where id='43606ae8-9a71-468d-815a-6cebce664a73';
update public.automat_products set image_url='img/slik-lossepladsen.jpg', group_name='Slikposer', sort=19550 where id='34f9947e-55ad-4ccf-bcac-9d9d85e27347';
update public.automat_products set image_url='img/slik-matador-mix.jpg', group_name='Slikposer', sort=19560 where id='4755eabc-f717-4394-826a-56d141fbd6b3';
update public.automat_products set image_url='img/chokolade-mms-peanut.jpg', group_name='Chokolade', sort=19100, name='M&M''s Peanut' where id='fc5f826a-d799-4500-a84d-63665ecaec3e';
update public.automat_products set image_url='img/toffee-og-dumle-toffee-lakrids.jpg', group_name='Slikposer', sort=19600 where id='42879a4d-8ce9-4749-9048-0735b11c2179';
update public.automat_products set image_url='img/toffee-og-dumle-dumle.jpg', group_name='Slikposer', sort=19620, active=false where id='b66594be-2214-4373-8b77-e8d5ee27dc49';
update public.automat_products set image_url='img/toffee-og-dumle-toffee-blandet.jpg', group_name='Slikposer', sort=19610 where id='4a17ab88-ed98-4760-a67f-ab7358b615f6';
update public.automat_products set image_url='img/konfekt-mix-original-hit.jpg' where id='a4b37100-612f-4ddf-88cc-32e5f3dea34f';
update public.automat_products set image_url='img/konfekt-mix-klassisk-mix.jpg' where id='6b8136f0-8b98-43e1-b8c6-446403544b28';
update public.automat_products set image_url='img/konfekt-mix-lakrids.jpg' where id='a89e1486-b9f0-4038-bb07-64fc77e42a85';
update public.automat_products set image_url='img/corny-big-brun.jpg' where id='4d820a64-12ae-48be-a23e-2e2235b07e98';
update public.automat_products set image_url='img/corny-big-gul.jpg' where id='400e7266-f4a4-4660-8f6e-20126620e100';
update public.automat_products set image_url='img/corny-big-orange.jpg' where id='8d64e2fd-4a8b-4659-b442-688b1078be70';
update public.automat_products set image_url='img/corny-big-blaa.jpg' where id='e736a33c-c4b8-4ff5-bcee-d9b0e727f4db';
update public.automat_products set image_url='img/stimorol-lyseroed.jpg' where id='4c49c501-e012-45a4-8bbd-b9655cce32f3';
update public.automat_products set image_url='img/stimorol-sort.jpg' where id='7ffab463-96d5-45b7-8a7d-0b8e82fa8630';
update public.automat_products set image_url='img/stimorol-roed.jpg' where id='44f884e0-76ac-4cac-8edf-78225ec05089';
update public.automat_products set image_url='img/stimorol-blaa.jpg' where id='1fc1109a-7012-4c3c-9622-a2476b80f521';
update public.automat_products set image_url='img/stimorol-groen.jpg' where id='f8780f2b-1c02-4b5f-8afa-8a608052862c';
update public.automat_products set image_url='img/fisherman-s-friend-hvid.jpg' where id='2165795d-f535-4a50-8f9e-4d645347d5fe';
update public.automat_products set image_url='img/fisherman-s-friend-blaa.jpg' where id='e8dfd190-d385-41ce-939a-664d241f6135';
update public.automat_products set image_url='img/fisherman-s-friend-groen.jpg' where id='449a7aab-34c4-4b1f-b58c-87b94bb42e7b';
update public.automat_products set image_url='img/fisherman-s-friend-sort.jpg' where id='6cde56ff-6cee-4f60-a65b-9e40c6f499c2';
update public.automat_products set image_url='img/gajol-blaa.jpg' where id='0395d16e-2e60-47cf-860a-043b3daec5de';
update public.automat_products set image_url='img/gajol-gul.jpg' where id='440e1dc5-bbc1-46b9-8fd8-fce88d3613cd';
update public.automat_products set image_url='img/gajol-sort.jpg' where id='3171ad3b-5c94-4923-b8ed-2499bffcfcd4';
update public.automat_products set image_url='img/gajol-groen.jpg' where id='ecf991ca-2042-466c-be93-4aa62fc978e7';
insert into public.automat_products (group_name,name,category,sort,color,image_url) values
('Chokolade','Blandet chokolade','slik',19005,'#7a4a2a','img/mix-chokolade.jpg'),
('Chokolade','Snickers','slik',19020,'#7a4a2a','img/chokolade-snickers.jpg'),
('Chokolade','Mars','slik',19030,'#7a4a2a','img/chokolade-mars.jpg'),
('Chokolade','Twix','slik',19040,'#7a4a2a','img/chokolade-twix.jpg'),
('Chokolade','Lion','slik',19050,'#7a4a2a','img/chokolade-lion.jpg'),
('Chokolade','Yankie','slik',19060,'#7a4a2a','img/chokolade-yankie.jpg'),
('Chokolade','Holly','slik',19070,'#7a4a2a','img/chokolade-holly.jpg'),
('Chokolade','Dumle Snacks','slik',19080,'#7a4a2a','img/chokolade-dumle-snacks.jpg'),
('Chokolade','M&M''s Choco','slik',19090,'#7a4a2a','img/chokolade-mms-choco.jpg'),
('Slikposer','Blandede slikposer','slik',19505,'#b8603d','img/mix-slikposer.jpg'),
('Slikposer','Skipper mix','slik',19570,'#2f6fd6','img/slikposer-skipper-mix.jpg'),
('Slikposer','Nørregade','slik',19580,'#d98032','img/mix-noerregade.jpg'),
('Slikposer','Guld Karameller','slik',19590,'#7a4a2a','img/slikposer-guld-karameller.jpg'),
('Slik','Spunk sort','slik',19910,'#2b2b2b','img/slik-spunk-sort.jpg'),
('Slik','Super Flyers','slik',19920,'#2f6fd6','img/slik-super-flyers.jpg'),
('Juice og kakao','Blandet juice og kakao','drikke',14005,'#f28a30','img/mix-juice-kakao.jpg'),
('Juice og kakao','Æblejuice','drikke',14007,'#7cc242','img/juice-aeble.jpg'),
('Juice og kakao','Appelsinjuice','drikke',14010,'#f28a30','img/juice-appelsin.jpg'),
('Pepsi','Pepsi Max dåse','drikke',1045,'#2b2b2b','img/pepsi-pepsi-max-daase.jpg'),
('Aqua d''Or','Fersken','drikke',15020,'#f5a05a','img/aqua-d-or-fersken.jpg'),
('Egekilde','Hvid med brus','drikke',10020,'#e9e6df','img/egekilde-hvid.jpg'),
('Vitamindrik','Rød','drikke',11040,'#d63031','img/vitamindrik-roed.jpg'),
('Vitamindrik','Klar','drikke',11050,'#e9e6df','img/vitamindrik-klar.jpg'),
('Cocio','Ice Coffee Espresso','drikke',6030,'#7a4a2a','img/cocio-ice-coffee-espresso.jpg'),
('Cocio','Ice Coffee Vanilje','drikke',6040,'#e9dcc0','img/cocio-ice-coffee-vanilje.jpg'),
('Konfekt mix','Konfekt mix','slik',21005,'#ff5fa2','img/konfekt-mix-konfekt-mix.jpg'),
('Konfekt mix','Karamel hits','slik',21040,'#7a4a2a','img/konfekt-mix-karamel-hits.jpg'),
('Fisherman''s Friend','Lyserød','slik',24050,'#ff5fa2','img/fisherman-s-friend-lyseroed.jpg');
commit;
select count(*) as total, count(*) filter (where active) as visible from public.automat_products;
