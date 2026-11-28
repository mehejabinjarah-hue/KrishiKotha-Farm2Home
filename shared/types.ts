export type Language = 'en' | 'bn';

export type FarmingPractice =
  | 'organic'
  | 'pesticide_free'
  | 'gap_certified'
  | 'conventional_verified';

export type HarvestWindow = 'today' | '12h' | 'preorder';

export type SortOption = 'freshest' | 'price_asc' | 'price_desc' | 'rating' | 'popular';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'card';

export type OrderStatus = 'placed' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';

export type InquiryType = 'contact' | 'seller' | 'community_building';

export interface CategoryDTO {
  id: string;
  slug: string;
  name_en: string;
  name_bn: string;
  icon: string;
  sort_order: number;
  image_url: string;
  product_count?: number;
}

export interface FarmerDTO {
  id: string;
  slug: string;
  name_en: string;
  name_bn: string;
  district: string;
  upazila: string;
  specialty: string;
  years_farming: number;
  acres: number;
  story: string;
  quote: string;
  photo_url: string;
  is_verified: boolean;
}

export interface ProductVariantDTO {
  id: string;
  product_id: string;
  sku: string;
  label_en: string;
  label_bn: string;
  unit_weight_grams: number;
  price_bdt: number;
  compare_at_price_bdt: number | null;
  stock_qty: number;
  is_default: boolean;
  sort_order: number;
}

export interface TraceLogEntry {
  time: string;
  title: string;
  location: string;
  details: string;
}

export interface ProductReviewDTO {
  id: string;
  product_id: string;
  author_name: string;
  area: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ProductSummaryDTO {
  id: string;
  slug: string;
  category_id: string;
  category_slug: string;
  category_name_en: string;
  category_name_bn: string;
  farmer_id: string;
  farmer_slug: string;
  farmer_name_en: string;
  farmer_name_bn: string;
  name_en: string;
  name_bn: string;
  image_url: string;
  origin_district: string;
  origin_hub: string;
  harvest_time: string;
  harvested_today: boolean;
  harvest_label: string;
  farming_practice: FarmingPractice;
  badges: string[];
  trace_id: string;
  rating_avg: number;
  rating_count: number;
  popularity_score: number;
  is_featured: boolean;
  basket_eligible: boolean;
  variants: ProductVariantDTO[];
  default_variant: ProductVariantDTO;
}

export interface ProductDetailDTO extends ProductSummaryDTO {
  description_en: string;
  description_bn: string;
  gallery_urls: string[];
  trace_log: TraceLogEntry[];
  farmer: FarmerDTO;
  reviews: ProductReviewDTO[];
  related: ProductSummaryDTO[];
}

export interface PaginatedProductsDTO {
  items: ProductSummaryDTO[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: {
    districts: string[];
    practices: FarmingPractice[];
  };
}

export interface CartItemDTO {
  id: string;
  variant_id: string;
  product_id: string;
  product_slug: string;
  product_name_en: string;
  product_name_bn: string;
  variant_label_en: string;
  variant_label_bn: string;
  unit_weight_grams: number;
  unit_price_bdt: number;
  compare_at_price_bdt: number | null;
  quantity: number;
  line_total_bdt: number;
  stock_qty: number;
  image_url: string;
  basket_eligible: boolean;
  farmer_name_en: string;
  origin_district: string;
}

export interface CartSummaryDTO {
  id: string;
  items: CartItemDTO[];
  item_count: number;
  distinct_count: number;
  subtotal_bdt: number;
  basket_discount_bdt: number;
  basket_eligible_distinct_count: number;
  coupon_code: string | null;
  coupon_discount_bdt: number;
  coupon_note: string | null;
  delivery_fee_bdt: number;
  free_delivery_threshold_bdt: number;
  amount_to_free_delivery_bdt: number;
  total_bdt: number;
}

export interface StandardBasketItemDTO {
  product_id: string;
  product_slug: string;
  variant_id: string;
  name_en: string;
  name_bn: string;
  variant_label_en: string;
  variant_label_bn: string;
  unit_weight_grams: number;
  price_bdt: number;
  image_url: string;
  farmer_name_en: string;
  origin_district: string;
  quantity: number;
}

export interface StandardBasketDTO {
  title_en: string;
  title_bn: string;
  items: StandardBasketItemDTO[];
  total_weight_grams: number;
  original_total_bdt: number;
  discounted_total_bdt: number;
  savings_bdt: number;
  discount_percent: number;
}

export interface WishlistItemDTO {
  id: string;
  product_id: string;
  created_at: string;
  product: ProductSummaryDTO;
}

export interface ProfileDTO {
  id: string;
  full_name: string;
  phone: string;
  address_line: string;
  area: string;
  city: string;
  postal_code: string;
  preferred_language: Language;
  is_guest: boolean;
  avatar_url: string;
  email?: string | null;
}

export interface OrderItemDTO {
  id: string;
  product_id: string;
  variant_id: string;
  product_name_en: string;
  product_name_bn: string;
  variant_label: string;
  unit_price_bdt: number;
  quantity: number;
  line_total_bdt: number;
  image_url: string;
}

export interface OrderDTO {
  id: string;
  order_number: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: string;
  subtotal_bdt: number;
  basket_discount_bdt: number;
  coupon_code: string | null;
  coupon_discount_bdt: number;
  delivery_fee_bdt: number;
  total_bdt: number;
  delivery_name: string;
  delivery_phone: string;
  delivery_address: string;
  delivery_area: string;
  delivery_slot: string;
  notes: string | null;
  created_at: string;
  items: OrderItemDTO[];
}

export interface HealthDTO {
  status: 'ok' | 'degraded';
  mode: 'supabase' | 'demo';
  supabaseConfigured: boolean;
  dbConnected: boolean;
  timestamp: string;
}

export interface ApiSuccessEnvelope<T> {
  ok: true;
  data: T;
}

export interface ApiErrorEnvelope {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;
