'use client';

import React from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { Check, Flame, Globe2, Sparkles } from 'lucide-react';
import type { AddProductFormValues } from '../schema';
import { SectionCard } from './ui';

interface ProductSidebarProps {
  organizationSlot?: React.ReactNode;
}

export function ProductSidebar({ organizationSlot }: ProductSidebarProps) {
  const {
    control,
    setValue,
    formState: { isSubmitting },
  } = useFormContext<AddProductFormValues>();

  const isActive = useWatch({ control, name: 'isActive' }) ?? true;
  const isFeatured = useWatch({ control, name: 'isFeatured' }) ?? false;
  const isBestSeller = useWatch({ control, name: 'isBestSeller' }) ?? false;

  return (
    <div className="grid gap-5">
      <SectionCard title="Publishing & Badges" description="Control storefront visibility and product badges." icon={Globe2}>
        <div className="grid gap-4">
          <p className="text-xs font-semibold text-neutral-700">Status</p>
          <div role="radiogroup" aria-label="Publishing status" className="grid gap-2.5">
            {/* Active option */}
            <div
              role="radio"
              tabIndex={0}
              aria-checked={isActive}
              onClick={() => {
                if (!isSubmitting) {
                  setValue('isActive', true, { shouldDirty: true, shouldValidate: true });
                }
              }}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setValue('isActive', true, { shouldDirty: true, shouldValidate: true });
                }
              }}
              className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl p-3.5 transition-all select-none ${
                isActive
                  ? 'border-2 border-[#ff4600] bg-[#fff7f2] shadow-sm'
                  : 'border border-[#e8e6e3] bg-white hover:border-neutral-300'
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border transition ${
                    isActive ? 'border-[#ff4600] bg-[#ff4600] text-white shadow-sm' : 'border-neutral-300 bg-white'
                  }`}
                >
                  {isActive ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                </span>
                <div>
                  <span className={`block text-xs font-bold ${isActive ? 'text-[#ff4600]' : 'text-neutral-900'}`}>
                    Active
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-neutral-500">
                    Visible to customers immediately after saving.
                  </span>
                </div>
              </div>
              {isActive && (
                <span className="flex-shrink-0 rounded-md bg-[#ff4600] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Active
                </span>
              )}
            </div>

            {/* Draft option */}
            <div
              role="radio"
              tabIndex={0}
              aria-checked={!isActive}
              onClick={() => {
                if (!isSubmitting) {
                  setValue('isActive', false, { shouldDirty: true, shouldValidate: true });
                }
              }}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setValue('isActive', false, { shouldDirty: true, shouldValidate: true });
                }
              }}
              className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl p-3.5 transition-all select-none ${
                !isActive
                  ? 'border-2 border-[#ff4600] bg-[#fff7f2] shadow-sm'
                  : 'border border-[#e8e6e3] bg-white hover:border-neutral-300'
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border transition ${
                    !isActive ? 'border-[#ff4600] bg-[#ff4600] text-white shadow-sm' : 'border-neutral-300 bg-white'
                  }`}
                >
                  {!isActive ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                </span>
                <div>
                  <span className={`block text-xs font-bold ${!isActive ? 'text-[#ff4600]' : 'text-neutral-900'}`}>
                    Draft
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-neutral-500">
                    Hidden from store catalog until you activate it.
                  </span>
                </div>
              </div>
              {!isActive && (
                <span className="flex-shrink-0 rounded-md bg-[#ff4600] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Draft
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-[#f0eeeb] pt-4">
            <p className="mb-2 text-xs font-semibold text-neutral-700">Merchandising Badges</p>
            <div className="grid gap-2.5">
              {/* Feature this product card */}
              <div
                role="checkbox"
                tabIndex={0}
                aria-checked={isFeatured}
                onClick={() => {
                  setValue('isFeatured', !isFeatured, { shouldDirty: true, shouldValidate: true });
                }}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setValue('isFeatured', !isFeatured, { shouldDirty: true, shouldValidate: true });
                  }
                }}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3.5 transition-all select-none ${
                  isFeatured
                    ? 'border-2 border-[#ff4600] bg-[#fff7f2] shadow-sm'
                    : 'border border-[#e8e6e3] bg-white hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition ${
                      isFeatured ? 'border-[#ff4600] bg-[#ff4600] text-white shadow-sm' : 'border-neutral-300 bg-white'
                    }`}
                  >
                    {isFeatured ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                  </span>
                  <div className="flex items-center gap-2">
                    <Sparkles className={`h-4 w-4 ${isFeatured ? 'text-[#ff4600]' : 'text-neutral-400'}`} />
                    <div>
                      <p className={`text-xs font-bold ${isFeatured ? 'text-[#ff4600]' : 'text-neutral-800'}`}>
                        Feature this product
                      </p>
                      <p className="text-[11px] text-neutral-500">Show in featured collections.</p>
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                    isFeatured ? 'bg-[#ff4600] text-white' : 'bg-neutral-100 text-neutral-400'
                  }`}
                >
                  {isFeatured ? 'YES' : 'OFF'}
                </span>
              </div>

              {/* Best Seller card */}
              <div
                role="checkbox"
                tabIndex={0}
                aria-checked={isBestSeller}
                onClick={() => {
                  setValue('isBestSeller', !isBestSeller, { shouldDirty: true, shouldValidate: true });
                }}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setValue('isBestSeller', !isBestSeller, { shouldDirty: true, shouldValidate: true });
                  }
                }}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3.5 transition-all select-none ${
                  isBestSeller
                    ? 'border-2 border-[#ff4600] bg-[#fff7f2] shadow-sm'
                    : 'border border-[#e8e6e3] bg-white hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition ${
                      isBestSeller ? 'border-[#ff4600] bg-[#ff4600] text-white shadow-sm' : 'border-neutral-300 bg-white'
                    }`}
                  >
                    {isBestSeller ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                  </span>
                  <div className="flex items-center gap-2">
                    <Flame className={`h-4 w-4 ${isBestSeller ? 'text-[#ff4600]' : 'text-neutral-400'}`} />
                    <div>
                      <p className={`text-xs font-bold ${isBestSeller ? 'text-[#ff4600]' : 'text-neutral-800'}`}>
                        Best Seller
                      </p>
                      <p className="text-[11px] text-neutral-500">Display Best Seller badge on product.</p>
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                    isBestSeller ? 'bg-[#ff4600] text-white' : 'bg-neutral-100 text-neutral-400'
                  }`}
                >
                  {isBestSeller ? 'YES' : 'OFF'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {organizationSlot}
    </div>
  );
}
