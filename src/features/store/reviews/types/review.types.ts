export interface ReviewBreakdown {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
}

export interface ReviewSummary {
  averageRating: number;
  totalReviews: number;
  recommendedPercent: number;
  breakdown: ReviewBreakdown;
}

export interface ProductReview {
  id: string;
  userId: string;
  rating: number;
  title?: string | null;
  comment: string;
  images: string[];
  isVerifiedPurchase: boolean;
  createdAt: string;
  authorName: string;
}

export interface ProductReviewsResponse {
  summary: ReviewSummary;
  reviews: ProductReview[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateReviewPayload {
  rating: number;
  title?: string;
  comment: string;
  images?: string[];
}

export interface UpdateReviewPayload {
  rating?: number;
  title?: string;
  comment?: string;
  images?: string[];
}
