import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState';
import { useFarmer, useFarmers } from '../hooks/useStorefrontQueries';
import { ProductCard } from '../components/ProductCard';
import {
  Badge,
  Breadcrumbs,
  ErrorState,
  Icon,
  SafeImage,
  SkeletonCard,
} from '../components/ui';

export function FarmersPage() {
  const { lang } = useAppState();
  const { data: farmers = [], isLoading, isError, refetch } = useFarmers();

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <Breadcrumbs
          items={[
            { label: lang === 'bn' ? 'হোম' : 'Home', to: '/' },
            { label: lang === 'bn' ? 'আমাদের কৃষক' : 'Meet Farmers' },
          ]}
        />
        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-ink tracking-tight">
          {lang === 'bn' ? 'আমাদের যাচাইকৃত কৃষক পার্টনার' : 'Meet Our Partner Farmers'}
        </h1>
        <p className="text-sm text-on-surface-variant mt-1.5 max-w-2xl">
          {lang === 'bn'
            ? 'বগুড়া, রাজশাহী, পাবনা, মানিকগঞ্জ ও দিনাজপুরের কৃষক পরিবারদের সাথে সরাসরি পরিচিত হোন।'
            : 'Every pack in your Dhaka kitchen traces back to verified grower cooperatives in Bogura, Rajshahi, Pabna, Manikganj, and Dinajpur.'}
        </p>
      </div>

      {isError ? (
        <ErrorState message="Could not load farmer profiles." onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {farmers.map((farmer) => (
            <Link
              key={farmer.id}
              to={`/farmers/${farmer.slug}`}
              className="group rounded-2xl bg-white ghost-border overflow-hidden flex flex-col hover:shadow-soft transition-all"
            >
              <div className="aspect-[4/3] bg-cream overflow-hidden">
                <SafeImage
                  src={farmer.photo_url}
                  fallback="/images/placeholder-farmer.svg"
                  alt={farmer.name_en}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-ink group-hover:text-primary">
                      {lang === 'bn' ? farmer.name_bn : farmer.name_en}
                    </h2>
                    {farmer.is_verified && (
                      <Badge variant="secondary">
                        <Icon name="verified" className="text-[14px]" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-primary">
                    {farmer.upazila}, {farmer.district} • {farmer.acres} acres • {farmer.years_farming} yrs
                  </p>
                  <p className="text-xs font-medium text-ink">{farmer.specialty}</p>
                  <p className="text-xs text-on-surface-variant line-clamp-3 leading-relaxed">
                    {farmer.story}
                  </p>
                </div>
                <div className="pt-3 border-t border-primary/10 flex items-center justify-between text-xs font-semibold text-primary">
                  <span>View story & crops</span>
                  <Icon name="arrow_forward" className="text-[16px]" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function FarmerDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { lang } = useAppState();
  const { data, isLoading, isError, error, refetch } = useFarmer(slug);

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <ErrorState
          title="Farmer profile not found"
          message={error instanceof Error ? error.message : 'Unable to load farmer details.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const { farmer, products } = data;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-12">
      <div>
        <Breadcrumbs
          items={[
            { label: lang === 'bn' ? 'হোম' : 'Home', to: '/' },
            { label: lang === 'bn' ? 'আমাদের কৃষক' : 'Meet Farmers', to: '/farmers' },
            { label: lang === 'bn' ? farmer.name_bn : farmer.name_en },
          ]}
        />

        <div className="rounded-2xl bg-cream ghost-border p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-white ghost-border">
              <SafeImage
                src={farmer.photo_url}
                fallback="/images/placeholder-farmer.svg"
                alt={farmer.name_en}
                priority
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                <Icon name="verified" className="text-[14px]" />
                Verified Partner Grower
              </Badge>
              <Badge variant="neutral">
                {farmer.upazila}, {farmer.district}
              </Badge>
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-ink">
                {lang === 'bn' ? farmer.name_bn : farmer.name_en}
              </h1>
              <p className="font-bengali text-base text-on-surface-variant mt-0.5">
                {lang === 'bn' ? farmer.name_en : farmer.name_bn}
              </p>
            </div>

            <p className="text-sm font-semibold text-primary">{farmer.specialty}</p>
            <p className="text-sm text-ink/90 leading-relaxed">{farmer.story}</p>

            <blockquote className="rounded-xl bg-white ghost-border p-4 text-sm italic text-primary font-medium">
              “{farmer.quote}”
            </blockquote>

            <div className="grid grid-cols-3 gap-4 pt-2">
              <div>
                <p className="font-display text-xl font-extrabold text-primary tabular-nums">
                  {farmer.years_farming} yrs
                </p>
                <p className="text-xs text-on-surface-variant">Experience</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-primary tabular-nums">
                  {farmer.acres} ac
                </p>
                <p className="text-xs text-on-surface-variant">Cultivated Land</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-primary tabular-nums">
                  {products.length}
                </p>
                <p className="text-xs text-on-surface-variant">Active Harvests</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-ink">
          Crops Grown by {farmer.name_en}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
