'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ProductCard } from '@/features/store/products/components/ProductCard';
import { storeService } from '@/features/store/services/store.service';
import type { StoreProduct } from '@/types/store';

export const ForYouProductsSkeleton: React.FC = () => (
  <div className="py-6 sm:py-8 bg-white max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
    <div className="h-7 w-32 bg-neutral-200 rounded mb-6" />
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="aspect-square bg-neutral-100 rounded-2xl" />
      ))}
    </div>
  </div>
);

export const ForYouProducts: React.FC = () => {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadForYou() {
      try {
        setLoading(true);
        // Fetch new arrivals or latest active products
        const arrivals = await storeService.getNewArrivals();
        if (arrivals && arrivals.length > 0) {
          setProducts(arrivals.slice(0, 8));
        } else {
          const res = await storeService.getProducts({ limit: 8 });
          setProducts(res.products || []);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    loadForYou();
  }, []);

  if (loading) {
    return <ForYouProductsSkeleton />;
  }

  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section className="py-6 sm:py-8 bg-white" aria-label="Recommended For You">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header (Clean heading + View All Products without numbers) */}
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          <h2 className="font-editorial text-2xl sm:text-3xl text-neutral-900 font-semibold tracking-tight">
            For You
          </h2>

          <Link
            href="/products"
            className="text-xs font-bold text-[#ff4600] hover:text-[#e03e00] tracking-wider uppercase transition-colors"
          >
            View All Products &rarr;
          </Link>
        </div>

        {/* 4-Column Grid on Desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};
