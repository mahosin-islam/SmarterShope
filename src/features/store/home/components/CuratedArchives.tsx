import React from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import { storeService } from '@/features/store/services/store.service';
import { CuratedArchivesCarousel } from './CuratedArchivesCarousel';

export const CuratedArchivesSkeleton: React.FC = () => (
  <div className="py-8 sm:py-10 bg-white max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
    <div className="h-6 w-48 bg-neutral-200 rounded mb-2" />
    <div className="h-4 w-64 bg-neutral-100 rounded mb-6" />
    <div className="flex space-x-6 overflow-hidden">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="w-24 sm:w-28 shrink-0 flex flex-col items-center">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-neutral-200" />
          <div className="mt-2.5 h-3 w-16 bg-neutral-200 rounded" />
        </div>
      ))}
    </div>
  </div>
);

async function getCachedCategories() {
  'use cache';
  cacheLife({ stale: 300, revalidate: 30, expire: 3600 });
  cacheTag('storefront', 'categories');
  return storeService.getCategories();
}

export async function CuratedArchives() {
  const categories = await getCachedCategories();

  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <section className="py-6 sm:py-8 bg-white" aria-label="Featured Categories">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-5">
          <h2 className="font-editorial text-2xl sm:text-3xl text-neutral-900 font-semibold tracking-tight">
            Featured Categories
          </h2>
        </div>

        {/* Interactive Carousel */}
        <CuratedArchivesCarousel categories={categories} />
      </div>
    </section>
  );
}
