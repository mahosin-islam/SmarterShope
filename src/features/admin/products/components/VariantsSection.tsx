'use client';

import React, { useCallback, useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { AlertCircle, Layers, Plus, Trash2, X } from 'lucide-react';
import type { AddProductFormValues, ProductVariantFormValue } from '../schema';
import { buildVariantSku, uniqueList } from '../utils/product';
import { Badge, Field, SectionCard, Toggle, inputClassName } from './ui';

interface OptionTagInputProps {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
}

function OptionTagInput({ label, values, onChange, placeholder }: OptionTagInputProps) {
  const [query, setQuery] = useState('');

  const addValues = () => {
    const additions = query
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    if (additions.length === 0) return;
    onChange(uniqueList([...values, ...additions]));
    setQuery('');
  };

  return (
    <div>
      <p className="block text-xs font-semibold text-neutral-700">{label}</p>
      <div className="mt-1.5 flex gap-2">
        <input
          type="text"
          value={query}
          maxLength={40}
          placeholder={placeholder}
          onChange={(event) => {
            const value = event.target.value;
            if (value.includes(',')) {
              const parts = value.split(',').map((part) => part.trim()).filter(Boolean);
              if (parts.length > 0) {
                onChange(uniqueList([...values, ...parts]));
                setQuery('');
                return;
              }
            }
            setQuery(value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault();
              addValues();
            }
          }}
          className={inputClassName}
        />
        <button
          type="button"
          onClick={addValues}
          disabled={!query.trim()}
          className="inline-flex flex-shrink-0 items-center gap-1 rounded-lg border border-[#e8e6e3] bg-white px-3 text-xs font-semibold text-neutral-600 transition hover:border-[#ff4600]/40 hover:text-[#ff4600] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {values.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span
              key={value}
              className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 py-1 pl-2.5 pr-1.5 text-[11px] font-medium text-neutral-700"
            >
              {value}
              <button
                type="button"
                aria-label={`Remove ${value}`}
                onClick={() => onChange(values.filter((item) => item !== value))}
                className="rounded-full p-0.5 text-neutral-400 transition hover:bg-neutral-200 hover:text-neutral-700"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function toNullableNumber(value: unknown): number | undefined {
  if (value === '' || value === null || value === undefined) return undefined;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;

  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function VariantsSection() {
  const {
    control,
    register,
    watch,
    getValues,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext<AddProductFormValues>();
  const { fields, replace, append, remove } = useFieldArray({ control, name: 'variants' });

  const hasVariants = watch('hasVariants');
  const variants = watch('variants') ?? [];
  const [colors, setColors] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);

  const generateVariantsFor = useCallback(
    (currentColors: string[], currentSizes: string[]) => {
      if (currentColors.length === 0 && currentSizes.length === 0) {
        return;
      }

      const combinations: Array<Record<string, string>> = [];
      const cleanColors = uniqueList(currentColors.map((c) => c.trim()).filter(Boolean));
      const cleanSizes = uniqueList(currentSizes.map((s) => s.trim()).filter(Boolean));

      if (cleanColors.length > 0 && cleanSizes.length > 0) {
        for (const color of cleanColors) {
          for (const size of cleanSizes) {
            combinations.push({ color, size });
          }
        }
      } else if (cleanColors.length > 0) {
        for (const color of cleanColors) combinations.push({ color });
      } else {
        for (const size of cleanSizes) combinations.push({ size });
      }

      const existing = getValues('variants') ?? [];
      const existingMap = new Map<string, ProductVariantFormValue>();
      existing.forEach((v) => {
        const key = Object.entries(v.attributes)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, val]) => `${k}:${val.toLowerCase()}`)
          .join('|');
        if (key) existingMap.set(key, v);
      });

      const baseSku = (getValues('sku') ?? 'PRD').trim() || 'PRD';
      const basePrice = Number(getValues('basePrice')) || 0;
      const usedSkus = new Set<string>();

      const rows: ProductVariantFormValue[] = combinations.map((attributes, index) => {
        const key = Object.entries(attributes)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, val]) => `${k}:${val.toLowerCase()}`)
          .join('|');

        const existingMatch = existingMap.get(key);
        if (existingMatch) {
          usedSkus.add(existingMatch.sku.toLowerCase());
          return existingMatch;
        }

        const title = Object.values(attributes).join(' / ');
        const skuCandidate = buildVariantSku(baseSku, attributes, index);
        let uniqueSku = skuCandidate;
        let suffix = 2;
        while (usedSkus.has(uniqueSku.toLowerCase())) {
          uniqueSku = `${skuCandidate.slice(0, 92)}-${suffix}`;
          suffix += 1;
        }
        usedSkus.add(uniqueSku.toLowerCase());

        return {
          title,
          sku: uniqueSku,
          barcode: '',
          price: basePrice,
          comparePrice: undefined,
          costPrice: undefined,
          stock: 0,
          lowStockThreshold: 5,
          attributes,
          isActive: true,
        };
      });

      replace(rows);
      clearErrors('variants');
    },
    [clearErrors, getValues, replace],
  );

  const addManualVariant = () => {
    const baseSku = (getValues('sku') ?? 'PRD').trim() || 'PRD';
    const basePrice = Number(getValues('basePrice')) || 0;
    const count = variants.length + 1;
    const title = `Variant ${count}`;
    const sku = `${baseSku}-VAR-${count}-${Date.now().toString().slice(-4)}`;

    append({
      title,
      sku,
      barcode: '',
      price: basePrice,
      comparePrice: undefined,
      costPrice: undefined,
      stock: 0,
      lowStockThreshold: 5,
      attributes: { option: title },
      isActive: true,
    });
    clearErrors('variants');
  };

  if (!hasVariants) {
    return null;
  }

  return (
    <SectionCard
      title="Product Variants"
      description="Set stock and price for each color & size variant."
      icon={Layers}
      badge={<Badge tone="primary">{variants.length} variants</Badge>}
    >
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <OptionTagInput
            label="Colors"
            values={colors}
            onChange={(newColors) => {
              setColors(newColors);
              generateVariantsFor(newColors, sizes);
            }}
            placeholder="e.g. Red, Blue, Black (press Enter)"
          />
          <OptionTagInput
            label="Sizes"
            values={sizes}
            onChange={(newSizes) => {
              setSizes(newSizes);
              generateVariantsFor(colors, newSizes);
            }}
            placeholder="e.g. M, L, XL, 2XL (press Enter)"
          />
        </div>

        {/* Prominent error display if variants are empty */}
        {errors.variants && typeof errors.variants.message === 'string' && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700" role="alert">
            <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-500" />
            <p className="font-semibold">{errors.variants.message}</p>
          </div>
        )}

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={addManualVariant}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8e6e3] bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Single Variant
          </button>

          {variants.length > 0 && (
            <button
              type="button"
              onClick={() => replace([])}
              className="text-xs font-medium text-neutral-400 hover:text-red-600"
            >
              Clear All Variants
            </button>
          )}
        </div>

        {variants.length > 0 && (
          <div className="grid gap-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Active Variant List ({variants.length})
            </p>

            {fields.map((field, index) => {
              const variant = variants[index];
              if (!variant) return null;
              const fieldId = `variant-${field.id}`;
              const variantErrors = errors.variants?.[index];

              return (
                <div
                  key={field.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8e6e3] bg-[#faf9f6] p-3.5 transition hover:border-neutral-300"
                >
                  {/* Hidden SKU and ID to never bother the user */}
                  <input type="hidden" {...register(`variants.${index}.id`)} />
                  <input type="hidden" {...register(`variants.${index}.sku`)} />

                  {/* Left: Variant Name */}
                  <div className="flex min-w-[140px] flex-1 items-center gap-2">
                    <Field label="Variant Name" htmlFor={`${fieldId}-title`} error={variantErrors?.title?.message}>
                      <input
                        id={`${fieldId}-title`}
                        type="text"
                        maxLength={120}
                        placeholder="e.g. Red / XL"
                        className={`${inputClassName} py-1.5 text-xs font-bold text-neutral-800`}
                        {...register(`variants.${index}.title`)}
                      />
                    </Field>
                  </div>

                  {/* Middle: Price */}
                  <div className="w-28">
                    <Field label="Price (৳)" htmlFor={`${fieldId}-price`} error={variantErrors?.price?.message}>
                      <input
                        id={`${fieldId}-price`}
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        placeholder="0.00"
                        className={`${inputClassName} py-1.5 text-xs`}
                        {...register(`variants.${index}.price`, { setValueAs: toNullableNumber })}
                      />
                    </Field>
                  </div>

                  {/* Middle: Stock */}
                  <div className="w-28">
                    <Field label="Stock Units" htmlFor={`${fieldId}-stock`} error={variantErrors?.stock?.message}>
                      <input
                        id={`${fieldId}-stock`}
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        placeholder="0"
                        className={`${inputClassName} py-1.5 text-xs`}
                        {...register(`variants.${index}.stock`, { setValueAs: toNullableNumber })}
                      />
                    </Field>
                  </div>

                  {/* Right: Active toggle and delete */}
                  <div className="flex items-center gap-3 pt-5">
                    <Toggle
                      id={`${fieldId}-active`}
                      checked={variant.isActive}
                      onChange={(checked) =>
                        setValue(`variants.${index}.isActive`, checked, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      label=""
                    />
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove variant ${index + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
