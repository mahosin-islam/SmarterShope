'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Tag,
  Search,
  Plus,
  RefreshCw,
  Copy,
  Check,
  Edit2,
  Trash2,
  History,
  Percent,
  Coins,
  Calendar,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import type {
  AdminCoupon,
  CouponMeta,
  CouponStatus,
  DiscountType,
} from '@/features/admin/coupons/types/coupon.types';
import { couponsService } from '@/features/admin/coupons/services/coupons.service';
import { CouponFormModal } from '@/features/admin/coupons/components/CouponFormModal';
import { CouponUsageModal } from '@/features/admin/coupons/components/CouponUsageModal';

export default function CouponsAdminPage() {
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [meta, setMeta] = useState<CouponMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter states
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CouponStatus>('all');
  const [discountTypeFilter, setDiscountTypeFilter] = useState<'all' | DiscountType>('all');
  const [page, setPage] = useState(1);

  // Modals
  const [formCoupon, setFormCoupon] = useState<AdminCoupon | null | undefined>(undefined);
  const [usageCoupon, setUsageCoupon] = useState<{ id: string; code: string } | null>(null);

  // Copy code feedback
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Search debounce
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [search]);

  // Fetch Coupons
  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await couponsService.listCoupons({
        page,
        limit: 20,
        search: debouncedSearch.trim() || undefined,
        isActive: 'all',
      });
      setCoupons(res.coupons);
      setMeta(res.meta);
    } catch (err: any) {
      setError(err?.message || 'Failed to load coupon campaigns.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  // Copy code action
  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Toggle active status
  const handleToggleStatus = async (coupon: AdminCoupon) => {
    try {
      const updated = await couponsService.toggleStatus(coupon.id, !coupon.isActive);
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? { ...c, isActive: updated.isActive, status: updated.status } : c))
      );
    } catch (err: any) {
      alert(err?.message || 'Failed to toggle coupon status.');
    }
  };

  // Delete coupon
  const handleDeleteCoupon = async (coupon: AdminCoupon) => {
    if (!confirm(`Are you sure you want to delete coupon "${coupon.code}"?`)) return;
    try {
      await couponsService.deleteCoupon(coupon.id);
      await fetchCoupons();
    } catch (err: any) {
      alert(err?.message || 'Failed to delete coupon.');
    }
  };

  // Filtered in-memory by status / type
  const filteredCoupons = coupons.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (discountTypeFilter !== 'all' && c.discountType !== discountTypeFilter) return false;
    return true;
  });

  // KPI Calculations
  const totalCount = meta.total;
  const activeCount = coupons.filter((c) => c.status === 'active').length;
  const totalUses = coupons.reduce((sum, c) => sum + (c.usageCount || 0), 0);
  const totalSavings = coupons.reduce((sum, c) => sum + (c.totalDiscountGiven || 0), 0);

  const getStatusBadge = (status: CouponStatus) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'scheduled':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'exhausted':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'expired':
        return 'bg-neutral-100 text-neutral-600 border-neutral-200';
      case 'inactive':
      default:
        return 'bg-red-50 text-red-700 border-red-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-neutral-400 mb-1">
            <Link href="/admin/dashboard" className="hover:text-black transition">
              Home
            </Link>
            <span>&rsaquo;</span>
            <span className="text-[#ff4600] font-medium">Coupons</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-orange-100 text-[#ff4600] rounded-xl">
              <Tag className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-editorial text-2xl font-bold text-neutral-900 tracking-tight">
                Coupons & Deals
              </h1>
              <p className="text-xs text-neutral-500 font-light">
                Configure promotional discount codes, vouchers, and private offers.
              </p>
            </div>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchCoupons()}
            title="Refresh List"
            className="p-2 border border-neutral-200 hover:bg-neutral-50 text-neutral-600 rounded-xl transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#ff4600]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setFormCoupon(null)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#ff4600] hover:bg-[#e03e00] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Campaigns */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Total Coupons
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              {totalCount}
            </h3>
            <span className="text-[10px] text-neutral-500 mt-0.5 block">Store vouchers & private codes</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-600 flex items-center justify-center">
            <Tag className="w-5 h-5" />
          </div>
        </div>

        {/* Active Campaigns */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
              Active Campaigns
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              {activeCount}
            </h3>
            <span className="text-[10px] text-neutral-400 mt-0.5 block">Currently redeemable</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        {/* Total Redemptions */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              Total Redemptions
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              {totalUses}
            </h3>
            <span className="text-[10px] text-neutral-400 mt-0.5 block">Orders using coupon codes</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Total Discount Savings */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Total Discount Given
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              ৳{totalSavings.toLocaleString()}
            </h3>
            <span className="text-[10px] text-neutral-400 mt-0.5 block">Total savings passed to clients</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#ff4600] flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-neutral-100 shadow-2xs overflow-hidden">
        {/* Table Toolbar & Filters */}
        <div className="p-4 border-b border-neutral-100 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by coupon code or campaign description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-50/70 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600] transition"
              />
            </div>

            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
              {[
                { label: 'All Coupons', value: 'all' },
                { label: 'Active', value: 'active' },
                { label: 'Scheduled', value: 'scheduled' },
                { label: 'Expired', value: 'expired' },
                { label: 'Exhausted', value: 'exhausted' },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    statusFilter === tab.value
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'bg-neutral-50 text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-neutral-500">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-neutral-400">Discount Type:</span>
              <select
                value={discountTypeFilter}
                onChange={(e) => setDiscountTypeFilter(e.target.value as any)}
                className="px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs font-medium focus:outline-hidden focus:border-[#ff4600]"
              >
                <option value="all">All Discount Types</option>
                <option value="PERCENTAGE">Percentage (%) Only</option>
                <option value="FIXED_AMOUNT">Fixed Amount (৳) Only</option>
              </select>
            </div>

            <p className="text-[11px] text-neutral-400">
              Showing {filteredCoupons.length} of {meta.total} coupons
            </p>
          </div>
        </div>

        {/* Master Coupons Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-100">
              <tr>
                <th className="px-5 py-3.5">Coupon Code & Details</th>
                <th className="px-4 py-3.5">Discount Offer</th>
                <th className="px-4 py-3.5">Min. Order</th>
                <th className="px-4 py-3.5">Validity Window</th>
                <th className="px-4 py-3.5">Redemptions</th>
                <th className="px-4 py-3.5">Savings Granted</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="px-5 py-4">
                      <div className="h-4 bg-neutral-200 rounded w-28 mb-1.5" />
                      <div className="h-3 bg-neutral-100 rounded w-48" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 bg-neutral-100 rounded w-20" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 bg-neutral-100 rounded w-16" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-3 bg-neutral-100 rounded w-28" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 bg-neutral-100 rounded w-20" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 bg-neutral-100 rounded w-16" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-5 bg-neutral-100 rounded-full w-20" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="h-7 bg-neutral-100 rounded-lg w-20 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <Tag className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
                    <p className="font-bold text-neutral-800 text-sm">No coupon campaigns found</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {search
                        ? 'No vouchers matched your search. Try adjusting your query.'
                        : 'Create your first promotional discount voucher to boost customer conversions.'}
                    </p>
                    {!search && (
                      <button
                        type="button"
                        onClick={() => setFormCoupon(null)}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-[#ff4600] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create First Coupon</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((coupon) => {
                  const statusStyle = getStatusBadge(coupon.status);
                  const startDateStr = new Date(coupon.startDate).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                  });
                  const endDateStr = new Date(coupon.endDate).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  // Progress percent
                  const usagePercent = coupon.usageLimit
                    ? Math.min(100, Math.round((coupon.usageCount / coupon.usageLimit) * 100))
                    : 0;

                  return (
                    <tr key={coupon.id} className="hover:bg-neutral-50/60 transition-colors">
                      {/* Code & Description */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-neutral-900 bg-neutral-100 px-2.5 py-1 rounded-lg border border-neutral-200">
                            {coupon.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(coupon.code)}
                            title="Copy Code"
                            className="p-1 text-neutral-400 hover:text-neutral-700 rounded-md transition cursor-pointer"
                          >
                            {copiedCode === coupon.code ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        {coupon.description && (
                          <p className="text-[11px] text-neutral-500 mt-1 truncate max-w-[220px]">
                            {coupon.description}
                          </p>
                        )}
                      </td>

                      {/* Discount Value */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          {coupon.discountType === 'PERCENTAGE' ? (
                            <span className="p-1 bg-orange-100 text-[#ff4600] rounded-md">
                              <Percent className="w-3 h-3" />
                            </span>
                          ) : (
                            <span className="p-1 bg-emerald-100 text-emerald-700 rounded-md">
                              <Coins className="w-3 h-3" />
                            </span>
                          )}
                          <span className="font-bold text-neutral-900">
                            {coupon.discountType === 'PERCENTAGE'
                              ? `${coupon.discountValue}% OFF`
                              : `৳${coupon.discountValue} FLAT`}
                          </span>
                        </div>
                        {coupon.maxDiscountAmount && coupon.discountType === 'PERCENTAGE' && (
                          <span className="text-[10px] text-neutral-400 block mt-0.5">
                            Max Cap: ৳{coupon.maxDiscountAmount}
                          </span>
                        )}
                      </td>

                      {/* Min Order Amount */}
                      <td className="px-4 py-3.5">
                        <span className="font-medium text-neutral-700">
                          {coupon.minOrderAmount ? `৳${coupon.minOrderAmount.toLocaleString()}` : 'No minimum'}
                        </span>
                      </td>

                      {/* Validity Period */}
                      <td className="px-4 py-3.5 text-[11px] text-neutral-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-neutral-400" />
                          <span>
                            {startDateStr} &rarr; {endDateStr}
                          </span>
                        </div>
                      </td>

                      {/* Redemptions & Usage Progress */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-800">
                          <span>{coupon.usageCount}</span>
                          <span className="font-normal text-neutral-400">
                            {coupon.usageLimit ? `/ ${coupon.usageLimit}` : '(unlimited)'}
                          </span>
                        </div>
                        {coupon.usageLimit && (
                          <div className="w-20 h-1.5 bg-neutral-100 rounded-full mt-1 overflow-hidden border border-neutral-100">
                            <div
                              className={`h-full rounded-full transition-all ${
                                usagePercent >= 100
                                  ? 'bg-red-500'
                                  : usagePercent > 75
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${usagePercent}%` }}
                            />
                          </div>
                        )}
                      </td>

                      {/* Total Savings Granted */}
                      <td className="px-4 py-3.5">
                        <span className="font-editorial text-sm font-bold text-neutral-900">
                          ৳{(coupon.totalDiscountGiven || 0).toLocaleString()}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusStyle}`}
                        >
                          {coupon.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Active Toggle */}
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(coupon)}
                            title={coupon.isActive ? 'Deactivate Coupon' : 'Activate Coupon'}
                            className={`p-1.5 rounded-lg border transition cursor-pointer ${
                              coupon.isActive
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-neutral-200 bg-neutral-100 text-neutral-400 hover:text-black'
                            }`}
                          >
                            <span className="text-[10px] font-bold uppercase px-1">
                              {coupon.isActive ? 'ON' : 'OFF'}
                            </span>
                          </button>

                          {/* Usage History Audit */}
                          <button
                            type="button"
                            onClick={() => setUsageCoupon({ id: coupon.id, code: coupon.code })}
                            title="View Redemptions Audit"
                            className="p-1.5 border border-neutral-200 hover:bg-neutral-50 text-neutral-600 rounded-lg transition cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => setFormCoupon(coupon)}
                            title="Edit Campaign"
                            className="p-1.5 border border-neutral-200 hover:bg-neutral-50 text-neutral-600 rounded-lg transition cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(coupon)}
                            title="Delete Coupon"
                            className="p-1.5 border border-red-200 hover:bg-red-50 text-red-600 rounded-lg transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
        {!loading && meta.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-neutral-100 bg-neutral-50/50 flex items-center justify-between text-xs text-neutral-500">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total campaigns)
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={meta.page === 1}
                className="p-1.5 rounded-lg border border-neutral-200 hover:bg-white disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-bold text-neutral-800">
                {meta.page} / {meta.totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                disabled={!meta.hasNextPage}
                className="p-1.5 rounded-lg border border-neutral-200 hover:bg-white disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Form Modal */}
      {formCoupon !== undefined && (
        <CouponFormModal
          coupon={formCoupon}
          onClose={() => setFormCoupon(undefined)}
          onSuccess={() => {
            fetchCoupons();
          }}
        />
      )}

      {/* Usage History Modal */}
      {usageCoupon && (
        <CouponUsageModal
          couponId={usageCoupon.id}
          couponCode={usageCoupon.code}
          onClose={() => setUsageCoupon(null)}
        />
      )}
    </div>
  );
}
