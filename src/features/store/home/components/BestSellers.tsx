'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ProductCard } from '@/features/store/products/components/ProductCard';
import { storeService } from '@/features/store/services/store.service';
import type { StoreProduct } from '@/types/store';

export const BestSellersSkeleton: React.FC = () => (
  <div className="py-6 sm:py-8 bg-white max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
    <div className="h-7 w-40 bg-neutral-200 rounded mb-6" />
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="aspect-square bg-neutral-100 rounded-2xl" />
      ))}
    </div>
  </div>
);

export const BestSellers: React.FC = () => {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBestSellers() {
      try {
        setLoading(true);
        // Fetch featured or latest active products
        const featured = await storeService.getFeaturedProducts();
        if (featured && featured.length > 0) {
          setProducts(featured.slice(0, 6));
        } else {
          const res = await storeService.getProducts({ limit: 6 });
          setProducts(res.products || []);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    loadBestSellers();
  }, []);

  if (loading) {
    return <BestSellersSkeleton />;
  }

  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section className="py-6 sm:py-8 bg-white" aria-label="Best Sellers">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header (Simple heading + Clean View All without product count) */}
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          <h2 className="font-editorial text-2xl sm:text-3xl text-neutral-900 font-semibold tracking-tight">
            Best Sellers
          </h2>

          <Link
            href="/products"
            className="text-xs font-bold text-[#ff4600] hover:text-[#e03e00] tracking-wider uppercase transition-colors"
          >
            View All Products &rarr;
          </Link>
        </div>

        {/* 3-Column Grid on Desktop (to display prominently) */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};
