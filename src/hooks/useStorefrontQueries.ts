import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CartSummaryDTO,
  CategoryDTO,
  FarmerDTO,
  OrderDTO,
  PaginatedProductsDTO,
  ProductDetailDTO,
  ProfileDTO,
  StandardBasketDTO,
  WishlistItemDTO,
} from '../../shared/types';
import {
  DEMO_FARMERS,
  DEMO_PRODUCTS,
  getDemoCategoriesWithCounts,
  getDemoProductDetail,
  getDemoStandardBasket,
} from '../demo/sampleData';
import { apiRequest } from '../lib/apiClient';
import {
  buildLocalCartSummary,
  clearLocalCart,
  LOCAL_WISHLIST_KEY,
  readLocalCartRaw,
  recomputeCartSummary,
  writeLocalCartRaw,
  writeLocalCouponCode,
  type LocalCartSnapshot,
} from '../lib/cartUtils';
import { useAppState } from './useAppState';

export interface ProductFilters {
  q?: string;
  category?: string;
  district?: string;
  practice?: string;
  harvest?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  featured?: boolean;
  page?: number;
  pageSize?: number;
}

export function useCategories() {
  const { isDemoMode } = useAppState();
  return useQuery<CategoryDTO[]>({
    queryKey: ['categories', isDemoMode],
    queryFn: async () => {
      if (isDemoMode) return getDemoCategoriesWithCounts();
      return apiRequest<CategoryDTO[]>('/api/categories');
    },
    staleTime: 60_000,
  });
}

export function useProducts(filters: ProductFilters = {}) {
  const { isDemoMode } = useAppState();
  return useQuery<PaginatedProductsDTO>({
    queryKey: ['products', isDemoMode, filters],
    queryFn: async () => {
      if (isDemoMode) {
        let list = [...DEMO_PRODUCTS];
        if (filters.q) {
          const qL = filters.q.toLowerCase();
          list = list.filter(
            (p) =>
              p.name_en.toLowerCase().includes(qL) ||
              p.name_bn.includes(filters.q!) ||
              p.origin_district.toLowerCase().includes(qL) ||
              p.farmer_name_en.toLowerCase().includes(qL)
          );
        }
        if (filters.category) list = list.filter((p) => p.category_slug === filters.category);
        if (filters.district) list = list.filter((p) => p.origin_district === filters.district);
        if (filters.practice) list = list.filter((p) => p.farming_practice === filters.practice);
        if (filters.harvest === 'today') list = list.filter((p) => p.harvested_today);
        if (filters.harvest === 'preorder') list = list.filter((p) => !p.harvested_today);
        if (filters.featured) list = list.filter((p) => p.is_featured);
        if (filters.minPrice !== undefined)
          list = list.filter((p) => p.default_variant.price_bdt >= filters.minPrice!);
        if (filters.maxPrice !== undefined)
          list = list.filter((p) => p.default_variant.price_bdt <= filters.maxPrice!);

        list.sort((a, b) => {
          switch (filters.sort) {
            case 'price_asc':
              return a.default_variant.price_bdt - b.default_variant.price_bdt;
            case 'price_desc':
              return b.default_variant.price_bdt - a.default_variant.price_bdt;
            case 'rating':
              return b.rating_avg - a.rating_avg;
            case 'popular':
              return b.popularity_score - a.popularity_score;
            default:
              return Number(b.harvested_today) - Number(a.harvested_today);
          }
        });

        const pageSize = filters.pageSize ?? 12;
        const page = filters.page ?? 1;
        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const safePage = Math.min(page, totalPages);
        const start = (safePage - 1) * pageSize;

        return {
          items: list.slice(start, start + pageSize),
          total,
          page: safePage,
          pageSize,
          totalPages,
          facets: {
            districts: Array.from(new Set(DEMO_PRODUCTS.map((p) => p.origin_district))).sort(),
            practices: Array.from(new Set(DEMO_PRODUCTS.map((p) => p.farming_practice))),
          },
        };
      }

      const sp = new URLSearchParams();
      if (filters.q) sp.set('q', filters.q);
      if (filters.category) sp.set('category', filters.category);
      if (filters.district) sp.set('district', filters.district);
      if (filters.practice) sp.set('practice', filters.practice);
      if (filters.harvest) sp.set('harvest', filters.harvest);
      if (filters.minPrice !== undefined) sp.set('minPrice', String(filters.minPrice));
      if (filters.maxPrice !== undefined) sp.set('maxPrice', String(filters.maxPrice));
      if (filters.sort) sp.set('sort', filters.sort);
      if (filters.featured !== undefined) sp.set('featured', String(filters.featured));
      if (filters.page) sp.set('page', String(filters.page));
      if (filters.pageSize) sp.set('pageSize', String(filters.pageSize));

      return apiRequest<PaginatedProductsDTO>(`/api/products?${sp.toString()}`);
    },
    staleTime: 30_000,
  });
}

export function useProduct(slug: string) {
  const { isDemoMode } = useAppState();
  return useQuery<ProductDetailDTO>({
    queryKey: ['product', slug, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        const detail = getDemoProductDetail(slug);
        if (!detail) throw new Error('Produce item not found.');
        return detail;
      }
      return apiRequest<ProductDetailDTO>(`/api/products/${encodeURIComponent(slug)}`);
    },
    enabled: Boolean(slug),
  });
}

export function useFarmers() {
  const { isDemoMode } = useAppState();
  return useQuery<FarmerDTO[]>({
    queryKey: ['farmers', isDemoMode],
    queryFn: async () => {
      if (isDemoMode) return DEMO_FARMERS;
      return apiRequest<FarmerDTO[]>('/api/farmers');
    },
    staleTime: 60_000,
  });
}

export function useFarmer(slug: string) {
  const { isDemoMode } = useAppState();
  return useQuery({
    queryKey: ['farmer', slug, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        const farmer = DEMO_FARMERS.find((f) => f.slug === slug);
        if (!farmer) throw new Error('Farmer not found.');
        return {
          farmer,
          products: DEMO_PRODUCTS.filter((p) => p.farmer_slug === slug),
        };
      }
      return apiRequest<{ farmer: FarmerDTO; products: typeof DEMO_PRODUCTS }>(
        `/api/farmers/${encodeURIComponent(slug)}`
      );
    },
    enabled: Boolean(slug),
  });
}

export function useStandardBasket() {
  const { isDemoMode } = useAppState();
  return useQuery<StandardBasketDTO>({
    queryKey: ['standard-basket', isDemoMode],
    queryFn: async () => {
      if (isDemoMode) return getDemoStandardBasket();
      return apiRequest<StandardBasketDTO>('/api/baskets/standard');
    },
    staleTime: 60_000,
  });
}

export function useCart() {
  const { isAuthenticated, isDemoMode, userKey } = useAppState();
  return useQuery<CartSummaryDTO>({
    queryKey: ['cart', isDemoMode, userKey],
    queryFn: async () => {
      if (isDemoMode || !isAuthenticated) {
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }
      return apiRequest<CartSummaryDTO>('/api/cart', { requireAuth: true });
    },
  });
}

export function useAddToCart() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey, showToast, lang } = useAppState();

  return useMutation({
    mutationFn: async ({
      variantId,
      quantity,
      snapshot,
    }: {
      variantId: string;
      quantity: number;
      snapshot?: LocalCartSnapshot;
    }) => {
      if (isDemoMode || !isAuthenticated) {
        const raw = readLocalCartRaw();
        const existing = raw.find((i) => i.variantId === variantId);
        const maxStock = snapshot?.stock_qty && snapshot.stock_qty > 0 ? Math.min(50, snapshot.stock_qty) : 50;
        if (existing) {
          const nextQty = existing.quantity + quantity;
          if (nextQty > maxStock) {
            throw new Error(`Maximum ${maxStock} packs available for this item.`);
          }
          existing.quantity = nextQty;
          if (snapshot && !existing.snapshot) existing.snapshot = snapshot;
        } else {
          if (snapshot && snapshot.stock_qty <= 0) {
            throw new Error('This pack is currently out of stock.');
          }
          raw.push({
            id: `local-ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            variantId,
            quantity: Math.min(maxStock, Math.max(1, quantity)),
            snapshot,
          });
        }
        writeLocalCartRaw(raw);
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }

      return apiRequest<CartSummaryDTO>('/api/cart/items', {
        method: 'POST',
        body: { variantId, quantity },
        requireAuth: true,
      });
    },
    onSuccess: (nextCart) => {
      queryClient.setQueryData(['cart', isDemoMode, userKey], nextCart);
      showToast(lang === 'bn' ? 'ঝুড়িতে যোগ হয়েছে' : 'Added to basket');
    },
    onError: (err: Error) => {
      showToast(err.message, 'error');
    },
  });
}

export function useAddBatchToCart() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey, showToast, lang } = useAppState();

  return useMutation({
    mutationFn: async (
      entries: Array<{ variantId: string; quantity: number; snapshot?: LocalCartSnapshot }>
    ) => {
      if (entries.length === 0) {
        throw new Error('Select at least one item to add.');
      }

      if (isDemoMode || !isAuthenticated) {
        const raw = readLocalCartRaw();
        for (const entry of entries) {
          const existing = raw.find((i) => i.variantId === entry.variantId);
          const maxStock =
            entry.snapshot?.stock_qty && entry.snapshot.stock_qty > 0
              ? Math.min(50, entry.snapshot.stock_qty)
              : 50;
          if (existing) {
            existing.quantity = Math.min(maxStock, existing.quantity + entry.quantity);
            if (entry.snapshot && !existing.snapshot) existing.snapshot = entry.snapshot;
          } else {
            raw.push({
              id: `local-ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              variantId: entry.variantId,
              quantity: Math.min(maxStock, Math.max(1, entry.quantity)),
              snapshot: entry.snapshot,
            });
          }
        }
        writeLocalCartRaw(raw);
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }

      let latest: CartSummaryDTO | null = null;
      for (const entry of entries) {
        latest = await apiRequest<CartSummaryDTO>('/api/cart/items', {
          method: 'POST',
          body: { variantId: entry.variantId, quantity: entry.quantity },
          requireAuth: true,
        });
      }
      if (!latest) {
        return apiRequest<CartSummaryDTO>('/api/cart', { requireAuth: true });
      }
      return latest;
    },
    onSuccess: (nextCart, vars) => {
      queryClient.setQueryData(['cart', isDemoMode, userKey], nextCart);
      showToast(
        lang === 'bn'
          ? `${vars.length}টি পণ্য ঝুড়িতে যোগ হয়েছে`
          : `${vars.length} items added to your basket`
      );
    },
    onError: (err: Error) => {
      showToast(err.message, 'error');
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey, showToast } = useAppState();
  const cartKey = ['cart', isDemoMode, userKey] as const;

  return useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
      if (isDemoMode || !isAuthenticated) {
        const raw = readLocalCartRaw();
        const next =
          quantity <= 0
            ? raw.filter((i) => i.id !== itemId)
            : raw.map((i) => (i.id === itemId ? { ...i, quantity } : i));
        writeLocalCartRaw(next);
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }
      return apiRequest<CartSummaryDTO>(`/api/cart/items/${itemId}`, {
        method: 'PATCH',
        body: { quantity },
        requireAuth: true,
      });
    },
    onMutate: async ({ itemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: cartKey });
      const prev = queryClient.getQueryData<CartSummaryDTO>(cartKey);
      if (prev) {
        const nextItems =
          quantity <= 0
            ? prev.items.filter((i) => i.id !== itemId)
            : prev.items.map((i) =>
                i.id === itemId
                  ? { ...i, quantity, line_total_bdt: i.unit_price_bdt * quantity }
                  : i
              );
        const nextCoupon = nextItems.length === 0 ? null : prev.coupon_code;
        queryClient.setQueryData(cartKey, recomputeCartSummary(nextItems, nextCoupon, prev.id));
      }
      return { prev };
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(cartKey, ctx.prev);
      }
      showToast(err.message, 'error');
    },
    onSuccess: (nextCart) => {
      queryClient.setQueryData(cartKey, nextCart);
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey, showToast } = useAppState();
  const cartKey = ['cart', isDemoMode, userKey] as const;

  return useMutation({
    mutationFn: async (itemId: string) => {
      if (isDemoMode || !isAuthenticated) {
        writeLocalCartRaw(readLocalCartRaw().filter((i) => i.id !== itemId));
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }
      return apiRequest<CartSummaryDTO>(`/api/cart/items/${itemId}`, {
        method: 'DELETE',
        requireAuth: true,
      });
    },
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: cartKey });
      const prev = queryClient.getQueryData<CartSummaryDTO>(cartKey);
      if (prev) {
        const nextItems = prev.items.filter((i) => i.id !== itemId);
        const nextCoupon = nextItems.length === 0 ? null : prev.coupon_code;
        queryClient.setQueryData(cartKey, recomputeCartSummary(nextItems, nextCoupon, prev.id));
      }
      return { prev };
    },
    onSuccess: (nextCart) => {
      queryClient.setQueryData(cartKey, nextCart);
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(cartKey, ctx.prev);
      }
      showToast(err.message, 'error');
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey, showToast, lang } = useAppState();
  const cartKey = ['cart', isDemoMode, userKey] as const;

  return useMutation({
    mutationFn: async () => {
      if (isDemoMode || !isAuthenticated) {
        clearLocalCart();
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }
      return apiRequest<CartSummaryDTO>('/api/cart', {
        method: 'DELETE',
        requireAuth: true,
      });
    },
    onSuccess: (nextCart) => {
      queryClient.setQueryData(cartKey, nextCart);
      showToast(lang === 'bn' ? 'ঝুড়ি খালি করা হয়েছে' : 'Basket cleared', 'info');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });
}

export function useApplyCoupon() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey, showToast } = useAppState();
  const cartKey = ['cart', isDemoMode, userKey] as const;

  return useMutation({
    mutationFn: async (code: string) => {
      const upper = code.trim().toUpperCase();
      if (isDemoMode || !isAuthenticated) {
        if (upper !== 'KRISHI100') {
          throw new Error('Invalid coupon code (try KRISHI100 for orders of ৳799+).');
        }
        writeLocalCouponCode(upper);
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }
      return apiRequest<CartSummaryDTO>('/api/cart/coupon', {
        method: 'POST',
        body: { code: upper },
        requireAuth: true,
      });
    },
    onSuccess: (nextCart) => {
      queryClient.setQueryData(cartKey, nextCart);
      showToast(nextCart.coupon_note || 'Coupon updated.');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });
}

export function useRemoveCoupon() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey } = useAppState();
  const cartKey = ['cart', isDemoMode, userKey] as const;

  return useMutation({
    mutationFn: async () => {
      if (isDemoMode || !isAuthenticated) {
        writeLocalCouponCode(null);
        return buildLocalCartSummary(isDemoMode ? 'demo-cart' : 'visitor-cart');
      }
      return apiRequest<CartSummaryDTO>('/api/cart/coupon', {
        method: 'DELETE',
        requireAuth: true,
      });
    },
    onSuccess: (nextCart) => {
      queryClient.setQueryData(cartKey, nextCart);
    },
  });
}

export function useWishlist() {
  const { isAuthenticated, isDemoMode, userKey } = useAppState();
  return useQuery<WishlistItemDTO[]>({
    queryKey: ['wishlist', isDemoMode, userKey],
    queryFn: async () => {
      if (isDemoMode) {
        try {
          const ids: string[] = JSON.parse(localStorage.getItem(LOCAL_WISHLIST_KEY) || '[]');
          return DEMO_PRODUCTS.filter((p) => ids.includes(p.id)).map((product) => ({
            id: `demo-wl-${product.id}`,
            product_id: product.id,
            created_at: new Date().toISOString(),
            product,
          }));
        } catch {
          return [];
        }
      }
      if (!isAuthenticated) return [];
      return apiRequest<WishlistItemDTO[]>('/api/wishlist', { requireAuth: true });
    },
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDemoMode, userKey, openAuthModal, showToast, lang } = useAppState();
  const wishlistKey = ['wishlist', isDemoMode, userKey] as const;

  return useMutation({
    mutationFn: async ({ productId, isSaved }: { productId: string; isSaved: boolean }) => {
      if (isDemoMode) {
        const ids: string[] = JSON.parse(localStorage.getItem(LOCAL_WISHLIST_KEY) || '[]');
        const nextIds = isSaved
          ? ids.filter((id) => id !== productId)
          : Array.from(new Set([...ids, productId]));
        localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(nextIds));
        return DEMO_PRODUCTS.filter((p) => nextIds.includes(p.id)).map((product) => ({
          id: `demo-wl-${product.id}`,
          product_id: product.id,
          created_at: new Date().toISOString(),
          product,
        }));
      }
      if (!isAuthenticated) {
        openAuthModal('Sign in or continue as Guest to save items to your wishlist.');
        throw new Error('AUTH_PROMPTED');
      }
      if (isSaved) {
        return apiRequest<WishlistItemDTO[]>(`/api/wishlist/${productId}`, {
          method: 'DELETE',
          requireAuth: true,
        });
      }
      return apiRequest<WishlistItemDTO[]>('/api/wishlist', {
        method: 'POST',
        body: { productId },
        requireAuth: true,
      });
    },
    onSuccess: (nextWishlist, vars) => {
      queryClient.setQueryData(wishlistKey, nextWishlist);
      showToast(
        vars.isSaved
          ? lang === 'bn'
            ? 'পছন্দের তালিকা থেকে সরানো হয়েছে'
            : 'Removed from wishlist'
          : lang === 'bn'
          ? 'পছন্দের তালিকায় যুক্ত হয়েছে'
          : 'Saved to wishlist'
      );
    },
    onError: (err: Error) => {
      if (err.message === 'AUTH_PROMPTED') return;
      showToast(err.message, 'error');
    },
  });
}

export function useProfile() {
  const { isAuthenticated, isDemoMode, userKey } = useAppState();
  return useQuery<ProfileDTO>({
    queryKey: ['profile', isDemoMode, userKey],
    queryFn: async () => {
      return apiRequest<ProfileDTO>('/api/me', { requireAuth: true });
    },
    enabled: !isDemoMode && isAuthenticated,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { isDemoMode, userKey, showToast } = useAppState();
  return useMutation({
    mutationFn: async (body: Partial<ProfileDTO>) => {
      return apiRequest<ProfileDTO>('/api/me', {
        method: 'PATCH',
        body,
        requireAuth: true,
      });
    },
    onSuccess: (next) => {
      queryClient.setQueryData(['profile', isDemoMode, userKey], next);
      showToast('Profile saved.');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });
}

export function useOrders() {
  const { isAuthenticated, isDemoMode, userKey } = useAppState();
  return useQuery<OrderDTO[]>({
    queryKey: ['orders', isDemoMode, userKey],
    queryFn: async () => apiRequest<OrderDTO[]>('/api/orders', { requireAuth: true }),
    enabled: !isDemoMode && isAuthenticated,
  });
}

export function useOrder(id: string) {
  const { isAuthenticated, isDemoMode, userKey } = useAppState();
  return useQuery<OrderDTO>({
    queryKey: ['order', id, isDemoMode, userKey],
    queryFn: async () => apiRequest<OrderDTO>(`/api/orders/${id}`, { requireAuth: true }),
    enabled: !isDemoMode && isAuthenticated && Boolean(id),
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  const { isDemoMode, showToast } = useAppState();

  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      if (isDemoMode) {
        const cart = buildLocalCartSummary('demo-cart');
        if (cart.items.length === 0) throw new Error('Your basket is empty.');
        clearLocalCart();
        const demoOrder: OrderDTO = {
          id: 'demo-order-preview',
          order_number: 'KK-DEMO-PREVIEW',
          status: 'placed',
          payment_method: (body.payment_method as OrderDTO['payment_method']) || 'cod',
          payment_status: 'demo_preview_not_saved',
          subtotal_bdt: cart.subtotal_bdt,
          basket_discount_bdt: cart.basket_discount_bdt,
          coupon_code: cart.coupon_code,
          coupon_discount_bdt: cart.coupon_discount_bdt,
          delivery_fee_bdt: cart.delivery_fee_bdt,
          total_bdt: cart.total_bdt,
          delivery_name: String(body.delivery_name || ''),
          delivery_phone: String(body.delivery_phone || ''),
          delivery_address: String(body.delivery_address || ''),
          delivery_area: String(body.delivery_area || 'Gulshan'),
          delivery_slot: String(body.delivery_slot || ''),
          notes: body.notes ? String(body.notes) : null,
          created_at: new Date().toISOString(),
          items: cart.items.map((i) => ({
            id: i.id,
            product_id: i.product_id,
            variant_id: i.variant_id,
            product_name_en: i.product_name_en,
            product_name_bn: i.product_name_bn,
            variant_label: i.variant_label_en,
            unit_price_bdt: i.unit_price_bdt,
            quantity: i.quantity,
            line_total_bdt: i.line_total_bdt,
            image_url: i.image_url,
          })),
        };
        sessionStorage.setItem('krishikotha_last_demo_order', JSON.stringify(demoOrder));
        return demoOrder;
      }

      return apiRequest<OrderDTO>('/api/orders', {
        method: 'POST',
        body,
        requireAuth: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      showToast('Demonstration order placed!');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });
}
