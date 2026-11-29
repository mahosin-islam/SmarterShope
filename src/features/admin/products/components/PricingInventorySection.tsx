'use client';

import React, { useEffect } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { BadgeDollarSign, Check, Layers } from 'lucide-react';
import type { AddProductFormValues } from '../schema';
import { Field, SectionCard, inputClassName } from './ui';

interface PricingInventorySectionProps {
  currency: string;
  currencySymbol: string;
}

function parseNumberInput(value: unknown): number | undefined {
  if (value === '' || value === null || value === undefined) return undefined;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;

  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

const toNumber = parseNumberInput;

export function PricingInventorySection({ currency, currencySymbol }: PricingInventorySectionProps) {
  const {
    control,
    register,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext<AddProductFormValues>();

  const hasVariants = useWatch({ control, name: 'hasVariants' }) ?? false;
  const variants = useWatch({ control, name: 'variants' }) ?? [];
  const totalVariantStock = variants.reduce((total, variant) => total + (Number(variant.stock) || 0), 0);

  useEffect(() => {
    if (hasVariants) {
      setValue('stock', totalVariantStock, { shouldValidate: false });
    }
  }, [hasVariants, totalVariantStock, setValue]);

  const prefixPadding = currencySymbol.length > 1 ? 'pl-12' : 'pl-8';
  const pricePrefix = (
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400">
      {currencySymbol}
    </span>
  );

  return (
    <SectionCard
      title="Pricing & Inventory"
      description={`Set the product price in ${currency} and available inventory.`}
      icon={BadgeDollarSign}
    >
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price" htmlFor="basePrice" required error={errors.basePrice?.message}>
            <div className="relative">
              {pricePrefix}
              <input
                id="basePrice"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                aria-invalid={Boolean(errors.basePrice)}
                aria-describedby={errors.basePrice ? 'basePrice-error' : undefined}
                className={`${inputClassName} ${prefixPadding}`}
                {...register('basePrice', { setValueAs: toNumber })}
              />
            </div>
          </Field>

          <Field
            label="Stock Quantity"
            htmlFor="stock"
            required
            error={hasVariants ? undefined : errors.stock?.message}
            hint={hasVariants ? 'Calculated automatically from variant stocks.' : undefined}
          >
            {hasVariants ? (
              <div className={`${inputClassName} flex items-center justify-between bg-neutral-50 text-neutral-600`}>
                <span className="font-semibold">{totalVariantStock} units</span>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                  Total from variants
                </span>
              </div>
            ) : (
              <input
                id="stock"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                placeholder="e.g. 50"
                aria-invalid={Boolean(errors.stock)}
                aria-describedby={errors.stock ? 'stock-error' : undefined}
                className={inputClassName}
                {...register('stock', { setValueAs: toNumber })}
              />
            )}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Product SKU / Code"
            htmlFor="sku"
            required
            error={errors.sku?.message}
            hint="Unique identifier for inventory tracking."
          >
            <input
              id="sku"
              type="text"
              maxLength={100}
              placeholder="e.g. PRD-001"
              aria-invalid={Boolean(errors.sku)}
              aria-describedby={errors.sku ? 'sku-error' : undefined}
              className={`${inputClassName} font-mono`}
              {...register('sku')}
            />
          </Field>

          {/* Interactive variant toggle card */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
              Variants (Color / Size)
            </label>
            <div
              role="checkbox"
              tabIndex={0}
              aria-checked={hasVariants}
              onClick={() => {
                const nextChecked = !hasVariants;
                setValue('hasVariants', nextChecked, { shouldDirty: true, shouldValidate: true });
                if (!nextChecked) {
                  setValue('variants', [], { shouldDirty: true, shouldValidate: false });
                  clearErrors('variants');
                }
              }}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  const nextChecked = !hasVariants;
                  setValue('hasVariants', nextChecked, { shouldDirty: true, shouldValidate: true });
                  if (!nextChecked) {
                    setValue('variants', [], { shouldDirty: true, shouldValidate: false });
                    clearErrors('variants');
                  }
                }
              }}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 transition-all select-none ${
                hasVariants
                  ? 'border-2 border-[#ff4600] bg-[#fff7f2] shadow-sm'
                  : 'border border-[#e8e6e3] bg-white hover:border-neutral-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition ${
                    hasVariants ? 'border-[#ff4600] bg-[#ff4600] text-white shadow-sm' : 'border-neutral-300 bg-white'
                  }`}
                >
                  {hasVariants ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                </span>
                <div className="flex items-center gap-2">
                  <Layers className={`h-4 w-4 ${hasVariants ? 'text-[#ff4600]' : 'text-neutral-400'}`} />
                  <div>
                    <p className={`text-xs font-bold ${hasVariants ? 'text-[#ff4600]' : 'text-neutral-800'}`}>
                      This product has size/color variants
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {hasVariants ? 'Variant options visible below' : 'Click to enable multiple colors/sizes'}
                    </p>
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                  hasVariants ? 'bg-[#ff4600] text-white' : 'bg-neutral-100 text-neutral-400'
                }`}
              >
                {hasVariants ? 'ACTIVE' : 'OFF'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
