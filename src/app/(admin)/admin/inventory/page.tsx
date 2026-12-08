'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Warehouse,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Package,
  Layers,
  History,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Edit3,
  Clock,
  Sparkles,
} from 'lucide-react';
import type {
  InventoryUnit,
  InventoryMeta,
  StockStatusFilter,
} from '@/features/admin/inventory/types/inventory.types';
import { inventoryService } from '@/features/admin/inventory/services/inventory.service';
import { AdjustStockModal } from '@/features/admin/inventory/components/AdjustStockModal';
import { InventoryLogsModal } from '@/features/admin/inventory/components/InventoryLogsModal';
import { adminQueryKeys } from '@/lib/queryKeys';

const DEFAULT_META: InventoryMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

export default function InventoryAdminPage() {
  const queryClient = useQueryClient();

  // Filters state
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stockStatus, setStockStatus] = useState<StockStatusFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'stock' | 'title' | 'updatedAt'>('stock');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  // Modals state
  const [adjustingUnit, setAdjustingUnit] = useState<InventoryUnit | null>(null);
  const [viewingLogsUnit, setViewingLogsUnit] = useState<InventoryUnit | null>(null);
  const [showGlobalLogs, setShowGlobalLogs] = useState(false);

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

  const inventoryParams = {
    page,
    limit: 20,
    search: debouncedSearch.trim() || undefined,
    stockStatus,
    status: statusFilter,
    sortBy,
    sortOrder,
  };

  const {
    data: inventoryData,
    isPending: loading,
  } = useQuery({
    queryKey: adminQueryKeys.inventoryList(inventoryParams),
    queryFn: () => inventoryService.listInventory(inventoryParams),
    placeholderData: keepPreviousData,
  });

  const units = inventoryData?.units ?? [];
  const meta = inventoryData?.meta ?? DEFAULT_META;

  const fetchInventory = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.inventory() });
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard() });
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.products() });
  }, [queryClient]);

  // Derived KPI Counts from current view or units
  const totalUnitsTracked = meta.total;
  const criticalCount = units.filter((u) => u.stockStatus === 'CRITICAL').length;
  const lowCount = units.filter((u) => u.stockStatus === 'LOW').length;
  const okCount = units.filter((u) => u.stockStatus === 'OK').length;

  const getStatusBadge = (status: 'OK' | 'LOW' | 'CRITICAL') => {
    switch (status) {
      case 'CRITICAL':
        return {
          bg: 'bg-red-50 text-red-700 border-red-200',
          dot: 'bg-red-500',
          label: 'Out of Stock',
        };
      case 'LOW':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          dot: 'bg-amber-500',
          label: 'Low Stock Alert',
        };
      case 'OK':
      default:
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          dot: 'bg-emerald-500',
          label: 'Healthy Stock',
        };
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
            <span className="text-[#ff4600] font-medium">Inventory</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-orange-100 text-[#ff4600] rounded-xl">
              <Warehouse className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-editorial text-2xl font-bold text-neutral-900 tracking-tight">
                Stock Ledger & Inventory
              </h1>
              <p className="text-xs text-neutral-500 font-light">
                Track stock levels, depletion warnings, and warehouse allocations.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchInventory()}
            title="Refresh Data"
            className="p-2 border border-neutral-200 hover:bg-neutral-50 text-neutral-600 rounded-xl transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#ff4600]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowGlobalLogs(true)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-neutral-200 hover:bg-neutral-50 text-neutral-700 rounded-xl text-xs font-bold transition cursor-pointer shadow-2xs"
          >
            <History className="w-3.5 h-3.5 text-neutral-500" />
            <span>Audit Trail Logs</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tracked SKUs */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Total Tracked SKUs
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              {totalUnitsTracked}
            </h3>
            <span className="text-[10px] text-neutral-500 mt-0.5 block">Catalog standalone & variants</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Healthy Stock */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
              Healthy Stock
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              {okCount}
            </h3>
            <span className="text-[10px] text-neutral-400 mt-0.5 block">Above depletion threshold</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Low Stock Depletion Warning */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
              Low Stock Warnings
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              {lowCount}
            </h3>
            <span className="text-[10px] text-amber-600 font-medium mt-0.5 block">Requires replenishment</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Out of Stock Critical */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-red-600">
              Out of Stock (Depleted)
            </p>
            <h3 className="font-editorial text-2xl font-bold text-neutral-900 mt-0.5">
              {criticalCount}
            </h3>
            <span className="text-[10px] text-red-500 font-medium mt-0.5 block">Zero units available</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-neutral-100 shadow-2xs overflow-hidden">
        {/* Table Toolbar & Filters */}
        <div className="p-4 border-b border-neutral-100 space-y-3">
          {/* Top Row: Search & Status Tabs */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search catalog by SKU, product title, or variant..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-50/70 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600] transition"
              />
            </div>

            {/* Quick Stock Status Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
              {[
                { label: 'All Units', value: 'ALL' },
                { label: 'Healthy', value: 'OK' },
                { label: 'Low Stock', value: 'LOW' },
                { label: 'Out of Stock', value: 'CRITICAL' },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setStockStatus(tab.value as StockStatusFilter);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    stockStatus === tab.value
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'bg-neutral-50 text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-neutral-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-neutral-400 flex items-center gap-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters:</span>
              </span>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs font-medium focus:outline-hidden focus:border-[#ff4600]"
              >
                <option value="all">All Visibility</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive / Draft</option>
              </select>

              {/* Sort By Filter */}
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field as any);
                  setSortOrder(order as any);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs font-medium focus:outline-hidden focus:border-[#ff4600]"
              >
                <option value="stock-asc">Stock: Low to High (Depleted First)</option>
                <option value="stock-desc">Stock: High to Low</option>
                <option value="title-asc">Product Name: A to Z</option>
                <option value="updatedAt-desc">Recently Updated</option>
              </select>
            </div>

            <p className="text-[11px] text-neutral-400">
              Showing {units.length} of {meta.total} tracked records
            </p>
          </div>
        </div>

        {/* Master Stock Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-100">
              <tr>
                <th className="px-5 py-3.5">Product & SKU</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Stock Level</th>
                <th className="px-4 py-3.5">Depletion Status</th>
                <th className="px-4 py-3.5">Visibility</th>
                <th className="px-4 py-3.5">Last Updated</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="px-5 py-4">
                      <div className="h-4 bg-neutral-200 rounded w-48 mb-1.5" />
                      <div className="h-3 bg-neutral-100 rounded w-24" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 bg-neutral-100 rounded w-20" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 bg-neutral-200 rounded w-16 mb-1" />
                      <div className="h-2 bg-neutral-100 rounded w-24" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-5 bg-neutral-100 rounded-full w-24" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 bg-neutral-100 rounded w-12" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-3 bg-neutral-100 rounded w-20" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="h-7 bg-neutral-100 rounded-lg w-20 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : units.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <Warehouse className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
                    <p className="font-bold text-neutral-800 text-sm">No inventory records found</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {search
                        ? 'No SKUs or products matched your search query. Try resetting filters.'
                        : 'Products published in your catalog will appear here automatically for stock management.'}
                    </p>
                  </td>
                </tr>
              ) : (
                units.map((unit) => {
                  const statusInfo = getStatusBadge(unit.stockStatus);
                  const formattedDate = new Date(unit.updatedAt).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  // Calculate approximate percentage against threshold
                  const threshold = unit.lowStockThreshold || 5;
                  const healthPercent = Math.min(100, Math.round((unit.stock / (threshold * 3)) * 100));

                  return (
                    <tr
                      key={unit.unitId}
                      className="hover:bg-neutral-50/60 transition-colors"
                    >
                      {/* Product Title, Variant & SKU */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-500 shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <Link
                              href={`/admin/products/${unit.productId}/edit`}
                              className="font-bold text-neutral-900 hover:text-[#ff4600] transition"
                            >
                              {unit.productTitle}
                            </Link>
                            {unit.variantTitle && (
                              <p className="text-[11px] font-semibold text-neutral-500">
                                Variant: <span className="text-neutral-700">{unit.variantTitle}</span>
                              </p>
                            )}
                            <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                              SKU: <span className="font-bold text-neutral-700">{unit.sku}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5">
                        <span className="px-2.5 py-1 bg-neutral-100 text-neutral-700 rounded-lg text-[11px] font-medium border border-neutral-200">
                          {unit.categoryName || 'Uncategorized'}
                        </span>
                      </td>

                      {/* Current Stock Level */}
                      <td className="px-4 py-3.5">
                        <div>
                          <div className="flex items-baseline gap-1">
                            <span className="font-editorial text-base font-bold text-neutral-900">
                              {unit.stock}
                            </span>
                            <span className="text-[10px] text-neutral-400">units</span>
                          </div>

                          {/* Depletion indicator progress bar */}
                          <div className="w-24 h-1.5 bg-neutral-100 rounded-full mt-1 overflow-hidden border border-neutral-100">
                            <div
                              className={`h-full rounded-full transition-all ${
                                unit.stockStatus === 'CRITICAL'
                                  ? 'bg-red-500'
                                  : unit.stockStatus === 'LOW'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${unit.stock <= 0 ? 0 : Math.max(8, healthPercent)}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-neutral-400 mt-0.5 block">
                            Alert threshold: {unit.lowStockThreshold}
                          </span>
                        </div>
                      </td>

                      {/* Depletion Status Badge */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusInfo.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                          <span>{statusInfo.label}</span>
                        </span>
                      </td>

                      {/* Visibility Status */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            unit.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-neutral-100 text-neutral-500'
                          }`}
                        >
                          {unit.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Last Updated */}
                      <td className="px-4 py-3.5 text-neutral-500 text-[11px]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-neutral-400" />
                          <span>{formattedDate}</span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Adjust Button */}
                          <button
                            type="button"
                            onClick={() => setAdjustingUnit(unit)}
                            title="Adjust Stock Level"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Adjust</span>
                          </button>

                          {/* Unit Logs Button */}
                          <button
                            type="button"
                            onClick={() => setViewingLogsUnit(unit)}
                            title="View SKU Audit Logs"
                            className="p-1.5 border border-neutral-200 hover:bg-neutral-50 text-neutral-600 rounded-lg transition cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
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
              Page {meta.page} of {meta.totalPages} ({meta.total} total SKUs)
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

      {/* Adjust Stock Modal */}
      {adjustingUnit && (
        <AdjustStockModal
          unit={adjustingUnit}
          onClose={() => setAdjustingUnit(null)}
          onSuccess={() => {
            fetchInventory();
          }}
        />
      )}

      {/* SKU Audit Logs Modal */}
      {viewingLogsUnit && (
        <InventoryLogsModal
          productId={viewingLogsUnit.productId}
          variantId={viewingLogsUnit.variantId || undefined}
          productTitle={viewingLogsUnit.title}
          onClose={() => setViewingLogsUnit(null)}
        />
      )}

      {/* Global Audit Logs Modal */}
      {showGlobalLogs && (
        <InventoryLogsModal
          onClose={() => setShowGlobalLogs(false)}
        />
      )}
    </div>
  );
}
