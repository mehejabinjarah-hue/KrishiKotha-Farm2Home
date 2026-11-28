-- ============================================================================
-- KrishiKotha (কৃষিকথা) — 03_seed.sql
-- Idempotent seed data: 10 categories, 5 farmers, 43 produce items,
-- 84 pack variants, household reviews, and KRISHI100 coupon.
-- Run this third in the Supabase SQL Editor.
-- ============================================================================

-- 1. Categories (10 seeded Bangladeshi farm categories)
insert into public.categories (slug, name_en, name_bn, icon, sort_order, image_url) values
  ('fresh-vegetables', 'Fresh Vegetables', 'তাজা সবজি', 'nutrition', 1, '/images/products/deshi-tomato.jpg'),
  ('leafy-greens', 'Leafy Greens', 'শাক-পাতা', 'eco', 2, '/images/products/red-spinach-lal-shak.jpg'),
  ('seasonal-fruits', 'Seasonal Fruits', 'মৌসুমি ফল', 'bakery_dining', 3, '/images/products/himsagar-mango.jpg'),
  ('rice-grains', 'Rice & Grains', 'চাল ও শস্য', 'grain', 4, '/images/products/kalo-jeera-aromatic-rice.jpg'),
  ('pulses-lentils', 'Pulses & Lentils', 'ডাল ও ডালজাতীয়', 'rice_bowl', 5, '/images/products/deshi-masoor-dal.jpg'),
  ('natural-spices', 'Natural Spices', 'খাঁটি মসলা', 'local_fire_department', 6, '/images/products/bogura-turmeric-powder.jpg'),
  ('oil-honey-ghee', 'Mustard Oil, Honey & Ghee', 'তেল, মধু ও ঘি', 'water_drop', 7, '/images/products/cold-pressed-mustard-oil.jpg'),
  ('verified-organic', 'Verified Organic', 'অর্গানিক পণ্য', 'verified', 8, '/images/products/organic-deshi-tomato.jpg'),
  ('weekly-baskets', 'Weekly Baskets', 'সাপ্তাহিক ঝুড়ি', 'shopping_basket', 9, '/src/assets/images/regenerated_image_1795841190349.jpg'),
  ('ready-to-cook', 'Ready-to-Cook', 'কাটা ও ধোয়া সবজি', 'skillet', 10, '/src/assets/images/regenerated_image_1795840949410.jpg')
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_bn = excluded.name_bn,
  icon = excluded.icon,
  sort_order = excluded.sort_order,
  image_url = excluded.image_url;

-- 2. Partner Farmers (Sample partner growers for marketplace demonstration)
insert into public.farmers (slug, name_en, name_bn, district, upazila, specialty, years_farming, acres, story, quote, photo_url, is_verified) values
  (
    'karim-mia',
    'Karim Mia',
    'করিম মিয়া',
    'Bogura',
    'Shibganj',
    'Organic Deshi Tomatoes & Leafy Greens',
    18,
    5.20,
    'Karim Mia leads a 14-family organic cluster in Shibganj, Bogura. Using vermicompost and neem-leaf spray instead of synthetic pesticides, his plots supply crisp morning-picked red spinach, tomatoes, and potatoes directly to Dhaka families.',
    'When my tomatoes reach a Dhaka kitchen the very same morning, my family earns fair value without middlemen.',
    '/images/farmers/farmer-karim.jpg',
    true
  ),
  (
    'rahim-uddin',
    'Rahim Uddin',
    'রহিম উদ্দিন',
    'Rajshahi',
    'Charghat',
    'Charghat Deshi Tomatoes & Summer Gourds',
    14,
    3.80,
    'Farming along the Padma alluvial belt in Charghat, Rahim Uddin grows thin-skinned, tangy deshi tomatoes and tender bottle gourds irrigated with clean river water.',
    'Good soil needs patience. We never spray ripening chemicals—every tomato turns red on the vine.',
    '/images/farmers/farmer-rahim.jpg',
    true
  ),
  (
    'selina-begum',
    'Selina Begum',
    'সেলিনা বেগম',
    'Rangpur',
    'Mithapukur',
    'Trellis Pointed Gourd (Potol), Okra & Winter Greens',
    11,
    2.60,
    'Selina Begum manages a women-led safe-vegetable cooperative in Mithapukur, Rangpur. Her elevated bamboo trellises keep potol and bitter gourd off damp soil for spotless, chemical-free harvests.',
    'Together with nine neighbour women, we grade and pack our morning harvest before 6:30 AM.',
    '/images/farmers/farmer-selina.jpg',
    true
  ),
  (
    'mizanur-rahman',
    'Mizanur Rahman',
    'মিজানুর রহমান',
    'Dinajpur',
    'Chirirbandar',
    'Kalo Jeera, Chinigura Rice & Pabna Oilseeds',
    22,
    7.50,
    'Third-generation aromatic rice grower in Dinajpur partnering with Pabna wooden ghani cooperatives for cold-pressed mustard oil and sun-dried pulses.',
    'Traditional wooden ghani pressing keeps the sharp natural aroma of pure Bangladeshi mustard intact.',
    '/images/farmers/farmer-mizanur.jpg',
    true
  ),
  (
    'rafiqul-islam',
    'Rafiqul Islam',
    'রফিকুল ইসলাম',
    'Rajshahi',
    'Bagha',
    'Carbide-Free Himsagar & Amrapali Mangoes',
    16,
    4.40,
    'Orchard keeper in Bagha, Rajshahi practicing paper-bagging on the tree to protect Himsagar and Amrapali mangoes naturally from fruit flies without sprays.',
    'True Rajshahi Himsagar tastes of sunshine when allowed to mature naturally on the branch.',
    '/images/placeholder-farmer.svg',
    true
  )
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_bn = excluded.name_bn,
  district = excluded.district,
  upazila = excluded.upazila,
  specialty = excluded.specialty,
  years_farming = excluded.years_farming,
  acres = excluded.acres,
  story = excluded.story,
  quote = excluded.quote,
  photo_url = excluded.photo_url;

-- 3. Products & Variants (43 authentic Bangladeshi produce items)
do $$
declare
  c_veg uuid;
  c_leafy uuid;
  c_fruit uuid;
  c_rice uuid;
  c_pulse uuid;
  c_spice uuid;
  c_oil uuid;
  c_org uuid;
  c_basket uuid;
  c_ready uuid;

  f_karim uuid;
  f_rahim uuid;
  f_selina uuid;
  f_mizanur uuid;
  f_rafiqul uuid;

  p_id uuid;
begin
  select id into c_veg from public.categories where slug = 'fresh-vegetables';
  select id into c_leafy from public.categories where slug = 'leafy-greens';
  select id into c_fruit from public.categories where slug = 'seasonal-fruits';
  select id into c_rice from public.categories where slug = 'rice-grains';
  select id into c_pulse from public.categories where slug = 'pulses-lentils';
  select id into c_spice from public.categories where slug = 'natural-spices';
  select id into c_oil from public.categories where slug = 'oil-honey-ghee';
  select id into c_org from public.categories where slug = 'verified-organic';
  select id into c_basket from public.categories where slug = 'weekly-baskets';
  select id into c_ready from public.categories where slug = 'ready-to-cook';

  select id into f_karim from public.farmers where slug = 'karim-mia';
  select id into f_rahim from public.farmers where slug = 'rahim-uddin';
  select id into f_selina from public.farmers where slug = 'selina-begum';
  select id into f_mizanur from public.farmers where slug = 'mizanur-rahman';
  select id into f_rafiqul from public.farmers where slug = 'rafiqul-islam';

  -- Helper macro-like inserts using upsert on slug & sku

  -- 1. Organic Deshi Tomato (Featured Anchor - Trace ID #BD-BG-402-TM)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'organic-deshi-tomato', c_org, f_karim,
    'Organic Deshi Tomato', 'অর্গানিক দেশি টমেটো',
    'Sun-ripened, thin-skinned Bangladeshi deshi tomatoes grown with vermicompost in Shibganj, Bogura. Juicy and naturally tangy—ideal for daily curries, dal, and bhorta.',
    'বগুড়ার শিবগঞ্জে কেঁচো সার দিয়ে চাষ করা প্রাকৃতিক ও রসালো দেশি টমেটো। ভর্তা, ডাল ও দৈনন্দিন তরকারির জন্য সেরা।',
    '/images/products/organic-deshi-tomato.jpg',
    array['/images/products/organic-deshi-tomato.jpg', '/images/products/deshi-tomato.jpg', '/images/products/deshi-tomato-2.jpg'],
    'Bogura', 'Tejgaon Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 5:30 AM', 'organic',
    array['Verified Organic', 'Pesticide Free', 'Harvested Today'],
    'BD-BG-402-TM',
    '[
      {"time":"05:30 AM","title":"Hand-picked at peak vine ripeness","location":"Shibganj Plot #4, Bogura","details":"Harvested by Karim Mia using morning dew sorting."},
      {"time":"06:45 AM","title":"Graded, wiped & crate-packed","location":"Bogura Collection Hub","details":"Residue-free batch #BD-BG-402-TM sealed in breathable bamboo crates."},
      {"time":"08:15 AM","title":"Dispatched to Dhaka","location":"Tejgaon Cold-Chain Hub","details":"Loaded on morning express van for 11:00 AM Dhaka delivery slots."}
    ]'::jsonb,
    4.9, 128, 99, true, true
  )
  on conflict (slug) do update set
    image_url = excluded.image_url,
    gallery_urls = excluded.gallery_urls,
    harvested_today = excluded.harvested_today,
    trace_log = excluded.trace_log
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-ORG-TOM-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 65, 75, 42, true, 1),
    (p_id, 'KK-ORG-TOM-1000', '1 kg Family Pack', '১ কেজি ফ্যামিলি প্যাক', 1000, 120, 130, 28, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt, compare_at_price_bdt = excluded.compare_at_price_bdt;

  -- 2. Deshi Tomato (Charghat, Rajshahi)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'deshi-tomato', c_veg, f_rahim,
    'Deshi Tomato', 'দেশি টমেটো',
    'Tangy Padma-basin deshi tomatoes picked at dawn in Charghat, Rajshahi. Crisp flesh with rich natural acidity for authentic Bangladeshi cooking.',
    'রাজশাহীর চারঘাটে ভোরে তোলা টক-মিষ্টি স্বাদের দেশি টমেটো।',
    '/images/products/deshi-tomato.jpg',
    array['/images/products/deshi-tomato.jpg', '/images/products/deshi-tomato-2.jpg', '/images/products/organic-deshi-tomato.jpg'],
    'Rajshahi', 'Tejgaon Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 5:45 AM', 'pesticide_free',
    array['Pesticide Free', 'Harvested Today'],
    'BD-RJ-108-TM',
    '[
      {"time":"05:45 AM","title":"Picked from Padma silt plots","location":"Charghat, Rajshahi","details":"Selected by Rahim Uddin at natural red blush."},
      {"time":"07:10 AM","title":"Quality checked & packed","location":"Rajshahi Hub","details":"Packed in ventilated crates without waxing."}
    ]'::jsonb,
    4.8, 94, 95, true, true
  )
  on conflict (slug) do update set image_url = excluded.image_url, gallery_urls = excluded.gallery_urls
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-TOM-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 65, null, 50, true, 1),
    (p_id, 'KK-TOM-1000', '1 kg Family Pack', '১ কেজি ফ্যামিলি প্যাক', 1000, 120, 130, 35, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 3. Red Spinach (Lal Shak)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'red-spinach-lal-shak', c_leafy, f_karim,
    'Red Spinach (Lal Shak)', 'লাল শাক',
    'Tender crimson-leafed lal shak pulled with roots intact at sunrise in Bogura, washed in clean tube-well water and tied in jute twine.',
    'বগুড়ায় ভোরে তোলা কচি ও টাটকা লাল শাক, পরিষ্কার পানিতে ধুয়ে পাটের রশিতে বাঁধা।',
    '/images/products/red-spinach-lal-shak.jpg',
    array['/images/products/red-spinach-lal-shak.jpg'],
    'Bogura', 'Uttara Dispatch Hub', now() - interval '2 hours', true,
    'Harvested 5:15 AM', 'organic',
    array['Verified Organic', 'Harvested Today'],
    'BD-BG-215-LS',
    '[
      {"time":"05:15 AM","title":"Pulled fresh with morning dew","location":"Shibganj, Bogura","details":"Hand-bundled with biodegradable jute twine."},
      {"time":"06:30 AM","title":"Chilled & dispatched","location":"Bogura Collection Hub","details":"Misted with clean cold water for crispness."}
    ]'::jsonb,
    4.9, 112, 97, true, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-LAL-500', '500g Bundle', '৫০০ গ্রাম আঁটি', 500, 35, 45, 60, true, 1),
    (p_id, 'KK-LAL-1000', '1 kg Double Bundle', '১ কেজি ডাবল আঁটি', 1000, 65, 85, 30, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 4. Pointed Gourd (Potol)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'pointed-gourd-potol', c_veg, f_selina,
    'Pointed Gourd (Potol)', 'দেশি পটল',
    'Crisp, striped green trellis-grown potol from Mithapukur, Rangpur. Tender seeds and thin skin—ideal for potoler dolma, bhaji, or fish curry.',
    'রংপুরের মিঠাপুকুরের মাচায় চাষ করা কচি ও দাগহীন দেশি পটল।',
    '/images/products/pointed-gourd-potol.jpg',
    array['/images/products/pointed-gourd-potol.jpg'],
    'Rangpur', 'Uttara Dispatch Hub', now() - interval '4 hours', true,
    'Harvested 5:30 AM', 'pesticide_free',
    array['Pesticide Free', 'Harvested Today'],
    'BD-RP-311-PT',
    '[
      {"time":"05:30 AM","title":"Picked from bamboo trellises","location":"Mithapukur, Rangpur","details":"Graded for tender seed size by Selina Begum."}
    ]'::jsonb,
    4.8, 76, 92, true, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-PTL-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 45, 55, 48, true, 1),
    (p_id, 'KK-PTL-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 85, 100, 32, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 5. Tender Bottle Gourd (Lau)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'tender-bottle-gourd-lau', c_veg, f_rahim,
    'Tender Bottle Gourd (Lau)', 'কচি লাউ',
    'Sweet, soft-seeded pale green bottle gourd harvested fresh from Rajshahi trellises. Perfect for lau chingri, lau dal, and light summer curries.',
    'রাজশাহীর ক্ষেত থেকে তোলা মিষ্টি ও কচি লাউ, লাউ চিংড়ি ও ডালের জন্য আদর্শ।',
    '/images/products/tender-bottle-gourd-lau.jpg',
    array['/images/products/tender-bottle-gourd-lau.jpg'],
    'Rajshahi', 'Tejgaon Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 6:00 AM', 'gap_certified',
    array['Harvested Today', 'GAP Certified'],
    'BD-RJ-119-LA',
    '[{"time":"06:00 AM","title":"Cut fresh with tender stem","location":"Charghat, Rajshahi","details":"Nail-tested for tenderness before crating."}]'::jsonb,
    4.9, 89, 94, true, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-LAU-PC', 'Per Piece (~1.2 kg)', '১টি (~১.২ কেজি)', 1200, 55, 70, 40, true, 1)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 6. Himsagar Mango
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'himsagar-mango', c_fruit, f_rafiqul,
    'Himsagar Mango', 'হিমসাগর আম',
    'GI-tagged Rajshahi Himsagar mangoes from Bagha orchards—fiberless, deeply aromatic, and 100% carbide-free, naturally ripened in paddy straw.',
    'রাজশাহীর বাঘা বাগানের কার্বাইডমুক্ত ও আঁশবিহীন খাঁটি হিমসাগর আম।',
    '/images/products/himsagar-mango.jpg',
    array['/images/products/himsagar-mango.jpg'],
    'Rajshahi', 'Tejgaon Dispatch Hub', now() - interval '6 hours', true,
    'Picked Yesterday Evening', 'pesticide_free',
    array['GI Tagged Region', 'Naturally Ripened', 'Featured'],
    'BD-RJ-501-HM',
    '[{"time":"05:00 PM","title":"Orchard hand-harvested","location":"Bagha, Rajshahi","details":"Tree-bagged mangoes packed in ventilated cartons."}]'::jsonb,
    5.0, 214, 100, true, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-HM-1000', '1 kg Box', '১ কেজি বক্স', 1000, 135, 150, 55, true, 1),
    (p_id, 'KK-HM-3000', '3 kg Family Crate', '৩ কেজি ফ্যামিলি ক্রেট', 3000, 390, 440, 22, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 7. Kalo Jeera Aromatic Rice
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'kalo-jeera-aromatic-rice', c_rice, f_mizanur,
    'Kalo Jeera Aromatic Rice', 'কালোজিরা সুগন্ধি চাল',
    'Slender, intensely fragrant aged Dinajpur Kalo Jeera polao rice—unpolished and single-origin milled for biriyani, khichuri, and payesh.',
    'দিনাজপুরের খাঁটি ও সুগন্ধি কালোজিরা পোলাও চাল—পোলাও, খিচুড়ি ও পায়েসের জন্য অতুলনীয়।',
    '/images/products/kalo-jeera-aromatic-rice.jpg',
    array['/images/products/kalo-jeera-aromatic-rice.jpg'],
    'Dinajpur', 'Uttara Dispatch Hub', now() - interval '2 days', false,
    'Milled Fresh Weekly', 'conventional_verified',
    array['GI Tagged Region', 'Single Origin'],
    'BD-DJ-604-KJ',
    '[{"time":"09:00 AM","title":"Single-origin husking & sieving","location":"Chirirbandar Mill, Dinajpur","details":"Packed in moisture-safe food-grade bags."}]'::jsonb,
    4.9, 146, 93, true, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-KJ-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 145, 160, 70, true, 1),
    (p_id, 'KK-KJ-2000', '2 kg Family Pack', '২ কেজি প্যাক', 2000, 280, 310, 40, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 8. Cold-Pressed Mustard Oil
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'cold-pressed-mustard-oil', c_oil, f_mizanur,
    'Cold-Pressed Mustard Oil', 'কাঠের ঘানি সরিষার তেল',
    'First-press pure Pabna mustard oil extracted slowly in traditional wooden ghani mills—rich pungent aroma with zero chemical solvents or blending.',
    'পাবনার দেশি সরিষা থেকে কাঠের ঘানিতে ভাঙানো ১০০% খাঁটি ও ঝাঁঝালো সরিষার তেল।',
    '/images/products/cold-pressed-mustard-oil.jpg',
    array['/images/products/cold-pressed-mustard-oil.jpg'],
    'Pabna', 'Tejgaon Dispatch Hub', now() - interval '1 day', false,
    'Pressed This Week', 'organic',
    array['Cold-Pressed', 'Lab Tested', 'Featured'],
    'BD-PB-701-MO',
    '[{"time":"07:00 AM","title":"Slow wooden-ghani extraction","location":"Pabna Cooperative Mill","details":"Filtered naturally through cotton cloth without heat."}]'::jsonb,
    4.9, 168, 96, true, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-OIL-500', '500ml Bottle', '৫০০ মি.লি. বোতল', 500, 170, 190, 45, true, 1),
    (p_id, 'KK-OIL-1000', '1L Glass Bottle', '১ লিটার বোতল', 1000, 330, 365, 25, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 9. Bogura Red Potatoes
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'bogura-red-potatoes', c_veg, f_karim,
    'Bogura Red Potatoes', 'বগুড়ার লাল আলু',
    'Creamy, thin-skinned Bogura red deshi potatoes—naturally sweet and firm for aloo bhorta, curries, and daily kitchen use.',
    'বগুড়ার বিখ্যাত লাল দেশি আলু—ভর্তা ও তরকারির জন্য অসাধারণ স্বাদ।',
    '/images/products/bogura-red-potatoes.jpg',
    array['/images/products/bogura-red-potatoes.jpg'],
    'Bogura', 'Uttara Dispatch Hub', now() - interval '8 hours', true,
    'Harvested Today', 'gap_certified',
    array['Harvested Today', 'Weekly Basket Staple'],
    'BD-BG-102-RP',
    '[{"time":"06:00 AM","title":"Dug & brushed clean","location":"Shibganj, Bogura","details":"Soil-brushed without chemical wash."}]'::jsonb,
    4.8, 105, 91, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-POT-2000', '2 kg Pack', '২ কেজি প্যাক', 2000, 80, 95, 65, true, 1),
    (p_id, 'KK-POT-5000', '5 kg Sack', '৫ কেজি বস্তা', 5000, 190, 225, 24, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 10. Pabna Country Onions
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'pabna-country-onions', c_veg, f_mizanur,
    'Pabna Country Onions', 'পাবনার দেশি পেঁয়াজ',
    'Pungent, firm sun-cured country onions from Pabna—high dry matter for rich gravies and longer kitchen shelf life.',
    'পাবনার ঝাঁঝালো ও টাটকা দেশি পেঁয়াজ, ঘন ঝোলের জন্য সেরা।',
    '/images/products/pabna-country-onions.jpg',
    array['/images/products/pabna-country-onions.jpg'],
    'Pabna', 'Tejgaon Dispatch Hub', now() - interval '12 hours', false,
    'Cured 12h Ago', 'conventional_verified',
    array['Weekly Basket Staple'],
    'BD-PB-114-ON',
    '[{"time":"07:30 AM","title":"Sorted & graded","location":"Sujanagar, Pabna","details":"Dry outer skins preserved for freshness."}]'::jsonb,
    4.8, 98, 90, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-ONI-1500', '1.5 kg Pack', '১.৫ কেজি প্যাক', 1500, 110, 125, 55, true, 1),
    (p_id, 'KK-ONI-3000', '3 kg Family Pack', '৩ কেজি প্যাক', 3000, 215, 245, 25, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 11. Green Chili + Cilantro
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'green-chili-cilantro', c_veg, f_selina,
    'Green Chili + Cilantro', 'কাঁচা মরিচ ও ধনেপাতা',
    'Fragrant spicy Bogura green chilies paired with fresh morning-cut cilantro—every Bangladeshi kitchen''s essential daily combo.',
    'ঝাল দেশি কাঁচা মরিচ ও সুগন্ধি ধনেপাতার দৈনন্দিন কম্বো প্যাক।',
    '/images/products/green-chili-cilantro.jpg',
    array['/images/products/green-chili-cilantro.jpg'],
    'Rangpur', 'Uttara Dispatch Hub', now() - interval '2 hours', true,
    'Harvested 5:30 AM', 'pesticide_free',
    array['Harvested Today', 'Pesticide Free'],
    'BD-RP-120-GC',
    '[{"time":"05:30 AM","title":"Picked fresh together","location":"Mithapukur, Rangpur","details":"Packed in ventilated kraft pouches."}]'::jsonb,
    4.9, 84, 88, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-GCC-250', '250g Combo Pack', '২৫০ গ্রাম কম্বো', 250, 45, 55, 70, true, 1)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 12. Winter Cauliflower (Fulkopi)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'winter-cauliflower-fulkopi', c_veg, f_karim,
    'Fresh Cauliflower (Fulkopi)', 'তাজা ফুলকপি',
    'Tight, creamy-white cauliflower heads wrapped in crisp protective green leaves—harvested early morning in Bogura.',
    'বগুড়ার ক্ষেত থেকে তোলা টাটকা ও আঁটসাঁট ফুলকপি।',
    '/images/products/winter-cauliflower-fulkopi.jpg',
    array['/images/products/winter-cauliflower-fulkopi.jpg'],
    'Bogura', 'Tejgaon Dispatch Hub', now() - interval '4 hours', true,
    'Harvested 5:45 AM', 'gap_certified',
    array['Harvested Today'],
    'BD-BG-122-FK',
    '[{"time":"05:45 AM","title":"Cut with outer leaves","location":"Shibganj, Bogura","details":"Outer leaves stay on to protect curd freshness."}]'::jsonb,
    4.8, 61, 82, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-FK-PC', 'Per Piece (~700g)', '১ পিস (~৭০০ গ্রাম)', 700, 50, 65, 38, true, 1)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 13. Country Cucumber (Shosha)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'country-cucumber-shosha', c_veg, f_selina,
    'Country Cucumber (Shosha)', 'দেশি শসা',
    'Crunchy, cooling Bangladeshi salad cucumbers picked fresh at dawn—sweet flesh without bitterness.',
    'সকালে তোলা কচকচে ও মিষ্টি দেশি শসা, সালাদের জন্য সেরা।',
    '/images/products/country-cucumber-shosha.jpg',
    array['/images/products/country-cucumber-shosha.jpg'],
    'Narsingdi', 'Tejgaon Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 6:00 AM', 'pesticide_free',
    array['Harvested Today', 'Pesticide Free'],
    'BD-NS-126-SH',
    '[{"time":"06:00 AM","title":"Morning vine harvest","location":"Narsingdi Cluster","details":"Dispatched direct to Dhaka hubs."}]'::jsonb,
    4.7, 52, 79, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-SH-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 40, 50, 50, true, 1),
    (p_id, 'KK-SH-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 75, 90, 28, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 14. Swarupkathi Guava
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'swarupkathi-guava', c_fruit, f_rafiqul,
    'Swarupkathi Guava (Peyara)', 'স্বরূপকাঠির পেয়ারা',
    'Crisp, aromatic Bangladeshi guavas packed with vitamin C—hand-picked at crunchy semi-ripe perfection.',
    'টাটকা ও মচমচে দেশি পেয়ারা, ভিটামিন সি-সমৃদ্ধ।',
    '/images/products/swarupkathi-guava.jpg',
    array['/images/products/swarupkathi-guava.jpg'],
    'Jessore', 'Tejgaon Dispatch Hub', now() - interval '6 hours', true,
    'Harvested Today', 'pesticide_free',
    array['Pesticide Free'],
    'BD-JS-308-GV',
    '[{"time":"05:30 AM","title":"Picked with stem & leaf","location":"Jessore Orchard","details":"Cushioned in paper liners."}]'::jsonb,
    4.8, 67, 81, false, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-GV-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 95, 110, 40, true, 1)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 15. Deshi Masoor Dal
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'deshi-masoor-dal', c_pulse, f_mizanur,
    'Deshi Red Lentils (Masoor Dal)', 'দেশি মসুর ডাল',
    'Small-grain Bangladeshi deshi masoor dal from Pabna & Faridpur—cooks fast into creamy, nutty everyday dal.',
    'দেশি ছোট দানার মসুর ডাল, দ্রুত সেদ্ধ হয় ও অসাধারণ স্বাদ।',
    '/images/products/deshi-masoor-dal.jpg',
    array['/images/products/deshi-masoor-dal.jpg'],
    'Pabna', 'Tejgaon Dispatch Hub', now() - interval '3 days', false,
    'Sun-Dried Batch', 'conventional_verified',
    array['Unpolished', 'Zero Dye'],
    'BD-PB-410-MD',
    '[{"time":"10:00 AM","title":"Stone-cleaned & packed","location":"Pabna Pulse Mill","details":"Zero artificial oil polishing."}]'::jsonb,
    4.9, 91, 87, false, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-MD-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 75, 85, 80, true, 1),
    (p_id, 'KK-MD-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 145, 160, 50, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 16. Sona Moong Dal
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'sona-moong-dal', c_pulse, f_mizanur,
    'Sona Moong Dal', 'সোনামুগ ডাল',
    'Aromatic golden Sona Moong dal from Barishal-Faridpur riverine fields—fragrant when dry-roasted for bhuna khichuri and fish head dal.',
    'সুগন্ধি ও খাঁটি সোনামুগ ডাল—ভুনা খিচুড়ি ও মুড়িঘণ্টের জন্য সেরা।',
    '/images/products/sona-moong-dal.jpg',
    array['/images/products/sona-moong-dal.jpg'],
    'Pabna', 'Tejgaon Dispatch Hub', now() - interval '4 days', false,
    'Sun-Dried Batch', 'conventional_verified',
    array['Unpolished'],
    'BD-PB-415-MG',
    '[{"time":"11:00 AM","title":"Winnowed & packed","location":"Pabna Hub","details":"Clean, stone-free golden moong."}]'::jsonb,
    4.9, 64, 83, false, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-MG-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 95, 110, 60, true, 1),
    (p_id, 'KK-MG-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 185, 210, 35, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 17. Sun-Dried Turmeric Powder
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'bogura-turmeric-powder', c_spice, f_karim,
    'Sun-Dried Turmeric Powder', 'খাঁটি হলুদ গুঁড়া',
    'Single-origin Bogura turmeric rhizomes boiled, sun-dried on bamboo mats, and cold-ground—deep golden color with zero lead chromate or fillers.',
    'বগুড়ার খাঁটি কাঁচা হলুদ রোদে শুকিয়ে ভাঙানো ১০০% ভেজালমুক্ত হলুদ গুঁড়া।',
    '/images/products/bogura-turmeric-powder.jpg',
    array['/images/products/bogura-turmeric-powder.jpg'],
    'Bogura', 'Uttara Dispatch Hub', now() - interval '2 days', false,
    'Freshly Milled', 'organic',
    array['Lab Tested', 'Verified Organic'],
    'BD-BG-520-TP',
    '[{"time":"08:00 AM","title":"Cold-ground in small batches","location":"Bogura Spice Mill","details":"Tested free of synthetic colorants."}]'::jsonb,
    5.0, 102, 91, true, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-TP-200', '200g Jar Pack', '২০০ গ্রাম প্যাক', 200, 95, 110, 65, true, 1),
    (p_id, 'KK-TP-500', '500g Family Pack', '৫০০ গ্রাম প্যাক', 500, 220, 250, 35, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 18. Panchagarh Red Chili Powder
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'bogura-chili-powder', c_spice, f_selina,
    'Sun-Dried Red Chili Powder', 'খাঁটি লাল মরিচ গুঁড়া',
    'Vibrant sun-dried Bogura-Rangpur red chilies ground with seeds for balanced heat and rich curry color without brick dust or dyes.',
    'রোদে শুকানো দেশি লাল মরিচ থেকে ভাঙানো ভেজালমুক্ত মরিচ গুঁড়া।',
    '/images/products/bogura-chili-powder.jpg',
    array['/images/products/bogura-chili-powder.jpg'],
    'Rangpur', 'Uttara Dispatch Hub', now() - interval '2 days', false,
    'Freshly Milled', 'pesticide_free',
    array['Lab Tested', 'Zero Dye'],
    'BD-RP-524-CP',
    '[{"time":"09:00 AM","title":"Stem-removed & ground","location":"Rangpur Spice Unit","details":"Airtight zip-lock pouch."}]'::jsonb,
    4.9, 77, 84, false, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-CP-200', '200g Pouch', '২০০ গ্রাম পাউচ', 200, 110, 130, 55, true, 1),
    (p_id, 'KK-CP-500', '500g Family Pack', '৫০০ গ্রাম প্যাক', 500, 260, 300, 25, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 19. Whole Cumin Seeds
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'whole-cumin-seeds', c_spice, f_mizanur,
    'Whole Cumin Seeds (Jira)', 'আস্ত জিরা',
    'Clean, oil-rich whole cumin seeds ideal for tempering dal, bhaja jira masala, and roast curries.',
    'সুগন্ধি ও পরিষ্কার আস্ত জিরা—ডাল বাগার ও ভাজা মসলার জন্য উপযুক্ত।',
    '/images/products/whole-cumin-seeds.jpg',
    array['/images/products/whole-cumin-seeds.jpg'],
    'Dinajpur', 'Tejgaon Dispatch Hub', now() - interval '3 days', false,
    'Cleaned Batch', 'conventional_verified',
    array['High Aroma'],
    'BD-DJ-529-CM',
    '[{"time":"10:30 AM","title":"Triple-sieved for purity","location":"Dinajpur Spice Hub","details":"Packed in moisture-barrier pouches."}]'::jsonb,
    4.8, 49, 74, false, false
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-CM-100', '100g Pack', '১০০ গ্রাম প্যাক', 100, 125, 140, 70, true, 1),
    (p_id, 'KK-CM-250', '250g Pack', '২৫০ গ্রাম প্যাক', 250, 295, 330, 35, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 20. Fresh Ginger (Ada)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'fresh-ginger-ada', c_spice, f_selina,
    'Rangpur Deshi Ginger (Ada)', 'রংপুরের দেশি আদা',
    'Spicy, fiber-light Rangpur deshi ginger rhizomes—unbleached and bursting with natural essential oil.',
    'ব্লিচমুক্ত ঝাঁঝালো ও সুগন্ধি রংপুরের দেশি আদা।',
    '/images/products/fresh-ginger-ada.jpg',
    array['/images/products/fresh-ginger-ada.jpg'],
    'Rangpur', 'Uttara Dispatch Hub', now() - interval '10 hours', true,
    'Harvested Today', 'pesticide_free',
    array['Pesticide Free'],
    'BD-RP-535-AD',
    '[{"time":"06:15 AM","title":"Washed & air-dried","location":"Mithapukur, Rangpur","details":"No chemical bleaching."}]'::jsonb,
    4.8, 58, 78, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-AD-250', '250g Pack', '২৫০ গ্রাম প্যাক', 250, 65, 75, 65, true, 1),
    (p_id, 'KK-AD-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 125, 145, 35, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 21. Deshi Garlic (Roshun)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'deshi-garlic-roshun', c_spice, f_rahim,
    'Natore Deshi Garlic (Roshun)', 'নাটোরের দেশি রসুন',
    'Compact, intensely aromatic Bangladeshi deshi garlic bulbs from Natore-Rajshahi—far richer flavor than imported large garlic.',
    'নাটোর-রাজশাহীর তীব্র সুগন্ধি ও খাঁটি দেশি রসুন।',
    '/images/products/deshi-garlic-roshun.jpg',
    array['/images/products/deshi-garlic-roshun.jpg'],
    'Rajshahi', 'Tejgaon Dispatch Hub', now() - interval '1 day', false,
    'Sun-Cured Batch', 'conventional_verified',
    array['Deshi Variety'],
    'BD-RJ-540-GR',
    '[{"time":"08:30 AM","title":"Cured & bundled","location":"Rajshahi Hub","details":"Firm cloves with natural purple-white skin."}]'::jsonb,
    4.8, 71, 82, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-GR-250', '250g Pack', '২৫০ গ্রাম প্যাক', 250, 60, 70, 75, true, 1),
    (p_id, 'KK-GR-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 115, 130, 40, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 22. Organic Bitter Gourd (Korola)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'organic-bitter-gourd-korola', c_org, f_karim,
    'Organic Bitter Gourd (Korola)', 'অর্গানিক করলা',
    'Deep green, ridged organic korola picked young in Bogura—crisp texture for korola bhaji or shukto.',
    'বগুড়ার ক্ষেতে অর্গানিক উপায়ে চাষ করা কচি ও টাটকা করলা।',
    '/images/products/organic-bitter-gourd-korola.jpg',
    array['/images/products/organic-bitter-gourd-korola.jpg'],
    'Bogura', 'Uttara Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 5:45 AM', 'organic',
    array['Verified Organic', 'Harvested Today'],
    'BD-BG-804-KR',
    '[{"time":"05:45 AM","title":"Picked from organic vines","location":"Shibganj, Bogura","details":"Zero synthetic insecticide."}]'::jsonb,
    4.8, 43, 76, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-KR-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 55, 65, 45, true, 1),
    (p_id, 'KK-KR-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 105, 120, 22, false, 2)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 23. Organic Sweet Pumpkin (Mishti Kumra)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'organic-sweet-pumpkin', c_org, f_karim,
    'Organic Sweet Pumpkin (Mishti Kumra)', 'অর্গানিক মিষ্টি কুমড়া',
    'Golden-fleshed Bangladeshi sweet pumpkin harvested ripe—creamy texture for kumra bhorta, curry, or dal.',
    'পাকা ও মিষ্টি স্বাদের অর্গানিক মিষ্টি কুমড়া।',
    '/images/products/organic-sweet-pumpkin.jpg',
    array['/images/products/organic-sweet-pumpkin.jpg'],
    'Bogura', 'Tejgaon Dispatch Hub', now() - interval '5 hours', true,
    'Harvested Today', 'organic',
    array['Verified Organic'],
    'BD-BG-809-MK',
    '[{"time":"06:00 AM","title":"Selected at full maturity","location":"Shibganj, Bogura","details":"Whole gourds trimmed for clean shipping."}]'::jsonb,
    4.8, 39, 73, false, true
  )
  on conflict (slug) do update set image_url = excluded.image_url
  returning id into p_id;

  insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
    (p_id, 'KK-MK-1500', 'Whole (~1.5 kg)', '১টি (~১.৫ কেজি)', 1500, 65, 80, 35, true, 1)
  on conflict (sku) do update set price_bdt = excluded.price_bdt;

  -- 24–43: Remaining regional staples using honest branded SVG placeholder until real photos are uploaded

  -- 24. Long Purple Brinjal (Begun)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'purple-brinjal-begun', c_veg, f_selina,
    'Long Purple Brinjal (Begun)', 'লম্বা বেগুন',
    'Glossy, tender long purple begun harvested early morning in Rangpur—light seeds and sweet flesh for begun bhaja or bhorta.',
    'রংপুরের টাটকা ও কচি লম্বা বেগুন, ভাজা ও ভর্তার জন্য উপযোগী।',
    '/src/assets/images/regenerated_image_1795841461552.jpg', array['/src/assets/images/regenerated_image_1795841461552.jpg'],
    'Rangpur', 'Uttara Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 5:30 AM', 'pesticide_free', array['Harvested Today', 'Pesticide Free'],
    'BD-RP-131-BG', '[{"time":"05:30 AM","title":"Picked & inspected","location":"Mithapukur, Rangpur","details":"Zero borer marks."}]'::jsonb,
    4.8, 54, 80, false, true
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-BG-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 42, 50, 50, true, 1),
      (p_id, 'KK-BG-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 80, 95, 25, false, 2)
    on conflict (sku) do nothing;
  end if;

  -- 25. Tender Okra (Dherosh)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'fresh-okra-dherosh', c_veg, f_selina,
    'Tender Okra (Dherosh)', 'কচি ঢেঁড়স',
    'Snap-tender young green okra pods harvested at sunrise in Rangpur—never woody.',
    'ভোরে তোলা নরম ও কচি ঢেঁড়স।',
    '/src/assets/images/regenerated_image_1795841463145.jpg', array['/src/assets/images/regenerated_image_1795841463145.jpg'],
    'Rangpur', 'Uttara Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 5:45 AM', 'pesticide_free', array['Harvested Today'],
    'BD-RP-134-DH', '[{"time":"05:45 AM","title":"Morning snap-test","location":"Mithapukur, Rangpur","details":"Graded under 4 inches."}]'::jsonb,
    4.7, 41, 75, false, true
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-DH-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 38, 48, 45, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 26. Water Spinach (Kolmi Shak)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'water-spinach-kolmi-shak', c_leafy, f_karim,
    'Water Spinach (Kolmi Shak)', 'কলমি শাক',
    'Crisp, hollow-stemmed Bangladeshi kolmi shak cut fresh every dawn in Bogura.',
    'বগুড়ার ক্ষেতের কচি ও টাটকা কলমি শাক।',
    '/src/assets/images/regenerated_image_1795841860402.jpg', array['/src/assets/images/regenerated_image_1795841860402.jpg'],
    'Bogura', 'Tejgaon Dispatch Hub', now() - interval '2 hours', true,
    'Harvested 5:20 AM', 'organic', array['Harvested Today', 'Verified Organic'],
    'BD-BG-220-KS', '[{"time":"05:20 AM","title":"Cut & rinsed clean","location":"Shibganj, Bogura","details":"Bound with jute twine."}]'::jsonb,
    4.8, 46, 77, false, true
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-KS-500', '500g Bundle', '৫০০ গ্রাম আঁটি', 500, 30, 40, 55, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 27. Malabar Spinach (Pui Shak)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'malabar-spinach-pui-shak', c_leafy, f_rahim,
    'Malabar Spinach (Pui Shak)', 'পুঁই শাক',
    'Thick, succulent pui shak leaves and tender stems from Rajshahi trellises—classic pairing with chingri or kumra.',
    'রসালো ডাঁটা ও পাতাসহ টাটকা পুঁই শাক।',
    '/src/assets/images/regenerated_image_1795841861569.jpg', array['/src/assets/images/regenerated_image_1795841861569.jpg'],
    'Rajshahi', 'Tejgaon Dispatch Hub', now() - interval '3 hours', true,
    'Harvested 5:35 AM', 'pesticide_free', array['Harvested Today'],
    'BD-RJ-225-PS', '[{"time":"05:35 AM","title":"Fresh vine cut","location":"Charghat, Rajshahi","details":"Tender shoots only."}]'::jsonb,
    4.8, 38, 72, false, true
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-PS-750', '750g Bundle', '৭৫০ গ্রাম আঁটি', 750, 45, 55, 40, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 28. Fresh Palong Shak
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'green-spinach-palong-shak', c_leafy, f_karim,
    'Fresh Palong Shak (Spinach)', 'পালং শাক',
    'Broad, iron-rich green palong shak harvested with morning dew in Bogura.',
    'আয়রনসমৃদ্ধ ও কচি সবুজ পালং শাক।',
    '/src/assets/images/regenerated_image_1795841862929.jpg', array['/src/assets/images/regenerated_image_1795841862929.jpg'],
    'Bogura', 'Uttara Dispatch Hub', now() - interval '2 hours', true,
    'Harvested 5:30 AM', 'organic', array['Harvested Today', 'Verified Organic'],
    'BD-BG-229-PL', '[{"time":"05:30 AM","title":"Hand-pulled & washed","location":"Shibganj, Bogura","details":"Triple-rinsed in clean water."}]'::jsonb,
    4.9, 51, 79, false, true
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-PL-500', '500g Bundle', '৫০০ গ্রাম আঁটি', 500, 35, 45, 50, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 29. Amrapali Mango
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'amrapali-mango', c_fruit, f_rafiqul,
    'Amrapali Mango', 'আম্রপালি আম',
    'Rich saffron-fleshed Amrapali mangoes from Bagha, Rajshahi—exceptionally sweet and completely carbide-free.',
    'মিষ্টি ও সুগন্ধি রাজশাহীর কার্বাইডমুক্ত আম্রপালি আম।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Rajshahi', 'Tejgaon Dispatch Hub', now() - interval '8 hours', false,
    'Orchard Ripened', 'pesticide_free', array['Naturally Ripened'],
    'BD-RJ-312-AM', '[{"time":"04:30 PM","title":"Orchard selected","location":"Bagha, Rajshahi","details":"Zero chemical ripening."}]'::jsonb,
    4.9, 88, 86, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-AM-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 125, 145, 45, true, 1),
      (p_id, 'KK-AM-3000', '3 kg Box', '৩ কেজি বক্স', 3000, 360, 420, 20, false, 2)
    on conflict (sku) do nothing;
  end if;

  -- 30. Narsingdi Sagar Banana
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'sagar-banana', c_fruit, f_rahim,
    'Narsingdi Sagar Banana', 'নরসিংদীর সাগর কলা',
    'Naturally ripened creamy Narsingdi Sagar bananas—zero carbide or formalin.',
    'ফরমালিন ও কার্বাইডমুক্ত নরসিংদীর খাঁটি সাগর কলা।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Narsingdi', 'Tejgaon Dispatch Hub', now() - interval '6 hours', true,
    'Harvested Today', 'gap_certified', array['Naturally Ripened'],
    'BD-NS-315-BN', '[{"time":"06:00 AM","title":"Cut as whole hand","location":"Narsingdi Farm","details":"Naturally mellowed."}]'::jsonb,
    4.8, 63, 80, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-BN-12', '12 Pieces (1 Dozen)', '১ ডজন (১২টি)', 1500, 110, 130, 40, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 31. Dinajpur Bedana Litchi
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'dinajpur-litchi', c_fruit, f_mizanur,
    'Dinajpur Bedana Litchi', 'দিনাজপুরের বেদানা লিচু',
    'Juicy, small-seeded Dinajpur Bedana litchis picked with leafy stems to lock in freshness.',
    'ছোট আঁটি ও রসালো শাঁসযুক্ত দিনাজপুরের আসল বেদানা লিচু।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Dinajpur', 'Uttara Dispatch Hub', now() - interval '10 hours', false,
    'Morning Orchard Pick', 'pesticide_free', array['GI Tagged Region'],
    'BD-DJ-319-LT', '[{"time":"05:30 AM","title":"Picked in leafy bunches","location":"Dinajpur Orchard","details":"Packed in cool baskets."}]'::jsonb,
    4.9, 72, 85, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-LT-50', '50 Pieces Bunch', '৫০টি লিচুর থোকা', 1200, 290, 340, 30, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 32. Madhupur Honey Pineapple
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'madhupur-pineapple', c_fruit, f_rafiqul,
    'Madhupur Honey Pineapple', 'মধুপুরের আনারস',
    'Sweet, golden-core Madhupur pineapple grown without hormone sprays.',
    'হরমোনমুক্ত ও প্রাকৃতিকভাবে পাকা মধুপুরের মিষ্টি আনারস।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Sylhet', 'Tejgaon Dispatch Hub', now() - interval '12 hours', false,
    'Pre-Order / 12h', 'pesticide_free', array['Hormone Free'],
    'BD-SY-325-PA', '[{"time":"06:00 AM","title":"Field selected","location":"Madhupur Cluster","details":"Naturally ripened."}]'::jsonb,
    4.8, 44, 71, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-PA-PC', 'Per Piece (~1.1 kg)', '১টি (~১.১ কেজি)', 1100, 75, 90, 35, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 33. Dinajpur Chinigura Rice
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'chinigura-polao-rice', c_rice, f_mizanur,
    'Dinajpur Chinigura Rice', 'দিনাজপুরের চিনিগুঁড়া চাল',
    'Tiny pearly Chinigura polao rice prized for kacchi biriyani, shahi polao, and festive desserts.',
    'বিরিয়ানি ও পোলাওয়ের জন্য দিনাজপুরের সুগন্ধি চিনিগুঁড়া চাল।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Dinajpur', 'Uttara Dispatch Hub', now() - interval '3 days', false,
    'Milled Weekly', 'conventional_verified', array['Single Origin'],
    'BD-DJ-610-CG', '[{"time":"09:00 AM","title":"Milled & graded","location":"Dinajpur Mill","details":"Zero broken-grain mixing."}]'::jsonb,
    4.9, 81, 84, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-CG-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 150, 165, 60, true, 1),
      (p_id, 'KK-CG-5000', '5 kg Family Sack', '৫ কেজি বস্তা', 5000, 725, 790, 20, false, 2)
    on conflict (sku) do nothing;
  end if;

  -- 34. Natural Miniket Rice
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'miniket-boiled-rice', c_rice, f_mizanur,
    'Natural Miniket Rice', 'খাঁটি মিনিকেট চাল',
    'Non-bleached, lightly milled everyday parboiled Miniket rice from Dinajpur—fluffy, non-sticky cooked grains.',
    'পালিশ ও কেমিক্যালমুক্ত খাঁটি সেদ্ধ মিনিকেট চাল।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Dinajpur', 'Tejgaon Dispatch Hub', now() - interval '2 days', false,
    'Milled Weekly', 'conventional_verified', array['Unbleached'],
    'BD-DJ-614-MK', '[{"time":"10:00 AM","title":"Stone-sieved","location":"Dinajpur Mill","details":"Naturally parboiled."}]'::jsonb,
    4.8, 95, 86, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-MN-5000', '5 kg Pack', '৫ কেজি প্যাক', 5000, 395, 430, 50, true, 1),
      (p_id, 'KK-MN-10000', '10 kg Sack', '১০ কেজি বস্তা', 10000, 770, 840, 25, false, 2)
    on conflict (sku) do nothing;
  end if;

  -- 35. Hill Red Binni Rice
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'red-binni-rice', c_rice, f_mizanur,
    'Sylhet Red Binni Rice', 'সিলেটের লাল বিন্নি চাল',
    'Whole-bran sticky heirloom red Binni rice—nutrient-dense and naturally sweet for pitha and breakfast.',
    'আঁশ ও পুষ্টিসমৃদ্ধ লাল বিন্নি চাল—পিঠা ও নাস্তার জন্য দারুণ।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Sylhet', 'Uttara Dispatch Hub', now() - interval '4 days', false,
    'Heirloom Batch', 'organic', array['Heirloom Grain', 'Verified Organic'],
    'BD-SY-618-BN', '[{"time":"11:00 AM","title":"Husked whole-bran","location":"Sylhet Cooperative","details":"Nutrient bran layer preserved."}]'::jsonb,
    4.9, 36, 70, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-RB-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 165, 185, 35, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 36. Deshi Brown Chickpeas (Chola)
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'deshi-chola-chickpeas', c_pulse, f_mizanur,
    'Deshi Brown Chickpeas (Chola)', 'দেশি ছোলা বুট',
    'Firm, nutty Pabna-Rajshahi deshi chola—high protein staple for chola bhuna and snacks.',
    'পাবনা-রাজশাহীর খাঁটি দেশি ছোলা বুট।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Pabna', 'Tejgaon Dispatch Hub', now() - interval '3 days', false,
    'Sun-Dried Batch', 'conventional_verified', array['High Protein'],
    'BD-PB-420-CH', '[{"time":"10:00 AM","title":"Cleaned & bagged","location":"Pabna Hub","details":"Uniform size grading."}]'::jsonb,
    4.8, 42, 72, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-CH-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 70, 80, 60, true, 1),
      (p_id, 'KK-CH-1000', '1 kg Pack', '১ কেজি প্যাক', 1000, 135, 150, 35, false, 2)
    on conflict (sku) do nothing;
  end if;

  -- 37. Kheshari Dal
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'kheshari-dal', c_pulse, f_rahim,
    'Farm Kheshari Dal', 'খেসারি ডাল',
    'Crisp split Kheshari dal ideal for traditional Bangladeshi peyaju fritters and light summer dal.',
    'পেঁয়াজু ও পাতলা ডালের জন্য দেশি খেসারি ডাল।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Jessore', 'Tejgaon Dispatch Hub', now() - interval '4 days', false,
    'Sun-Dried Batch', 'conventional_verified', array['Village Staple'],
    'BD-JS-425-KH', '[{"time":"11:00 AM","title":"Split & cleaned","location":"Jessore Mill","details":"Zero adulteration."}]'::jsonb,
    4.7, 31, 65, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-KH-500', '500g Pack', '৫০০ গ্রাম প্যাক', 500, 60, 70, 50, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 38. Sundarbans Raw Wild Honey
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'sundarbans-wild-honey', c_oil, f_mizanur,
    'Sundarbans Raw Wild Honey', 'সুন্দরবনের প্রাকৃতিক মধু',
    'Unheated, raw Khalisha & Goran blossom honey collected sustainably by coastal mawali honey gatherers—lab tested for zero added sugar.',
    'সুন্দরবনের মৌয়ালদের সংগৃহীত খাঁটি খলিশা ও গরান ফুলের মধু, ল্যাব পরীক্ষিত।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Jessore', 'Tejgaon Dispatch Hub', now() - interval '3 days', false,
    'Raw Harvest Batch', 'organic', array['Lab Tested', 'Wild Harvested'],
    'BD-JS-708-HN', '[{"time":"09:00 AM","title":"Moisture & purity tested","location":"Khulna-Jessore Hub","details":"Pollen-rich raw filtration."}]'::jsonb,
    5.0, 119, 95, true, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-HN-250', '250g Glass Jar', '২৫০ গ্রাম কাচের জার', 250, 290, 330, 40, true, 1),
      (p_id, 'KK-HN-500', '500g Glass Jar', '৫০০ গ্রাম কাচের জার', 500, 550, 620, 25, false, 2)
    on conflict (sku) do nothing;
  end if;

  -- 39. Pabna Pure Cow Ghee
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'pabna-pure-cow-ghee', c_oil, f_mizanur,
    'Pabna Pure Cow Ghee (Danadar)', 'পাবনার খাঁটি দানাদার ঘি',
    'Traditional Pabna cultured danadar cow ghee slow-simmered from grass-fed milk cream—rich golden aroma.',
    'পাবনার খাঁটি গরুর দুধের সর থেকে তৈরি দানাদার গাওয়া ঘি।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Pabna', 'Tejgaon Dispatch Hub', now() - interval '2 days', false,
    'Small-Batch Churned', 'organic', array['Danadar', 'Lab Tested'],
    'BD-PB-715-GH', '[{"time":"08:00 AM","title":"Cultured butter simmered","location":"Bera-Sujanagar Dairy Cluster, Pabna","details":"Packed warm in sterilized glass jars."}]'::jsonb,
    4.9, 92, 92, true, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-GH-250', '250g Glass Jar', '২৫০ গ্রাম জার', 250, 410, 450, 30, true, 1),
      (p_id, 'KK-GH-500', '500g Glass Jar', '৫০০ গ্রাম জার', 500, 790, 860, 18, false, 2)
    on conflict (sku) do nothing;
  end if;

  -- 40. Standard 4-Person Weekly Basket
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'standard-weekly-basket', c_basket, f_karim,
    'Standard 4-Person Weekly Basket', '৪ জনের সাপ্তাহিক তাজা ঝুড়ি',
    'Curated 5.4 kg Dhaka household bundle: Bogura Red Potatoes (2 kg), Pabna Onions (1.5 kg), Tender Bottle Gourd (1 pc), Deshi Tomatoes (500g), Green Chili + Cilantro (250g) with 15% savings.',
    '৪ জনের পরিবারের সাপ্তাহিক সবজি ঝুড়ি (~৫.৪ কেজি): আলু, পেঁয়াজ, লাউ, টমেটো, কাঁচা মরিচ ও ধনেপাতা—১৫% সাশ্রয়ে।',
    '/src/assets/images/regenerated_image_1795841188515.jpg', array['/src/assets/images/regenerated_image_1795841188515.jpg'],
    'Bogura', 'Tejgaon Dispatch Hub', now() - interval '2 hours', true,
    'Packed Today 6:30 AM', 'gap_certified', array['15% Bundle Saving', 'Harvested Today'],
    'BD-KK-901-WB', '[{"time":"06:30 AM","title":"Assembled at Dhaka Hub","location":"Tejgaon Dispatch Hub","details":"Fresh morning vegetables packed into reusable jute basket."}]'::jsonb,
    4.9, 156, 98, true, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-WB-STD', '5.4 kg Family Basket', '৫.৪ কেজি ফ্যামিলি ঝুড়ি', 5400, 290, 340, 35, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 41. 2-Person Mini Essentials Basket
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'mini-family-basket', c_basket, f_selina,
    '2-Person Fresh Essentials Basket', '২ জনের সাপ্তাহিক ঝুড়ি',
    'Compact 3 kg weekly fresh basket with potatoes, onions, red spinach, potol, and green chili.',
    '২ জনের পরিবারের জন্য ৩ কেজির সাপ্তাহিক তাজা সবজি ঝুড়ি।',
    '/images/placeholder-product.svg', array['/images/placeholder-product.svg'],
    'Rangpur', 'Uttara Dispatch Hub', now() - interval '3 hours', true,
    'Packed Today 6:30 AM', 'pesticide_free', array['Harvested Today'],
    'BD-KK-902-MB', '[{"time":"06:30 AM","title":"Assembled fresh","location":"Uttara Dispatch Hub","details":"Ideal for small households."}]'::jsonb,
    4.8, 62, 78, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-WB-MINI', '3 kg Mini Basket', '৩ কেজি মিনি ঝুড়ি', 3000, 185, 220, 30, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 42. Deshi Bhorta & Curry Prep Pack
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'mixed-bhorta-prep-pack', c_ready, f_selina,
    'Deshi Bhorta & Curry Prep Pack', 'ভর্তা ও তরকারি রেডি প্যাক',
    'Triple-washed, cleanly trimmed potol, brinjal, and potatoes packed at our hygienic Dhaka prep station for quick weeknight cooking.',
    'পরিষ্কার পানিতে ধোয়া ও কাটা পটল, বেগুন ও আলুর রেডি-টু-কুক প্যাক।',
    '/src/assets/images/regenerated_image_1795840949410.jpg', array['/src/assets/images/regenerated_image_1795840949410.jpg'],
    'Rangpur', 'Tejgaon Dispatch Hub', now() - interval '2 hours', true,
    'Prepped 7:00 AM', 'pesticide_free', array['Harvested Today', 'Ready to Cook'],
    'BD-KK-950-BP', '[{"time":"07:00 AM","title":"Sanitized wash & chop","location":"Tejgaon Clean Prep Kitchen","details":"Packed in food-grade tray."}]'::jsonb,
    4.7, 34, 70, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-RTC-500', '500g Prep Box', '৫০০ গ্রাম বক্স', 500, 85, 100, 30, true, 1)
    on conflict (sku) do nothing;
  end if;

  -- 43. Peeled Deshi Garlic & Ginger Pack
  insert into public.products (
    slug, category_id, farmer_id, name_en, name_bn, description_en, description_bn,
    image_url, gallery_urls, origin_district, origin_hub, harvest_time, harvested_today,
    harvest_label, farming_practice, badges, trace_id, trace_log,
    rating_avg, rating_count, popularity_score, is_featured, basket_eligible
  ) values (
    'peeled-garlic-ginger-pack', c_ready, f_rahim,
    'Peeled Deshi Garlic & Ginger Pack', 'ছোলা দেশি আদা-রসুন প্যাক',
    'Hand-peeled Natore deshi garlic cloves and cleaned Rangpur ginger ready for instant blending.',
    'ব্লেন্ড করার জন্য প্রস্তুত ছোলা দেশি রসুন ও আদার কম্বো প্যাক।',
    '/src/assets/images/regenerated_image_1795840947773.jpg', array['/src/assets/images/regenerated_image_1795840947773.jpg'],
    'Rajshahi', 'Tejgaon Dispatch Hub', now() - interval '3 hours', true,
    'Prepped 7:30 AM', 'conventional_verified', array['Ready to Cook'],
    'BD-KK-955-GG', '[{"time":"07:30 AM","title":"Hand-peeled & vacuum sealed","location":"Tejgaon Clean Prep Kitchen","details":"Zero preservatives added."}]'::jsonb,
    4.8, 47, 74, false, false
  ) on conflict (slug) do nothing returning id into p_id;
  if p_id is not null then
    insert into public.product_variants (product_id, sku, label_en, label_bn, unit_weight_grams, price_bdt, compare_at_price_bdt, stock_qty, is_default, sort_order) values
      (p_id, 'KK-PGG-250', '250g Combo', '২৫০ গ্রাম কম্বো', 250, 95, 110, 40, true, 1)
    on conflict (sku) do nothing;
  end if;
end $$;

-- 4. Household Reviews (idempotent check so re-running avoids duplicates)
do $$
declare
  v_org_tom uuid;
  v_red_spin uuid;
  v_mango uuid;
  v_oil uuid;
begin
  select id into v_org_tom from public.products where slug = 'organic-deshi-tomato';
  select id into v_red_spin from public.products where slug = 'red-spinach-lal-shak';
  select id into v_mango from public.products where slug = 'himsagar-mango';
  select id into v_oil from public.products where slug = 'cold-pressed-mustard-oil';

  if v_org_tom is not null and not exists (select 1 from public.product_reviews where product_id = v_org_tom) then
    insert into public.product_reviews (product_id, author_name, area, rating, comment) values
      (v_org_tom, 'Farhana Rahman', 'Gulshan 2', 5, 'অসাধারণ টাটকা টমেটো! সকাল ১০টার মধ্যেই হাতে পেয়েছি, ঘ্রাণ একদম গ্রামের ক্ষেতের মতো।'),
      (v_org_tom, 'Tanvir Ahmed', 'Dhanmondi', 5, 'Thin skin, genuine tangy deshi taste, and you can scan Karim Mia''s batch log right on the card.'),
      (v_org_tom, 'Nusrat Jahan', 'Uttara Sector 7', 5, 'My kids loved the tomato bhorta. Zero bruised pieces in the 1 kg family pack.');
  end if;

  if v_red_spin is not null and not exists (select 1 from public.product_reviews where product_id = v_red_spin) then
    insert into public.product_reviews (product_id, author_name, area, rating, comment) values
      (v_red_spin, 'Sabina Yasmin', 'Banani', 5, 'লাল শাকগুলো খুবই কচি আর পরিষ্কার ছিল, একদমই বালি বা কাদা ছিল না।'),
      (v_red_spin, 'Mahmudul Hasan', 'Mirpur DOHS', 5, 'Crisp leaves tied with jute string—felt just like buying straight from Bogura.');
  end if;

  if v_mango is not null and not exists (select 1 from public.product_reviews where product_id = v_mango) then
    insert into public.product_reviews (product_id, author_name, area, rating, comment) values
      (v_mango, 'Rasheda Khatun', 'Dhanmondi', 5, 'কার্বাইড ছাড়া এমন মিষ্টি হিমসাগর আম ঢাকায় পাওয়া সত্যিই আনন্দের!'),
      (v_mango, 'Imran Chowdhury', 'Bashundhara R/A', 5, 'Every mango in the 3 kg crate ripened naturally over two days. Pure Bagha aroma.');
  end if;

  if v_oil is not null and not exists (select 1 from public.product_reviews where product_id = v_oil) then
    insert into public.product_reviews (product_id, author_name, area, rating, comment) values
      (v_oil, 'Tasnim Sultana', 'Mohammadpur', 5, 'কাঠের ঘানির তেলের ঝাঁঝই আলাদা! ভর্তা ও আচারের জন্য সেরা।'),
      (v_oil, 'Kamrul Islam', 'Uttara', 5, 'Pure amber color and authentic pungency. Never going back to commercial refined mustard oil.');
  end if;
end $$;

-- 5. Coupons (KRISHI100: flat ৳100 off when subtotal >= ৳799)
insert into public.coupons (code, description, discount_type, discount_value, min_subtotal_bdt, is_active, expires_at) values
  ('KRISHI100', '৳100 off on orders of ৳799 or more', 'flat', 100, 799, true, null)
on conflict (code) do update set
  description = excluded.description,
  discount_type = excluded.discount_type,
  discount_value = excluded.discount_value,
  min_subtotal_bdt = excluded.min_subtotal_bdt,
  is_active = excluded.is_active;
