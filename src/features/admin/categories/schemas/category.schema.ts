import { z } from 'zod';

export function slugify(text: string): string {
  const ascii = text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
  return ascii || `cat-${Date.now()}`;
}

export const categoryFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Category name is required').max(100),
    slug: z.string().trim().optional(),
    description: z.string().trim().max(500).optional(),
    imageUrl: z.string().trim().url('Enter a valid image URL').optional().or(z.literal('')),
    parentId: z.string().uuid('Select a valid category').optional(),
    sortOrder: z.number().int().nonnegative(),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.imageUrl !== undefined && data.imageUrl !== '' && !data.imageUrl.startsWith('http')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['imageUrl'],
        message: 'Image URL must be a valid absolute URL',
      });
    }
  });

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export function createEmptyCategoryValues(): CategoryFormValues {
  return {
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    parentId: undefined,
    sortOrder: 0,
    isActive: true,
  };
}
