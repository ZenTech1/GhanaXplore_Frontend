import { setRequestLocale } from 'next-intl/server';
import { HeaderNav } from '@/components/layout/HeaderNav';
import { Footer } from '@/components/layout/Footer';
import { AttractionDetail } from '@/components/attractions/AttractionDetail';

// MobileBottomNav is intentionally not rendered here: on small screens the
// detail page uses its own fixed booking bar in that slot.
export default async function AttractionDetailPage({
  params,
}: {
  params: { id: string; locale: string };
}) {
  setRequestLocale(params.locale);

  return (
    <div className="min-h-screen bg-background font-body text-on-surface">
      {/* `md:contents` (not md:block) so the header stays sticky against the page, not a wrapper */}
      <div className="hidden md:contents">
        <HeaderNav />
      </div>

      <main>
        <AttractionDetail id={params.id} />
      </main>

      <div className="hidden md:block">
        <Footer />
      </div>

      {/* Clearance for the fixed booking bar shown below lg */}
      <div aria-hidden="true" className="h-28 lg:hidden" />
    </div>
  );
}
