import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState';
import {
  useAddBatchToCart,
  useCategories,
  useFarmers,
  useProducts,
  useStandardBasket,
} from '../hooks/useStorefrontQueries';
import { formatBdt, formatDigits, getDhakaDispatchCountdown } from '../lib/format';
import { t } from '../lib/i18n';
import { ProductCard } from '../components/ProductCard';
import {
  Badge,
  Button,
  ErrorState,
  Icon,
  SafeImage,
  SectionHeader,
  SkeletonCard,
} from '../components/ui';

const SEASONAL_ITEMS = {
  now: [
    {
      nameEn: 'Deshi Vine Tomato',
      nameBn: 'দেশি পাকা টমেটো',
      district: 'Bogura & Rajshahi',
      slug: 'organic-deshi-tomato',
      image: '/images/products/organic-deshi-tomato.jpg',
      noteEn: 'Peak crisp winter-morning sweetness',
      noteBn: 'ভোরের তাজা মিষ্টি দেশি টমেটো',
    },
    {
      nameEn: 'Fresh Lal Shak',
      nameBn: 'টাটকা লাল শাক',
      district: 'Savar & Bogura',
      slug: 'fresh-lal-shak',
      image: '/images/products/red-spinach-lal-shak.jpg',
      noteEn: 'Tender morning shoots, zero spray',
      noteBn: 'কচি পাতা ও ডাঁটা, কীটনাশকমুক্ত',
    },
    {
      nameEn: 'Winter Cauliflower',
      nameBn: 'টাটকা ফুলকপি',
      district: 'Bogura',
      slug: 'winter-cauliflower-fulkopi',
      image: '/images/products/winter-cauliflower-fulkopi.jpg',
      noteEn: 'Tight ivory curds harvested at dawn',
      noteBn: 'সকালবেলার টাটকা সাদা ফুলকপি',
    },
    {
      nameEn: 'Cold-Pressed Mustard Oil',
      nameBn: 'ঘানি ভাঙা সরিষার তেল',
      district: 'Sirajganj',
      slug: 'cold-pressed-mustard-oil',
      image: '/images/products/cold-pressed-mustard-oil.jpg',
      noteEn: 'Wood-ghani pressed in small batches',
      noteBn: 'কাঠের ঘানিতে ভাঙা খাঁটি তেল',
    },
  ],
  next: [
    {
      nameEn: 'Himsagar Mango (Pre-season)',
      nameBn: 'হিমসাগর আম (আগাম বুকিং)',
      district: 'Rajshahi & Chapainawabganj',
      slug: 'himsagar-mango-rajshahi',
      image: '/images/products/himsagar-mango.jpg',
      noteEn: 'Tree-ripened carbide-free lots',
      noteBn: 'গাছপাকা ফরমালিন ও কার্বাইডমুক্ত আম',
    },
    {
      nameEn: 'Pointed Gourd (Potol)',
      nameBn: 'তাজা পটল',
      district: 'Pabna',
      slug: 'fresh-pointed-gourd-potol',
      image: '/images/products/pointed-gourd-potol.jpg',
      noteEn: 'Crisp river-plain spring harvest',
      noteBn: 'পাবনার নদীর চরের কচি পটল',
    },
    {
      nameEn: 'Swarupkathi Guava',
      nameBn: 'স্বরূপকাঠির পেয়ারা',
      district: 'Pirojpur',
      slug: 'swarupkathi-guava',
      image: '/images/products/swarupkathi-guava.jpg',
      noteEn: 'Crunchy orchard-picked guava',
      noteBn: 'বাগান থেকে তোলা মচমচে পেয়ারা',
    },
    {
      nameEn: 'Kalo Jeera Aromatic Rice',
      nameBn: 'কালোজিরা সুগন্ধি চাল',
      district: 'Dinajpur',
      slug: 'kalo-jeera-aromatic-rice',
      image: '/images/products/kalo-jeera-aromatic-rice.jpg',
      noteEn: 'New-crop aromatic grain',
      noteBn: 'নতুন মৌসুমের সুগন্ধি পোলাও চাল',
    },
  ],
};

export function HomePage() {
  const { lang, openCartDrawer } = useAppState();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(() => getDhakaDispatchCountdown());
  const [seasonTab, setSeasonTab] = useState<'now' | 'next'>('now');
  const [addingBasket, setAddingBasket] = useState(false);

  const { data: categories = [] } = useCategories();
  const {
    data: featuredData,
    isLoading: featuredLoading,
    isError: featuredError,
    refetch: refetchFeatured,
  } = useProducts({ featured: true, pageSize: 8, sort: 'freshest' });
  const { data: farmers = [] } = useFarmers();
  const { data: standardBasket } = useStandardBasket();
  const addBatchToCart = useAddBatchToCart();

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getDhakaDispatchCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleAddStandardBasket = async () => {
    if (!standardBasket || standardBasket.items.length === 0) return;
    setAddingBasket(true);
    try {
      await addBatchToCart.mutateAsync(
        standardBasket.items.map((item) => ({
          variantId: item.variant_id,
          quantity: item.quantity,
          snapshot: {
            variant_id: item.variant_id,
            product_id: item.product_id,
            product_slug: item.product_slug,
            product_name_en: item.name_en,
            product_name_bn: item.name_bn,
            variant_label_en: item.variant_label_en,
            variant_label_bn: item.variant_label_bn,
            unit_weight_grams: item.unit_weight_grams,
            unit_price_bdt: item.price_bdt,
            compare_at_price_bdt: null,
            stock_qty: 20,
            image_url: item.image_url,
            basket_eligible: true,
            farmer_name_en: item.farmer_name_en,
            origin_district: item.origin_district,
          },
        }))
      );
      openCartDrawer();
    } catch {
      // handled in mutation
    } finally {
      setAddingBasket(false);
    }
  };

  const trustCards = [
    {
      icon: 'wb_sunny',
      titleEn: 'Same-Day Harvest',
      titleBn: 'একই দিনে ক্ষেত থেকে',
      descEn: 'Picked at 5 AM, packed at regional hubs, and delivered before evening.',
      descBn: 'ভোর ৫টায় তোলা ফসল সন্ধ্যা নাগাদ ঢাকার ঘরে পৌঁছে যায়।',
    },
    {
      icon: 'handshake',
      titleEn: 'Fair Share Farmer Payout',
      titleBn: 'কৃষকের ন্যায্য মূল্য',
      descEn: '82% of retail price goes straight to verified grower cooperatives.',
      descBn: 'বিক্রয়মূল্যের ৮২% সরাসরি কৃষকদের হাতে পৌঁছায়।',
    },
    {
      icon: 'verified_user',
      titleEn: 'Lab-Tested Purity',
      titleBn: 'ল্যাব-পরীক্ষিত বিশুদ্ধতা',
      descEn: 'Rapid pesticide, formalin, and carbide screening at every dispatch hub.',
      descBn: 'প্রতিটি ব্যাচে ফরমালিন ও কীটনাশক পরীক্ষা সম্পন্ন।',
    },
    {
      icon: 'qr_code_scanner',
      titleEn: 'QR Farm Traceability',
      titleBn: 'কিউআর কোড ট্রেসেবিলিটি',
      descEn: 'See the exact upazila, harvest time, and farmer story behind each pack.',
      descBn: 'প্রতিটি প্যাকেটে কৃষকের নাম, জেলা ও সংগ্রহের সময়।',
    },
  ];

  return (
    <div className="space-y-14 sm:space-y-18">
      {/* 1. Hero Section */}
      <section className="bg-gradient-to-b from-cream via-cream/60 to-surface border-b border-primary/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <Badge variant="secondary" className="text-xs px-3 py-1">
              <Icon name="verified" className="text-[14px]" />
              {t(lang, 'heroPill')}
            </Badge>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-ink tracking-tight leading-[1.1] text-balance">
              {t(lang, 'heroTitle')}
            </h1>

            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed max-w-xl">
              {t(lang, 'heroSubtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/shop')}>
                {t(lang, 'shopFreshHarvest')}
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate('/basket-builder')}>
                <Icon name="shopping_basket" className="text-[18px]" />
                {t(lang, 'buildYourBasket')}
              </Button>
            </div>

            {/* 4 Key Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-primary/10">
              <div className="rounded-xl bg-white/75 ghost-border px-3 py-2.5">
                <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                  {formatDigits('420+', lang)}
                </p>
                <p className="text-[11px] font-medium text-on-surface-variant">
                  {lang === 'bn' ? 'যাচাইকৃত কৃষক' : 'Partner Farmers'}
                </p>
              </div>
              <div className="rounded-xl bg-white/75 ghost-border px-3 py-2.5">
                <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                  {formatDigits('6', lang)} hrs
                </p>
                <p className="text-[11px] font-medium text-on-surface-variant">
                  {lang === 'bn' ? 'ক্ষেত থেকে ঢাকা' : 'Farm to Hub'}
                </p>
              </div>
              <div className="rounded-xl bg-white/75 ghost-border px-3 py-2.5">
                <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                  {formatDigits('82%', lang)}
                </p>
                <p className="text-[11px] font-medium text-on-surface-variant">
                  {lang === 'bn' ? 'সরাসরি কৃষক আয়' : 'Direct Payout'}
                </p>
              </div>
              <div className="rounded-xl bg-white/75 ghost-border px-3 py-2.5">
                <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                  {formatDigits('0%', lang)}
                </p>
                <p className="text-[11px] font-medium text-on-surface-variant">
                  {lang === 'bn' ? 'ক্ষতিকর কেমিক্যাল' : 'Carbide / Formalin'}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden shadow-soft-lg bg-white ghost-border aspect-[4/3]">
              <SafeImage
                src="/images/hero/bangladesh-farm-hero.jpg"
                alt="Freshly harvested green farmland in Bangladesh"
                priority
                className="w-full h-full object-cover"
              />
              {/* Bottom-left Traceability Highlight */}
              <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-xs rounded-xl bg-white/95 backdrop-blur px-4 py-3 shadow-soft ghost-border">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    Trace Batch #KK-BGR-0412
                  </span>
                  <span className="text-[11px] font-semibold text-alert">
                    {lang === 'bn' ? 'আজ ভোর ৫:৩০' : 'Picked 5:30 AM'}
                  </span>
                </div>
                <p className="text-xs font-semibold text-ink">
                  Karim Mia • Shibganj Hub, Bogura
                </p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  Formalin & Residue Screen: Passed (100% Pure)
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Card Trust & Value Strip */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {trustCards.map((card) => (
            <div
              key={card.titleEn}
              className="rounded-card bg-white ghost-border p-4 sm:p-5 flex items-start gap-3.5 transition-shadow hover:shadow-soft"
            >
              <div className="w-11 h-11 rounded-xl bg-cream text-primary flex items-center justify-center shrink-0 ghost-border">
                <Icon name={card.icon} className="text-[22px]" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-ink">
                  {lang === 'bn' ? card.titleBn : card.titleEn}
                </h2>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {lang === 'bn' ? card.descBn : card.descEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Today's Fresh Harvest Dispatch */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <SectionHeader
          title={t(lang, 'todaysHarvestTitle')}
          subtitle={t(lang, 'todaysHarvestSub')}
          actionLabel={t(lang, 'seeAllPicks')}
          actionTo="/shop?harvest=today"
          rightSlot={
            <div className="inline-flex items-center gap-2 rounded-lg bg-alert/10 border border-alert/25 px-3 py-2 text-xs font-semibold text-alert">
              <Icon name="schedule" className="text-[16px]" />
              <span>{t(lang, 'morningDispatchCloses')}:</span>
              <span className="font-mono font-bold tabular-nums">
                {formatDigits(
                  `${countdown.hours}:${countdown.minutes}:${countdown.seconds}`,
                  lang
                )}
              </span>
            </div>
          }
        />

        {featuredError ? (
          <ErrorState
            message="Could not load today's harvest items."
            onRetry={() => refetchFeatured()}
          />
        ) : featuredLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {(featuredData?.items ?? []).slice(0, 8).map((product, idx) => (
              <ProductCard key={product.id} product={product} priorityImage={idx < 4} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Shop by Harvest Category */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <SectionHeader
          title={t(lang, 'shopByCategoryTitle')}
          subtitle={t(lang, 'shopByCategorySub')}
          actionLabel={t(lang, 'seeAll')}
          actionTo="/shop"
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group rounded-card bg-white ghost-border overflow-hidden hover:-translate-y-0.5 hover:shadow-soft transition-all"
            >
              <div className="aspect-[16/10] bg-cream overflow-hidden">
                <SafeImage
                  src={cat.image_url}
                  alt={cat.name_en}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-xs sm:text-sm font-bold text-ink truncate">
                    {lang === 'bn' ? cat.name_bn : cat.name_en}
                  </p>
                  <p className="font-bengali text-[11px] text-on-surface-variant truncate">
                    {lang === 'bn' ? cat.name_en : cat.name_bn}
                  </p>
                </div>
                {cat.product_count !== undefined && (
                  <span className="text-[11px] font-semibold text-primary tabular-nums shrink-0">
                    {formatDigits(cat.product_count, lang)}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Weekly Basket Customizer Promo */}
      {standardBasket && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="rounded-2xl bg-cream ghost-border p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <Badge variant="primary">
                {lang === 'bn' ? 'সাপ্তাহিক তাজা ঝুড়ি' : '15% Weekly Basket Saving'}
              </Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                {t(lang, 'weeklyBasketTitle')}
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {lang === 'bn'
                  ? 'যেকোনো ৪টি বা তার বেশি আলাদা তাজা শাকসবজি, ডাল বা মশলা বেছে নিন—স্বয়ংক্রিয়ভাবে ১৫% সাশ্রয় পাবেন।'
                  : 'Pick any 4+ distinct farm items for your household and unlock an automatic 15% Weekly Basket discount at checkout.'}
              </p>

              <div className="rounded-xl bg-white ghost-border p-4 flex items-center justify-between gap-4 shadow-soft">
                <div>
                  <p className="text-xs text-on-surface-variant">
                    {lang === 'bn'
                      ? `স্ট্যান্ডার্ড ফ্যামিলি প্যাক (${formatDigits(standardBasket.items.length, lang)} পণ্য)`
                      : `Standard ${standardBasket.items.length}-Item Dhaka Basket`}
                  </p>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="font-display text-2xl font-extrabold text-primary tabular-nums">
                      {formatBdt(standardBasket.discounted_total_bdt, lang)}
                    </span>
                    <span className="text-sm text-outline line-through tabular-nums">
                      {formatBdt(standardBasket.original_total_bdt, lang)}
                    </span>
                  </div>
                </div>
                <Badge variant="secondary">
                  {lang === 'bn' ? 'সাশ্রয়' : 'Save'} {formatBdt(standardBasket.savings_bdt, lang)}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  size="lg"
                  loading={addingBasket}
                  onClick={handleAddStandardBasket}
                >
                  <Icon name="add_shopping_cart" className="text-[18px]" />
                  {lang === 'bn' ? 'স্ট্যান্ডার্ড ঝুড়ি যোগ করুন' : 'Add Standard Basket'}
                </Button>
                <Button variant="outline" size="lg" onClick={() => navigate('/basket-builder')}>
                  {t(lang, 'customizeBasket')}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {standardBasket.items.map((item) => (
                <Link
                  key={item.variant_id}
                  to={`/product/${item.product_slug}`}
                  className="rounded-xl bg-white ghost-border p-3 flex items-center gap-3 hover:shadow-soft transition-shadow"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-cream shrink-0">
                    <SafeImage
                      src={item.image_url}
                      alt={item.name_en}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-ink truncate">
                      {lang === 'bn' ? item.name_bn : item.name_en}
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      {lang === 'bn' ? item.variant_label_bn : item.variant_label_en} •{' '}
                      {item.origin_district}
                    </p>
                    <p className="text-xs font-bold text-primary tabular-nums mt-1">
                      {formatBdt(item.price_bdt, lang)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Meet the Farmers Behind Your Food */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <SectionHeader
          title={t(lang, 'meetFarmersTitle')}
          subtitle={t(lang, 'meetFarmersSub')}
          actionLabel={t(lang, 'seeAll')}
          actionTo="/farmers"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {farmers.slice(0, 4).map((farmer) => (
            <Link
              key={farmer.id}
              to={`/farmers/${farmer.slug}`}
              className="group rounded-card bg-white ghost-border overflow-hidden flex flex-col hover:-translate-y-0.5 hover:shadow-soft transition-all"
            >
              <div className="aspect-[4/3] bg-cream overflow-hidden">
                <SafeImage
                  src={farmer.photo_url}
                  fallback="/images/placeholder-farmer.svg"
                  alt={`${farmer.name_en} from ${farmer.district}`}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-ink group-hover:text-primary">
                      {lang === 'bn' ? farmer.name_bn : farmer.name_en}
                    </h3>
                    {farmer.is_verified && (
                      <Icon name="verified" className="text-[18px] text-primary shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-medium text-primary mt-0.5">
                    {farmer.upazila}, {farmer.district}
                  </p>
                  <p className="text-xs text-on-surface-variant mt-2 line-clamp-2 italic">
                    “{farmer.quote}”
                  </p>
                </div>
                <span className="text-xs font-semibold text-primary">
                  {t(lang, 'readStory')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. Seasonal Harvest Calendar */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <SectionHeader
          title={t(lang, 'seasonalCalendarTitle')}
          subtitle={t(lang, 'seasonalCalendarSub')}
          rightSlot={
            <div className="inline-flex rounded-lg bg-cream p-1 ghost-border">
              <button
                type="button"
                onClick={() => setSeasonTab('now')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  seasonTab === 'now' ? 'bg-primary text-white' : 'text-ink'
                }`}
              >
                {lang === 'bn' ? 'এখন বাজারে' : 'Harvesting Now'}
              </button>
              <button
                type="button"
                onClick={() => setSeasonTab('next')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  seasonTab === 'next' ? 'bg-primary text-white' : 'text-ink'
                }`}
              >
                {lang === 'bn' ? 'আগামী মাস' : 'Coming Next Month'}
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SEASONAL_ITEMS[seasonTab].map((item) => (
            <Link
              key={item.slug}
              to={`/product/${item.slug}`}
              className="rounded-card bg-white ghost-border p-3.5 flex items-center gap-3.5 hover:shadow-soft transition-shadow"
            >
              <div className="w-18 h-18 rounded-xl overflow-hidden bg-cream shrink-0">
                <SafeImage
                  src={item.image}
                  alt={item.nameEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-primary truncate">{item.district}</p>
                <h3 className="font-display text-sm font-bold text-ink truncate">
                  {lang === 'bn' ? item.nameBn : item.nameEn}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5 line-clamp-2">
                  {lang === 'bn' ? item.noteBn : item.noteEn}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 8. Community Bulk Ordering Callout */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="rounded-2xl bg-primary text-white p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary uppercase tracking-wider">
              <Icon name="apartment" className="text-[16px]" />
              {t(lang, 'communityBuyingSub')}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t(lang, 'communityBuyingTitle')}
            </h2>
            <p className="text-sm text-cream/85 leading-relaxed">
              {lang === 'bn'
                ? 'আপনার অ্যাপার্টমেন্ট সোসাইটি বা অফিসের ১৫+ পরিবার একসাথে অর্ডার করলে জিরো ডেলিভারি ফি এবং প্রতি সপ্তাহে ফ্ল্যাট ১২% ছাড় পান।'
                : 'Organize 15+ apartments in Dhanmondi, Gulshan, Uttara, or Mirpur for zero delivery fees and direct farm-gate crates every Tuesday & Friday.'}
            </p>
          </div>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate('/community-buying')}
            className="shrink-0"
          >
            {t(lang, 'joinCommunity')}
          </Button>
        </div>
      </section>
    </div>
  );
}
