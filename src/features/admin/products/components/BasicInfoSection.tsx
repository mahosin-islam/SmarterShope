'use client';

import React, { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import { FileText } from 'lucide-react';
import type { AddProductFormValues } from '../schema';
import { slugify } from '../utils/product';
import { Field, SectionCard, inputClassName } from './ui';

export function BasicInfoSection() {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<AddProductFormValues>();

  const title = watch('title') ?? '';
  const slug = watch('slug') ?? '';

  // Auto-generate slug from title in the background
  useEffect(() => {
    const nextSlug = slugify(title);
    if (nextSlug && nextSlug !== slug) {
      setValue('slug', nextSlug, { shouldDirty: true, shouldValidate: true });
    }
  }, [title, slug, setValue]);

  return (
    <SectionCard
      title="General Information"
      description="The core details customers see across the catalog and product page."
      icon={FileText}
    >
      <div className="grid gap-5">
        <input type="hidden" {...register('slug')} />

        <Field
          label="Product title"
          htmlFor="title"
          required
          error={errors.title?.message}
        >
          <input
            id="title"
            type="text"
            maxLength={200}
            placeholder="e.g. Silk-blend tailored blazer"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'title-error' : undefined}
            className={inputClassName}
            {...register('title')}
          />
        </Field>

        <Field
          label="Product description"
          htmlFor="description"
          required
          error={errors.description?.message}
        >
          <textarea
            id="description"
            rows={5}
            placeholder="Write product description..."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'description-error' : undefined}
            className={`${inputClassName} py-2.5 resize-y leading-relaxed`}
            {...register('description')}
          />
        </Field>
      </div>
    </SectionCard>
  );
}
