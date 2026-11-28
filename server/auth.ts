import type { SupabaseClient, User } from '@supabase/supabase-js';
import { ApiError, getHeader, type AppRequest } from './http.js';
import { createAnonClient, createUserClient } from './supabase.js';

export interface AuthContext {
  user: User;
  accessToken: string;
  supabase: SupabaseClient;
}

export async function requireAuth(req: AppRequest): Promise<AuthContext> {
  const authHeader = getHeader(req.headers, 'authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is missing.');
  }

  const anon = createAnonClient();
  const { data, error } = await anon.auth.getUser(token);

  if (error || !data.user) {
    throw new ApiError(401, 'INVALID_TOKEN', 'Your session has expired. Please sign in again.');
  }

  return {
    user: data.user,
    accessToken: token,
    supabase: createUserClient(token),
  };
}

export async function optionalAuth(req: AppRequest): Promise<AuthContext | null> {
  const authHeader = getHeader(req.headers, 'authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  try {
    return await requireAuth(req);
  } catch {
    return null;
  }
}
