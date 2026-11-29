'use client';

import React from 'react';
import { Loader2, Save } from 'lucide-react';

interface FormFooterProps {
  isSubmitting: boolean;
  isValidating: boolean;
  uploadingImages: boolean;
  onPublish: () => void;
  isEdit?: boolean;
}

export function FormFooter({
  isSubmitting,
  isValidating,
  uploadingImages,
  onPublish,
  isEdit = false,
}: FormFooterProps) {
  const busy = isSubmitting || isValidating || uploadingImages;

  return (
    <div className="sticky bottom-0 z-20 -mx-6 mt-8 border-t border-[#e8e6e3] bg-white/95 px-6 py-4 shadow-[0_-10px_40px_rgba(18,18,18,0.03)] backdrop-blur md:-mx-8 md:px-8">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onPublish}
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#ff4600] px-8 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#e03e00] focus:outline-none focus:ring-2 focus:ring-[#ff4600]/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{busy ? 'Saving product...' : isEdit ? 'Update Product' : 'Publish Product'}</span>
        </button>
      </div>
    </div>
  );
}
