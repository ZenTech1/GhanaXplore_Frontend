'use client';

import { useTranslations } from 'next-intl';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const t = useTranslations('offline');

  if (isOnline) return null;

  return (
    <div
      className="animate-slide-down relative z-[60] flex w-full items-center justify-center gap-2.5 bg-ink px-4 py-2 text-center text-[13px] text-white"
      role="status"
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ocean-sky opacity-65" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-sunset-glow" />
      </span>
      {t('banner')}
    </div>
  );
}
