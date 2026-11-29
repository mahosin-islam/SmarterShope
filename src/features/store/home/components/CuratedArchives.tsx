'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { storeService } from '@/features/store/services/store.service';
import type { CategoryItem } from '@/types/store';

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

export const CuratedArchives: React.FC = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Load categories directly on mount with real-time updates
  useEffect(() => {
    async function fetchCategories() {
      try {
        setLoading(true);
        const data = await storeService.getCategories();
        setCategories(data || []);
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

  const handleScrollLeft = () => {
    scrollContainerRef.current?.scrollBy({ left: -260, behavior: 'smooth' });
  };

  const handleScrollRight = () => {
    scrollContainerRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  if (loading) {
    return <CuratedArchivesSkeleton />;
  }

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

        {/* Carousel Container with Left/Right Buttons */}
        <div className="relative group">
          {/* Left Arrow Button (Visible on desktop/larger screens) */}
          <button
            type="button"
            onClick={handleScrollLeft}
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs border border-neutral-200 text-neutral-700 hover:text-[#ff4600] hover:border-[#ff4600] shadow-md items-center justify-center transition-all focus:outline-none"
            aria-label="Scroll categories left"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Horizontal Scrolling Track of Circular Categories */}
          <div
            ref={scrollContainerRef}
            className="flex items-center space-x-6 sm:space-x-8 overflow-x-auto no-scrollbar scroll-smooth py-2 px-1"
          >
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group flex flex-col items-center shrink-0 w-24 sm:w-28 text-center transition-transform hover:-translate-y-0.5"
              >
                {/* Circular / Rounded Image ("ছোট গোলার মতো ইমেজ") */}
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-neutral-100 border-2 border-neutral-100 shadow-xs group-hover:border-[#ff4600] group-hover:shadow-md transition-all duration-300">
                  <Image
                    src={cat.imageUrl}
                    alt={cat.name}
                    fill
                    sizes="96px"
                    className="object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                </div>

                {/* Category Name Underneath */}
                <span className="mt-2.5 text-xs sm:text-sm font-semibold text-neutral-800 group-hover:text-[#ff4600] transition-colors capitalize truncate max-w-full px-1">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>

          {/* Right Arrow Button (Visible on desktop/larger screens) */}
          <button
            type="button"
            onClick={handleScrollRight}
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs border border-neutral-200 text-neutral-700 hover:text-[#ff4600] hover:border-[#ff4600] shadow-md items-center justify-center transition-all focus:outline-none"
            aria-label="Scroll categories right"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </section>
  );
};
