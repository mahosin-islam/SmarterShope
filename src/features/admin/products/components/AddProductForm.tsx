'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormProvider, useForm, useWatch, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, PackagePlus, X } from 'lucide-react';
import { addProductSchema, createEmptyProductValues, type AddProductFormValues } from '../schema';
import type { ApiFieldError, CategoryOption, StoreSettings } from '../types';
import { adminProductService, AdminProductApiError } from '../services/admin-products.service';
import { adminQueryKeys } from '@/lib/queryKeys';
import { buildCreateProductPayload } from '../utils/payload';
import { slugify } from '../utils/product';
import { useUnsavedChanges } from '../hooks/useUnsavedChanges';
import { BasicInfoSection } from './BasicInfoSection';
import { PricingInventorySection } from './PricingInventorySection';
import { VariantsSection } from './VariantsSection';
import { MediaSection } from './MediaSection';
import { OrganizationSection } from './OrganizationSection';
import { ProductSidebar } from './ProductSidebar';
import { FormFooter } from './FormFooter';
import { ProductPreview } from './ProductPreview';

interface OptionLoadState {
  categories: CategoryOption[];
  currency: string;
  currencySymbol: string;
  loading: boolean;
  error: string | null;
}

function fallbackCurrencySymbol(currency: string): string {
  try {
    return (
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
      })
        .formatToParts(0)
        .find((part) => part.type === 'currency')?.value ?? currency
    );
  } catch {
    return currency;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error';
}

export function AddProductForm({ productId }: { productId?: string } = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [uploadState, setUploadState] = useState({ active: 0, failed: 0 });
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const methods = useForm<AddProductFormValues>({
    resolver: zodResolver(addProductSchema),
    defaultValues: createEmptyProductValues(),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const {
    control,
    getValues,
    trigger,
    setError,
    setValue,
    clearErrors,
    reset,
    formState: { isDirty, isSubmitting, isValidating },
  } = methods;

  useUnsavedChanges(isDirty || uploadState.active > 0 || uploadState.failed > 0);

  // Cached product details when in edit mode
  const {
    data: editProductData,
    isPending: isEditProductPending,
    error: editProductError,
  } = useQuery({
    queryKey: adminQueryKeys.productDetail(productId ?? ''),
    queryFn: () => adminProductService.getProduct(productId!),
    enabled: Boolean(productId),
  });

  const productLoading = Boolean(productId) && isEditProductPending;

  useEffect(() => {
    if (!editProductData) return;
    const p = editProductData;
    reset({
      title: p.title || '',
      slug: p.slug || '',
      sku: p.sku || '',
      barcode: p.barcode || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      categoryId: p.categoryId || p.category?.id || '',
      basePrice: Number(p.basePrice) || 0,
      comparePrice: p.comparePrice ? Number(p.comparePrice) : undefined,
      costPrice: p.costPrice ? Number(p.costPrice) : undefined,
      stock: p.stock || 0,
      lowStockThreshold: p.lowStockThreshold || 5,
      hasVariants: p.hasVariants || (Array.isArray(p.variants) && p.variants.length > 0) || false,
      isFeatured: p.isFeatured || false,
      isBestSeller: p.isBestSeller || false,
      isActive: p.isActive ?? true,
      images: (p.images || []).map((img: { url: string; altText?: string; isThumbnail?: boolean }) => ({
        url: img.url,
        altText: img.altText || '',
        isThumbnail: img.isThumbnail || false,
      })),
      variants: (p.variants || []).map((v: {
        id?: string;
        title?: string;
        sku?: string;
        barcode?: string;
        price?: number;
        comparePrice?: number;
        costPrice?: number;
        stock?: number;
        lowStockThreshold?: number;
        attributes?: Record<string, string>;
        isActive?: boolean;
      }) => ({
        id: v.id,
        title: v.title || '',
        sku: v.sku || '',
        barcode: v.barcode || '',
        price: Number(v.price) || 0,
        comparePrice: v.comparePrice ? Number(v.comparePrice) : undefined,
        costPrice: v.costPrice ? Number(v.costPrice) : undefined,
        stock: v.stock || 0,
        lowStockThreshold: v.lowStockThreshold || 5,
        attributes: v.attributes || {},
        isActive: v.isActive ?? true,
      })),
      seo: {
        title: p.metadata?.seo?.title || '',
        description: p.metadata?.seo?.description || '',
        keywords: Array.isArray(p.metadata?.seo?.keywords)
          ? p.metadata.seo.keywords.join(', ')
          : '',
        canonicalUrl: p.metadata?.seo?.canonicalUrl || '',
      },
    });
  }, [editProductData, reset]);

  const activeToast =
    toast ??
    (editProductError
      ? { type: 'error' as const, message: 'Failed to load product details for editing.' }
      : null);

  // Cached form options (categories & currency settings)
  const {
    data: optionsData,
    isPending: isOptionsPending,
    refetch: refetchOptions,
  } = useQuery({
    queryKey: adminQueryKeys.productFormOptions(),
    queryFn: async () => {
      const [categoriesResult, settingsResult] = await Promise.allSettled([
        adminProductService.listCategories(),
        adminProductService.getPublicSettings(),
      ]);

      const settings: StoreSettings =
        settingsResult.status === 'fulfilled' ? settingsResult.value : {};
      const currency =
        typeof settings['store.currency'] === 'string' && settings['store.currency'].trim()
          ? settings['store.currency'].trim()
          : 'BDT';
      const currencySymbol =
        typeof settings['store.currency_symbol'] === 'string' && settings['store.currency_symbol'].trim()
          ? settings['store.currency_symbol'].trim()
          : fallbackCurrencySymbol(currency);

      const failures: string[] = [];
      if (categoriesResult.status === 'rejected') {
        failures.push(`categories: ${errorMessage(categoriesResult.reason)}`);
      }

      return {
        categories: categoriesResult.status === 'fulfilled' ? categoriesResult.value : ([] as CategoryOption[]),
        currency,
        currencySymbol,
        error: failures.length > 0 ? `Could not load ${failures.join('; ')}.` : null,
      };
    },
  });

  const options: OptionLoadState = {
    categories: optionsData?.categories ?? [],
    currency: optionsData?.currency ?? 'BDT',
    currencySymbol: optionsData?.currencySymbol ?? '৳',
    loading: isOptionsPending,
    error: optionsData?.error ?? null,
  };

  const refreshOptions = useCallback(() => {
    void refetchOptions();
  }, [refetchOptions]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const scrollToError = useCallback(() => {
    window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, []);

  const onInvalid = useCallback(() => {
    const fieldErrors = methods.formState.errors;
    const errorDetails: string[] = [];

    if (fieldErrors.title?.message) errorDetails.push(String(fieldErrors.title.message));
    if (fieldErrors.categoryId?.message) errorDetails.push(String(fieldErrors.categoryId.message));
    if (fieldErrors.basePrice?.message) errorDetails.push(String(fieldErrors.basePrice.message));
    if (fieldErrors.sku?.message) errorDetails.push(String(fieldErrors.sku.message));
    if (fieldErrors.description?.message) errorDetails.push(String(fieldErrors.description.message));
    if (fieldErrors.variants?.message) errorDetails.push(String(fieldErrors.variants.message));

    const message =
      errorDetails.length > 0
        ? `Please fix: ${errorDetails.join(' • ')}`
        : 'Please fix the highlighted fields before saving.';

    setToast({ type: 'error', message });
    scrollToError();
  }, [methods.formState.errors, scrollToError]);

  const applyServerErrors = useCallback(
    (details: ApiFieldError[]) => {
      for (const detail of details) {
        setError(detail.field as Path<AddProductFormValues>, {
          type: 'server',
          message: detail.message,
        });
      }
      scrollToError();
    },
    [scrollToError, setError],
  );

  const submitProduct = useCallback(
    async (values: AddProductFormValues, isActive: boolean) => {
      if (uploadState.active > 0) {
        setToast({ type: 'error', message: 'Wait for all images to finish uploading before saving.' });
        return;
      }

      if (uploadState.failed > 0) {
        setToast({ type: 'error', message: 'Fix or remove failed image uploads before saving.' });
        return;
      }

      setToast(null);
      clearErrors();
      setValue('isActive', isActive, { shouldDirty: false });
      const payload = buildCreateProductPayload(values, isActive);

      try {
        let resultProduct;
        if (productId) {
          resultProduct = await adminProductService.updateProduct(productId, payload);
        } else {
          resultProduct = await adminProductService.createProduct(payload);
        }
        void queryClient.invalidateQueries({ queryKey: adminQueryKeys.products() });
        void queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard() });
        void queryClient.invalidateQueries({ queryKey: adminQueryKeys.inventory() });
        setPreviewOpen(false);
        setToast({
          type: 'success',
          message: `Product "${resultProduct.title}" ${
            productId ? 'updated' : 'created'
          } successfully as ${resultProduct.isActive ? 'published' : 'draft'}. Redirecting to products...`,
        });
        if (!productId) {
          reset(createEmptyProductValues());
        }
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(() => router.push('/admin/products'), 1400);
      } catch (error) {
        if (error instanceof AdminProductApiError) {
          if (error.details.length > 0) {
            applyServerErrors(error.details);
          }

          const message = error.message.toLowerCase();
          if (message.includes('slug')) {
            setError('slug', { type: 'server', message: error.message });
          }
          if (message.includes('sku')) {
            const skuMatch = error.message.match(/:\s*([A-Za-z0-9_-]+)/);
            const variants = values.variants;
            const variantIndex = skuMatch
              ? variants.findIndex((variant) => variant.sku === skuMatch[1])
              : -1;

            if (variantIndex >= 0) {
              setError(`variants.${variantIndex}.sku` as Path<AddProductFormValues>, {
                type: 'server',
                message: error.message,
              });
            } else {
              setError('sku', { type: 'server', message: error.message });
            }
          }
          if (message.includes('category')) {
            setError('categoryId', { type: 'server', message: error.message });
          }

          setToast({ type: 'error', message: error.message });
          scrollToError();
          return;
        }

        setToast({
          type: 'error',
          message: error instanceof Error ? error.message : 'Failed to create product. Please try again.',
        });
      }
    },
    [
      applyServerErrors,
      clearErrors,
      productId,
      queryClient,
      reset,
      router,
      scrollToError,
      setError,
      setValue,
      uploadState.active,
      uploadState.failed,
    ],
  );

  const submitWithStatus = useCallback(
    (isActive: boolean) => {
      // Auto-populate slug if empty
      const currentTitle = getValues('title') ?? '';
      if (!getValues('slug')) {
        setValue('slug', slugify(currentTitle) || `product-${Date.now()}`, { shouldDirty: true });
      }

      // If hasVariants is false, ensure variants is empty
      if (!getValues('hasVariants')) {
        setValue('variants', [], { shouldValidate: false });
      }

      methods.handleSubmit(
        async (formData: AddProductFormValues) => {
          await submitProduct(formData, isActive);
        },
        () => {
          onInvalid();
        }
      )();
    },
    [getValues, methods, onInvalid, setValue, submitProduct],
  );

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitWithStatus(getValues('isActive'));
  };

  const formValues = useWatch({ control });
  const values = formValues as AddProductFormValues;
  const categoryName = options.categories.find((category) => category.id === values.categoryId)?.name;

  if (productLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-[#ff4600]" />
        <p className="text-xs font-semibold text-neutral-500">Loading product details...</p>
      </div>
    );
  }

  return (
    <FormProvider {...methods}>
      <form ref={formRef} onSubmit={handleFormSubmit} className="relative pb-6" noValidate>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#fff3ec] text-[#ff4600]">
                <PackagePlus className="h-4 w-4" />
              </span>
              <div>
                <h1 className="font-editorial text-2xl font-semibold text-neutral-900">
                  {productId ? 'Edit Product' : 'Add New Product'}
                </h1>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {productId
                    ? 'Update product details, pricing, variants, and stock.'
                    : 'Create a product connected to real categories and Cloudinary media.'}
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            <span>Admin</span>
            <span>•</span>
            <span>Catalog</span>
            <span>•</span>
            <span className="text-[#ff4600]">Add product</span>
          </div>
        </div>

        {activeToast && (
          <div
            className={`mb-5 flex items-start justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
              activeToast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
            role="status"
          >
            <p className="font-medium">{activeToast.message}</p>
            {toast && (
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="mt-0.5 flex-shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid gap-6">
            <BasicInfoSection />
            <PricingInventorySection currency={options.currency} currencySymbol={options.currencySymbol} />
            <VariantsSection />
            <MediaSection onUploadStateChange={setUploadState} />
          </div>

          <div className="grid gap-6">
            <ProductSidebar
              organizationSlot={
                <OrganizationSection
                  categories={options.categories}
                  loading={options.loading}
                  error={options.error}
                  onRetry={refreshOptions}
                />
              }
            />
          </div>
        </div>

        <FormFooter
          isSubmitting={isSubmitting}
          isValidating={isValidating}
          uploadingImages={uploadState.active > 0}
          onPublish={() => {
            submitWithStatus(getValues('isActive'));
          }}
          isEdit={Boolean(productId)}
        />
      </form>

      {previewOpen && (
        <ProductPreview
          onClose={() => setPreviewOpen(false)}
          values={values}
          currency={options.currency}
          categoryName={categoryName}
        />
      )}
    </FormProvider>
  );
}
