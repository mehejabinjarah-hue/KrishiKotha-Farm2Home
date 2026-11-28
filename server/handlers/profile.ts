import { updateProfileSchema } from '../../shared/schemas.js';
import type { Language, ProfileDTO } from '../../shared/types.js';
import type { AuthContext } from '../auth.js';
import { ApiError } from '../http.js';

export async function handleGetMe(auth: AuthContext): Promise<ProfileDTO> {
  const { data, error } = await auth.supabase
    .from('profiles')
    .select('*')
    .eq('id', auth.user.id)
    .single();

  if (error || !data) {
    // Fallback if profile trigger has not yet propagated
    const meta = (auth.user.user_metadata ?? {}) as Record<string, unknown>;
    return {
      id: auth.user.id,
      full_name: String(meta.full_name ?? meta.name ?? ''),
      phone: '',
      address_line: '',
      area: 'Gulshan',
      city: 'Dhaka',
      postal_code: '',
      preferred_language: 'en',
      is_guest: Boolean(auth.user.is_anonymous),
      avatar_url: String(meta.avatar_url ?? meta.picture ?? ''),
      email: auth.user.email ?? null,
    };
  }

  return {
    id: data.id,
    full_name: data.full_name ?? '',
    phone: data.phone ?? '',
    address_line: data.address_line ?? '',
    area: data.area ?? 'Gulshan',
    city: data.city ?? 'Dhaka',
    postal_code: data.postal_code ?? '',
    preferred_language: (data.preferred_language === 'bn' ? 'bn' : 'en') as Language,
    is_guest: Boolean(data.is_guest ?? auth.user.is_anonymous),
    avatar_url: data.avatar_url ?? '',
    email: auth.user.email ?? null,
  };
}

export async function handleUpdateMe(auth: AuthContext, body: unknown): Promise<ProfileDTO> {
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Please check your profile fields.', parsed.error.flatten());
  }

  const updates = parsed.data;
  if (Object.keys(updates).length === 0) {
    return handleGetMe(auth);
  }

  const { data, error } = await auth.supabase
    .from('profiles')
    .upsert({ id: auth.user.id, ...updates }, { onConflict: 'id' })
    .select('*')
    .single();

  if (error || !data) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to update profile.');
  }

  return {
    id: data.id,
    full_name: data.full_name ?? '',
    phone: data.phone ?? '',
    address_line: data.address_line ?? '',
    area: data.area ?? 'Gulshan',
    city: data.city ?? 'Dhaka',
    postal_code: data.postal_code ?? '',
    preferred_language: (data.preferred_language === 'bn' ? 'bn' : 'en') as Language,
    is_guest: Boolean(data.is_guest),
    avatar_url: data.avatar_url ?? '',
    email: auth.user.email ?? null,
  };
}
