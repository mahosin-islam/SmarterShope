'use client';

import React, { useState } from 'react';
import { X, Plus, Minus, Loader2, AlertCircle, Package, ArrowRight, ShieldCheck } from 'lucide-react';
import type { InventoryUnit, StockMovementType, AdjustStockPayload } from '../types/inventory.types';
import { inventoryService } from '../services/inventory.service';

interface AdjustStockModalProps {
  unit: InventoryUnit;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdjustStockModal({ unit, onClose, onSuccess }: AdjustStockModalProps) {
  const [movementType, setMovementType] = useState<StockMovementType>('MANUAL_ADJUSTMENT');
  const [mode, setMode] = useState<'ADD' | 'DEDUCT'>('ADD');
  const [amount, setAmount] = useState<number>(1);
  const [referenceId, setReferenceId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const previousStock = unit.stock;
  const quantityChange = mode === 'ADD' ? Math.abs(amount || 0) : -Math.abs(amount || 0);
  const newStock = previousStock + quantityChange;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      setError('Quantity adjustment must be greater than 0.');
      return;
    }
    if (newStock < 0) {
      setError(`Cannot deduct ${amount} units. Current stock is ${previousStock}. Minimum stock is 0.`);
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const payload: AdjustStockPayload = {
        productId: unit.productId,
        variantId: unit.variantId || undefined,
        type: movementType,
        quantityChange,
        referenceId: referenceId.trim() || undefined,
        note: note.trim() || undefined,
      };

      await inventoryService.adjustStock(payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to adjust stock. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-neutral-100 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/70">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-orange-100 text-[#ff4600] rounded-xl">
              <Package className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-editorial text-lg font-bold text-neutral-900">
                Adjust Stock Level
              </h3>
              <p className="text-xs text-neutral-400">
                Transactional inventory mutation with audit logging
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
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Unit Summary Card */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-100 flex items-center justify-between">
            <div>
              <p className="font-bold text-xs text-neutral-900">{unit.title}</p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-neutral-400">
                <span>SKU: <span className="font-mono text-neutral-700 font-semibold">{unit.sku}</span></span>
                {unit.categoryName && (
                  <>
                    <span>&bull;</span>
                    <span>{unit.categoryName}</span>
                  </>
                )}
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-neutral-400 block uppercase font-bold tracking-wider">Current Stock</span>
              <span className="font-bold text-sm text-neutral-900">{unit.stock} units</span>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Reason / Movement Type */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Adjustment Type / Purpose <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { type: 'PURCHASE_RECEIPT' as StockMovementType, label: 'Purchase / Restock', hint: 'Supplier delivery' },
                { type: 'MANUAL_ADJUSTMENT' as StockMovementType, label: 'Count Audit / Correction', hint: 'Physical count sync' },
                { type: 'DAMAGED_LOSS' as StockMovementType, label: 'Damaged / Lost Goods', hint: 'Write-off units' },
                { type: 'RETURN_RESTOCK' as StockMovementType, label: 'Customer Return', hint: 'Restocked return' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    setMovementType(item.type);
                    if (item.type === 'DAMAGED_LOSS') setMode('DEDUCT');
                    else if (item.type === 'PURCHASE_RECEIPT' || item.type === 'RETURN_RESTOCK') setMode('ADD');
                  }}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    movementType === item.type
                      ? 'border-[#ff4600] bg-orange-50/50 text-[#ff4600]'
                      : 'border-neutral-200 hover:border-neutral-300 text-neutral-700 bg-white'
                  }`}
                >
                  <p className="font-bold text-[11px]">{item.label}</p>
                  <p className="text-[10px] text-neutral-400">{item.hint}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Add or Deduct Mode & Quantity */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Stock Mutation Quantity <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-3">
              {/* Direction Toggle */}
              <div className="flex p-1 bg-neutral-100 rounded-xl border border-neutral-200">
                <button
                  type="button"
                  onClick={() => setMode('ADD')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    mode === 'ADD' ? 'bg-emerald-600 text-white shadow-xs' : 'text-neutral-600 hover:text-black'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Units</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('DEDUCT')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    mode === 'DEDUCT' ? 'bg-red-600 text-white shadow-xs' : 'text-neutral-600 hover:text-black'
                  }`}
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>Deduct Units</span>
                </button>
              </div>

              {/* Number Input */}
              <div className="flex-1 relative">
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={amount || ''}
                  onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value, 10) || 0))}
                  placeholder="Enter quantity"
                  className="w-full px-3 py-2 text-sm font-bold border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
                />
              </div>
            </div>
          </div>

          {/* Live Calculated Preview Bar */}
          <div className="p-3 bg-neutral-900 text-white rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="text-neutral-400 text-[10px] uppercase font-bold tracking-wider">Before</span>
              <p className="font-bold text-sm">{previousStock} units</p>
            </div>
            <ArrowRight className="w-4 h-4 text-neutral-500" />
            <div>
              <span className="text-neutral-400 text-[10px] uppercase font-bold tracking-wider">Change</span>
              <p className={`font-bold text-sm ${quantityChange > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {quantityChange > 0 ? `+${quantityChange}` : quantityChange}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-neutral-500" />
            <div>
              <span className="text-neutral-400 text-[10px] uppercase font-bold tracking-wider">New Stock</span>
              <p className="font-bold text-sm text-orange-400">{Math.max(0, newStock)} units</p>
            </div>
          </div>

          {/* Reference ID & Internal Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                Reference ID (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. PO-2026-90, BATCH-12"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                Note / Justification (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Supplier delivery arrival"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-neutral-200 rounded-xl focus:outline-hidden focus:border-[#ff4600]"
              />
            </div>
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
              disabled={submitting || newStock < 0 || amount <= 0}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#ff4600] hover:bg-[#e03e00] text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Committing...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Commit Stock Adjustment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
