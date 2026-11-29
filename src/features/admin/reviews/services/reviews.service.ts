import { getAccessToken } from '@/features/auth/services/auth.service';
import type {
  AdminReview,
  AdminReviewStats,
  AdminReviewMeta,
  ListAdminReviewsParams,
} from '../types/review.types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');

async function adminFetch<T>(path: string, options?: RequestInit): Promise<{ data: T; meta?: AdminReviewMeta }> {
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
    throw new Error(json?.error?.message || json?.message || 'Admin reviews request failed');
  }

  return json;
}

export const adminReviewsService = {
  async getStats(): Promise<AdminReviewStats> {
    const res = await adminFetch<AdminReviewStats>('/admin/reviews/stats');
    return res.data;
  },

  async listReviews(params: ListAdminReviewsParams = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.rating) query.set('rating', String(params.rating));
    if (params.search) query.set('search', params.search);
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.sortOrder) query.set('sortOrder', params.sortOrder);

    const qs = query.toString();
    const endpoint = `/admin/reviews${qs ? `?${qs}` : ''}`;
    const result = await adminFetch<AdminReview[]>(endpoint);
    return {
      reviews: result.data || [],
      meta: result.meta || {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async toggleApproval(id: string, isApproved: boolean): Promise<AdminReview> {
    const res = await adminFetch<AdminReview>(`/admin/reviews/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    });
    return res.data;
  },

  async deleteReview(id: string): Promise<{ message: string }> {
    const res = await adminFetch<{ message: string }>(`/admin/reviews/${id}`, {
      method: 'DELETE',
    });
    return res.data;
  },
};
