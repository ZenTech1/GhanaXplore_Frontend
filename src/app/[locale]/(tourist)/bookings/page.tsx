// Tourist bookings are loaded from the API; locally queued offline bookings
// remain available from IndexedDB and sync when the device reconnects.
import { setRequestLocale } from 'next-intl/server';
import { HeaderNav } from '@/components/layout/HeaderNav';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { Footer } from '@/components/layout/Footer';
import { MyBookings } from '@/components/bookings/MyBookings';

export default function BookingsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);

  return (
    <div className="bg-background text-on-surface font-body min-h-screen">
      <HeaderNav />

      <main>
        <MyBookings />
      </main>

      <Footer />

      <MobileBottomNav />
    </div>
  );
}
