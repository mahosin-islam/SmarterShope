'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CategoryItem } from '@/types/store';

interface CuratedArchivesCarouselProps {
  categories: CategoryItem[];
}

export const CuratedArchivesCarousel: React.FC<CuratedArchivesCarouselProps> = ({ categories }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleScrollLeft = () => {
    scrollContainerRef.current?.scrollBy({ left: -260, behavior: 'smooth' });
  };

  const handleScrollRight = () => {
    scrollContainerRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  return (
    <div className="relative">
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
            {/* Circular / Rounded Image */}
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
  );
};
