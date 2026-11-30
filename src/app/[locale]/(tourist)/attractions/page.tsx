import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { HeaderNav } from '@/components/layout/HeaderNav';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { Footer } from '@/components/layout/Footer';
import { AttractionsCatalog, AttractionsCatalogSkeleton } from '@/components/attractions/AttractionsCatalog';

export default async function AttractionsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);

  return (
    <div className="min-h-screen bg-background font-body text-on-surface">
      <HeaderNav />

      <main>
        {/* useSearchParams (?q= from the header search) needs a Suspense boundary */}
        <Suspense fallback={<AttractionsCatalogSkeleton />}>
          <AttractionsCatalog />
        </Suspense>
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
