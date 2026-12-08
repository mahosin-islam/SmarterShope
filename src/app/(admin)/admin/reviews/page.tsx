'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Star,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Trash2,
  ExternalLink,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  MessageSquare,
  Sparkles,
  Eye,
  Check,
  X,
  ArrowLeft,
} from 'lucide-react';
import { adminReviewsService } from '@/features/admin/reviews/services/reviews.service';
import type {
  AdminReview,
  AdminReviewMeta,
} from '@/features/admin/reviews/types/review.types';
import { adminQueryKeys } from '@/lib/queryKeys';

const DEFAULT_REVIEW_META: AdminReviewMeta = {
  page: 1,
  limit: 15,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

export default function ReviewsAdminPage() {
  const queryClient = useQueryClient();
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);

  // Selected review for preview modal
  const [previewReview, setPreviewReview] = useState<AdminReview | null>(null);

  // Search debounce
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [search]);

  const reviewParams = {
    page,
    limit: 15,
    search: debouncedSearch.trim() || undefined,
    status: statusFilter,
    rating: ratingFilter,
  };

  const { data: stats = null, isPending: statsLoading } = useQuery({
    queryKey: adminQueryKeys.reviewsStats(),
    queryFn: () => adminReviewsService.getStats(),
  });

  const {
    data: reviewsData,
    isPending: loading,
    error: queryError,
  } = useQuery({
    queryKey: adminQueryKeys.reviewsList(reviewParams),
    queryFn: () => adminReviewsService.listReviews(reviewParams),
    placeholderData: keepPreviousData,
  });

  const reviews = reviewsData?.reviews ?? [];
  const meta = reviewsData?.meta ?? DEFAULT_REVIEW_META;
  const error = queryError
    ? queryError instanceof Error
      ? queryError.message
      : 'Failed to load reviews.'
    : null;

  const loadStats = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.reviewsStats() });
  }, [queryClient]);

  const loadReviews = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.reviews() });
  }, [queryClient]);

  // Handle Toggle Approval
  const handleToggleApproval = async (review: AdminReview) => {
    try {
      setActionLoadingId(review.id);
      await adminReviewsService.toggleApproval(review.id, !review.isApproved);
      await Promise.all([loadReviews(), loadStats()]);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update review status');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Delete Review
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this review?')) return;
    try {
      setActionLoadingId(id);
      await adminReviewsService.deleteReview(id);
      if (previewReview?.id === id) setPreviewReview(null);
      await Promise.all([loadReviews(), loadStats()]);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete review');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header matching Modora Admin standards */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-neutral-200/80 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200/60 flex items-center justify-center text-[#ff4600]">
            <Star className="w-5 h-5 fill-[#ff4600]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-neutral-900 tracking-tight font-editorial">
              Product Reviews
            </h1>
            <p className="text-xs text-neutral-500">
              Moderate customer ratings, verified purchase feedback, and testimonials.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-600 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-xl transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <button
            onClick={() => {
              loadStats();
              loadReviews();
            }}
            className="p-2 text-neutral-500 hover:text-neutral-900 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-xl transition"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Reviews */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Total Reviews</p>
            <h3 className="text-2xl font-bold text-neutral-900 mt-1">
              {statsLoading ? '...' : stats?.total ?? 0}
            </h3>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">
              +{stats?.newThisWeek ?? 0} submitted this week
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        {/* Average Rating */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Average Rating</p>
            <h3 className="text-2xl font-bold text-neutral-900 mt-1 flex items-center gap-1.5">
              {statsLoading ? '...' : stats?.averageRating ? `${stats.averageRating} ★` : '5.0 ★'}
            </h3>
            <span className="text-[11px] text-emerald-600 font-medium mt-0.5 block">
              Curated client satisfaction
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
        </div>

        {/* Approved Reviews */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Live / Approved</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {statsLoading ? '...' : stats?.approved ?? 0}
            </h3>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">
              Visible on storefront product pages
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Pending Moderation */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Pending Review</p>
            <h3 className="text-2xl font-bold text-amber-600 mt-1">
              {statsLoading ? '...' : stats?.pending ?? 0}
            </h3>
            <span className="text-[11px] text-neutral-500 mt-0.5 block">
              Awaiting admin approval
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client, product title, or comment..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-neutral-200 rounded-xl focus:border-[#ff4600] focus:ring-1 focus:ring-[#ff4600] outline-none transition"
          />
        </div>

        {/* Filter Tabs & Dropdowns */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {/* Status Tabs */}
          <div className="flex bg-neutral-100 p-1 rounded-xl text-xs font-medium text-neutral-600 shrink-0">
            {(['all', 'approved', 'pending'] as const).map((st) => (
              <button
                key={st}
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg capitalize transition ${
                  statusFilter === st
                    ? 'bg-white text-neutral-900 font-semibold shadow-xs'
                    : 'hover:text-neutral-900'
                }`}
              >
                {st === 'all' ? 'All Reviews' : st}
              </button>
            ))}
          </div>

          {/* Rating Filter Dropdown */}
          <select
            value={ratingFilter !== undefined ? String(ratingFilter) : ''}
            onChange={(e) => {
              setRatingFilter(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-neutral-200 rounded-xl bg-white text-neutral-700 outline-none focus:border-[#ff4600] shrink-0"
          >
            <option value="">All Star Ratings</option>
            <option value="5">5 Stars (★★★★★)</option>
            <option value="4">4 Stars (★★★★☆)</option>
            <option value="3">3 Stars (★★★☆☆)</option>
            <option value="2">2 Stars (★★☆☆☆)</option>
            <option value="1">1 Star (★☆☆☆☆)</option>
          </select>
        </div>
      </div>

      {/* Main Reviews Table */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm overflow-hidden">
        {error && (
          <div className="p-4 bg-red-50 border-b border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50/80 text-neutral-500 uppercase tracking-wider font-semibold border-b border-neutral-200">
              <tr>
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Client / Author</th>
                <th className="py-3.5 px-4">Rating</th>
                <th className="py-3.5 px-4">Feedback Opinion</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Submitted</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-neutral-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-[#ff4600]" />
                      <span>Loading customer reviews...</span>
                    </div>
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#ff4600] flex items-center justify-center mx-auto mb-3">
                        <Star className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-neutral-900 mb-1">No reviews found</h4>
                      <p className="text-xs text-neutral-500">
                        {debouncedSearch || statusFilter !== 'all' || ratingFilter
                          ? 'No customer reviews match your active filter criteria.'
                          : 'Customer feedback submitted from product pages will be moderated here.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                reviews.map((rev) => {
                  const authorName =
                    rev.user.firstName || rev.user.lastName
                      ? `${rev.user.firstName || ''} ${rev.user.lastName || ''}`.trim()
                      : rev.user.email.split('@')[0];

                  const isBusy = actionLoadingId === rev.id;

                  return (
                    <tr key={rev.id} className="hover:bg-neutral-50/60 transition">
                      {/* Product */}
                      <td className="py-3.5 px-4 font-medium text-neutral-900 max-w-[180px]">
                        <Link
                          href={`/products/${rev.product.slug}`}
                          target="_blank"
                          className="hover:text-[#ff4600] flex items-center gap-1 group font-semibold truncate"
                          title={rev.product.title}
                        >
                          <span className="truncate">{rev.product.title}</span>
                          <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition shrink-0" />
                        </Link>
                        {rev.product.sku && (
                          <span className="text-[10px] text-neutral-400 font-mono block">
                            SKU: {rev.product.sku}
                          </span>
                        )}
                      </td>

                      {/* Client / Author */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-neutral-900 text-white font-bold text-[10px] flex items-center justify-center shrink-0 uppercase">
                            {authorName[0]}
                          </div>
                          <div>
                            <span className="font-semibold text-neutral-900 block leading-tight">
                              {authorName}
                            </span>
                            <span className="text-[11px] text-neutral-400 block">{rev.user.email}</span>
                            {rev.isVerifiedPurchase && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium mt-0.5">
                                <ShieldCheck className="w-3 h-3" /> Verified Buyer
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Rating */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-amber-500">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-neutral-200 text-neutral-200'
                              }`}
                            />
                          ))}
                          <span className="text-xs font-semibold text-neutral-700 ml-1">
                            {rev.rating}.0
                          </span>
                        </div>
                      </td>

                      {/* Comment Feedback */}
                      <td className="py-3.5 px-4 max-w-[280px]">
                        {rev.title && (
                          <span className="font-semibold text-neutral-900 block mb-0.5 truncate">
                            {rev.title}
                          </span>
                        )}
                        <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed font-light">
                          {rev.comment}
                        </p>
                        {rev.images && rev.images.length > 0 && (
                          <div className="flex items-center gap-1 mt-1.5">
                            <span className="text-[10px] text-neutral-400 font-medium">
                              📷 {rev.images.length} photo{rev.images.length > 1 ? 's' : ''} attached
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {rev.isApproved ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3 h-3" /> Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 text-neutral-500 whitespace-nowrap">
                        {new Date(rev.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Preview */}
                          <button
                            onClick={() => setPreviewReview(rev)}
                            className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition"
                            title="Preview Full Review"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Toggle Approval Button */}
                          <button
                            disabled={isBusy}
                            onClick={() => handleToggleApproval(rev)}
                            className={`p-1.5 rounded-lg transition ${
                              rev.isApproved
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={rev.isApproved ? 'Unapprove (Set to Pending)' : 'Approve Review'}
                          >
                            {rev.isApproved ? (
                              <ThumbsDown className="w-4 h-4" />
                            ) : (
                              <ThumbsUp className="w-4 h-4" />
                            )}
                          </button>

                          {/* Delete Review */}
                          <button
                            disabled={isBusy}
                            onClick={() => handleDelete(rev.id)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                            title="Delete Review"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {meta.totalPages > 1 && (
          <div className="p-4 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-500">
            <span>
              Showing Page {meta.page} of {meta.totalPages} ({meta.total} total reviews)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={!meta.hasPrevPage || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={!meta.hasNextPage || loading}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Preview Modal */}
      {previewReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                <h3 className="font-bold text-base text-neutral-900">Review Feedback Detail</h3>
              </div>
              <button
                onClick={() => setPreviewReview(null)}
                className="text-neutral-400 hover:text-neutral-700 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-neutral-400 font-semibold uppercase tracking-wider block">Product</span>
                <Link
                  href={`/products/${previewReview.product.slug}`}
                  target="_blank"
                  className="font-bold text-neutral-900 hover:text-[#ff4600] inline-flex items-center gap-1 text-sm mt-0.5"
                >
                  {previewReview.product.title} <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-neutral-400 font-semibold uppercase tracking-wider block">Client</span>
                  <p className="font-semibold text-neutral-800 mt-0.5">
                    {previewReview.user.firstName || previewReview.user.lastName
                      ? `${previewReview.user.firstName || ''} ${previewReview.user.lastName || ''}`.trim()
                      : previewReview.user.email}
                  </p>
                  <p className="text-neutral-500">{previewReview.user.email}</p>
                </div>
                <div>
                  <span className="text-neutral-400 font-semibold uppercase tracking-wider block">Rating</span>
                  <div className="flex items-center gap-1 text-amber-500 mt-0.5">
                    {'★'.repeat(previewReview.rating)}
                    {'☆'.repeat(5 - previewReview.rating)}
                    <span className="text-neutral-700 font-bold ml-1">{previewReview.rating}/5</span>
                  </div>
                  {previewReview.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium mt-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Buyer
                    </span>
                  )}
                </div>
              </div>

              <div>
                <span className="text-neutral-400 font-semibold uppercase tracking-wider block">Review Comment</span>
                <div className="mt-1 p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-neutral-800 leading-relaxed font-light text-sm">
                  {previewReview.comment}
                </div>
              </div>

              {previewReview.images && previewReview.images.length > 0 && (
                <div>
                  <span className="text-neutral-400 font-semibold uppercase tracking-wider block mb-1.5">
                    Client Photos
                  </span>
                  <div className="flex gap-2 flex-wrap">
                    {previewReview.images.map((img, idx) => (
                      <a
                        key={idx}
                        href={img}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-20 h-20 rounded-xl overflow-hidden border border-neutral-300 block hover:opacity-90 transition"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt="review media" className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
              <button
                onClick={() => handleToggleApproval(previewReview)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  previewReview.isApproved
                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {previewReview.isApproved ? 'Revoke Approval' : 'Approve & Publish'}
              </button>
              <button
                onClick={() => setPreviewReview(null)}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
