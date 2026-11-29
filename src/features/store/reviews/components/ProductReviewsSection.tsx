'use client';

import React, { useState, useEffect, useCallback, useId } from 'react';
import {
  Star,
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  UploadCloud,
  X,
  Loader2,
  MessageSquare,
  Lock,
} from 'lucide-react';
import { useAuth } from '@/features/auth/contexts/authContext';
import { useAuthModal } from '@/features/auth/contexts/authModal.context';
import { reviewsService } from '../services/reviews.service';
import type {
  ProductReview,
  ReviewSummary,
} from '../types/review.types';

interface ProductReviewsSectionProps {
  productSlug: string;
  productId: string;
  productTitle?: string;
}

export function ProductReviewsSection({ productSlug, productTitle }: ProductReviewsSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const { openAuthModal } = useAuthModal();
  const fileInputId = useId();

  // State
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    averageRating: 0,
    totalReviews: 0,
    recommendedPercent: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // New review form state
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showImageUrlField, setShowImageUrlField] = useState(false);

  // 3-dots actions and editing state
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editComment, setEditComment] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Load reviews from API
  const loadReviews = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await reviewsService.getProductReviews(productSlug);
      setReviews(data.reviews || []);
      setSummary(data.summary || {
        averageRating: 0,
        totalReviews: 0,
        recommendedPercent: 0,
        breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      });
    } catch {
      // Keep empty state gracefully
    } finally {
      setIsLoading(false);
    }
  }, [productSlug]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  // Check if current user already submitted a review
  const userExistingReview = user ? reviews.find((r) => r.userId === user.id) : null;

  // Handle submit new review
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }

    if (!comment.trim() || comment.trim().length < 3) {
      setErrorMessage('Please provide a thoughtful opinion (at least 3 characters).');
      return;
    }

    try {
      setIsSubmitting(true);
      await reviewsService.createReview(productSlug, {
        rating,
        comment: comment.trim(),
        images: imageUrls,
      });

      setSuccessMessage('Thank you! Your review has been submitted successfully.');
      setComment('');
      setImageUrls([]);
      setImageUrlInput('');
      setShowImageUrlField(false);
      await loadReviews();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle edit review
  const startEditing = (rev: ProductReview) => {
    setEditingReviewId(rev.id);
    setEditRating(rev.rating);
    setEditComment(rev.comment);
    setActiveMenuId(null);
  };

  const handleUpdate = async (reviewId: string) => {
    if (!editComment.trim() || editComment.trim().length < 3) {
      alert('Review comment must be at least 3 characters.');
      return;
    }
    try {
      setIsUpdating(true);
      await reviewsService.updateReview(productSlug, reviewId, {
        rating: editRating,
        comment: editComment.trim(),
      });
      setEditingReviewId(null);
      await loadReviews();
    } catch (err: any) {
      alert(err.message || 'Failed to update review');
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle delete review
  const handleDelete = async (reviewId: string) => {
    if (!confirm('Are you sure you want to permanently delete your review?')) {
      return;
    }
    try {
      setDeletingId(reviewId);
      setActiveMenuId(null);
      await reviewsService.deleteReview(productSlug, reviewId);
      await loadReviews();
    } catch (err: any) {
      alert(err.message || 'Failed to delete review');
    } finally {
      setDeletingId(null);
    }
  };

  const addImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    if (imageUrls.length >= 3) {
      alert('Maximum 3 images allowed');
      return;
    }
    setImageUrls((prev) => [...prev, imageUrlInput.trim()]);
    setImageUrlInput('');
  };

  const removeImageUrl = (index: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <section className="mt-16 pt-12 border-t border-[#e8e6e3]" id="customer-reviews-section">
      {/* Header & Feedback Layout Matching Reference Screenshot 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-12">
        {/* Left Column: Rating Scores & Star Distribution */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-neutral-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-4xl sm:text-5xl font-extrabold text-neutral-900 tracking-tight">
                {summary.averageRating > 0 ? summary.averageRating.toFixed(1) : '5.0'}
              </span>
              <div>
                <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Average Rating</p>
                <div className="flex items-center gap-1 text-amber-500 text-sm mt-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(summary.averageRating || 5)
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-neutral-200 text-neutral-200'
                      }`}
                    />
                  ))}
                  <span className="text-xs text-neutral-500 ml-1">
                    ({summary.totalReviews} {summary.totalReviews === 1 ? 'Review' : 'Reviews'})
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm font-semibold text-emerald-600 mt-3 flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>
                {summary.totalReviews > 0 ? summary.recommendedPercent.toFixed(2) : '100.00'}% Recommended
              </span>
              <span className="text-xs font-normal text-neutral-500">
                ({summary.totalReviews > 0 ? Math.round((summary.recommendedPercent / 100) * summary.totalReviews) : 0} of{' '}
                {summary.totalReviews})
              </span>
            </p>

            {/* 5-to-1 Star Progress Breakdown Bars */}
            <div className="mt-6 space-y-2.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.breakdown[star as keyof typeof summary.breakdown] || 0;
                const percent = summary.totalReviews > 0 ? Math.round((count / summary.totalReviews) * 100) : 0;
                return (
                  <div key={star} className="flex items-center text-xs text-neutral-600 gap-2">
                    <span className="w-12 flex items-center gap-0.5 font-medium">
                      {star} <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    </span>
                    <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-[11px] font-medium text-neutral-500">{percent}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-neutral-100 text-[11px] text-neutral-400">
            Ratings and reviews are authenticated and curated for authentic craftsmanship feedback.
          </div>
        </div>

        {/* Right Column: Submit Your Review Form */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-2xl border border-neutral-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg sm:text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#ff4600]" />
              Submit Your Review
            </h3>
            {userExistingReview && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle className="w-3.5 h-3.5" /> Reviewed by you
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 mb-6">
            Your email address will not be published. Required fields are marked <span className="text-red-500">*</span>
          </p>

          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {userExistingReview ? (
            <div className="p-5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm text-neutral-700">
              <p className="font-medium text-neutral-900 mb-1">
                You already shared a review for this piece with a {userExistingReview.rating}★ rating.
              </p>
              <p className="text-xs text-neutral-600 mb-3">
                &ldquo;{userExistingReview.comment}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => startEditing(userExistingReview)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-xs font-semibold transition"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit Your Review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
                  Write your opinion about the product <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write your Review here (minimum 3 characters)..."
                  className="w-full text-xs sm:text-sm p-3.5 rounded-xl border border-neutral-300 focus:border-[#ff4600] focus:ring-1 focus:ring-[#ff4600] outline-none transition resize-y text-neutral-900"
                  required
                />
              </div>

              {/* Upload Images Section */}
              <div>
                <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
                  Upload Images (Optional)
                </label>
                <div
                  onClick={() => setShowImageUrlField(true)}
                  className="border-2 border-dashed border-neutral-200 hover:border-[#ff4600] rounded-xl p-4 text-center cursor-pointer transition bg-neutral-50/50"
                >
                  <UploadCloud className="w-6 h-6 text-neutral-400 mx-auto mb-1" />
                  <p className="text-xs font-medium text-neutral-700">
                    Drag &amp; Drop Images Here or <span className="text-[#ff4600] underline">Click to add URL</span>
                  </p>
                  <p className="text-[10px] text-neutral-400 mt-0.5">Maximum 3 photos (JPEG, PNG, WEBP)</p>
                </div>

                {showImageUrlField && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="url"
                      placeholder="Paste image URL (https://...)"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      className="flex-1 text-xs px-3 py-2 border border-neutral-300 rounded-lg outline-none focus:border-[#ff4600]"
                    />
                    <button
                      type="button"
                      onClick={addImageUrl}
                      className="px-3 py-2 bg-neutral-800 text-white text-xs font-semibold rounded-lg hover:bg-neutral-900"
                    >
                      Add Image
                    </button>
                  </div>
                )}

                {imageUrls.length > 0 && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {imageUrls.map((img, idx) => (
                      <div key={idx} className="relative group w-16 h-16 rounded-lg overflow-hidden border border-neutral-300">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt="review upload preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeImageUrl(idx)}
                          className="absolute top-1 right-1 bg-black/70 hover:bg-black text-white p-0.5 rounded-full"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Star Rating Selector */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
                  Your Rating <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= (hoverRating || rating);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        className="p-1 hover:scale-110 transition-transform focus:outline-none"
                        aria-label={`Rate ${star} star`}
                      >
                        <Star
                          className={`w-6 h-6 ${
                            active
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-neutral-200 text-neutral-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-semibold text-neutral-600">
                    {hoverRating || rating} / 5 Stars
                  </span>
                </div>
              </div>

              <div className="pt-3">
                {isAuthenticated ? (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto px-8 py-3 bg-neutral-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                      </>
                    ) : (
                      'SUBMIT REVIEW'
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="w-full sm:w-auto px-8 py-3 bg-neutral-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-sm transition flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" /> Sign In to Submit Review
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Customer Reviews List */}
      <div className="mt-8">
        <h4 className="text-base font-bold text-neutral-900 mb-4 tracking-tight flex items-center justify-between">
          <span>Client Impressions &amp; Verified Reviews ({reviews.length})</span>
          {isLoading && <Loader2 className="w-4 h-4 animate-spin text-neutral-400" />}
        </h4>

        {reviews.length === 0 && !isLoading ? (
          <div className="text-center py-12 px-4 border border-dashed border-neutral-300 rounded-2xl bg-neutral-50/50">
            <MessageSquare className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-neutral-700">No reviews yet for this piece</p>
            <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
              Be the premier connoisseur to share an authentic evaluation of this design.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => {
              // Strict verification: only the creator of the review can see the 3-dots action menu
              const isOwner = Boolean(user && user.id === rev.userId);
              const isEditingThis = editingReviewId === rev.id;

              return (
                <div
                  key={rev.id}
                  className="p-5 bg-white border border-neutral-200/90 rounded-2xl shadow-sm transition relative"
                >
                  {isEditingThis ? (
                    // Inline Edit Form for Owner
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                          Edit Your Review
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingReviewId(null)}
                          className="text-neutral-400 hover:text-neutral-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setEditRating(star)}
                            className="p-0.5"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= editRating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-neutral-200 text-neutral-200'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-semibold text-neutral-600 ml-2">
                          {editRating} / 5
                        </span>
                      </div>

                      <textarea
                        rows={3}
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        className="w-full text-xs sm:text-sm p-3 rounded-xl border border-neutral-300 focus:border-[#ff4600] outline-none"
                      />

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdate(rev.id)}
                          className="px-4 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-semibold rounded-lg disabled:opacity-50 flex items-center gap-1.5"
                        >
                          {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingReviewId(null)}
                          className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold rounded-lg"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Standard Review Display
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Profile Initial Avatar */}
                        <div className="w-10 h-10 rounded-full bg-neutral-900 text-white font-bold text-sm flex items-center justify-center shrink-0 uppercase">
                          {rev.authorName ? rev.authorName[0] : 'C'}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="font-bold text-sm text-neutral-900">
                              {rev.authorName || 'Verified Client'}
                            </span>

                            {rev.isVerifiedPurchase && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle className="w-3 h-3" /> Verified Purchase
                              </span>
                            )}

                            <span className="text-[11px] text-neutral-400">
                              {new Date(rev.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 mb-2">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'fill-neutral-200 text-neutral-200'
                                }`}
                              />
                            ))}
                          </div>

                          {rev.title && (
                            <h5 className="font-semibold text-xs text-neutral-800 mb-1">
                              {rev.title}
                            </h5>
                          )}

                          <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed font-light">
                            {rev.comment}
                          </p>

                          {/* Images if uploaded */}
                          {rev.images && rev.images.length > 0 && (
                            <div className="flex gap-2 mt-3 flex-wrap">
                              {rev.images.map((img, i) => (
                                <a
                                  key={i}
                                  href={img}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-16 h-16 rounded-lg overflow-hidden border border-neutral-200 hover:opacity-90 transition block"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={img}
                                    alt="Client review attachment"
                                    className="w-full h-full object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 3-Dots Action Menu: STRICTLY SHOWN ONLY TO REVIEW AUTHOR */}
                      {isOwner && (
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveMenuId(activeMenuId === rev.id ? null : rev.id)}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition focus:outline-none"
                            aria-label="Review options"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {activeMenuId === rev.id && (
                            <div className="absolute right-0 top-8 z-20 w-36 bg-white border border-neutral-200 rounded-xl shadow-lg py-1.5 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
                              <button
                                type="button"
                                onClick={() => startEditing(rev)}
                                className="w-full px-3 py-2 text-left text-neutral-700 hover:bg-neutral-50 flex items-center gap-2 font-medium"
                              >
                                <Edit2 className="w-3.5 h-3.5 text-neutral-500" />
                                Edit Review
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(rev.id)}
                                disabled={deletingId === rev.id}
                                className="w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2 font-medium disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                {deletingId === rev.id ? 'Deleting...' : 'Delete Review'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
