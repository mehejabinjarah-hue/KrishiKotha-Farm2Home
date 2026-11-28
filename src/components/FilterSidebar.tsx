import React from 'react';
import type { CategoryDTO, FarmingPractice } from '../../shared/types';
import { useAppState } from '../hooks/useAppState';
import { Button, Icon } from './ui';

export interface ActiveFilterState {
  category?: string;
  district?: string;
  practice?: string;
  harvest?: string;
  minPrice?: number;
  maxPrice?: number;
}

const PRACTICE_OPTIONS: Array<{ value: FarmingPractice; labelEn: string; labelBn: string }> = [
  { value: 'organic', labelEn: 'Certified Organic', labelBn: 'সার্টিফাইড অর্গানিক' },
  { value: 'pesticide_free', labelEn: 'Pesticide-Free', labelBn: 'কীটনাশকমুক্ত' },
  { value: 'gap_certified', labelEn: 'GAP Certified', labelBn: 'জিএপি সনদপ্রাপ্ত' },
  {
    value: 'conventional_verified',
    labelEn: 'Lab-Verified Local',
    labelBn: 'ল্যাব-পরীক্ষিত দেশি',
  },
];

const HARVEST_OPTIONS = [
  { value: 'today', labelEn: 'Harvested Today (Same-day)', labelBn: 'আজ ভোরে তোলা' },
  { value: 'preorder', labelEn: 'Fresh Pre-order / Cold Pressed', labelBn: 'প্রি-অর্ডার / ঘানি ভাঙা' },
];

const PRICE_RANGES = [
  { labelEn: 'Under ৳80', labelBn: '৳৮০-এর নিচে', min: undefined, max: 80 },
  { labelEn: '৳80 – ৳200', labelBn: '৳৮০ – ৳২০০', min: 80, max: 200 },
  { labelEn: '৳200 – ৳500', labelBn: '৳২০০ – ৳৫০০', min: 200, max: 500 },
  { labelEn: '৳500+', labelBn: '৳৫০০+', min: 500, max: undefined },
];

export function FilterPanelContent({
  categories,
  districts,
  filters,
  onChange,
  onReset,
}: {
  categories: CategoryDTO[];
  districts: string[];
  filters: ActiveFilterState;
  onChange: (patch: Partial<ActiveFilterState>) => void;
  onReset: () => void;
}) {
  const { lang } = useAppState();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
          {lang === 'bn' ? 'ফিল্টার' : 'Filter Harvest'}
        </h3>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-semibold text-primary hover:underline cursor-pointer"
        >
          {lang === 'bn' ? 'রিসেট করুন' : 'Reset all'}
        </button>
      </div>

      {/* Category */}
      <div>
        <h4 className="text-xs font-bold text-ink mb-2.5">
          {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
        </h4>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => onChange({ category: undefined })}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              !filters.category
                ? 'bg-primary text-white font-semibold'
                : 'text-ink hover:bg-cream'
            }`}
          >
            {lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                onChange({ category: filters.category === cat.slug ? undefined : cat.slug })
              }
              className={`w-full flex items-center justify-between text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filters.category === cat.slug
                  ? 'bg-primary text-white font-semibold'
                  : 'text-ink hover:bg-cream'
              }`}
            >
              <span className="truncate">{lang === 'bn' ? cat.name_bn : cat.name_en}</span>
              {cat.product_count !== undefined && (
                <span className="text-[11px] opacity-75 tabular-nums ml-2">
                  {cat.product_count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Harvest Window */}
      <div className="pt-4 border-t border-primary/10">
        <h4 className="text-xs font-bold text-ink mb-2.5">
          {lang === 'bn' ? 'সংগ্রহের সময়' : 'Harvest Window'}
        </h4>
        <div className="space-y-1.5">
          {HARVEST_OPTIONS.map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={filters.harvest === opt.value}
                onChange={() =>
                  onChange({ harvest: filters.harvest === opt.value ? undefined : opt.value })
                }
                className="rounded border-primary/40 text-primary focus:ring-primary"
              />
              <span>{lang === 'bn' ? opt.labelBn : opt.labelEn}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Farming Practice */}
      <div className="pt-4 border-t border-primary/10">
        <h4 className="text-xs font-bold text-ink mb-2.5">
          {lang === 'bn' ? 'চাষাবাদ পদ্ধতি' : 'Farming Practice'}
        </h4>
        <div className="space-y-1.5">
          {PRACTICE_OPTIONS.map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={filters.practice === opt.value}
                onChange={() =>
                  onChange({ practice: filters.practice === opt.value ? undefined : opt.value })
                }
                className="rounded border-primary/40 text-primary focus:ring-primary"
              />
              <span>{lang === 'bn' ? opt.labelBn : opt.labelEn}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Origin District */}
      {districts.length > 0 && (
        <div className="pt-4 border-t border-primary/10">
          <h4 className="text-xs font-bold text-ink mb-2.5">
            {lang === 'bn' ? 'উৎপাদন জেলা' : 'Farmer District'}
          </h4>
          <select
            value={filters.district ?? ''}
            onChange={(e) => onChange({ district: e.target.value || undefined })}
            aria-label="Filter by origin district"
            className="w-full h-10 px-3 rounded-lg bg-white ghost-border text-xs font-medium text-ink"
          >
            <option value="">{lang === 'bn' ? 'সব জেলা' : 'All Districts'}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Price Range */}
      <div className="pt-4 border-t border-primary/10">
        <h4 className="text-xs font-bold text-ink mb-2.5">
          {lang === 'bn' ? 'মূল্য পরিসীমা' : 'Price Range'}
        </h4>
        <div className="space-y-1.5">
          {PRICE_RANGES.map((r) => {
            const active = filters.minPrice === r.min && filters.maxPrice === r.max;
            return (
              <button
                key={r.labelEn}
                type="button"
                onClick={() =>
                  onChange(
                    active
                      ? { minPrice: undefined, maxPrice: undefined }
                      : { minPrice: r.min, maxPrice: r.max }
                  )
                }
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  active ? 'bg-primary text-white font-semibold' : 'text-ink hover:bg-cream'
                }`}
              >
                {lang === 'bn' ? r.labelBn : r.labelEn}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function FilterBottomSheet({
  open,
  onClose,
  categories,
  districts,
  filters,
  onChange,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryDTO[];
  districts: string[];
  filters: ActiveFilterState;
  onChange: (patch: Partial<ActiveFilterState>) => void;
  onReset: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-black/45 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Filter Harvest"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[82vh] bg-white rounded-t-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-primary/10 flex items-center justify-between">
          <span className="font-display text-base font-bold text-ink">Filter Harvest</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="w-10 h-10 rounded-full hover:bg-cream flex items-center justify-center"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">
          <FilterPanelContent
            categories={categories}
            districts={districts}
            filters={filters}
            onChange={onChange}
            onReset={onReset}
          />
        </div>
        <div className="p-4 border-t border-primary/10 bg-cream/60">
          <Button className="w-full" onClick={onClose}>
            Show Matching Produce
          </Button>
        </div>
      </div>
    </div>
  );
}
