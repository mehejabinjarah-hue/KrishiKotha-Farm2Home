import type { ServerResponse } from 'node:http';
import { z } from 'zod';
import { optionalAuth, requireAuth } from './auth.js';
import { handleListCategories } from './handlers/categories.js';
import {
  handleAddCartItem,
  handleApplyCoupon,
  handleClearCart,
  handleDeleteCartItem,
  handleGetCart,
  handleRemoveCoupon,
  handleUpdateCartItem,
} from './handlers/cart.js';
import { handleGetFarmer, handleListFarmers } from './handlers/farmers.js';
import { handleHealth } from './handlers/health.js';
import { handleCreateInquiry } from './handlers/inquiries.js';
import { handleCreateOrder, handleGetOrder, handleListOrders } from './handlers/orders.js';
import {
  handleGetProduct,
  handleListProducts,
  handleStandardBasket,
} from './handlers/products.js';
import { handleGetMe, handleUpdateMe } from './handlers/profile.js';
import { handleAddWishlist, handleListWishlist, handleRemoveWishlist } from './handlers/wishlist.js';
import { ApiError, applyCorsHeaders, sendError, sendOk, type AppRequest } from './http.js';

const uuidSchema = z.string().uuid();

function assertUuid(value: string, label: string): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', `Invalid ${label}.`);
  }
  return parsed.data;
}

export async function routeApiRequest(req: AppRequest, res: ServerResponse): Promise<void> {
  applyCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // Strip /api prefix and trailing slashes
  const cleanPath = req.pathname.replace(/^\/api(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  const segments = cleanPath === '/' ? [] : cleanPath.slice(1).split('/');
  const method = req.method.toUpperCase();

  try {
    // GET /api/health
    if (method === 'GET' && segments.length === 1 && segments[0] === 'health') {
      return sendOk(res, await handleHealth());
    }

    // GET /api/categories
    if (method === 'GET' && segments.length === 1 && segments[0] === 'categories') {
      return sendOk(res, await handleListCategories());
    }

    // GET /api/products
    if (method === 'GET' && segments.length === 1 && segments[0] === 'products') {
      return sendOk(res, await handleListProducts(req.query));
    }

    // GET /api/products/:slug
    if (method === 'GET' && segments.length === 2 && segments[0] === 'products') {
      return sendOk(res, await handleGetProduct(decodeURIComponent(segments[1])));
    }

    // GET /api/farmers
    if (method === 'GET' && segments.length === 1 && segments[0] === 'farmers') {
      return sendOk(res, await handleListFarmers());
    }

    // GET /api/farmers/:slug
    if (method === 'GET' && segments.length === 2 && segments[0] === 'farmers') {
      return sendOk(res, await handleGetFarmer(decodeURIComponent(segments[1])));
    }

    // GET /api/baskets/standard
    if (
      method === 'GET' &&
      segments.length === 2 &&
      segments[0] === 'baskets' &&
      segments[1] === 'standard'
    ) {
      return sendOk(res, await handleStandardBasket());
    }

    // POST /api/inquiries
    if (method === 'POST' && segments.length === 1 && segments[0] === 'inquiries') {
      const auth = await optionalAuth(req);
      return sendOk(res, await handleCreateInquiry(req.ip, auth, req.body), 201);
    }

    // Protected routes below require validated Bearer JWT
    // GET / PATCH /api/me
    if (segments.length === 1 && segments[0] === 'me') {
      const auth = await requireAuth(req);
      if (method === 'GET') return sendOk(res, await handleGetMe(auth));
      if (method === 'PATCH') return sendOk(res, await handleUpdateMe(auth, req.body));
    }

    // /api/cart
    if (segments[0] === 'cart') {
      const auth = await requireAuth(req);

      if (segments.length === 1) {
        if (method === 'GET') return sendOk(res, await handleGetCart(auth));
        if (method === 'DELETE') return sendOk(res, await handleClearCart(auth));
      }

      if (segments.length === 2 && segments[1] === 'items' && method === 'POST') {
        return sendOk(res, await handleAddCartItem(auth, req.body), 201);
      }

      if (segments.length === 3 && segments[1] === 'items') {
        const itemId = assertUuid(segments[2], 'cart item ID');
        if (method === 'PATCH') return sendOk(res, await handleUpdateCartItem(auth, itemId, req.body));
        if (method === 'DELETE') return sendOk(res, await handleDeleteCartItem(auth, itemId));
      }

      if (segments.length === 2 && segments[1] === 'coupon') {
        if (method === 'POST') return sendOk(res, await handleApplyCoupon(auth, req.body));
        if (method === 'DELETE') return sendOk(res, await handleRemoveCoupon(auth));
      }
    }

    // /api/wishlist
    if (segments[0] === 'wishlist') {
      const auth = await requireAuth(req);
      if (segments.length === 1) {
        if (method === 'GET') return sendOk(res, await handleListWishlist(auth));
        if (method === 'POST') return sendOk(res, await handleAddWishlist(auth, req.body), 201);
      }
      if (segments.length === 2 && method === 'DELETE') {
        const productId = assertUuid(segments[1], 'product ID');
        return sendOk(res, await handleRemoveWishlist(auth, productId));
      }
    }

    // /api/orders
    if (segments[0] === 'orders') {
      const auth = await requireAuth(req);
      if (segments.length === 1) {
        if (method === 'GET') return sendOk(res, await handleListOrders(auth));
        if (method === 'POST') return sendOk(res, await handleCreateOrder(auth, req.body), 201);
      }
      if (segments.length === 2 && method === 'GET') {
        const orderId = assertUuid(segments[1], 'order ID');
        return sendOk(res, await handleGetOrder(auth, orderId));
      }
    }

    return sendError(res, 404, 'NOT_FOUND', 'API endpoint not found.');
  } catch (err) {
    if (err instanceof ApiError) {
      return sendError(res, err.status, err.code, err.message, err.details);
    }

    if (err instanceof Error && err.message === 'SUPABASE_NOT_CONFIGURED') {
      return sendError(
        res,
        503,
        'SUPABASE_NOT_CONFIGURED',
        'Database connection is not configured yet. Running in Demo Preview mode.'
      );
    }

    console.error(`[API Error reqId=${req.requestId}]`, err);
    return sendError(
      res,
      500,
      'INTERNAL_ERROR',
      'Something went wrong on our server. Please try again shortly.'
    );
  }
}
