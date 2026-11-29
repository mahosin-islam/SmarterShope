export type StockStatusFilter = 'ALL' | 'OK' | 'LOW' | 'CRITICAL';

export type StockMovementType =
  | 'PURCHASE_RECEIPT'
  | 'SALE_ORDER'
  | 'RETURN_RESTOCK'
  | 'MANUAL_ADJUSTMENT'
  | 'DAMAGED_LOSS';

export interface InventoryUnit {
  unitId: string;
  productId: string;
  variantId: string | null;
  productTitle: string;
  variantTitle: string | null;
  title: string;
  sku: string;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  updatedAt: string;
  categoryName: string | null;
  stockStatus: 'OK' | 'LOW' | 'CRITICAL';
}

export interface InventoryLog {
  id: string;
  productId: string;
  variantId: string | null;
  type: StockMovementType;
  quantityChange: number;
  previousStock: number;
  newStock: number;
  referenceId: string | null;
  note: string | null;
  createdAt: string;
  product?: { id: string; title: string; sku: string };
  variant?: { id: string; sku: string; title: string; attributes: any } | null;
  createdByUser?: { firstName: string | null; lastName: string | null; email: string } | null;
}

export interface AdjustStockPayload {
  productId: string;
  variantId?: string;
  type: StockMovementType;
  quantityChange: number;
  note?: string;
  referenceId?: string;
}

export interface InventoryMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListInventoryParams {
  page?: number;
  limit?: number;
  search?: string;
  stockStatus?: StockStatusFilter;
  status?: 'all' | 'active' | 'inactive';
  categoryId?: string;
  sortBy?: 'stock' | 'title' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ListLogsParams {
  page?: number;
  limit?: number;
  productId?: string;
  variantId?: string;
  type?: StockMovementType;
  search?: string;
  startDate?: string;
  endDate?: string;
}
