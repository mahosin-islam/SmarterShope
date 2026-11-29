export interface AdminReviewProduct {
  id: string;
  title: string;
  slug: string;
  sku?: string | null;
}

export interface AdminReviewUser {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  isActive?: boolean;
}

export interface AdminReview {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  title?: string | null;
  comment: string;
  images: string[];
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  product: AdminReviewProduct;
  user: AdminReviewUser;
}

export interface AdminReviewStats {
  total: number;
  approved: number;
  pending: number;
  newThisWeek: number;
  averageRating: number | null;
  ratingBreakdown: Record<number, number>;
}

export interface AdminReviewMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListAdminReviewsParams {
  page?: number;
  limit?: number;
  status?: 'all' | 'approved' | 'pending';
  rating?: number;
  search?: string;
  sortBy?: 'createdAt' | 'rating';
  sortOrder?: 'asc' | 'desc';
}
