import { getAccessToken } from '@/features/auth/services/auth.service';
import type {
  ProductReviewsResponse,
  CreateReviewPayload,
  UpdateReviewPayload,
  ProductReview,
} from '../types/review.types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');

async function reviewFetch<T>(path: string, options?: RequestInit): Promise<T> {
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
    throw new Error(json?.error?.message || json?.message || 'Review request failed');
  }

  return json.data;
}

export const reviewsService = {
  async getProductReviews(slug: string, page = 1, limit = 20): Promise<ProductReviewsResponse> {
    const res = await fetch(`${API_URL}/products/${slug}/reviews?page=${page}&limit=${limit}`, {
      next: { revalidate: 30 },
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || 'Failed to load reviews');
    }
    return json.data;
  },

  async createReview(slug: string, payload: CreateReviewPayload): Promise<ProductReview> {
    return reviewFetch<ProductReview>(`/products/${slug}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateReview(slug: string, reviewId: string, payload: UpdateReviewPayload): Promise<ProductReview> {
    return reviewFetch<ProductReview>(`/products/${slug}/reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteReview(slug: string, reviewId: string): Promise<{ success: boolean; message: string }> {
    return reviewFetch<{ success: boolean; message: string }>(`/products/${slug}/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  },
};
