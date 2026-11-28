import type { CategoryDTO } from '../../shared/types.js';
import { ApiError } from '../http.js';
import { createAnonClient } from '../supabase.js';

export async function handleListCategories(): Promise<CategoryDTO[]> {
  const supabase = createAnonClient();

  const [{ data: categories, error: catErr }, { data: products, error: prodErr }] =
    await Promise.all([
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('products').select('category_id').eq('is_active', true),
    ]);

  if (catErr) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load categories.');
  }
  if (prodErr) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to count category products.');
  }

  const counts = new Map<string, number>();
  for (const row of products ?? []) {
    counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
  }

  return (categories ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name_en: c.name_en,
    name_bn: c.name_bn,
    icon: c.icon,
    sort_order: c.sort_order,
    image_url: c.image_url,
    product_count: counts.get(c.id) ?? 0,
  }));
}
