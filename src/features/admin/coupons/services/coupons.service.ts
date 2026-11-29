import { getAccessToken } from '@/features/auth/services/auth.service';
import type {
  AdminCoupon,
  CouponDetail,
  CouponMeta,
  CreateCouponPayload,
  UpdateCouponPayload,
  ListCouponsParams,
} from '../types/coupon.types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');

async function adminFetch<T>(path: string, options?: RequestInit): Promise<{ data: T; meta?: CouponMeta }> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: { ...headers, ...(options?.headers as any) },
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || 'Coupons API request failed');
  }

  return json;
}

export const couponsService = {
  async listCoupons(params: ListCouponsParams = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.isActive && params.isActive !== 'all') query.set('isActive', params.isActive);

    const qs = query.toString();
    const endpoint = `/admin/coupons${qs ? `?${qs}` : ''}`;
    const result = await adminFetch<AdminCoupon[]>(endpoint);
    return {
      coupons: result.data || [],
      meta: result.meta || { page: 1, limit: 20, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    };
  },

  async getCoupon(id: string) {
    const result = await adminFetch<CouponDetail>(`/admin/coupons/${id}`);
    return result.data;
  },

  async createCoupon(payload: CreateCouponPayload) {
    const result = await adminFetch<AdminCoupon>('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return result.data;
  },

  async updateCoupon(id: string, payload: UpdateCouponPayload) {
    const result = await adminFetch<AdminCoupon>(`/admin/coupons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return result.data;
  },

  async toggleStatus(id: string, isActive: boolean) {
    const result = await adminFetch<AdminCoupon>(`/admin/coupons/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
    return result.data;
  },

  async deleteCoupon(id: string) {
    const result = await adminFetch<any>(`/admin/coupons/${id}`, {
      method: 'DELETE',
    });
    return result.data;
  },
};
