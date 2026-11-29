'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Package,
  Clock,
  MapPin,
  CreditCard,
  Truck,
  CheckCircle2,
  AlertCircle,
  FileText,
  RotateCcw,
  Ban,
  Loader2,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth/contexts/authContext';
import { getAccessToken } from '@/features/auth/services/auth.service';

interface OrderItem {
  id: string;
  productId: string;
  variantId?: string | null;
  productTitle: string;
  variantTitle?: string | null;
  sku: string;
  quantity: number;
  unitPrice: number | string;
  subtotal: number | string;
  total: number | string;
}

interface PaymentRecord {
  id: string;
  provider: string;
  status: string;
  amount: number | string;
}

interface ShippingAddress {
  address?: string;
  division?: string;
  district?: string;
  upazila?: string;
  union?: string;
  altPhone?: string;
  deliveryNote?: string;
}

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'RETURNED'
  | 'CANCELLED'
  | 'REFUNDED';

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number | string;
  discountAmount: number | string;
  shippingAmount: number | string;
  taxAmount: number | string;
  totalAmount: number | string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  customerNotes?: string | null;
  shippingAddress: ShippingAddress;
  shippingMethod?: string | null;
  trackingNumber?: string | null;
  createdAt: string;
  items: OrderItem[];
  payments: PaymentRecord[];
}

function OrderDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [isReturning, setIsReturning] = useState(false);
  const [returnError, setReturnError] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

  const fetchOrder = async () => {
    if (!orderId) return;
    try {
      setIsLoading(true);
      setError(null);
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/orders/${orderId}`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const json = await res.json();
        setOrder(json.data);
      } else if (res.status === 404) {
        setError('Order not found.');
      } else {
        setError('Failed to retrieve order details.');
      }
    } catch {
      setError('Network error while retrieving order.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderId, user]);

  const handleConfirmCancel = async () => {
    if (!order) return;
    try {
      setIsCancelling(true);
      setCancelError('');
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/orders/${order.id}/cancel`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ reason: cancelReason }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Failed to cancel order.');
      }

      setShowCancelModal(false);
      setCancelReason('');
      await fetchOrder();
    } catch (err: any) {
      setCancelError(err?.message || 'Something went wrong.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleConfirmReturn = async () => {
    if (!order) return;
    if (!returnReason.trim()) {
      setReturnError('Please enter a reason for returning this item.');
      return;
    }
    try {
      setIsReturning(true);
      setReturnError('');
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/orders/${order.id}/return`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ reason: returnReason }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Failed to submit return request.');
      }

      setShowReturnModal(false);
      setReturnReason('');
      await fetchOrder();
    } catch (err: any) {
      setReturnError(err?.message || 'Something went wrong.');
    } finally {
      setIsReturning(false);
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'DELIVERED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'OUT_FOR_DELIVERY':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'SHIPPED':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PROCESSING':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'CONFIRMED':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'RETURNED':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'REFUNDED':
        return 'bg-neutral-100 text-neutral-800 border-neutral-200';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'PENDING':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  };

  const getStepActive = (step: string, currentStatus: string) => {
    const orderRanks: Record<string, number> = {
      PENDING: 1,
      CONFIRMED: 2,
      PROCESSING: 3,
      SHIPPED: 4,
      OUT_FOR_DELIVERY: 5,
      DELIVERED: 6,
    };
    const currentRank = orderRanks[currentStatus] || 1;
    const stepRank = orderRanks[step] || 1;
    return currentRank >= stepRank;
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-[#e8e6e3] p-6 sm:p-8 space-y-6 animate-pulse">
        <div className="h-6 bg-neutral-200 rounded w-1/4" />
        <div className="h-28 bg-neutral-100 rounded-xl" />
        <div className="h-44 bg-neutral-100 rounded-xl" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="bg-white rounded-2xl border border-[#e8e6e3] p-8 text-center">
        <AlertCircle className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
        <h2 className="font-editorial text-xl font-bold text-neutral-900 mb-2">
          {error || 'Order Details Unavailable'}
        </h2>
        <p className="text-xs text-neutral-500 mb-6">
          The requested order could not be located in your account records.
        </p>
        <button
          type="button"
          onClick={() => router.push('/account/orders')}
          className="inline-flex items-center space-x-2 text-xs font-semibold text-[#ff4600] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Orders</span>
        </button>
      </div>
    );
  }

  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const subtotalNum = Number(order.subtotal) || 0;
  const shippingNum = Number(order.shippingAmount) || 0;
  const discountNum = Number(order.discountAmount) || 0;
  const totalNum = Number(order.totalAmount) || 0;
  const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';
  const canReturn = order.status === 'DELIVERED';

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-[#e8e6e3] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#e8e6e3]">
          <div>
            <Link
              href="/account/orders"
              className="inline-flex items-center space-x-1.5 text-xs text-neutral-500 hover:text-black mb-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Orders</span>
            </Link>
            <div className="flex items-center space-x-3">
              <h1 className="font-editorial text-2xl font-bold text-neutral-900">
                {order.orderNumber}
              </h1>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                  order.status
                )}`}
              >
                {order.status.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {canCancel && (
              <button
                type="button"
                onClick={() => {
                  setShowCancelModal(true);
                  setCancelReason('');
                  setCancelError('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition cursor-pointer"
              >
                <Ban className="w-4 h-4" />
                <span>Cancel Order</span>
              </button>
            )}

            {canReturn && (
              <button
                type="button"
                onClick={() => {
                  setShowReturnModal(true);
                  setReturnReason('');
                  setReturnError('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Request Return</span>
              </button>
            )}

            <div className="text-right pl-2 border-l border-neutral-100">
              <span className="text-[11px] text-neutral-400 block">Placed on</span>
              <span className="text-xs font-medium text-neutral-700">{formattedDate}</span>
            </div>
          </div>
        </div>

        {/* Cancellation or Return Banner */}
        {order.status === 'CANCELLED' && (
          <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
            <Ban className="w-4 h-4 shrink-0" />
            <div>
              <p className="font-bold">This order has been cancelled.</p>
              {order.customerNotes && (
                <p className="text-[11px] text-red-600 mt-0.5 whitespace-pre-line">{order.customerNotes}</p>
              )}
            </div>
          </div>
        )}

        {order.status === 'RETURNED' && (
          <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <RotateCcw className="w-4 h-4 shrink-0" />
            <div>
              <p className="font-bold">Return Requested.</p>
              <p className="text-[11px] text-rose-600 mt-0.5">
                Our team is reviewing your return. Courier pickup will be scheduled shortly.
              </p>
            </div>
          </div>
        )}

        {/* Order Progress Stepper */}
        {order.status !== 'CANCELLED' && order.status !== 'RETURNED' && order.status !== 'REFUNDED' && (
          <div className="pt-6">
            <div className="grid grid-cols-5 gap-2 text-center text-[10px] sm:text-xs">
              {[
                { label: 'Placed', step: 'PENDING' },
                { label: 'Confirmed', step: 'CONFIRMED' },
                { label: 'Shipped', step: 'SHIPPED' },
                { label: 'Out for Delivery', step: 'OUT_FOR_DELIVERY' },
                { label: 'Delivered', step: 'DELIVERED' },
              ].map(({ label, step }) => {
                const active = getStepActive(step, order.status);
                return (
                  <div key={step} className="flex flex-col items-center">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[10px] mb-1.5 transition-colors ${
                        active
                          ? 'bg-[#ff4600] text-white shadow-xs'
                          : 'bg-neutral-100 text-neutral-400'
                      }`}
                    >
                      {active ? '✓' : '•'}
                    </div>
                    <span
                      className={`font-semibold uppercase tracking-wider text-[10px] sm:text-xs ${
                        active ? 'text-neutral-900' : 'text-neutral-400'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Items & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Items list */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#e8e6e3] p-6">
          <h2 className="font-semibold text-sm uppercase tracking-wider text-neutral-900 mb-4 flex items-center space-x-2">
            <Package className="w-4 h-4 text-[#ff4600]" />
            <span>Order Items ({order.items?.length || 0})</span>
          </h2>

          <div className="divide-y divide-neutral-100">
            {order.items?.map((item) => (
              <div key={item.id} className="py-3.5 flex justify-between items-center gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-neutral-900 truncate">
                    {item.productTitle}
                  </p>
                  <div className="flex items-center space-x-2 text-xs text-neutral-400 mt-0.5">
                    {item.variantTitle && <span>Variant: {item.variantTitle}</span>}
                    {item.sku && <span>SKU: {item.sku}</span>}
                    <span>Qty: {item.quantity}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-bold text-sm text-neutral-900 block">
                    ৳{Number(item.total).toFixed(0)}
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    ৳{Number(item.unitPrice).toFixed(0)} each
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Totals */}
          <div className="mt-6 pt-4 border-t border-[#e8e6e3] space-y-2 text-xs text-neutral-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-medium text-neutral-900">৳{subtotalNum.toFixed(0)}</span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span className="font-medium">-৳{discountNum.toFixed(0)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span className="font-medium text-neutral-900">৳{shippingNum.toFixed(0)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-neutral-900 pt-2 border-t border-neutral-100">
              <span>Total Paid / Payable</span>
              <span className="text-[#ff4600] font-editorial text-lg">৳{totalNum.toFixed(0)}</span>
            </div>
          </div>
        </div>

        {/* Right: Shipping & Payment details */}
        <div className="lg:col-span-4 space-y-6">
          {/* Shipping Address */}
          <div className="bg-white rounded-2xl border border-[#e8e6e3] p-6">
            <h3 className="font-semibold text-xs uppercase tracking-wider text-neutral-900 mb-3 flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-[#ff4600]" />
              <span>Delivery Details</span>
            </h3>

            <div className="text-xs text-neutral-600 space-y-1.5">
              <p className="font-bold text-neutral-900">{order.customerName}</p>
              {order.customerPhone && <p>{order.customerPhone}</p>}
              <p className="text-neutral-500">{order.customerEmail}</p>

              <div className="pt-2 border-t border-neutral-100 mt-2">
                <p className="text-neutral-800 font-medium">{order.shippingAddress?.address || 'Standard Address'}</p>
                <p className="text-neutral-500 text-[11px]">
                  {[
                    order.shippingAddress?.union,
                    order.shippingAddress?.upazila,
                    order.shippingAddress?.district,
                    order.shippingAddress?.division,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                {order.shippingAddress?.altPhone && (
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Alt Phone: {order.shippingAddress.altPhone}
                  </p>
                )}
                {order.shippingAddress?.deliveryNote && (
                  <p className="text-[11px] text-neutral-400 italic mt-1">
                    Note: &ldquo;{order.shippingAddress.deliveryNote}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-2xl border border-[#e8e6e3] p-6">
            <h3 className="font-semibold text-xs uppercase tracking-wider text-neutral-900 mb-3 flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-[#ff4600]" />
              <span>Payment Info</span>
            </h3>

            <div className="text-xs text-neutral-600 space-y-2">
              {order.payments && order.payments.length > 0 ? (
                order.payments.map((p) => (
                  <div key={p.id} className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                    <span className="font-bold uppercase tracking-wider text-[11px] text-neutral-800">
                      {p.provider}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-neutral-200 text-neutral-700">
                      {p.status}
                    </span>
                  </div>
                ))
              ) : (
                <div className="bg-neutral-50 p-2.5 rounded-lg border border-neutral-100 flex justify-between items-center">
                  <span className="font-semibold text-neutral-800">Cash on Delivery</span>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                    Pay on Receipt
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-red-50/50">
              <div className="flex items-center gap-2">
                <Ban className="w-5 h-5 text-red-600" />
                <h3 className="font-bold text-sm text-neutral-900">
                  Cancel Order {order.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-neutral-600">
                Are you sure you want to cancel this order? Reserved items will be released back to the store immediately.
              </p>

              {cancelError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium">
                  {cancelError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Cancellation Reason (Optional)
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Ordered by mistake, wrong size, changed my mind..."
                  className="w-full text-xs p-3 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-red-500 resize-none h-20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setShowCancelModal(false)}
                  className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 rounded-xl text-xs font-semibold text-neutral-700 transition cursor-pointer"
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleConfirmCancel}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isCancelling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" />}
                  <span>{isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Return Order Modal */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-amber-50/50">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-sm text-neutral-900">
                  Request Return for {order.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReturnModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-neutral-600">
                Please describe the issue with your delivered items. Our courier / support team will verify and arrange pickup for return and refund.
              </p>

              {returnError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium">
                  {returnError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Reason for Return <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="e.g. Size fitting issue, defective fabric, wrong item received..."
                  className="w-full text-xs p-3 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-amber-500 resize-none h-24"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isReturning}
                  onClick={() => setShowReturnModal(false)}
                  className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 rounded-xl text-xs font-semibold text-neutral-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isReturning}
                  onClick={handleConfirmReturn}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isReturning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  <span>{isReturning ? 'Submitting...' : 'Submit Return Request'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-2xl border border-[#e8e6e3] p-8 text-center text-xs text-neutral-400">
          Loading order records...
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}
