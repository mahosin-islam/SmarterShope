'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  ArrowRight,
  Package,
  Clock,
  ExternalLink,
  AlertCircle,
  Truck,
  CheckCircle2,
  X,
  Search,
  RotateCcw,
  Ban,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/features/auth/contexts/authContext';
import { getAccessToken } from '@/features/auth/services/auth.service';

export interface OrderItem {
  id: string;
  productTitle: string;
  variantTitle?: string | null;
  quantity: number;
  unitPrice: number | string;
  total: number | string;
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

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number | string;
  shippingAmount: number | string;
  totalAmount: number | string;
  createdAt: string;
  shippingAddress?: any;
  items?: OrderItem[];
}

export default function AccountOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Tabs: 'ALL' | 'ACTIVE' | 'DELIVERED' | 'RETURNED' | 'CANCELLED'
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'DELIVERED' | 'RETURNED' | 'CANCELLED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [trackingOrder, setTrackingOrder] = useState<OrderRecord | null>(null);
  const [cancellingOrder, setCancellingOrder] = useState<OrderRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const [returningOrder, setReturningOrder] = useState<OrderRecord | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [isReturning, setIsReturning] = useState(false);
  const [returnError, setReturnError] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      setError(null);
      // Clean up legacy cross-account localStorage cache
      if (typeof window !== 'undefined') {
        try { localStorage.removeItem('modora_customer_orders'); } catch {}
      }
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/orders`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.data)) {
          setOrders(json.data);
          return;
        }
      }
      setOrders([]);
    } catch {
      setError('Failed to retrieve orders. Please check your network connection.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  // Handle Order Cancellation
  const handleConfirmCancel = async () => {
    if (!cancellingOrder) return;
    try {
      setIsCancelling(true);
      setCancelError('');
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/orders/${cancellingOrder.id}/cancel`, {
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

      setCancellingOrder(null);
      setCancelReason('');
      await fetchOrders();
    } catch (err: any) {
      setCancelError(err?.message || 'Something went wrong.');
    } finally {
      setIsCancelling(false);
    }
  };

  // Handle Order Return Request
  const handleConfirmReturn = async () => {
    if (!returningOrder) return;
    if (!returnReason.trim()) {
      setReturnError('Please enter a reason for returning this item.');
      return;
    }
    try {
      setIsReturning(true);
      setReturnError('');
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/orders/${returningOrder.id}/return`, {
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

      setReturningOrder(null);
      setReturnReason('');
      await fetchOrders();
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

  // Filtered orders
  const filteredOrders = orders.filter((order) => {
    // Tab filter
    if (activeTab === 'ACTIVE') {
      const activeStatuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY'];
      if (!activeStatuses.includes(order.status)) return false;
    }
    if (activeTab === 'DELIVERED' && order.status !== 'DELIVERED') {
      return false;
    }
    if (activeTab === 'RETURNED' && order.status !== 'RETURNED' && order.status !== 'REFUNDED') {
      return false;
    }
    if (activeTab === 'CANCELLED' && order.status !== 'CANCELLED') {
      return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchesNum = order.orderNumber.toLowerCase().includes(q);
      const matchesItem = order.items?.some((i) => i.productTitle.toLowerCase().includes(q));
      return matchesNum || matchesItem;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e8e6e3]">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-[#ff4600]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-editorial text-2xl font-bold text-neutral-900">
              Order History & Tracking
            </h1>
            <p className="text-xs text-neutral-500 font-light">
              Track parcel transit, manage returns, and view real-time delivery statuses.
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by order # or product..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#e8e6e3] rounded-lg focus:outline-hidden focus:border-[#ff4600] transition-colors"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { label: 'All Orders', value: 'ALL' },
          { label: 'In Progress / Active', value: 'ACTIVE' },
          { label: 'Delivered', value: 'DELIVERED' },
          { label: 'Returned', value: 'RETURNED' },
          { label: 'Cancelled', value: 'CANCELLED' },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setActiveTab(tab.value as any)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab.value
                ? 'bg-neutral-900 text-white shadow-xs'
                : 'bg-white border border-[#e8e6e3] text-neutral-600 hover:bg-neutral-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="border border-[#e8e6e3] rounded-xl p-5 bg-white space-y-3 animate-pulse"
            >
              <div className="flex justify-between items-center">
                <div className="h-4 bg-neutral-200 rounded w-1/4" />
                <div className="h-4 bg-neutral-100 rounded w-16" />
              </div>
              <div className="h-12 bg-neutral-100 rounded-lg" />
              <div className="h-8 bg-neutral-100 rounded w-1/3" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!isLoading && error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Orders List */}
      {!isLoading && filteredOrders.length > 0 && (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const formattedDate = new Date(order.createdAt).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            const totalNum = Number(order.totalAmount) || 0;
            const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';
            const canReturn = order.status === 'DELIVERED';
            const isInTransit = order.status === 'SHIPPED' || order.status === 'OUT_FOR_DELIVERY';

            return (
              <div
                key={order.id}
                className="border border-[#e8e6e3] rounded-xl p-5 hover:border-neutral-400 transition-colors bg-white shadow-xs"
              >
                {/* Top Info */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="flex items-center space-x-2.5">
                    <span className="font-bold text-sm text-neutral-900 tracking-tight">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                        order.status
                      )}`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <span className="text-xs text-neutral-400 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formattedDate}</span>
                  </span>
                </div>

                {/* Items summary */}
                {order.items && order.items.length > 0 && (
                  <div className="space-y-1.5 mb-3 text-xs text-neutral-600 bg-neutral-50 p-3 rounded-lg border border-neutral-100">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between items-center">
                        <span className="truncate pr-2 font-medium">
                          {item.productTitle} {item.variantTitle ? `(${item.variantTitle})` : ''} &times; {item.quantity}
                        </span>
                        <span className="shrink-0 font-semibold text-neutral-800">
                          ৳{Number(item.total).toFixed(0)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Transit note if courier active */}
                {isInTransit && (
                  <div className="mb-3 px-3 py-2 rounded-lg bg-orange-50 border border-orange-100 text-[11px] text-orange-800 flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-[#ff4600] shrink-0" />
                    <span>
                      {order.status === 'OUT_FOR_DELIVERY'
                        ? 'Parcel is out with delivery agent today. Please be ready for receipt.'
                        : 'Parcel handed over to courier partner. Cancellation is locked in transit.'}
                    </span>
                  </div>
                )}

                {/* Footer Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100">
                  <div className="text-xs text-neutral-500">
                    <span>Total Amount: </span>
                    <span className="font-bold text-sm text-[#ff4600]">
                      ৳{totalNum.toFixed(0)}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Cancel Order Action */}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancellingOrder(order);
                          setCancelReason('');
                          setCancelError('');
                        }}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Cancel Order</span>
                      </button>
                    )}

                    {/* Return Order Action */}
                    {canReturn && (
                      <button
                        type="button"
                        onClick={() => {
                          setReturningOrder(order);
                          setReturnReason('');
                          setReturnError('');
                        }}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Return Item</span>
                      </button>
                    )}

                    {order.status !== 'CANCELLED' && order.status !== 'RETURNED' && (
                      <button
                        type="button"
                        onClick={() => setTrackingOrder(order)}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5 text-[#ff4600]" />
                        <span>Track Parcel</span>
                      </button>
                    )}

                    <Link
                      href={`/account/orders/${order.id}`}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white bg-[#ff4600] hover:bg-[#e03e00] rounded-lg transition-colors shadow-2xs"
                    >
                      <span>Details</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredOrders.length === 0 && (
        <div className="text-center py-16">
          <div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mx-auto mb-4">
            <Package className="w-7 h-7 text-neutral-400 stroke-[1.5]" />
          </div>
          <h2 className="font-editorial text-xl font-bold text-neutral-900 mb-2">
            No Orders Found
          </h2>
          <p className="text-xs text-neutral-500 font-light max-w-sm mx-auto mb-6">
            {searchQuery
              ? 'No matching purchases found. Try searching for a different order ID.'
              : 'When you place an order, its real-time courier tracking and invoices will be available here.'}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center space-x-2 bg-[#ff4600] hover:bg-[#e03e00] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-lg transition-all"
          >
            <span>Start Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Interactive Tracking Modal */}
      {trackingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-[#e8e6e3] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e8e6e3] flex items-center justify-between bg-neutral-50">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#ff4600] tracking-wider">
                  Live Dispatch Tracking
                </span>
                <h3 className="font-editorial text-xl font-bold text-neutral-900">
                  {trackingOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrackingOrder(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/70 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-full bg-white border border-neutral-200 flex items-center justify-center text-[#ff4600]">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-neutral-900">MODORA Express Courier</p>
                    <p className="text-neutral-500 text-[11px]">Est. Delivery: 2-3 Business Days</p>
                  </div>
                </div>
                <span className="font-bold text-[10px] uppercase px-2 py-1 rounded bg-green-100 text-green-700">
                  {trackingOrder.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Progress Milestones */}
              <div className="space-y-4 pl-2">
                {[
                  {
                    title: 'Order Placed & Confirmed',
                    desc: 'Your wardrobe order was received and confirmed.',
                    done: true,
                  },
                  {
                    title: 'Processed & Packaged',
                    desc: 'Quality inspection and discreet packaging complete.',
                    done: !['PENDING'].includes(trackingOrder.status),
                  },
                  {
                    title: 'Handed to Courier Partner',
                    desc: 'Package dispatched for transit to your city.',
                    done: ['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(trackingOrder.status),
                  },
                  {
                    title: 'Out for Delivery & Delivered',
                    desc: 'Courier handover to your doorstep.',
                    done: trackingOrder.status === 'DELIVERED',
                  },
                ].map((step, idx) => (
                  <div key={idx} className="flex items-start space-x-3 relative">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold ${
                        step.done
                          ? 'bg-[#ff4600] text-white'
                          : 'bg-neutral-200 text-neutral-500'
                      }`}
                    >
                      {step.done ? '✓' : idx + 1}
                    </div>
                    <div>
                      <p className={`text-xs font-bold ${step.done ? 'text-neutral-900' : 'text-neutral-400'}`}>
                        {step.title}
                      </p>
                      <p className="text-[11px] text-neutral-500 font-light">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end space-x-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setTrackingOrder(null)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-black rounded-lg border border-[#e8e6e3] cursor-pointer"
                >
                  Close
                </button>
                <Link
                  href={`/account/orders/${trackingOrder.id}`}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[#ff4600] hover:bg-[#e03e00] text-white rounded-lg shadow-xs"
                >
                  Full Invoice
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-red-50/50">
              <div className="flex items-center gap-2">
                <Ban className="w-5 h-5 text-red-600" />
                <h3 className="font-bold text-sm text-neutral-900">
                  Cancel Order {cancellingOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-neutral-600">
                Are you sure you want to cancel this order? Stock will be released back to the store immediately.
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
                  onClick={() => setCancellingOrder(null)}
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
      {returningOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-amber-50/50">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-sm text-neutral-900">
                  Request Return for {returningOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReturningOrder(null)}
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
                  onClick={() => setReturningOrder(null)}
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
