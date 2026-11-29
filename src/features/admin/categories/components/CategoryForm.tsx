'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Path } from 'react-hook-form';
import { X, Loader2, FolderPlus } from 'lucide-react';
import { categoryService } from '../services/categories.service';
import type { AdminCategory } from '../types/category.types';
import type { CategoryFormValues } from '../schemas/category.schema';
import { categoryFormSchema, slugify } from '../schemas/category.schema';
import { Field, Toggle } from '@/features/admin/products/components/ui';
import { CategoryImageUploader } from './CategoryImageUploader';

interface CategoryFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  mode: 'create' | 'edit';
  categoryId?: string;
  categories: AdminCategory[];
}

export function CategoryForm({
  open,
  onClose,
  onSuccess,
  mode,
  categoryId,
}: CategoryFormProps) {
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      imageUrl: '',
      parentId: undefined,
      sortOrder: 0,
      isActive: true,
    },
  });

  const categoryName = watch('name');
  const currentSlug = watch('slug');

  // Auto-generate slug when creating a new category
  useEffect(() => {
    if (mode === 'create' && categoryName) {
      setValue('slug', slugify(categoryName), { shouldValidate: true });
    }
  }, [categoryName, mode, setValue]);

  useEffect(() => {
    if (!open || mode !== 'edit' || !categoryId) return;

    categoryService
      .getCategory(categoryId)
      .then((category) => {
        setValue('name', category.name);
        setValue('slug', category.slug);
        setValue('imageUrl', category.imageUrl ?? '');
        setValue('isActive', category.isActive);
      })
      .catch(() => {
        setServerError('Failed to load category data.');
      });
  }, [open, mode, categoryId, setValue]);

  const onSubmit = useCallback(
    async (values: CategoryFormValues) => {
      setLoading(true);
      setServerError(null);
      setSuccess(null);

      const generatedSlug = values.slug?.trim() || slugify(values.name);

      try {
        const payload = {
          name: values.name.trim(),
          slug: generatedSlug,
          imageUrl: values.imageUrl || undefined,
          sortOrder: 0,
          isActive: values.isActive ?? true,
        };

        if (mode === 'create') {
          await categoryService.createCategory(payload);
        } else if (categoryId) {
          await categoryService.updateCategory(categoryId, payload);
        }

        setSuccess(mode === 'create' ? 'Category created successfully.' : 'Category updated successfully.');
        setTimeout(() => {
          setSuccess(null);
          onClose();
          onSuccess();
        }, 800);
      } catch (error: unknown) {
        const apiError = error as {
          name?: string;
          message: string;
          details?: { field: string; message: string }[];
        };
        if (apiError.name === 'AdminCategoryApiError' && apiError.details) {
          for (const detail of apiError.details) {
            setError(detail.field as Path<CategoryFormValues>, { type: 'server', message: detail.message });
          }
          setServerError(apiError.message);
        } else {
          setServerError(
            error instanceof Error ? error.message : 'Failed to save category. Please try again.'
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [mode, categoryId, setError, onClose, onSuccess]
  );

  if (!open) return null;

  const imageUrl = watch('imageUrl');

  return (
    <section className="rounded-xl border border-[#e8e6e3] bg-white shadow-sm overflow-hidden mb-6 transition-all">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e8e6e3] bg-[#faf9f8]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#fff3ec] flex items-center justify-center text-[#ff4600] text-sm">
            <FolderPlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900 leading-tight">
              {mode === 'create' ? 'Add New Category' : 'Edit Category'}
            </h2>
            <p className="text-[11px] text-neutral-500">
              Categories help organize your store products.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-700 transition"
          aria-label="Close form"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {success && (
        <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-100 flex items-center gap-2 text-xs font-medium text-emerald-800">
          <span>✓</span>
          <p>{success}</p>
        </div>
      )}

      {/* Compact Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5" noValidate>
        {serverError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700" role="alert">
            {serverError}
          </div>
        )}

        {/* Hidden slug input */}
        <input type="hidden" {...register('slug')} />

        {/* 1. Category Name */}
        <div>
          <Field label="Category Name" htmlFor="name" required error={errors.name?.message}>
            <input
              id="name"
              {...register('name')}
              autoFocus
              placeholder="e.g. Formal Shirts, T-Shirts, Accessories..."
              disabled={loading}
              className={`w-full rounded-lg border border-[#e8e6e3] bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 transition focus:border-[#ff4600] focus:outline-none focus:ring-2 focus:ring-[#ff4600]/15 disabled:cursor-not-allowed disabled:bg-neutral-50 ${
                errors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15' : ''
              }`}
            />
          </Field>
          {currentSlug && (
            <p className="mt-1 text-[11px] text-neutral-400 font-mono">
              Store URL: <span className="text-neutral-600">/categories/{currentSlug}</span>
            </p>
          )}
        </div>

        {/* 2. Category Image Upload */}
        <div>
          <CategoryImageUploader
            currentUrl={imageUrl ?? null}
            onChange={(v) => setValue('imageUrl', v ?? '')}
          />
        </div>

        {/* 3. Active Visibility Toggle */}
        <div className="pt-2 border-t border-[#f0eee9]">
          <Toggle
            checked={watch('isActive')}
            onChange={(v) => setValue('isActive', v)}
            label="Active Category"
            description="When enabled, this category is visible in the shop navigation and filters"
            disabled={loading}
          />
        </div>

        {/* 4. Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e8e6e3]">
          <button
            type="button"
            onClick={onClose}
            disabled={loading || isSubmitting}
            className="inline-flex items-center rounded-lg border border-[#e8e6e3] bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#ff4600] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#e03e00] disabled:cursor-not-allowed disabled:opacity-60 shadow-xs"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Category</span>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
