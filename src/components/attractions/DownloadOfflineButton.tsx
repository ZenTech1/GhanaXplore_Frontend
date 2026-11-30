'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { saveOfflineBundle } from '@/lib/offline/db';
import type { Attraction, OfflineBundle } from '@/types';

// FR-29: each attraction page shall be downloadable as an offline bundle.
// This builds the bundle client-side for now — once the backend exposes a
// dedicated /attractions/:id/offline-bundle endpoint (pre-compressed images,
// bundled food guide + language tips), swap the fetch below to call it
// directly instead of constructing the bundle here.
export function DownloadOfflineButton({ attraction, className = '' }: { attraction: Attraction; className?: string }) {
  const t = useTranslations('attraction');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  async function handleDownload() {
    setStatus('saving');
    try {
      const bundle: OfflineBundle = {
        bundleId: `${attraction.attractionId}-v1`,
        attractionId: attraction.attractionId,
        contentJSON: {
          description: attraction.description,
          foodGuide: '', // populate once FR-36 endpoint exists
          languageTips: '', // populate once FR-37 endpoint exists
          gps: { lat: attraction.gpsLatitude, lng: attraction.gpsLongitude },
        },
        compressedImagesURL: [], // populate from Cloudinary once image pipeline exists
        bundleSizeKB: 0,
        lastUpdated: attraction.lastUpdated,
        version: 1,
      };
      await saveOfflineBundle(bundle);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }

  const saved = status === 'saved';
  const saving = status === 'saving';

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={saving || saved}
      aria-live="polite"
      className={`press mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-medium transition-colors duration-300 ${
        saved
          ? 'cursor-default bg-primary/10 text-primary'
          : saving
            ? 'cursor-wait bg-surface-container text-on-surface-variant'
            : status === 'error'
              ? 'border border-error/40 bg-error/5 text-error hover:bg-error/10'
              : 'bg-ink text-white hover:bg-primary'
      } ${className}`}
    >
      {saving ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      ) : (
        <span key={status} className="material-symbols-outlined animate-scale-in text-[18px]">
          {saved ? 'offline_pin' : status === 'error' ? 'refresh' : 'download_for_offline'}
        </span>
      )}
      {saved ? 'Saved for offline' : saving ? 'Saving…' : status === 'error' ? 'Couldn’t save — try again' : t('downloadOffline')}
    </button>
  );
}
