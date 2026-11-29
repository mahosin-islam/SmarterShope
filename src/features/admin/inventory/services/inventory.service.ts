import { getAccessToken } from '@/features/auth/services/auth.service';
import type {
  InventoryUnit,
  InventoryLog,
  InventoryMeta,
  AdjustStockPayload,
  ListInventoryParams,
  ListLogsParams,
} from '../types/inventory.types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');

async function adminFetch<T>(path: string, options?: RequestInit): Promise<{ data: T; meta?: InventoryMeta }> {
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
    throw new Error(json?.error?.message || json?.message || 'Inventory API request failed');
  }

  return json;
}

export const inventoryService = {
  async listInventory(params: ListInventoryParams = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.stockStatus && params.stockStatus !== 'ALL') query.set('stockStatus', params.stockStatus);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.categoryId) query.set('categoryId', params.categoryId);
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.sortOrder) query.set('sortOrder', params.sortOrder);

    const qs = query.toString();
    const endpoint = `/admin/inventory${qs ? `?${qs}` : ''}`;
    const result = await adminFetch<InventoryUnit[]>(endpoint);
    return {
      units: result.data || [],
      meta: result.meta || { page: 1, limit: 20, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    };
  },

  async adjustStock(payload: AdjustStockPayload) {
    const result = await adminFetch<any>('/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return result.data;
  },

  async listLogs(params: ListLogsParams = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.productId) query.set('productId', params.productId);
    if (params.variantId) query.set('variantId', params.variantId);
    if (params.type) query.set('type', params.type);
    if (params.search) query.set('search', params.search);
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);

    const qs = query.toString();
    const endpoint = `/admin/inventory/logs${qs ? `?${qs}` : ''}`;
    const result = await adminFetch<InventoryLog[]>(endpoint);
    return {
      logs: result.data || [],
      meta: result.meta || { page: 1, limit: 20, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    };
  },
};
