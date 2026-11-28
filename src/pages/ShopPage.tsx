import React, { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { SortOption } from '../../shared/types';
import { useAppState } from '../hooks/useAppState';
import { useCategories, useProducts } from '../hooks/useStorefrontQueries';
import { formatDigits } from '../lib/format';
import {
  ActiveFilterState,
  FilterBottomSheet,
  FilterPanelContent,
} from '../components/FilterSidebar';
import { ProductCard } from '../components/ProductCard';
import {
  Breadcrumbs,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  SkeletonCard,
} from '../components/ui';

export function ShopPage() {
  const { slug: routeCategorySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang } = useAppState();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get('q') || undefined;
  const category = routeCategorySlug || searchParams.get('category') || undefined;
  const district = searchParams.get('district') || undefined;
  const practice = searchParams.get('practice') || undefined;
  const harvest = searchParams.get('harvest') || undefined;
  const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined;
  const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined;
  const sort = (searchParams.get('sort') as SortOption) || 'freshest';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const activeFilters: ActiveFilterState = {
    category,
    district,
    practice,
    harvest,
    minPrice,
    maxPrice,
  };

  const { data: categories = [] } = useCategories();
  const { data, isLoading, isError, error, refetch } = useProducts({
    q,
    category,
    district,
    practice,
    harvest,
    minPrice,
    maxPrice,
    sort,
    page,
    pageSize: 12,
  });

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === category),
    [categories, category]
  );

  const updateParams = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '') {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    if (!('page' in patch)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleFilterChange = (patch: Partial<ActiveFilterState>) => {
    updateParams({
      category: 'category' in patch ? patch.category : category,
      district: 'district' in patch ? patch.district : district,
      practice: 'practice' in patch ? patch.practice : practice,
      harvest: 'harvest' in patch ? patch.harvest : harvest,
      minPrice: 'minPrice' in patch ? patch.minPrice : minPrice,
      maxPrice: 'maxPrice' in patch ? patch.maxPrice : maxPrice,
    });
  };

  const handleReset = () => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    setSearchParams(next);
  };

  const activeFilterCount = [category, district, practice, harvest, minPrice, maxPrice].filter(
    (v) => v !== undefined
  ).length;

  const pageTitle = activeCategoryObj
    ? lang === 'bn'
      ? activeCategoryObj.name_bn
      : activeCategoryObj.name_en
    : q
    ? `${lang === 'bn' ? 'খোঁজ:' : 'Search:'} "${q}"`
    : lang === 'bn'
    ? 'সব তাজা ফসল'
    : 'All Fresh Harvest';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={[
          { label: lang === 'bn' ? 'হোম' : 'Home', to: '/' },
          { label: lang === 'bn' ? 'সব ফসল' : 'Shop Harvest', to: '/shop' },
          ...(activeCategoryObj
            ? [{ label: lang === 'bn' ? activeCategoryObj.name_bn : activeCategoryObj.name_en }]
            : []),
        ]}
      />

      {/* Page Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-primary/10 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            {pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1 tabular-nums">
            {data
              ? lang === 'bn'
                ? `${formatDigits(data.total, lang)}টি তাজা ফসল পাওয়া গেছে`
                : `Showing ${data.total} fresh farm products`
              : lang === 'bn'
              ? 'ফসলের তালিকা লোড হচ্ছে...'
              : 'Loading fresh harvest...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mobile Filter Trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden"
          >
            <Icon name="tune" className="text-[18px]" />
            {lang === 'bn' ? 'ফিল্টার' : 'Filters'}
            {activeFilterCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-primary text-white text-[10px]">
                {activeFilterCount}
              </span>
            )}
          </Button>

          {/* Sort Select */}
          <label className="inline-flex items-center gap-2 rounded-lg bg-white ghost-border px-3 h-10 text-xs font-medium text-ink">
            <span className="text-on-surface-variant">{lang === 'bn' ? 'সাজান:' : 'Sort:'}</span>
            <select
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              aria-label="Sort produce"
              className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer"
            >
              <option value="freshest">{lang === 'bn' ? 'সর্বাধিক তাজা' : 'Freshest Harvest'}</option>
              <option value="popular">{lang === 'bn' ? 'জনপ্রিয়' : 'Most Popular'}</option>
              <option value="price_asc">{lang === 'bn' ? 'কম থেকে বেশি দাম' : 'Price: Low to High'}</option>
              <option value="price_desc">{lang === 'bn' ? 'বেশি থেকে কম দাম' : 'Price: High to Low'}</option>
              <option value="rating">{lang === 'bn' ? 'সর্বোচ্চ রেটিং' : 'Top Rated'}</option>
            </select>
          </label>

          {/* Grid / List View Switch */}
          <div className="hidden sm:inline-flex rounded-lg bg-cream p-0.5 ghost-border">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`w-9 h-9 rounded-md flex items-center justify-center cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              <Icon name="grid_view" className="text-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`w-9 h-9 rounded-md flex items-center justify-center cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              <Icon name="view_list" className="text-[18px]" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="rounded-card bg-white ghost-border p-5 sticky top-28">
            <FilterPanelContent
              categories={categories}
              districts={data?.facets.districts ?? []}
              filters={activeFilters}
              onChange={handleFilterChange}
              onReset={handleReset}
            />
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {isError ? (
            <ErrorState
              message={error instanceof Error ? error.message : 'Unable to load products.'}
              onRetry={() => refetch()}
            />
          ) : isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {Array.from({ length: 9 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon="search_off"
              title={lang === 'bn' ? 'কোনো ফসল পাওয়া যায়নি' : 'No matching produce found'}
              subtitle={
                lang === 'bn'
                  ? 'ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।'
                  : 'Try clearing one or more filters to browse more freshly harvested items.'
              }
              action={<Button onClick={handleReset}>Clear All Filters</Button>}
            />
          ) : (
            <>
              <div
                className={
                  viewMode === 'list'
                    ? 'space-y-3.5'
                    : 'grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5'
                }
              >
                {data.items.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    layout={viewMode}
                    priorityImage={idx < 3}
                  />
                ))}
              </div>

              {/* Pagination */}
              {data.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={data.page <= 1}
                    onClick={() => updateParams({ page: data.page - 1 })}
                  >
                    <Icon name="chevron_left" className="text-[18px]" />
                    Previous
                  </Button>
                  <span className="px-3 text-xs font-semibold text-ink tabular-nums">
                    Page {formatDigits(data.page, lang)} of {formatDigits(data.totalPages, lang)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={data.page >= data.totalPages}
                    onClick={() => updateParams({ page: data.page + 1 })}
                  >
                    Next
                    <Icon name="chevron_right" className="text-[18px]" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <FilterBottomSheet
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        categories={categories}
        districts={data?.facets.districts ?? []}
        filters={activeFilters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />
    </div>
  );
}
