import { bookingsApi } from '@/lib/api/bookings';
import {
  getPendingBookings,
  updateQueuedBookingStatus,
  removeQueuedBooking,
  type QueuedBooking,
} from './db';

interface SyncResult {
  succeeded: string[];
  failed: string[];
}

let syncInFlight: Promise<SyncResult> | null = null;

// Call this from a 'online' event listener (see useOnlineStatus hook) and once
// on app load. Each queued booking is submitted individually so one failure
// (e.g. slot no longer available) doesn't block the rest of the queue.
export function syncPendingBookings(token: string): Promise<SyncResult> {
  if (!token.trim()) return Promise.reject(new Error('Sign in before syncing offline bookings.'));
  if (syncInFlight) return syncInFlight;
  syncInFlight = syncPendingBookingsForUser(token).finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}

async function syncPendingBookingsForUser(token: string): Promise<SyncResult> {
  const pending = await getPendingBookings();
  const succeeded: string[] = [];
  const failed: string[] = [];

  for (const booking of pending) {
    await updateQueuedBookingStatus(booking.localId, 'syncing');
    try {
      await submitBooking(booking, token);
      await removeQueuedBooking(booking.localId);
      succeeded.push(booking.localId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed';
      await updateQueuedBookingStatus(booking.localId, 'failed', message);
      failed.push(booking.localId);
    }
  }

  return { succeeded, failed };
}

async function submitBooking(booking: QueuedBooking, token: string) {
  if (!booking.attractionId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(booking.attractionId)) {
    throw new Error('This offline booking does not have a backend attraction ID. Recreate it while online.');
  }

  return bookingsApi.create({
    attraction_id: booking.attractionId,
    visit_date: booking.visitDate,
    party_size: booking.partySize,
  }, token);
}
