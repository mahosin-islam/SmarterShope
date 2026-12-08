// Centralized TanStack Query keys for Admin Panel caching & invalidation

export const adminQueryKeys = {
  all: ['admin'] as const,

  dashboard: () => [...adminQueryKeys.all, 'dashboard'] as const,

  products: () => [...adminQueryKeys.all, 'products'] as const,
  productsList: (params: Record<string, unknown>) =>
    [...adminQueryKeys.products(), 'list', params] as const,
  productsStats: (params: Record<string, unknown>) =>
    [...adminQueryKeys.products(), 'stats', params] as const,
  productDetail: (id: string) => [...adminQueryKeys.products(), 'detail', id] as const,
  productFormOptions: () => [...adminQueryKeys.products(), 'form-options'] as const,

  categories: () => [...adminQueryKeys.all, 'categories'] as const,

  inventory: () => [...adminQueryKeys.all, 'inventory'] as const,
  inventoryList: (params: Record<string, unknown>) =>
    [...adminQueryKeys.inventory(), 'list', params] as const,

  orders: () => [...adminQueryKeys.all, 'orders'] as const,
  ordersList: (params: Record<string, unknown>) =>
    [...adminQueryKeys.orders(), 'list', params] as const,
  orderDetail: (id: string) => [...adminQueryKeys.orders(), 'detail', id] as const,

  customers: () => [...adminQueryKeys.all, 'customers'] as const,
  customersList: (params: Record<string, unknown>) =>
    [...adminQueryKeys.customers(), 'list', params] as const,
  customerDetail: (id: string) => [...adminQueryKeys.customers(), 'detail', id] as const,

  coupons: () => [...adminQueryKeys.all, 'coupons'] as const,
  couponsList: (params: Record<string, unknown>) =>
    [...adminQueryKeys.coupons(), 'list', params] as const,

  reviews: () => [...adminQueryKeys.all, 'reviews'] as const,
  reviewsList: (params: Record<string, unknown>) =>
    [...adminQueryKeys.reviews(), 'list', params] as const,
  reviewsStats: () => [...adminQueryKeys.reviews(), 'stats'] as const,
};
