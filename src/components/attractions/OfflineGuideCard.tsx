'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getOfflineBundle, saveOfflineBundle } from '@/lib/offline/db';
import type { OfflineBundle } from '@/types';

export type OfflineStatus = 'idle' | 'downloading' | 'done' | 'error';

interface OfflineMeta {
  id: string;
  description: string;
  foodGuide: string;
  languageTips: string;
  images: string[];
  sizeMB: number;
}

const DURATION_MS = 1500;

/**
 * Drives the "download offline guide" flow: an eased progress counter for
 * feedback, while the bundle is written to IndexedDB in the background.
 * If a bundle already exists for this attraction, it starts in `done`.
 */
export function useOfflineDownload(meta: OfflineMeta) {
  const [status, setStatus] = useState<OfflineStatus>('idle');
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | null>(null);
  const metaRef = useRef(meta);
  metaRef.current = meta;

  useEffect(() => {
    let cancelled = false;
    setStatus('idle');
    setProgress(0);
    getOfflineBundle(meta.id)
      .then((bundle) => {
        if (!cancelled && bundle) {
          setStatus('done');
          setProgress(100);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [meta.id]);

  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
    },
    [],
  );

  const start = useCallback(() => {
    if (status === 'downloading' || status === 'done') return;
    const m = metaRef.current;
    setStatus('downloading');
    setProgress(0);

    const bundle: OfflineBundle = {
      bundleId: `${m.id}-v1`,
      attractionId: m.id,
      contentJSON: {
        description: m.description,
        foodGuide: m.foodGuide,
        languageTips: m.languageTips,
        gps: { lat: 0, lng: 0 }, // populate once the attraction API exposes coordinates
      },
      compressedImagesURL: m.images,
      bundleSizeKB: Math.round(m.sizeMB * 1024),
      lastUpdated: new Date().toISOString(),
      version: 1,
    };
    const saved = saveOfflineBundle(bundle)
      .then(() => true)
      .catch(() => false);

    const startedAt = performance.now();
    timer.current = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - startedAt) / DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t >= 1) {
        if (timer.current) window.clearInterval(timer.current);
        timer.current = null;
        saved.then((ok) => setStatus(ok ? 'done' : 'error'));
      }
    }, 50);
  }, [status]);

  return { status, progress, start };
}

export function OfflineGuideCard({
  status,
  progress,
  onDownload,
  sizeMB,
  lowSignal,
  className = '',
}: {
  status: OfflineStatus;
  progress: number;
  onDownload: () => void;
  sizeMB: number;
  lowSignal?: boolean;
  className?: string;
}) {
  const downloaded = (sizeMB * progress) / 100;

  return (
    <div className={`rounded-2xl border border-ocean/25 bg-ocean-tint/35 p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-500 ${
            status === 'done' ? 'bg-primary text-white' : 'bg-ocean text-white'
          }`}
        >
          {status === 'done' ? (
            <span key="done" className="material-symbols-outlined animate-scale-in text-[22px]">
              offline_pin
            </span>
          ) : status === 'downloading' ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
          ) : (
            <span className="material-symbols-outlined text-[22px]">download_for_offline</span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-ink">
            {status === 'done' ? 'Offline guide saved' : 'Offline guide'}
          </p>
          <p className="mt-0.5 text-[13px] leading-snug text-on-surface-variant" aria-live="polite">
            {status === 'done'
              ? 'Maps, tips and audio notes now work without signal.'
              : status === 'downloading'
                ? `Saving to this device… ${downloaded.toFixed(1)} of ${sizeMB} MB`
                : status === 'error'
                  ? 'Couldn’t save to this device. Check storage and try again.'
                  : lowSignal
                    ? 'Signal drops out on site — save maps and audio notes before you leave.'
                    : 'Maps, tips and audio notes for no-signal stretches.'}
          </p>
        </div>
      </div>

      <div
        className={`mt-3 h-1.5 overflow-hidden rounded-full bg-ocean/15 transition-opacity duration-500 ${
          status === 'idle' || status === 'error' ? 'opacity-0' : 'opacity-100'
        }`}
        role="progressbar"
        aria-label="Offline guide download"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-200 ease-out ${
            status === 'done' ? 'bg-primary' : 'bg-ocean-bright'
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <button
        type="button"
        onClick={onDownload}
        disabled={status === 'downloading' || status === 'done'}
        className={`press mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-medium transition-colors duration-300 ${
          status === 'done'
            ? 'cursor-default bg-primary/12 text-primary'
            : status === 'downloading'
              ? 'cursor-wait bg-surface-container text-on-surface-variant'
              : 'border border-ocean/30 bg-surface-container-lowest text-ocean hover:border-ocean hover:bg-ocean hover:text-white'
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">
          {status === 'done' ? 'check' : status === 'error' ? 'refresh' : 'download'}
        </span>
        {status === 'done'
          ? 'Ready offline'
          : status === 'downloading'
            ? `Downloading ${progress}%`
            : status === 'error'
              ? 'Try again'
              : `Download (${sizeMB} MB)`}
      </button>
    </div>
  );
}
