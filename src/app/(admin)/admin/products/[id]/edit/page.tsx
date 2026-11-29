'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AddProductForm } from '@/features/admin/products/components/AddProductForm';

function EditProductContent() {
  const params = useParams();
  const id =
    typeof params?.id === 'string'
      ? params.id
      : Array.isArray(params?.id)
      ? params.id[0]
      : undefined;

  return <AddProductForm productId={id} />;
}

export default function EditProductAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#ff4600]" />
          <p className="text-xs font-semibold text-neutral-500">Loading product...</p>
        </div>
      }
    >
      <EditProductContent />
    </Suspense>
  );
}
