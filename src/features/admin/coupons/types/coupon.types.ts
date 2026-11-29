export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export type CouponStatus = 'active' | 'scheduled' | 'expired' | 'exhausted' | 'inactive';

export interface AdminCoupon {
  id: string;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number | null;
  maxDiscountAmount: number | null;
  usageLimit: number | null;
  usageCount: number;
  perUserLimit: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  totalDiscountGiven: number;
  remainingUses: number | null;
  status: CouponStatus;
  createdAt: string;
  updatedAt: string;
  _count?: {
    usages: number;
  };
}

export interface CouponUsageRecord {
  id: string;
  orderId: string;
  order?: {
    id: string;
    orderNumber: string;
    totalAmount: number;
    status: string;
  } | null;
  userId: string | null;
  user?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
  } | null;
  discountApplied: number;
  createdAt: string;
}

export interface CouponDetail extends AdminCoupon {
  usages?: CouponUsageRecord[];
}

export interface CreateCouponPayload {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  perUserLimit?: number;
  startDate: string;
  endDate: string;
  isActive?: boolean;
}

export type UpdateCouponPayload = Partial<CreateCouponPayload>;

export interface CouponMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListCouponsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: 'all' | 'true' | 'false';
}
