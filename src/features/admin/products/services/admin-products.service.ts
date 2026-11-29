import type {
  ApiFieldError,
  CategoryOption,
  CreateProductPayload,
  CreatedProduct,
  StoreSettings,
} from '../types';
import { getCsrfToken, invalidateCsrfToken } from '@/lib/csrf';
import { authService, getAccessToken } from '@/features/auth/services/auth.service';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

interface ApiSuccessBody<T> {
  success: true;
  data: T;
}

export class AdminProductApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiFieldError[];

  constructor(message: string, status: number, code: string, details: ApiFieldError[] = []) {
    super(message);
    this.name = 'AdminProductApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function parseFieldErrors(details: unknown): ApiFieldError[] {
  if (!Array.isArray(details)) return [];

  return details.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const field = 'field' in item ? item.field : undefined;
    const message = 'message' in item ? item.message : undefined;

    if (typeof field !== 'string' || typeof message !== 'string') return [];
    return [{ field, message }];
  });
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const buildHeaders = async () => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    const authToken = getAccessToken();
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method)) {
      const token = await getCsrfToken();
      if (token) {
        headers['X-CSRF-Token'] = token;
      }
    }

    return headers;
  };

  let headers = await buildHeaders();
  let response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store'
  });

  // Automatically refresh access token on 401 and retry once
  if (response.status === 401) {
    const refreshed = await authService.refresh();
    if (refreshed) {
      headers = await buildHeaders();
      response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
        credentials: 'include',
        cache: 'no-store'
      });
    }
  }

  const body = (await response.json().catch(() => null)) as ApiErrorBody | ApiSuccessBody<T> | null;

  if (!response.ok) {
    if (response.status === 403) {
      invalidateCsrfToken();
    }
    const errorBody = body && 'error' in body ? body.error : undefined;
    throw new AdminProductApiError(
      errorBody?.message || `Request failed with status ${response.status}`,
      response.status,
      errorBody?.code || 'REQUEST_FAILED',
      parseFieldErrors(errorBody?.details),
    );
  }

  if (!body || !('data' in body)) {
    throw new AdminProductApiError('The server returned an empty response.', response.status, 'EMPTY_RESPONSE');
  }

  return body.data;
}

export const adminProductService = {
  async listCategories(): Promise<CategoryOption[]> {
    return request<CategoryOption[]>('/admin/categories?isActive=true');
  },

  async getPublicSettings(): Promise<StoreSettings> {
    return request<StoreSettings>('/settings/public', {});
  },

  async getProduct(id: string): Promise<any> {
    return request<any>(`/admin/products/${id}`);
  },

  async createProduct(payload: CreateProductPayload): Promise<CreatedProduct> {
    return request<CreatedProduct>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateProduct(id: string, payload: Partial<CreateProductPayload>): Promise<CreatedProduct> {
    return request<CreatedProduct>(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
