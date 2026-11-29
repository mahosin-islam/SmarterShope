import React, { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AnnouncementBar } from '@/components/shared/AnnouncementBar';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';
import { MobileBottomNav } from '@/components/shared/MobileBottomNav';
import { storeService } from '@/features/store/services/store.service';
import { ProductDetailInteractive } from '@/features/store/products/components/ProductDetailInteractive';
import { ProductCard } from '@/features/store/products/components/ProductCard';
import { ProductReviewsSection } from '@/features/store/reviews/components/ProductReviewsSection';
import { ArrowLeft } from 'lucide-react';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

function ProductDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-8">
      <div className="h-4 w-48 bg-neutral-200 rounded" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-7 aspect-[4/5] bg-neutral-100 rounded-2xl" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-4 w-32 bg-neutral-200 rounded" />
          <div className="h-8 w-3/4 bg-neutral-200 rounded" />
          <div className="h-6 w-24 bg-neutral-200 rounded" />
          <div className="h-20 bg-neutral-100 rounded" />
          <div className="h-12 bg-neutral-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetailContent({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await storeService.getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await storeService.getFeaturedProducts();

  return (
    <>
      {/* Navigation Breadcrumb */}
      <div className="flex items-center space-x-2 text-xs uppercase tracking-wider text-neutral-400 mb-6">
        <Link href="/products" className="inline-flex items-center space-x-1 hover:text-neutral-900 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to catalog</span>
        </Link>
        <span>/</span>
        {product.category && (
          <>
            <Link href={`/products?category=${product.category.slug}`} className="hover:text-neutral-900 transition-colors">
              {product.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-neutral-800 font-semibold truncate max-w-xs">{product.title}</span>
      </div>

      {/* Interactive Product Details (Gallery + Actions) */}
      <ProductDetailInteractive product={product} />

      {/* Detailed Description */}
      <section className="mt-16 pt-12 border-t border-[#e8e6e3]">
        <div className="max-w-4xl">
          <h2 className="font-editorial text-2xl font-bold text-neutral-900 mb-4">
            Craftsmanship &amp; Provenance
          </h2>
          <div className="text-sm text-neutral-600 leading-relaxed font-light whitespace-pre-line">
            {product.description ||
              'Every stitch in this garment represents the intersection of generational textile mastery and modern contemporary aesthetics. Formulated for longevity, tactile comfort, and subtle authority.'}
          </div>
        </div>
      </section>

      {/* Customer Reviews & Feedback Section */}
      <ProductReviewsSection
        productSlug={product.slug}
        productId={product.id}
        productTitle={product.title}
      />

      {/* Curated Recommendations / Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#e8e6e3]">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-[10px] font-bold tracking-widest uppercase text-[#ff4600] block mb-1">
                COMPLEMENTARY PIECES
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-neutral-900">
                You May Also Admire
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-bold text-[#ff4600] hover:text-[#e03e00] tracking-wider uppercase"
            >
              View Full Collection &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {relatedProducts.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <AnnouncementBar />
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <Suspense fallback={<ProductDetailSkeleton />}>
          <ProductDetailContent params={params} />
        </Suspense>
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
