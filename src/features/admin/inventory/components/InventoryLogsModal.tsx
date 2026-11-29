'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  History,
  Search,
  Filter,
  Loader2,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  User,
  Calendar,
  Tag,
} from 'lucide-react';
import type { InventoryLog, InventoryMeta, StockMovementType } from '../types/inventory.types';
import { inventoryService } from '../services/inventory.service';

interface InventoryLogsModalProps {
  productId?: string;
  variantId?: string;
  productTitle?: string;
  onClose: () => void;
}

export function InventoryLogsModal({
  productId,
  variantId,
  productTitle,
  onClose,
}: InventoryLogsModalProps) {
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [meta, setMeta] = useState<InventoryMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState<StockMovementType | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await inventoryService.listLogs({
        page,
        limit: 15,
        productId,
        variantId,
        type: typeFilter || undefined,
        search: search.trim() || undefined,
      });
      setLogs(res.logs);
      setMeta(res.meta);
    } catch (err: any) {
      setError(err?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [page, productId, variantId, typeFilter, search]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const getTypeBadge = (type: StockMovementType) => {
    switch (type) {
      case 'PURCHASE_RECEIPT':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'RETURN_RESTOCK':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'SALE_ORDER':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'DAMAGED_LOSS':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'MANUAL_ADJUSTMENT':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl border border-neutral-100 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/80">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-orange-100 text-[#ff4600] rounded-xl">
              <History className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-editorial text-lg font-bold text-neutral-900">
                Inventory Movement Audit Trail
              </h3>
              <p className="text-xs text-neutral-400">
                {productTitle ? `Filtered by product: "${productTitle}"` : 'Complete system-wide stock ledger mutations'}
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

        {/* Toolbar Filter */}
        <div className="px-6 py-3 border-b border-neutral-100 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by SKU, product name, or notes..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="text-xs w-full border-none focus:outline-hidden bg-transparent"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as StockMovementType | '');
                setPage(1);
              }}
              className="text-xs px-3 py-1.5 border border-neutral-200 rounded-lg bg-neutral-50 focus:outline-hidden focus:border-[#ff4600]"
            >
              <option value="">All Movement Types</option>
              <option value="PURCHASE_RECEIPT">Purchase / Restock</option>
              <option value="SALE_ORDER">Sale Order Fulfillment</option>
              <option value="RETURN_RESTOCK">Customer Return</option>
              <option value="MANUAL_ADJUSTMENT">Manual Adjustment</option>
              <option value="DAMAGED_LOSS">Damaged / Loss</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-[#ff4600]" />
              <p className="text-xs text-neutral-400">Loading audit history...</p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs">
              {error}
            </div>
          )}

          {!loading && !error && logs.length === 0 && (
            <div className="text-center py-16">
              <History className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-neutral-800">No stock movements recorded</p>
              <p className="text-xs text-neutral-400 mt-0.5">
                Mutations from sales, adjustments, and receipts will appear here automatically.
              </p>
            </div>
          )}

          {!loading && !error && logs.length > 0 && (
            <div className="space-y-3">
              {logs.map((log) => {
                const isPositive = log.quantityChange > 0;
                const formattedDate = new Date(log.createdAt).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const userDisplayName = log.createdByUser
                  ? [log.createdByUser.firstName, log.createdByUser.lastName].filter(Boolean).join(' ') || log.createdByUser.email
                  : 'System Engine';

                return (
                  <div
                    key={log.id}
                    className="p-4 rounded-xl border border-neutral-100 bg-white hover:border-neutral-200 transition-colors shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getTypeBadge(
                            log.type
                          )}`}
                        >
                          {log.type.replace(/_/g, ' ')}
                        </span>
                        <span className="font-bold text-xs text-neutral-900">
                          {log.product?.title || 'Unknown Product'}
                          {log.variant?.title ? ` — ${log.variant.title}` : ''}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-400">
                        <span>
                          SKU: <span className="font-mono text-neutral-700 font-semibold">{log.variant?.sku || log.product?.sku || '—'}</span>
                        </span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{formattedDate}</span>
                        </span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <span>{userDisplayName}</span>
                        </span>
                      </div>

                      {(log.note || log.referenceId) && (
                        <p className="text-[11px] text-neutral-600 bg-neutral-50 px-2.5 py-1 rounded-md border border-neutral-100 inline-block mt-1">
                          {log.referenceId && <span className="font-mono font-bold text-neutral-800">[{log.referenceId}] </span>}
                          {log.note || 'No notes provided.'}
                        </p>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-neutral-50 shrink-0">
                      <div className="flex items-center gap-1.5">
                        {isPositive ? (
                          <TrendingUp className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-red-600" />
                        )}
                        <span
                          className={`font-editorial text-base font-bold ${
                            isPositive ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {isPositive ? `+${log.quantityChange}` : log.quantityChange}
                        </span>
                      </div>
                      <span className="text-[11px] text-neutral-400">
                        {log.previousStock} &rarr; <strong className="text-neutral-800">{log.newStock} units</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Pagination */}
        {!loading && meta.totalPages > 1 && (
          <div className="px-6 py-3 border-t border-neutral-100 bg-neutral-50/50 flex items-center justify-between text-xs text-neutral-500">
            <span>
              Showing {logs.length} of {meta.total} movements
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-neutral-200 hover:bg-white disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-bold text-neutral-700">
                {page} / {meta.totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                disabled={page >= meta.totalPages}
                className="p-1.5 rounded-lg border border-neutral-200 hover:bg-white disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
