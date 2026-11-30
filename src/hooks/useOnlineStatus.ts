'use client';

import { useEffect, useState } from 'react';
import { syncPendingBookings } from '@/lib/offline/sync';
import { getAccessToken } from '@/lib/auth/session';

export function useOnlineStatus() {
  // Assume online during SSR/first paint to avoid layout flash; corrected on mount.
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const syncQueuedBookings = () => {
      const token = getAccessToken();
      if (!token) return;

      void syncPendingBookings(token).then(() => {
        window.dispatchEvent(new Event('ghx:bookings-synced'));
      }).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Offline bookings could not be synced.';
        window.dispatchEvent(new CustomEvent('ghx:booking-sync-error', { detail: message }));
      });
    };

    setIsOnline(navigator.onLine);
    if (navigator.onLine) syncQueuedBookings();

    const handleOnline = () => {
      setIsOnline(true);
      syncQueuedBookings();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
