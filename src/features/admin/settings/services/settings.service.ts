import { getAccessToken } from '@/features/auth/services/auth.service';
import type { StoreSettingsResponse, UpdateSettingsPayload } from '../types/settings.types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');

async function adminFetch<T>(path: string, options?: RequestInit): Promise<T> {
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
    throw new Error(json?.error?.message || json?.message || 'Settings request failed');
  }

  return json.data;
}

export const adminSettingsService = {
  async getSettings(): Promise<StoreSettingsResponse> {
    return adminFetch<StoreSettingsResponse>('/admin/settings');
  },

  async updateSettings(payload: UpdateSettingsPayload): Promise<StoreSettingsResponse> {
    return adminFetch<StoreSettingsResponse>('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async seedDefaults(): Promise<{ message: string; created: number; total: number }> {
    return adminFetch<{ message: string; created: number; total: number }>('/admin/settings/seed-defaults', {
      method: 'POST',
    });
  },
};
