'use client';

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Percent,
  Coins,
  Loader2,
  AlertCircle,
  Tag,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import type { AdminCoupon, CreateCouponPayload, DiscountType } from '../types/coupon.types';
import { couponsService } from '../services/coupons.service';

interface CouponFormModalProps {
  coupon?: AdminCoupon | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function CouponFormModal({ coupon, onClose, onSuccess }: CouponFormModalProps) {
  const isEdit = Boolean(coupon);

  // Form states
  const [code, setCode] = useState(coupon?.code || '');
  const [description, setDescription] = useState(coupon?.description || '');
  const [discountType, setDiscountType] = useState<DiscountType>(coupon?.discountType || 'PERCENTAGE');
  const [discountValue, setDiscountValue] = useState<number | ''>(coupon?.discountValue || '');
  const [minOrderAmount, setMinOrderAmount] = useState<number | ''>(
    coupon?.minOrderAmount !== null && coupon?.minOrderAmount !== undefined ? coupon.minOrderAmount : ''
  );
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<number | ''>(
    coupon?.maxDiscountAmount !== null && coupon?.maxDiscountAmount !== undefined ? coupon.maxDiscountAmount : ''
  );
  const [usageLimit, setUsageLimit] = useState<number | ''>(
    coupon?.usageLimit !== null && coupon?.usageLimit !== undefined ? coupon.usageLimit : ''
  );
  const [perUserLimit, setPerUserLimit] = useState<number>(coupon?.perUserLimit || 1);

  // Datetime defaults: starts now, ends in 30 days
  const toLocalIso = (d: Date) => {
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
  };

  const defaultStart = coupon?.startDate
    ? toLocalIso(new Date(coupon.startDate))
    : toLocalIso(new Date());

  const defaultEnd = coupon?.endDate
    ? toLocalIso(new Date(coupon.endDate))
    : toLocalIso(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [isActive, setIsActive] = useState<boolean>(coupon?.isActive ?? true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Random Code Generator
  const generateRandomCode = () => {
    const prefixes = ['SAVE', 'OFFER', 'FASHION', 'ATELIER', 'VIP', 'MODORA'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    setCode(`${prefix}${randomNum}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 3) {
      setError('Coupon code must be at least 3 characters.');
      return;
    }
    if (discountValue === '' || Number(discountValue) <= 0) {
      setError('Discount value must be greater than 0.');
      return;
    }
    if (discountType === 'PERCENTAGE' && Number(discountValue) > 100) {
      setError('Percentage discount cannot exceed 100%.');
      return;
    }
    if (new Date(endDate) <= new Date(startDate)) {
      setError('End date must be scheduled after start date.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const payload: CreateCouponPayload = {
        code: cleanCode,
        description: description.trim() || undefined,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: minOrderAmount !== '' ? Number(minOrderAmount) : undefined,
        maxDiscountAmount: maxDiscountAmount !== '' ? Number(maxDiscountAmount) : undefined,
        usageLimit: usageLimit !== '' ? Number(usageLimit) : undefined,
        perUserLimit: Number(perUserLimit) || 1,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        isActive,
      };

      if (isEdit && coupon) {
        await couponsService.updateCoupon(coupon.id, payload);
      } else {
        await couponsService.createCoupon(payload);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save coupon campaign. Please check inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white w-full max-w-2xl my-6 rounded-2xl shadow-2xl border border-neutral-100 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/70">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-orange-100 text-[#ff4600] rounded-xl">
              <Tag className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-editorial text-lg font-bold text-neutral-900">
                {isEdit ? `Edit Coupon: ${coupon?.code}` : 'Create Promotional Coupon'}
              </h3>
              <p className="text-xs text-neutral-400">
                Configure promotional discount codes, validity, and limits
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

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Code & Random Generator */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Coupon Code <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. SUMMER20, EID500"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="flex-1 px-3 py-2 text-sm font-mono font-bold tracking-wider uppercase border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
                required
              />
              <button
                type="button"
                onClick={generateRandomCode}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-neutral-200 hover:bg-neutral-50 text-neutral-700 rounded-xl text-xs font-semibold transition cursor-pointer shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ff4600]" />
                <span>Generate Code</span>
              </button>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Campaign Description (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. 15% Summer Season Discount on luxury garments"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
            />
          </div>

          {/* Discount Type & Value */}
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 space-y-3">
            <label className="block text-xs font-bold text-neutral-900">
              Discount Calculation Architecture
            </label>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDiscountType('PERCENTAGE')}
                className={`p-3 rounded-xl border flex items-center gap-2.5 transition cursor-pointer ${
                  discountType === 'PERCENTAGE'
                    ? 'border-[#ff4600] bg-white text-[#ff4600] shadow-xs'
                    : 'border-neutral-200 bg-neutral-100/50 text-neutral-600 hover:bg-white'
                }`}
              >
                <span className="p-1.5 rounded-lg bg-orange-100 text-[#ff4600]">
                  <Percent className="w-4 h-4" />
                </span>
                <div className="text-left">
                  <p className="font-bold text-xs">Percentage (%)</p>
                  <p className="text-[10px] text-neutral-400">e.g. 15% off cart total</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDiscountType('FIXED_AMOUNT')}
                className={`p-3 rounded-xl border flex items-center gap-2.5 transition cursor-pointer ${
                  discountType === 'FIXED_AMOUNT'
                    ? 'border-[#ff4600] bg-white text-[#ff4600] shadow-xs'
                    : 'border-neutral-200 bg-neutral-100/50 text-neutral-600 hover:bg-white'
                }`}
              >
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                  <Coins className="w-4 h-4" />
                </span>
                <div className="text-left">
                  <p className="font-bold text-xs">Fixed Amount (৳)</p>
                  <p className="text-[10px] text-neutral-400">e.g. ৳250 flat discount</p>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                  Discount Amount {discountType === 'PERCENTAGE' ? '(%)' : '(৳)'} <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0.1"
                  max={discountType === 'PERCENTAGE' ? 100 : 100000}
                  step="any"
                  placeholder={discountType === 'PERCENTAGE' ? 'e.g. 15' : 'e.g. 200'}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-bold border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600] bg-white"
                  required
                />
              </div>

              {discountType === 'PERCENTAGE' && (
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                    Max Discount Cap ৳ (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 500 (Max savings cap)"
                    value={maxDiscountAmount}
                    onChange={(e) => setMaxDiscountAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600] bg-white"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Conditions & Thresholds */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                Min. Order Amount (৳)
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 1000"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
              />
              <span className="text-[10px] text-neutral-400 block mt-0.5">Leave blank for no minimum</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                Total Redemptions Limit
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 100 (Max total uses)"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
              />
              <span className="text-[10px] text-neutral-400 block mt-0.5">Blank = Unlimited uses</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                Uses Per Customer
              </label>
              <input
                type="number"
                min="1"
                value={perUserLimit}
                onChange={(e) => setPerUserLimit(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
                required
              />
              <span className="text-[10px] text-neutral-400 block mt-0.5">Default: 1 use per client</span>
            </div>
          </div>

          {/* Validity Schedule */}
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 space-y-3">
            <label className="block text-xs font-bold text-neutral-900 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#ff4600]" />
              <span>Campaign Schedule & Validity Window</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  Start Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600] bg-white font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                  Expiration Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600] bg-white font-medium"
                  required
                />
              </div>
            </div>
          </div>

          {/* Active Status Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 bg-white">
            <div>
              <p className="text-xs font-bold text-neutral-900">Activate Campaign Immediately</p>
              <p className="text-[11px] text-neutral-400">
                Visible and applicable in client storefront checkout
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#ff4600]" />
            </label>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-neutral-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 rounded-xl text-xs font-semibold text-neutral-700 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#ff4600] hover:bg-[#e03e00] text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isEdit ? 'Update Coupon' : 'Publish Coupon'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
