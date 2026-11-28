import crypto from 'node:crypto';
import { createInquirySchema } from '../../shared/schemas.js';
import type { AuthContext } from '../auth.js';
import { ApiError, checkRateLimit } from '../http.js';
import { createAnonClient } from '../supabase.js';

export async function handleCreateInquiry(
  ip: string,
  auth: AuthContext | null,
  body: unknown
): Promise<{ id: string; received: true }> {
  checkRateLimit(`inquiry:${ip}`, 10, 60_000);

  const parsed = createInquirySchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Please check all required fields before submitting.',
      parsed.error.flatten()
    );
  }

  const client = auth ? auth.supabase : createAnonClient();
  const payload = parsed.data;

  const { error } = await client.from('inquiries').insert({
    type: payload.type,
    name: payload.name,
    email: payload.email || null,
    phone: payload.phone,
    message: payload.message,
    extra: payload.extra ?? {},
    user_id: auth?.user.id ?? null,
  });

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to submit your request right now.');
  }

  return {
    id: crypto.randomUUID(),
    received: true,
  };
}
