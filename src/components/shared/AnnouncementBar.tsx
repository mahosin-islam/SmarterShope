'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Megaphone,
  Truck,
  Tag,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react';

interface AnnouncementItem {
  id: string;
  icon: React.ReactNode;
  message: string;
  link?: string;
  linkText?: string;
}

export const AnnouncementBar: React.FC = () => {
  // Dynamic store settings
  const [storeSettings, setStoreSettings] = useState<{
    currencySymbol: string;
    freeShippingThreshold: number;
  }>({
    currencySymbol: '৳',
    freeShippingThreshold: 1500,
  });

  // Fetch public settings for dynamic rates
  useEffect(() => {
    async function loadPublicSettings() {
      try {
        const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
        const res = await fetch(`${API_URL}/settings/public`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          const data = json.data || {};
          setStoreSettings({
            currencySymbol: String(data['store.currency_symbol'] || '৳'),
            freeShippingThreshold: Number(data['shipping.free_threshold'] || 1500),
          });
        }
      } catch {
        // Fallback gracefully
      }
    }
    loadPublicSettings();
  }, []);

  // Dynamic Product & Store related ticker announcements
  const announcements: AnnouncementItem[] = useMemo(
    () => [
      {
        id: 'shipping',
        icon: <Truck className="w-3.5 h-3.5 shrink-0 text-amber-200" />,
        message: `Complimentary Express Shipping on all orders over ${storeSettings.currencySymbol}${storeSettings.freeShippingThreshold.toLocaleString()}`,
        link: '/products',
        linkText: 'Shop All',
      },
      {
        id: 'coupon',
        icon: <Tag className="w-3.5 h-3.5 shrink-0 text-yellow-300" />,
        message: 'Special Atelier Offer: Use Coupon Code VIP5060 for 10% instant discount at checkout',
        link: '/products',
        linkText: 'Claim Deal',
      },
      {
        id: 'new-arrivals',
        icon: <Sparkles className="w-3.5 h-3.5 shrink-0 text-white" />,
        message: 'New Season Drop: Premium handcrafted footwear & bespoke tailored trousers now live',
        link: '/products?category=footwear',
        linkText: 'Explore',
      },
      {
        id: 'guarantee',
        icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-200" />,
        message: '100% Genuine Atelier Craftsmanship • 7-Day Hassle-Free Exchange & Return Guarantee',
        link: '/about',
        linkText: 'Our Promise',
      },
      {
        id: 'dispatch',
        icon: <Zap className="w-3.5 h-3.5 shrink-0 text-amber-300" />,
        message: 'Rapid Courier Dispatch: Orders dispatched within 24 hours with live SMS & parcel tracking',
        link: '/products',
        linkText: 'Order Now',
      },
    ],
    [storeSettings]
  );

  return (
    <aside
      aria-label="Store News Ticker"
      className="bg-[#ff4600] text-white text-[11px] sm:text-xs font-semibold tracking-wider uppercase h-8 sm:h-8.5 relative z-50 overflow-hidden select-none border-b border-[#e03e00]"
    >
      <div className="w-full h-full flex items-center">
        {/* Left Pinned Badge matching Reference (যেমন মেডিকেল বা নিউজ সাইটের নোটিশ ব্যাজ) */}
        <div className="shrink-0 z-20 h-full flex items-center px-3 sm:px-4 bg-[#e03e00] text-white shadow-md border-r border-white/10">
          <span className="inline-flex items-center gap-1.5 font-bold text-[10px] sm:text-[11px] tracking-widest uppercase">
            <Megaphone className="w-3.5 h-3.5 animate-pulse text-amber-200" />
            <span>Notice</span>
          </span>
          <span className="text-white/60 ml-2 font-bold">•</span>
        </div>

        {/* Continuous Smooth Scrolling Marquee Track (Right-to-Left Infinite Scroll) */}
        <div className="flex-1 min-w-0 overflow-hidden relative h-full flex items-center">
          {/* Subtle Left Fade Gradient */}
          <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-[#ff4600] to-transparent z-10 pointer-events-none" />

          {/* Scrolling Content - Duplicated for seamless infinite loop */}
          <div className="animate-ticker-marquee flex items-center">
            {/* First Set */}
            {announcements.map((item, idx) => (
              <div key={`ann-1-${idx}`} className="inline-flex items-center shrink-0 px-4 sm:px-6">
                <span className="mr-1.5">{item.icon}</span>
                <span className="text-white/95 text-[11px] sm:text-xs whitespace-nowrap">
                  {item.message}
                </span>
                {item.link && (
                  <Link
                    href={item.link}
                    className="ml-2 font-bold underline underline-offset-2 hover:text-amber-200 transition-colors shrink-0"
                  >
                    {item.linkText} &rarr;
                  </Link>
                )}
                <span className="text-white/40 ml-6 sm:ml-8 font-bold">•</span>
              </div>
            ))}

            {/* Second Set (Seamless Loop Duplicate) */}
            {announcements.map((item, idx) => (
              <div key={`ann-2-${idx}`} className="inline-flex items-center shrink-0 px-4 sm:px-6">
                <span className="mr-1.5">{item.icon}</span>
                <span className="text-white/95 text-[11px] sm:text-xs whitespace-nowrap">
                  {item.message}
                </span>
                {item.link && (
                  <Link
                    href={item.link}
                    className="ml-2 font-bold underline underline-offset-2 hover:text-amber-200 transition-colors shrink-0"
                  >
                    {item.linkText} &rarr;
                  </Link>
                )}
                <span className="text-white/40 ml-6 sm:ml-8 font-bold">•</span>
              </div>
            ))}
          </div>

          {/* Subtle Right Fade Gradient */}
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#ff4600] to-transparent z-10 pointer-events-none" />
        </div>
      </div>
    </aside>
  );
};
