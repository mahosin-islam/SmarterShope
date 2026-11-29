'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Check, ShoppingBag } from 'lucide-react';
import { StoreProduct } from '@/types/store';
import { useAuth } from '@/features/auth/contexts/authContext';
import { useAuthModal } from '@/features/auth/contexts/authModal.context';

interface ProductCardProps {
  product: StoreProduct;
  onAddToCart?: (product: StoreProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart }) => {
  const { user } = useAuth();
  const { openAuthModal } = useAuthModal();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);

  // Check if item is already in wishlist
  useEffect(() => {
    try {
      const raw = localStorage.getItem('modora_wishlist');
      if (raw) {
        const list: StoreProduct[] = JSON.parse(raw);
        setIsWishlisted(list.some((p) => p.id === product.id));
      }
    } catch {
      // Ignore
    }
  }, [product.id]);

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      openAuthModal('login');
      return;
    }

    try {
      const raw = localStorage.getItem('modora_wishlist');
      let list: StoreProduct[] = raw ? JSON.parse(raw) : [];

      if (isWishlisted) {
        list = list.filter((p) => p.id !== product.id);
        setIsWishlisted(false);
      } else {
        list.push(product);
        setIsWishlisted(true);
      }

      localStorage.setItem('modora_wishlist', JSON.stringify(list));
      window.dispatchEvent(new Event('wishlist_updated'));
    } catch {
      // Ignore
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      openAuthModal('login');
      return;
    }

    try {
      const existing = localStorage.getItem('modora_cart');
      const cartItems = existing ? JSON.parse(existing) : [];

      const itemIndex = cartItems.findIndex(
        (i: { productId: string; variantTitle?: string }) => i.productId === product.id
      );

      if (itemIndex > -1) {
        cartItems[itemIndex].quantity += 1;
      } else {
        cartItems.push({
          productId: product.id,
          variantTitle: 'Standard',
          title: product.title,
          price: product.basePrice,
          imageUrl: product.imageUrl,
          quantity: 1,
        });
      }

      localStorage.setItem('modora_cart', JSON.stringify(cartItems));
      window.dispatchEvent(new Event('cart_updated'));

      setAddedSuccess(true);
      setTimeout(() => setAddedSuccess(false), 2000);

      onAddToCart?.(product);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="group relative flex flex-col bg-white border border-[#e8e6e3] rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300">
      {/* Product Image Frame (Compact Square / 1:1 Aspect Ratio) */}
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-square w-full bg-neutral-50 overflow-hidden block"
      >
        <Image
          src={product.imageUrl}
          alt={product.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />

        {/* Top Left Badge */}
        {product.badge && (
          <div className="absolute top-2.5 left-2.5 z-10">
            <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md shadow-2xs bg-[#ff4600] text-white">
              {product.badge.text}
            </span>
          </div>
        )}

        {/* Top Right Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlistClick}
          className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-neutral-600 hover:text-[#ff4600] hover:bg-white shadow-xs transition-colors focus:outline-none"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            className={`w-3.5 h-3.5 transition-colors ${
              isWishlisted ? 'fill-[#ff4600] text-[#ff4600]' : 'stroke-[1.8]'
            }`}
          />
        </button>
      </Link>

      {/* Card Details (Compact, Clean & Clickable to Details Page) */}
      <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between">
        <Link href={`/products/${product.slug}`} className="block mb-2 group-hover:text-[#ff4600]">
          <h3
            className="font-semibold text-xs sm:text-sm text-neutral-900 group-hover:text-[#ff4600] transition-colors truncate"
            title={product.title}
          >
            {product.title}
          </h3>

          {/* Price */}
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xs sm:text-sm font-bold text-[#ff4600]">
              ৳{product.basePrice.toFixed(0)}
            </span>
            {product.comparePrice && (
              <span className="text-[11px] text-neutral-400 line-through">
                ৳{product.comparePrice.toFixed(0)}
              </span>
            )}
          </div>
        </Link>

        {/* Single Full-Width Action Button: ADD TO BAG (No eye icon) */}
        <button
          type="button"
          onClick={handleAddToCart}
          className={`w-full font-bold text-[10px] sm:text-xs tracking-wider uppercase py-2 px-3 rounded-xl text-center transition-all shadow-2xs flex items-center justify-center gap-1.5 ${
            addedSuccess
              ? 'bg-emerald-600 text-white'
              : 'bg-[#ff4600] hover:bg-[#e03e00] text-white'
          }`}
        >
          {addedSuccess ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>Added to Bag</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Add to Bag</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
