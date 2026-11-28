import { wishlistAddSchema } from '../../shared/schemas.js';
import type { WishlistItemDTO } from '../../shared/types.js';
import type { AuthContext } from '../auth.js';
import { ApiError } from '../http.js';
import { mapProductRows } from './products.js';

export async function handleListWishlist(auth: AuthContext): Promise<WishlistItemDTO[]> {
  const { data, error } = await auth.supabase
    .from('wishlist_items')
    .select(
      `
      id,
      product_id,
      created_at,
      products!inner (
        *,
        categories:category_id(id, slug, name_en, name_bn),
        farmers:farmer_id(id, slug, name_en, name_bn),
        product_variants(*)
      )
    `
    )
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load saved wishlist items.');
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((row: any) => {
    const [product] = mapProductRows([row.products]);
    return {
      id: String(row.id),
      product_id: String(row.product_id),
      created_at: String(row.created_at),
      product,
    };
  });
}

export async function handleAddWishlist(auth: AuthContext, body: unknown): Promise<WishlistItemDTO[]> {
  const parsed = wishlistAddSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid product ID.', parsed.error.flatten());
  }

  const { error } = await auth.supabase
    .from('wishlist_items')
    .upsert(
      { user_id: auth.user.id, product_id: parsed.data.productId },
      { onConflict: 'user_id,product_id', ignoreDuplicates: true }
    );

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to save produce to wishlist.');
  }

  return handleListWishlist(auth);
}

export async function handleRemoveWishlist(
  auth: AuthContext,
  productId: string
): Promise<WishlistItemDTO[]> {
  const { error } = await auth.supabase
    .from('wishlist_items')
    .delete()
    .eq('user_id', auth.user.id)
    .eq('product_id', productId);

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to remove produce from wishlist.');
  }

  return handleListWishlist(auth);
}
