import type { FarmerDTO, ProductSummaryDTO } from '../../shared/types.js';
import { ApiError } from '../http.js';
import { createAnonClient } from '../supabase.js';
import { mapProductRows } from './products.js';

export async function handleListFarmers(): Promise<FarmerDTO[]> {
  const supabase = createAnonClient();
  const { data, error } = await supabase
    .from('farmers')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load partner farmers.');
  }

  return (data ?? []).map((f) => ({
    id: f.id,
    slug: f.slug,
    name_en: f.name_en,
    name_bn: f.name_bn,
    district: f.district,
    upazila: f.upazila,
    specialty: f.specialty,
    years_farming: Number(f.years_farming),
    acres: Number(f.acres),
    story: f.story,
    quote: f.quote,
    photo_url: f.photo_url,
    is_verified: Boolean(f.is_verified),
  }));
}

export async function handleGetFarmer(
  slug: string
): Promise<{ farmer: FarmerDTO; products: ProductSummaryDTO[] }> {
  const supabase = createAnonClient();
  const { data: farmer, error } = await supabase
    .from('farmers')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error || !farmer) {
    throw new ApiError(404, 'FARMER_NOT_FOUND', 'Farmer profile not found.');
  }

  const { data: prodRows, error: prodErr } = await supabase
    .from('products')
    .select(
      `
      *,
      categories:category_id(id, slug, name_en, name_bn),
      farmers:farmer_id(id, slug, name_en, name_bn),
      product_variants(*)
    `
    )
    .eq('farmer_id', farmer.id)
    .eq('is_active', true)
    .order('is_featured', { ascending: false });

  if (prodErr) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load farmer produce.');
  }

  return {
    farmer: {
      id: farmer.id,
      slug: farmer.slug,
      name_en: farmer.name_en,
      name_bn: farmer.name_bn,
      district: farmer.district,
      upazila: farmer.upazila,
      specialty: farmer.specialty,
      years_farming: Number(farmer.years_farming),
      acres: Number(farmer.acres),
      story: farmer.story,
      quote: farmer.quote,
      photo_url: farmer.photo_url,
      is_verified: Boolean(farmer.is_verified),
    },
    products: mapProductRows(prodRows ?? []),
  };
}
