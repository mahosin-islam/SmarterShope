'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ShoppingBag, Search, ChevronLeft, ChevronRight, RefreshCw,
  Eye, Truck, CheckCircle, XCircle, Package, Clock,
  MapPin, ChevronDown, X, Loader2, AlertCircle, Printer, RotateCcw,
} from 'lucide-react';
import Link from 'next/link';
import { getAccessToken } from '@/features/auth/services/auth.service';
import { adminQueryKeys } from '@/lib/queryKeys';

// ─── Types ──────────────────────────────────────────────────────────────────

type OrderStatus =
  | 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED'
  | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'RETURNED' | 'CANCELLED' | 'REFUNDED';

type PaymentStatus = 'PENDING' | 'AUTHORIZED' | 'CAPTURED' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';

interface AdminOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  customerName: string | null;
  customerEmail: string | null;
  destination: string | null;
  carrier: string | null;
  itemCount: number;
  trackingNumber: string | null;
  shippingMethod: string | null;
  paymentStatus: PaymentStatus | null;
  paymentProvider: string | null;
  createdAt: string;
  user: { id: string; firstName: string | null; lastName: string | null; email: string } | null;
}

interface Meta {
  page: number; limit: number; total: number; totalPages: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

async function apiFetch(path: string, options?: RequestInit) {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options?.headers as Record<string, string>) ?? {}),
  };
  const res = await fetch(`${API}${path}`, {
    credentials: 'include',
    headers,
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message ?? 'Request failed');
  return json;
}

const STATUS_META: Record<OrderStatus, { label: string; color: string; bg: string; dot: string }> = {
  PENDING:          { label: 'Pending',          color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200',  dot: 'bg-yellow-500' },
  CONFIRMED:        { label: 'Confirmed',         color: 'text-blue-700',   bg: 'bg-blue-50 border-blue-200',     dot: 'bg-blue-500' },
  PROCESSING:       { label: 'Processing',        color: 'text-indigo-700', bg: 'bg-indigo-50 border-indigo-200', dot: 'bg-indigo-500' },
  SHIPPED:          { label: 'Shipped',           color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200', dot: 'bg-purple-500' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery',  color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200', dot: 'bg-orange-500' },
  DELIVERED:        { label: 'Delivered',         color: 'text-green-700',  bg: 'bg-green-50 border-green-200',   dot: 'bg-green-500' },
  RETURNED:         { label: 'Returned',          color: 'text-gray-700',   bg: 'bg-gray-50 border-gray-200',     dot: 'bg-gray-500' },
  CANCELLED:        { label: 'Cancelled',         color: 'text-red-700',    bg: 'bg-red-50 border-red-200',       dot: 'bg-red-500' },
  REFUNDED:         { label: 'Refunded',          color: 'text-pink-700',   bg: 'bg-pink-50 border-pink-200',     dot: 'bg-pink-500' },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${m.bg} ${m.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-BD', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─── Status Update Modal ─────────────────────────────────────────────────────

const ALLOWED_NEXT: Record<OrderStatus, OrderStatus[]> = {
  PENDING:          ['CONFIRMED', 'CANCELLED'],
  CONFIRMED:        ['PROCESSING', 'CANCELLED'],
  PROCESSING:       ['SHIPPED', 'CANCELLED'],
  SHIPPED:          ['OUT_FOR_DELIVERY', 'DELIVERED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'RETURNED'],
  DELIVERED:        ['RETURNED', 'REFUNDED'],
  RETURNED:         ['REFUNDED'],
  CANCELLED:        [],
  REFUNDED:         [],
};

interface StatusModalProps {
  order: AdminOrder;
  onClose: () => void;
  onDone: () => void;
}

function StatusModal({ order, onClose, onDone }: StatusModalProps) {
  const nexts = ALLOWED_NEXT[order.status];
  const [selected, setSelected] = useState<OrderStatus | ''>(nexts[0] ?? '');
  const [tracking, setTracking] = useState(order.trackingNumber ?? '');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const needsTracking = selected === 'SHIPPED' || selected === 'OUT_FOR_DELIVERY';
  const isCancel = selected === 'CANCELLED';
  const isRefund = selected === 'REFUNDED';

  async function submit() {
    setError('');
    if (!selected) return;
    setLoading(true);
    try {
      if (isCancel) {
        if (!reason.trim()) { setError('Please enter a cancellation reason.'); setLoading(false); return; }
        await apiFetch(`/admin/orders/${order.id}/cancel`, {
          method: 'POST', body: JSON.stringify({ reason }),
        });
      } else if (isRefund) {
        if (!reason.trim()) { setError('Please enter a refund reason.'); setLoading(false); return; }
        await apiFetch(`/admin/orders/${order.id}/refund`, {
          method: 'POST', body: JSON.stringify({ reason, restock }),
        });
      } else {
        if (needsTracking && !tracking.trim()) {
          setError('Tracking number is required for shipping.'); setLoading(false); return;
        }
        await apiFetch(`/admin/orders/${order.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: selected, trackingNumber: tracking || undefined, note: note || undefined }),
        });
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div>
            <p className="text-xs text-gray-400 font-medium uppercase tracking-widest">Update Order</p>
            <p className="text-sm font-bold text-gray-900">{order.orderNumber}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="font-medium">Current:</span>
            <StatusBadge status={order.status} />
          </div>

          {nexts.length === 0 ? (
            <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4 text-center">
              This order is in a final state and cannot be updated further.
            </p>
          ) : (
            <>
              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1.5 block">New Status</label>
                <div className="flex flex-wrap gap-2">
                  {nexts.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelected(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        selected === s
                          ? s === 'CANCELLED'
                            ? 'bg-red-500 border-red-500 text-white'
                            : s === 'REFUNDED'
                            ? 'bg-pink-600 border-pink-600 text-white'
                            : 'bg-[#ff4600] border-[#ff4600] text-white'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {STATUS_META[s].label}
                    </button>
                  ))}
                </div>
              </div>

              {needsTracking && (
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                    Tracking Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={tracking}
                    onChange={(e) => setTracking(e.target.value)}
                    placeholder="e.g. BD123456789"
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#ff4600] focus:border-transparent"
                  />
                </div>
              )}

              {isCancel ? (
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                    Cancellation Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    placeholder="Why is this order being cancelled?"
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#ff4600] focus:border-transparent resize-none"
                  />
                </div>
              ) : isRefund ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                      Refund Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={3}
                      placeholder="Why is this order being refunded? (e.g. Customer returned parcel, defective item)"
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent resize-none"
                    />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={restock}
                      onChange={(e) => setRestock(e.target.checked)}
                      className="rounded border-gray-300 text-[#ff4600] focus:ring-[#ff4600]"
                    />
                    Restock returned items back into store inventory
                  </label>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1.5 block">Note (optional)</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Internal note for this status change"
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#ff4600] focus:border-transparent"
                  />
                </div>
              )}

              {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />{error}
                </p>
              )}
            </>
          )}
        </div>

        {nexts.length > 0 && (
          <div className="flex gap-2 p-5 pt-0">
            <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={loading || !selected}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition flex items-center justify-center gap-2 ${
                isCancel
                  ? 'bg-red-500 hover:bg-red-600'
                  : isRefund
                  ? 'bg-pink-600 hover:bg-pink-700'
                  : 'bg-[#ff4600] hover:bg-[#e03e00]'
              } disabled:opacity-60`}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isCancel ? 'Confirm Cancel' : isRefund ? 'Process Refund' : 'Update Status'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Printable Shipping Sticker & Invoice Modal ──────────────────────────────

interface InvoiceModalProps {
  orderId: string;
  onClose: () => void;
}

interface OrderDetailItem {
  id: string;
  productTitle: string;
  sku: string;
  variantTitle?: string | null;
  unitPrice: number;
  quantity: number;
  total: number;
}

interface OrderDetailData {
  id: string;
  orderNumber: string;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  status: OrderStatus;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  shippingAddress: Record<string, string | undefined> | null;
  shippingMethod: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: OrderDetailItem[];
  payments: { provider: string; status: string; amount: number }[];
}

function InvoiceModal({ orderId, onClose }: InvoiceModalProps) {
  const {
    data = null,
    isPending: loading,
    error: queryError,
  } = useQuery({
    queryKey: adminQueryKeys.orderDetail(orderId),
    queryFn: async () => {
      const res = await apiFetch(`/admin/orders/${orderId}`);
      return res.data as OrderDetailData;
    },
  });

  const error = queryError
    ? queryError instanceof Error
      ? queryError.message
      : 'Failed to load order invoice details'
    : '';

  const handlePrint = () => {
    window.print();
  };

  const address = data?.shippingAddress ?? {};
  const fullAddress = [
    address.address || address.line1,
    address.union,
    address.upazila,
    address.district,
    address.division,
  ]
    .filter(Boolean)
    .join(', ');

  const primaryPhone = data?.customerPhone || address.phone || '—';
  const altPhone = address.altPhone;
  const isCod = data?.payments?.[0]?.provider === 'cod' || !data?.payments?.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-shipping-label, #printable-shipping-label * {
            visibility: visible;
          }
          #printable-shipping-label {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 24px;
            background: white !important;
            border: 2px solid #000 !important;
            z-index: 999999;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8 overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-gray-100 bg-gray-50/80 no-print">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-orange-100 text-[#ff4600]">
              <Printer className="w-4 h-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-gray-900 uppercase tracking-wider">Packaging Slip & Shipping Sticker</p>
              <p className="text-xs text-gray-500">{data?.orderNumber ?? 'Loading order...'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={loading || !data}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#ff4600] hover:bg-[#e03e00] text-white rounded-xl text-xs font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sticker / Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-200/50 rounded-xl transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Content / Printable Sticker */}
        <div className="p-6 overflow-y-auto flex-1">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#ff4600]" />
              <p className="text-xs font-semibold text-gray-500">Generating shipping sticker...</p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {data && (
            <div
              id="printable-shipping-label"
              className="border-2 border-black rounded-xl p-5 bg-white text-black space-y-4 font-sans text-xs"
            >
              {/* Sticker Header */}
              <div className="flex items-start justify-between border-b-2 border-black pb-3">
                <div>
                  <h2 className="text-xl font-black uppercase tracking-wider">MODORA ATELIER</h2>
                  <p className="text-[10px] text-gray-600 font-medium">E-Commerce Parcel Delivery Slip</p>
                  <p className="text-[10px] text-gray-500">Helpline: +880 1800-000000 | Dhaka, BD</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 border-2 border-black font-black text-xs uppercase bg-black text-white rounded">
                    {isCod ? 'CASH ON DELIVERY (COD)' : 'PREPAID ONLINE'}
                  </span>
                  <p className="mt-1 font-mono text-[11px] font-bold">{data.orderNumber}</p>
                </div>
              </div>

              {/* Recipient / Customer Delivery Box */}
              <div className="border border-black rounded-lg p-3 bg-gray-50/50">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-1 border-b pb-1">
                  Recipient Details (কাস্টমার ডেলিভারি তথ্য)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                  <div>
                    <p className="text-[10px] text-gray-500 font-semibold uppercase">Customer Name:</p>
                    <p className="text-sm font-black text-gray-950">{data.customerName || 'Customer'}</p>
                    <p className="text-xs font-bold text-gray-900 mt-1 flex items-center gap-1">
                      📞 {primaryPhone} {altPhone ? `/ ${altPhone}` : ''}
                    </p>
                    {data.customerEmail && <p className="text-[10px] text-gray-600 truncate">{data.customerEmail}</p>}
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 font-semibold uppercase">Delivery Address:</p>
                    <p className="text-xs font-bold text-gray-950 leading-relaxed">
                      {fullAddress || 'No detailed address provided'}
                    </p>
                    {address.deliveryNote && (
                      <p className="text-[10px] text-orange-800 font-medium mt-1 bg-orange-50 p-1 rounded border border-orange-200">
                        Note: {address.deliveryNote}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Order Meta row */}
              <div className="grid grid-cols-3 gap-2 border border-black rounded-lg p-2.5 text-center">
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Order Date</p>
                  <p className="font-bold">{formatDate(data.createdAt)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Tracking No.</p>
                  <p className="font-mono font-bold text-xs">{data.trackingNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Shipping Method</p>
                  <p className="font-bold">{data.shippingMethod || 'Standard'}</p>
                </div>
              </div>

              {/* Product Items Table */}
              <div>
                <table className="w-full border-collapse border border-black text-left text-[11px]">
                  <thead>
                    <tr className="bg-gray-100 border-b border-black">
                      <th className="border-r border-black p-1.5 font-bold">#</th>
                      <th className="border-r border-black p-1.5 font-bold">Product Item</th>
                      <th className="border-r border-black p-1.5 font-mono text-[10px]">SKU</th>
                      <th className="border-r border-black p-1.5 text-center font-bold">Qty</th>
                      <th className="p-1.5 text-right font-bold">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items?.map((item, idx) => (
                      <tr key={item.id} className="border-b border-gray-300">
                        <td className="border-r border-black p-1.5 text-center">{idx + 1}</td>
                        <td className="border-r border-black p-1.5 font-medium">
                          {item.productTitle}
                          {item.variantTitle && (
                            <span className="block text-[10px] text-gray-500">({item.variantTitle})</span>
                          )}
                        </td>
                        <td className="border-r border-black p-1.5 font-mono text-[10px]">{item.sku}</td>
                        <td className="border-r border-black p-1.5 text-center font-bold">{item.quantity}</td>
                        <td className="p-1.5 text-right font-bold">৳{item.total.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Box / Amount to Collect */}
              <div className="flex items-center justify-between border-2 border-black p-3 rounded-lg bg-gray-50">
                <div>
                  <p className="text-[10px] text-gray-600 font-bold uppercase">Payment Mode:</p>
                  <p className="text-xs font-black uppercase text-gray-900">
                    {data.payments?.[0]?.status === 'CAPTURED' ? 'PAID FULLY' : 'CASH ON DELIVERY'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-gray-600 font-bold uppercase">Amount to Collect (সর্বমোট আদায়যোগ্য):</p>
                  <p className="text-lg font-black text-black">
                    {isCod ? `৳${data.totalAmount.toLocaleString()}` : '৳0.00 (PAID)'}
                  </p>
                </div>
              </div>

              {/* Barcode Simulation & Footer */}
              <div className="pt-2 border-t border-dashed border-gray-400 text-center space-y-1">
                <div className="inline-block tracking-[0.4em] font-mono text-sm font-black uppercase px-4 py-1 bg-gray-100 border border-gray-400">
                  ||| | ||||| |||| || ||||| || |||
                </div>
                <p className="text-[9px] text-gray-500">
                  Please verify package condition before accepting. Helpline: +880 1800-000000.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: 'All Orders', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Processing', value: 'PROCESSING' },
  { label: 'Shipped', value: 'SHIPPED' },
  { label: 'Out for Delivery', value: 'OUT_FOR_DELIVERY' },
  { label: 'Delivered', value: 'DELIVERED' },
  { label: 'Returned', value: 'RETURNED' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'Refunded', value: 'REFUNDED' },
];

export default function OrdersAdminPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [modalOrder, setModalOrder] = useState<AdminOrder | null>(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search]);

  const queryParams = { page, status: statusFilter, search: debouncedSearch };

  const {
    data: ordersResult,
    isPending: loading,
    error: queryError,
  } = useQuery({
    queryKey: adminQueryKeys.ordersList(queryParams),
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statusFilter) params.set('status', statusFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);
      const json = await apiFetch(`/admin/orders?${params}`);
      return {
        orders: (json.data ?? []) as AdminOrder[],
        meta: (json.meta ?? { page: 1, limit: 20, total: 0, totalPages: 1 }) as Meta,
      };
    },
    placeholderData: keepPreviousData,
  });

  const orders = ordersResult?.orders ?? [];
  const meta = ordersResult?.meta ?? { page: 1, limit: 20, total: 0, totalPages: 1 };
  const error = queryError
    ? queryError instanceof Error
      ? queryError.message
      : 'Failed to load orders'
    : '';

  const fetchOrders = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.orders() });
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard() });
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.inventory() });
  }, [queryClient]);

  function handleDone() {
    setModalOrder(null);
    fetchOrders();
  }

  const customerName = (o: AdminOrder) =>
    o.customerName || (o.user ? [o.user.firstName, o.user.lastName].filter(Boolean).join(' ') : '—');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#ff4600]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Orders & Fulfillment</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {meta.total > 0 ? `${meta.total} total orders` : 'Manage and fulfill customer orders'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-200 bg-white rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm"
          >
            ← Dashboard
          </Link>
          <button
            onClick={fetchOrders}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-200 bg-white rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Orders', value: meta.total, icon: ShoppingBag, color: 'text-gray-700', bg: 'bg-gray-50' },
          { label: 'Pending', value: orders.filter(o => o.status === 'PENDING').length, icon: Clock, color: 'text-yellow-700', bg: 'bg-yellow-50' },
          { label: 'In Transit', value: orders.filter(o => ['SHIPPED','OUT_FOR_DELIVERY'].includes(o.status)).length, icon: Truck, color: 'text-purple-700', bg: 'bg-purple-50' },
          { label: 'Delivered', value: orders.filter(o => o.status === 'DELIVERED').length, icon: CheckCircle, color: 'text-green-700', bg: 'bg-green-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center mb-2`}>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer name, email, tracking..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#ff4600] focus:border-transparent"
          />
        </div>

        {/* Status tabs */}
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => { setStatusFilter(f.value); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                statusFilter === f.value
                  ? 'bg-[#ff4600] border-[#ff4600] text-white'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 text-[#ff4600] animate-spin" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <AlertCircle className="w-10 h-10 text-red-400" />
            <p className="text-sm text-red-600 font-medium">{error}</p>
            <button onClick={fetchOrders} className="text-xs text-[#ff4600] font-semibold hover:underline">Try again</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Package className="w-10 h-10 text-gray-300" />
            <p className="text-sm font-semibold text-gray-500">No orders found</p>
            <p className="text-xs text-gray-400">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Order</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Items</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Date</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3.5">
                      <div>
                        <p className="font-semibold text-gray-900 text-xs">{order.orderNumber}</p>
                        {order.trackingNumber && (
                          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                            <Truck className="w-3 h-3" /> {order.trackingNumber}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div>
                        <p className="font-medium text-gray-800 text-xs">{customerName(order)}</p>
                        <p className="text-xs text-gray-400 truncate max-w-[180px]">{order.customerEmail ?? order.user?.email}</p>
                        {order.destination && (
                          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" />{order.destination}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <span className="text-xs text-gray-600 font-medium">{order.itemCount} item{order.itemCount !== 1 ? 's' : ''}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-gray-900 text-sm">৳{order.totalAmount.toLocaleString()}</p>
                      {order.paymentProvider && (
                        <p className="text-xs text-gray-400 capitalize mt-0.5">{order.paymentProvider}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      <p className="text-xs text-gray-500">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {/* Print Invoice / Shipping Sticker */}
                        <button
                          onClick={() => setInvoiceOrderId(order.id)}
                          title="Print Shipping Sticker / Invoice"
                          className="p-1.5 border border-orange-200 bg-orange-50/50 hover:bg-orange-100 text-[#ff4600] rounded-lg transition cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {/* Update Status */}
                        {ALLOWED_NEXT[order.status].length > 0 && (
                          <button
                            onClick={() => setModalOrder(order)}
                            title="Update Status"
                            className="p-1.5 bg-[#ff4600] hover:bg-[#e03e00] text-white rounded-lg transition cursor-pointer"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {/* View Detail — links to a detail page (future) */}
                        <button
                          onClick={() => setModalOrder(order)}
                          title="Manage Order"
                          className="p-1.5 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50/40">
            <p className="text-xs text-gray-500">
              Showing {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={meta.page === 1}
                className="p-1.5 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold text-gray-700 px-2">
                {meta.page} / {meta.totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(meta.totalPages, p + 1))}
                disabled={meta.page === meta.totalPages}
                className="p-1.5 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Status Modal */}
      {modalOrder && (
        <StatusModal order={modalOrder} onClose={() => setModalOrder(null)} onDone={handleDone} />
      )}

      {/* Invoice / Shipping Label Modal */}
      {invoiceOrderId && (
        <InvoiceModal orderId={invoiceOrderId} onClose={() => setInvoiceOrderId(null)} />
      )}
    </div>
  );
}
