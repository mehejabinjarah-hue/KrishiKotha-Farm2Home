import { productsQuerySchema } from '../../shared/schemas.js';
import type {
  FarmingPractice,
  PaginatedProductsDTO,
  ProductDetailDTO,
  ProductSummaryDTO,
  ProductVariantDTO,
  StandardBasketDTO,
  TraceLogEntry,
} from '../../shared/types.js';
import { ApiError } from '../http.js';
import { calculateCartPricing } from '../pricing.js';
import { createAnonClient } from '../supabase.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProductRows(rows: any[]): ProductSummaryDTO[] {
  return rows.map((row) => {
    const variants: ProductVariantDTO[] = (row.product_variants ?? [])
      .map((v: Record<string, unknown>) => ({
        id: String(v.id),
        product_id: String(v.product_id),
        sku: String(v.sku),
        label_en: String(v.label_en),
        label_bn: String(v.label_bn),
        unit_weight_grams: Number(v.unit_weight_grams),
        price_bdt: Number(v.price_bdt),
        compare_at_price_bdt:
          v.compare_at_price_bdt !== null && v.compare_at_price_bdt !== undefined
            ? Number(v.compare_at_price_bdt)
            : null,
        stock_qty: Number(v.stock_qty),
        is_default: Boolean(v.is_default),
        sort_order: Number(v.sort_order ?? 0),
      }))
      .sort((a: ProductVariantDTO, b: ProductVariantDTO) => a.sort_order - b.sort_order);

    const defaultVariant =
      variants.find((v) => v.is_default) ??
      variants[0] ?? {
        id: '',
        product_id: String(row.id),
        sku: 'N/A',
        label_en: 'Standard Pack',
        label_bn: 'স্ট্যান্ডার্ড প্যাক',
        unit_weight_grams: 500,
        price_bdt: 0,
        compare_at_price_bdt: null,
        stock_qty: 0,
        is_default: true,
        sort_order: 0,
      };

    const cat = row.categories ?? {};
    const farmer = row.farmers ?? {};

    return {
      id: String(row.id),
      slug: String(row.slug),
      category_id: String(row.category_id),
      category_slug: String(cat.slug ?? ''),
      category_name_en: String(cat.name_en ?? ''),
      category_name_bn: String(cat.name_bn ?? ''),
      farmer_id: String(row.farmer_id),
      farmer_slug: String(farmer.slug ?? ''),
      farmer_name_en: String(farmer.name_en ?? ''),
      farmer_name_bn: String(farmer.name_bn ?? ''),
      name_en: String(row.name_en),
      name_bn: String(row.name_bn),
      image_url: String(row.image_url),
      origin_district: String(row.origin_district),
      origin_hub: String(row.origin_hub),
      harvest_time: String(row.harvest_time),
      harvested_today: Boolean(row.harvested_today),
      harvest_label: String(row.harvest_label),
      farming_practice: row.farming_practice as FarmingPractice,
      badges: Array.isArray(row.badges) ? row.badges : [],
      trace_id: String(row.trace_id),
      rating_avg: Number(row.rating_avg ?? 4.8),
      rating_count: Number(row.rating_count ?? 0),
      popularity_score: Number(row.popularity_score ?? 0),
      is_featured: Boolean(row.is_featured),
      basket_eligible: Boolean(row.basket_eligible),
      variants,
      default_variant: defaultVariant,
    };
  });
}

export async function handleListProducts(
  rawQuery: Record<string, string | string[] | undefined>
): Promise<PaginatedProductsDTO> {
  const flat: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawQuery)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }

  const parsed = productsQuerySchema.safeParse(flat);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid product filter parameters.', parsed.error.flatten());
  }
  const params = parsed.data;

  const supabase = createAnonClient();
  const { data: rows, error } = await supabase
    .from('products')
    .select(
      `
      *,
      categories:category_id(id, slug, name_en, name_bn),
      farmers:farmer_id(id, slug, name_en, name_bn),
      product_variants(*)
    `
    )
    .eq('is_active', true);

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load produce catalogue.');
  }

  const allItems = mapProductRows(rows ?? []);
  const districts = Array.from(new Set(allItems.map((p) => p.origin_district))).sort();
  const practices = Array.from(new Set(allItems.map((p) => p.farming_practice)));

  let filtered = allItems;

  if (params.q) {
    const qLower = params.q.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name_en.toLowerCase().includes(qLower) ||
        p.name_bn.includes(params.q!) ||
        p.origin_district.toLowerCase().includes(qLower) ||
        p.farmer_name_en.toLowerCase().includes(qLower) ||
        p.category_name_en.toLowerCase().includes(qLower)
    );
  }

  if (params.category) {
    filtered = filtered.filter((p) => p.category_slug === params.category);
  }

  if (params.district) {
    filtered = filtered.filter(
      (p) => p.origin_district.toLowerCase() === params.district!.toLowerCase()
    );
  }

  if (params.practice) {
    filtered = filtered.filter((p) => p.farming_practice === params.practice);
  }

  if (params.harvest === 'today') {
    filtered = filtered.filter((p) => p.harvested_today);
  } else if (params.harvest === '12h') {
    filtered = filtered.filter(
      (p) => p.harvested_today || p.harvest_label.toLowerCase().includes('12h')
    );
  } else if (params.harvest === 'preorder') {
    filtered = filtered.filter((p) => !p.harvested_today);
  }

  if (params.featured !== undefined) {
    filtered = filtered.filter((p) => p.is_featured === params.featured);
  }

  if (params.minPrice !== undefined) {
    filtered = filtered.filter((p) => p.default_variant.price_bdt >= params.minPrice!);
  }

  if (params.maxPrice !== undefined) {
    filtered = filtered.filter((p) => p.default_variant.price_bdt <= params.maxPrice!);
  }

  filtered.sort((a, b) => {
    switch (params.sort) {
      case 'price_asc':
        return a.default_variant.price_bdt - b.default_variant.price_bdt;
      case 'price_desc':
        return b.default_variant.price_bdt - a.default_variant.price_bdt;
      case 'rating':
        return b.rating_avg - a.rating_avg || b.rating_count - a.rating_count;
      case 'popular':
        return b.popularity_score - a.popularity_score;
      case 'freshest':
      default:
        return (
          Number(b.harvested_today) - Number(a.harvested_today) ||
          new Date(b.harvest_time).getTime() - new Date(a.harvest_time).getTime()
        );
    }
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const safePage = Math.min(params.page, totalPages);
  const start = (safePage - 1) * params.pageSize;
  const items = filtered.slice(start, start + params.pageSize);

  return {
    items,
    total,
    page: safePage,
    pageSize: params.pageSize,
    totalPages,
    facets: {
      districts,
      practices,
    },
  };
}

export async function handleGetProduct(slug: string): Promise<ProductDetailDTO> {
  const supabase = createAnonClient();

  const { data: row, error } = await supabase
    .from('products')
    .select(
      `
      *,
      categories:category_id(id, slug, name_en, name_bn),
      farmers:farmer_id(*),
      product_variants(*),
      product_reviews(*)
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (error || !row) {
    throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Produce item not found.');
  }

  const [summary] = mapProductRows([row]);

  const { data: relatedRows } = await supabase
    .from('products')
    .select(
      `
      *,
      categories:category_id(id, slug, name_en, name_bn),
      farmers:farmer_id(id, slug, name_en, name_bn),
      product_variants(*)
    `
    )
    .eq('is_active', true)
    .neq('id', row.id)
    .order('harvested_today', { ascending: false })
    .limit(4);

  const farmerRow = row.farmers ?? {};
  const traceLog: TraceLogEntry[] = Array.isArray(row.trace_log) ? row.trace_log : [];
  const reviews = Array.isArray(row.product_reviews)
    ? row.product_reviews.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        product_id: String(r.product_id),
        author_name: String(r.author_name),
        area: String(r.area),
        rating: Number(r.rating),
        comment: String(r.comment),
        created_at: String(r.created_at),
      }))
    : [];

  return {
    ...summary,
    description_en: String(row.description_en),
    description_bn: String(row.description_bn),
    gallery_urls:
      Array.isArray(row.gallery_urls) && row.gallery_urls.length > 0
        ? row.gallery_urls
        : [summary.image_url],
    trace_log: traceLog,
    farmer: {
      id: String(farmerRow.id),
      slug: String(farmerRow.slug),
      name_en: String(farmerRow.name_en),
      name_bn: String(farmerRow.name_bn),
      district: String(farmerRow.district),
      upazila: String(farmerRow.upazila),
      specialty: String(farmerRow.specialty),
      years_farming: Number(farmerRow.years_farming ?? 5),
      acres: Number(farmerRow.acres ?? 2.0),
      story: String(farmerRow.story ?? ''),
      quote: String(farmerRow.quote ?? ''),
      photo_url: String(farmerRow.photo_url ?? '/images/placeholder-farmer.svg'),
      is_verified: Boolean(farmerRow.is_verified ?? true),
    },
    reviews,
    related: mapProductRows(relatedRows ?? []),
  };
}

const STANDARD_BASKET_SLUGS = [
  'bogura-red-potatoes',
  'pabna-country-onions',
  'tender-bottle-gourd-lau',
  'green-chili-cilantro',
  'deshi-tomato',
];

export async function handleStandardBasket(): Promise<StandardBasketDTO> {
  const supabase = createAnonClient();
  const { data: rows, error } = await supabase
    .from('products')
    .select(
      `
      *,
      categories:category_id(id, slug, name_en, name_bn),
      farmers:farmer_id(id, slug, name_en, name_bn),
      product_variants(*)
    `
    )
    .in('slug', STANDARD_BASKET_SLUGS)
    .eq('is_active', true);

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load weekly basket composition.');
  }

  const mapped = mapProductRows(rows ?? []);
  const items = mapped.map((p) => ({
    product_id: p.id,
    product_slug: p.slug,
    variant_id: p.default_variant.id,
    name_en: p.name_en,
    name_bn: p.name_bn,
    variant_label_en: p.default_variant.label_en,
    variant_label_bn: p.default_variant.label_bn,
    unit_weight_grams: p.default_variant.unit_weight_grams,
    price_bdt: p.default_variant.price_bdt,
    image_url: p.image_url,
    farmer_name_en: p.farmer_name_en,
    origin_district: p.origin_district,
    quantity: 1,
  }));

  const pricing = calculateCartPricing(
    items.map((item) => ({
      productId: item.product_id,
      unitPriceBdt: item.price_bdt,
      quantity: item.quantity,
      basketEligible: true,
    }))
  );

  const totalWeight = items.reduce((sum, item) => sum + item.unit_weight_grams * item.quantity, 0);

  return {
    title_en: 'Standard 4-Person Weekly Basket',
    title_bn: '৪ জনের সাপ্তাহিক তাজা ঝুড়ি',
    items,
    total_weight_grams: totalWeight,
    original_total_bdt: pricing.subtotalBdt,
    discounted_total_bdt: Math.max(0, pricing.subtotalBdt - pricing.basketDiscountBdt),
    savings_bdt: pricing.basketDiscountBdt,
    discount_percent: 15,
  };
}
