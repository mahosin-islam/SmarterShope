'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  History,
  ShoppingBag,
  User,
  Calendar,
  Loader2,
  AlertCircle,
  Tag,
  Coins,
  CheckCircle2,
} from 'lucide-react';
import type { CouponDetail } from '../types/coupon.types';
import { couponsService } from '../services/coupons.service';

interface CouponUsageModalProps {
  couponId: string;
  couponCode: string;
  onClose: () => void;
}

export function CouponUsageModal({ couponId, couponCode, onClose }: CouponUsageModalProps) {
  const [detail, setDetail] = useState<CouponDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await couponsService.getCoupon(couponId);
        if (isMounted) setDetail(data);
      } catch (err: any) {
        if (isMounted) setError(err?.message || 'Failed to load coupon usage details.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [couponId]);

  const usages = detail?.usages || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-2xl shadow-2xl border border-neutral-100 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/70">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-orange-100 text-[#ff4600] rounded-xl">
              <History className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-editorial text-lg font-bold text-neutral-900">
                  Usage Audit Trail:
                </h3>
                <span className="font-mono font-bold text-sm bg-orange-50 text-[#ff4600] px-2 py-0.5 rounded-md border border-orange-200">
                  {couponCode}
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Client redemptions, order numbers, and discount amounts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-[#ff4600]" />
              <p className="text-xs text-neutral-400">Loading redemption logs...</p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && detail && (
            <>
              {/* Summary Stats Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-100">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">
                    Total Redemptions
                  </span>
                  <p className="font-editorial text-xl font-bold text-neutral-900 mt-0.5">
                    {detail.usageCount}
                    {detail.usageLimit ? (
                      <span className="text-xs font-normal text-neutral-400"> / {detail.usageLimit} limit</span>
                    ) : (
                      <span className="text-xs font-normal text-neutral-400"> (unlimited)</span>
                    )}
                  </p>
                </div>

                <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-100">
                  <span className="text-[10px] uppercase font-bold text-emerald-700 block tracking-wider">
                    Total Savings Granted
                  </span>
                  <p className="font-editorial text-xl font-bold text-emerald-800 mt-0.5">
                    ৳{Number(detail.totalDiscountGiven || 0).toLocaleString()}
                  </p>
                </div>

                <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-100">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">
                    Discount Structure
                  </span>
                  <p className="font-bold text-sm text-neutral-800 mt-0.5">
                    {detail.discountType === 'PERCENTAGE'
                      ? `${detail.discountValue}% OFF`
                      : `৳${detail.discountValue} FLAT OFF`}
                    {detail.minOrderAmount ? ` (Min. ৳${detail.minOrderAmount})` : ''}
                  </p>
                </div>
              </div>

              {/* Usage List */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-neutral-600 flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#ff4600]" />
                  <span>Redemption Orders ({usages.length})</span>
                </h4>

                {usages.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-neutral-200 rounded-xl">
                    <Tag className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                    <p className="font-semibold text-xs text-neutral-800">No redemptions yet</p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      When customers apply this coupon during checkout, order details will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 border border-neutral-100 rounded-xl overflow-hidden bg-white shadow-2xs">
                    {usages.map((u) => {
                      const formattedDate = new Date(u.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const clientName = u.user
                        ? [u.user.firstName, u.user.lastName].filter(Boolean).join(' ') || u.user.email
                        : 'Guest Customer';

                      return (
                        <div
                          key={u.id}
                          className="p-3.5 hover:bg-neutral-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-neutral-900">
                                {u.order?.orderNumber || `Order: ${u.orderId.slice(0, 8)}...`}
                              </span>
                              {u.order?.status && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700">
                                  {u.order.status}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 text-[11px] text-neutral-400 mt-1">
                              <span className="flex items-center gap-1">
                                <User className="w-3 h-3" />
                                <span>{clientName}</span>
                              </span>
                              <span>&bull;</span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>{formattedDate}</span>
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-neutral-400 block uppercase font-bold tracking-wider">
                              Discount Deducted
                            </span>
                            <span className="font-editorial text-base font-bold text-emerald-600">
                              -৳{Number(u.discountApplied || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-100 bg-neutral-50/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-neutral-200 hover:bg-white rounded-xl text-xs font-semibold text-neutral-700 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
