'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PortalShell, PageHeading } from '@/components/portal/PortalShell';
import {
  formatAge,
  initialItems,
  isClosedStatus,
  statusMeta,
  type ModerationDecision,
  type ModerationItem,
  type ModerationStatus,
} from './AdminContentModeration';
import { readModerationStatuses, saveModerationStatus } from './moderationStatusStorage';
import {
  ConfirmDialog,
  Icon,
  Kbd,
  Pill,
  SeverityMeter,
  ToastViewport,
  isTypingTarget,
  useOverlay,
  useToasts,
} from './moderation/ui';

/* ------------------------------------------------------------------ */
/*  Policy reasons                                                     */
/* ------------------------------------------------------------------ */

const POLICY_REASONS = [
  'No violation found',
  'Abusive or hateful language',
  'Spam or off-platform selling',
  'Personal contact details',
  'Privacy: identifiable people',
  'Inaccurate or misleading',
  'Damage to a heritage site',
] as const;
type PolicyReason = (typeof POLICY_REASONS)[number];

function suggestReason(item: ModerationItem): PolicyReason {
  const tags = item.reasons.join(' ').toLowerCase();
  if (tags.includes('profanity') || tags.includes('harassment')) return 'Abusive or hateful language';
  if (tags.includes('spam') || tags.includes('off-platform')) return 'Spam or off-platform selling';
  if (tags.includes('contact')) return 'Personal contact details';
  if (tags.includes('visitors')) return 'Privacy: identifiable people';
  if (tags.includes('damage') || tags.includes('graphic')) return 'Damage to a heritage site';
  return 'No violation found';
}

const DECISIONS: Record<
  ModerationDecision,
  { verb: string; past: string; icon: string; confirm: string; tone: 'primary' | 'danger' | 'warning' }
> = {
  Approved: { verb: 'Approve', past: 'approved', icon: 'check', confirm: 'Approve & publish', tone: 'primary' },
  Rejected: { verb: 'Remove', past: 'removed', icon: 'delete', confirm: 'Remove content', tone: 'danger' },
  Escalated: { verb: 'Escalate', past: 'escalated', icon: 'flag', confirm: 'Escalate', tone: 'warning' },
};

/* ------------------------------------------------------------------ */
/*  Highlighting                                                       */
/* ------------------------------------------------------------------ */

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function Highlighted({ text, phrases }: { text: string; phrases: string[] }) {
  if (phrases.length === 0) return <>{text}</>;
  const pattern = new RegExp(`(${phrases.map(escapeRegExp).join('|')})`, 'gi');
  const lower = phrases.map((phrase) => phrase.toLowerCase());
  return (
    <>
      {text.split(pattern).map((part, index) =>
        lower.includes(part.toLowerCase()) ? (
          <mark
            key={index}
            className="rounded-[4px] bg-error/[0.09] px-0.5 text-error underline decoration-error/40 decoration-wavy decoration-1 underline-offset-[5px]"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Entry                                                              */
/* ------------------------------------------------------------------ */

export function AdminModerationReviewDetail({ reviewId }: { reviewId: string }) {
  let id = reviewId;
  try {
    id = decodeURIComponent(reviewId);
  } catch {
    // keep the raw segment if it is not valid URI encoding
  }
  const item = initialItems.find((candidate) => candidate.id === id);

  if (!item) {
    return (
      <PortalShell
        portal="admin"
        breadcrumbs={[{ label: 'Content moderation', href: '/admin/content-moderation' }, { label: 'Not found' }]}
      >
        <div className="mx-auto flex max-w-md flex-col items-center py-24 text-center animate-fade-up">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
            <Icon name="search_off" className="text-[26px]" />
          </span>
          <p className="eyebrow mt-6 text-error">Review not found</p>
          <h1 className="mt-3 font-display text-[30px] font-medium leading-tight tracking-tight">
            This item has left the queue.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant">
            “{id}” doesn’t match any moderation item. It may have been merged with another report or deleted by the
            contributor.
          </p>
          <Link
            href="/admin/content-moderation"
            className="press mt-8 inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary"
          >
            <Icon name="arrow_back" className="text-[18px]" />
            Back to the queue
          </Link>
        </div>
      </PortalShell>
    );
  }

  return <ReviewWorkspace key={item.id} item={item} />;
}

/* ------------------------------------------------------------------ */
/*  Workspace                                                          */
/* ------------------------------------------------------------------ */

interface HistoryEntry {
  key: string;
  icon: string;
  title: ReactNode;
  body?: string;
  time: string;
  tone: 'neutral' | 'danger' | 'success' | 'warning' | 'ink';
}

function ReviewWorkspace({ item }: { item: ModerationItem }) {
  const router = useRouter();
  const [status, setStatus] = useState<ModerationStatus>(item.status);
  const [savedEarlier, setSavedEarlier] = useState(false);
  const [reason, setReason] = useState<PolicyReason>(() => suggestReason(item));
  const [note, setNote] = useState('');
  const [sessionLog, setSessionLog] = useState<HistoryEntry[]>([]);
  const [pending, setPending] = useState<ModerationDecision | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { toasts, push, dismiss } = useToasts();

  const index = initialItems.findIndex((entry) => entry.id === item.id);
  const prev = initialItems[index - 1];
  const next = initialItems[index + 1];
  const decided = isClosedStatus(status);

  useEffect(() => {
    try {
      const savedStatus = readModerationStatuses()[item.id];
      if (savedStatus) {
        setStatus(savedStatus);
        if (savedStatus !== item.status) setSavedEarlier(true);
      }
    } catch {
      push('Saved moderation decisions could not be loaded.', 'danger');
    }
  }, [item.id, item.status, push]);

  useOverlay(sheetOpen && pending === null, () => setSheetOpen(false));

  const canDecide = (decision: ModerationDecision) =>
    !decided && !(decision === 'Escalated' && status === 'Escalated');

  const requestDecision = (decision: ModerationDecision) => {
    if (!canDecide(decision)) return;
    setPending(decision);
  };

  const decide = (decision: ModerationDecision) => {
    let saveFailed = false;
    try {
      saveModerationStatus(item.id, decision);
    } catch {
      saveFailed = true;
    }
    setStatus(decision);
    const trimmed = note.trim();
    setSessionLog((log) => [
      ...log,
      {
        key: `decision-${log.length}`,
        icon: DECISIONS[decision].icon,
        title: (
          <>
            <span className="font-semibold text-on-surface">You</span> {DECISIONS[decision].past} this {item.type.toLowerCase()}
          </>
        ),
        body: [decision === 'Approved' && reason === 'No violation found' ? null : reason, trimmed || null]
          .filter(Boolean)
          .join(' — '),
        time: 'Just now',
        tone: decision === 'Approved' ? 'success' : decision === 'Rejected' ? 'danger' : 'warning',
      },
    ]);
    setNote('');
    setPending(null);
    setSheetOpen(false);
    push(
      saveFailed ? 'Decision applied, but could not be saved for later.' : `${item.id} ${DECISIONS[decision].past}.`,
      saveFailed ? 'danger' : decision === 'Rejected' ? 'danger' : 'success',
      next && !saveFailed
        ? { label: 'Next item', onClick: () => router.push(`/admin/content-moderation/${encodeURIComponent(next.id)}`) }
        : undefined,
    );
  };

  const postNote = () => {
    const trimmed = note.trim();
    if (!trimmed) {
      push('Write a note before posting it.', 'neutral');
      return;
    }
    setSessionLog((log) => [
      ...log,
      {
        key: `note-${log.length}`,
        icon: 'sticky_note_2',
        title: (
          <>
            <span className="font-semibold text-on-surface">You</span> added an internal note
          </>
        ),
        body: trimmed,
        time: 'Just now',
        tone: 'ink',
      },
    ]);
    setNote('');
    push('Internal note added to the history.', 'success');
  };

  const shareReport = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      push('Review link copied to clipboard.', 'success');
    } catch {
      push('Unable to copy the link. Copy the URL from your browser instead.', 'danger');
    }
  };

  // Keyboard: J/K navigate, A/R/E decide.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || pending || isTypingTarget(event.target)) return;
      const key = event.key.toLowerCase();
      if (key === 'j' && next) router.push(`/admin/content-moderation/${encodeURIComponent(next.id)}`);
      else if (key === 'k' && prev) router.push(`/admin/content-moderation/${encodeURIComponent(prev.id)}`);
      else if (key === 'a') requestDecision('Approved');
      else if (key === 'r') requestDecision('Rejected');
      else if (key === 'e') requestDecision('Escalated');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const history = useMemo<HistoryEntry[]>(() => {
    const entries: HistoryEntry[] = [
      {
        key: 'submitted',
        icon: 'edit_note',
        title: (
          <>
            <span className="font-semibold text-on-surface">{item.contributor}</span> submitted a{' '}
            {item.type.toLowerCase()}
          </>
        ),
        body: `${item.attraction}, ${item.region}`,
        time: item.reportedAt,
        tone: 'neutral',
      },
    ];
    if (item.reporters > 0) {
      entries.push({
        key: 'reports',
        icon: 'group',
        title: (
          <>
            <span className="font-semibold text-on-surface">
              {item.reporters} {item.reporters === 1 ? 'traveller' : 'travellers'}
            </span>{' '}
            reported it
          </>
        ),
        body: item.reasons.join(', '),
        time: item.reportedAt,
        tone: item.severity === 'High Risk' ? 'danger' : 'neutral',
      });
    }
    entries.push({
      key: 'scan',
      icon: 'smart_toy',
      title: (
        <>
          <span className="font-semibold text-on-surface">Automated scan</span>{' '}
          {item.status === 'Safe' ? 'cleared it with a warning' : `marked it ${item.contentLabel.toLowerCase()}`}
        </>
      ),
      body: item.flaggedPhrases.length
        ? `${item.flaggedPhrases.length} ${item.flaggedPhrases.length === 1 ? 'phrase' : 'phrases'} highlighted`
        : 'No phrases matched; queued for a routine human check',
      time: item.reportedAt,
      tone: item.status === 'Safe' ? 'ink' : 'warning',
    });
    if (savedEarlier) {
      entries.push({
        key: 'saved',
        icon: 'history',
        title: (
          <>
            Decision on record: <span className="font-semibold text-on-surface">{statusMeta[status].label}</span>
          </>
        ),
        body: 'Saved on this device in an earlier session',
        time: 'Earlier',
        tone: 'ink',
      });
    }
    return [...entries, ...sessionLog];
  }, [item, savedEarlier, sessionLog, status]);

  const meta = statusMeta[status];

  const panelProps: DecisionPanelProps = {
    item,
    status,
    reason,
    setReason,
    note,
    setNote,
    canDecide,
    onDecide: requestDecision,
    onPostNote: postNote,
  };

  return (
    <PortalShell
      portal="admin"
      breadcrumbs={[{ label: 'Content moderation', href: '/admin/content-moderation' }, { label: item.id }]}
    >
      <PageHeading
        eyebrow={`${item.type} · ${item.id}`}
        title={item.attraction}
        description={
          <>
            Submitted by {item.contributor} ({item.contributorDetail}) · reported {item.reportedAt}
          </>
        }
        actions={
          <>
            <span className="mr-1">
              <Pill tone={meta.tone} live={status === 'Flagged'}>
                {meta.label}
              </Pill>
            </span>
            <nav aria-label="Queue navigation" className="flex items-center rounded-xl border border-outline-variant bg-surface-container-lowest">
              <NavArrow href={prev && `/admin/content-moderation/${encodeURIComponent(prev.id)}`} icon="chevron_left" label="Previous item" hint="K" />
              <span className="tabular border-x border-outline-variant px-3 text-[13px] text-on-surface-variant">
                {index + 1} / {initialItems.length}
              </span>
              <NavArrow href={next && `/admin/content-moderation/${encodeURIComponent(next.id)}`} icon="chevron_right" label="Next item" hint="J" />
            </nav>
            <button
              type="button"
              onClick={shareReport}
              aria-label="Copy link to this review"
              title="Copy link"
              className="press flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface-variant transition-colors hover:border-on-surface/30 hover:text-on-surface"
            >
              <Icon name="link" className="text-[20px]" />
            </button>
          </>
        }
      />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* ---------------- Left: content ---------------- */}
        <div className="min-w-0 space-y-8">
          <article
            className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest animate-fade-up"
            style={{ animationDelay: '100ms' }}
          >
            <header className="flex items-center gap-3 border-b border-outline-variant/60 px-5 py-4 sm:px-7">
              {item.portrait ? (
                <img src={item.portrait} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <span className={`flex h-10 w-10 items-center justify-center rounded-full text-[14px] font-semibold ${item.avatar}`}>
                  {item.initials}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-on-surface">{item.contributor}</p>
                <p className="truncate text-[12px] text-on-surface-variant">{item.contributorDetail}</p>
              </div>
              <SeverityMeter level={item.severity} showLabel />
            </header>

            <div className="px-5 py-6 sm:px-7 sm:py-8">
              <p className="font-display text-[19px] leading-[1.6] tracking-[-0.005em] text-on-surface sm:text-[21px]">
                <Highlighted text={item.body} phrases={item.flaggedPhrases} />
              </p>
              {item.flaggedPhrases.length > 0 && (
                <p className="mt-4 flex items-center gap-2 text-[12px] text-on-surface-variant">
                  <span className="inline-block h-2.5 w-5 rounded-sm bg-error/[0.12] ring-1 ring-error/30" />
                  Highlighted phrases triggered the report
                </p>
              )}
            </div>

            {item.image && (
              <figure className="px-5 pb-6 sm:px-7 sm:pb-8">
                <div className="group relative overflow-hidden rounded-xl bg-surface-container ring-2 ring-error/40 ring-offset-2 ring-offset-surface-container-lowest">
                  <div className="img-zoom">
                    <img
                      src={item.image}
                      alt={`Photo submitted with the ${item.type.toLowerCase()} for ${item.attraction}`}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-2.5 py-1 text-[12px] font-medium text-white">
                    <Icon name="warning" filled className="text-[14px] text-secondary-container" />
                    Under review
                  </span>
                </div>
                <figcaption className="mt-3 text-[13px] leading-relaxed text-on-surface-variant">
                  Image scan: possible {item.reasons[0]?.toLowerCase() ?? 'policy issue'}. Check faces, signage and
                  watermarks before publishing.
                </figcaption>
              </figure>
            )}

            <dl className="grid grid-cols-2 gap-px border-t border-outline-variant/60 bg-outline-variant/60 sm:grid-cols-4">
              <Meta label="Reason tags" value={item.reasons.join(', ')} />
              <Meta
                label="Reports"
                value={item.reporters ? `${item.reporters} traveller${item.reporters === 1 ? '' : 's'}` : 'Automated only'}
              />
              <Meta label="In queue" value={formatAge(item.ageMinutes)} />
              <Meta label="Region" value={item.region} />
            </dl>
          </article>

          {/* Signals */}
          <section aria-labelledby="signals-heading" className="animate-fade-up" style={{ animationDelay: '180ms' }}>
            <h2 id="signals-heading" className="mb-4 text-[15px] font-semibold text-on-surface">
              Signals
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5">
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-outline">Model confidence</p>
                <ConfidenceBar value={item.severity === 'High Risk' ? 88.4 : item.severity === 'Medium' ? 61.2 : 23.7} />
                <p className="mt-3 text-[13px] leading-relaxed text-on-surface-variant">
                  {item.severity === 'High Risk'
                    ? 'Strong match against the abuse and spam policies. Human sign-off still required.'
                    : item.severity === 'Medium'
                      ? 'Partial match. Usually resolved by editing the listing rather than removing it.'
                      : 'Weak match. Most items at this level are approved.'}
                </p>
              </div>
              <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5">
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-outline">Contributor record</p>
                <dl className="mt-3 grid grid-cols-3 gap-3">
                  <div>
                    <dt className="text-[12px] text-on-surface-variant">Approved</dt>
                    <dd className="tabular font-display text-[24px] font-medium text-on-surface">3</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-on-surface-variant">Violations</dt>
                    <dd className="tabular font-display text-[24px] font-medium text-on-surface">0</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-on-surface-variant">Trust</dt>
                    <dd className="tabular font-display text-[24px] font-medium text-primary">98</dd>
                  </div>
                </dl>
                <p className="mt-2 text-[13px] text-on-surface-variant">Member for 14 months · last active today</p>
              </div>
            </div>
          </section>

          {/* History */}
          <section aria-labelledby="history-heading" className="animate-fade-up" style={{ animationDelay: '240ms' }}>
            <h2 id="history-heading" className="mb-4 text-[15px] font-semibold text-on-surface">
              Activity
            </h2>
            <ol className="relative space-y-0">
              {history.map((entry, position) => (
                <TimelineItem key={entry.key} entry={entry} last={position === history.length - 1} />
              ))}
            </ol>
          </section>
        </div>

        {/* ---------------- Right: decision panel ---------------- */}
        <aside className="hidden xl:block">
          <div className="sticky top-24 animate-fade-up" style={{ animationDelay: '140ms' }}>
            <DecisionPanel {...panelProps} />
          </div>
        </aside>
      </div>

      {/* Spacer for the mobile action bar */}
      <div className="h-20 xl:hidden" aria-hidden="true" />

      {/* Mobile / tablet action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/70 bg-background/95 px-4 py-3 backdrop-blur-xl [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] lg:left-64 xl:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-outline">Status</p>
            <p className="truncate text-[14px] font-semibold text-on-surface">{meta.label}</p>
          </div>
          {decided ? (
            next ? (
              <Link
                href={`/admin/content-moderation/${encodeURIComponent(next.id)}`}
                className="press inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-[14px] font-medium text-white"
              >
                Next item
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
            ) : (
              <Link
                href="/admin/content-moderation"
                className="press inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-[14px] font-medium text-white"
              >
                Back to queue
              </Link>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={() => requestDecision('Approved')}
                className="press inline-flex h-11 items-center gap-1.5 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-[14px] font-medium text-on-surface"
              >
                <Icon name="check" className="text-[18px] text-primary" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-haspopup="dialog"
                className="press inline-flex h-11 items-center gap-1.5 rounded-xl bg-ink px-4 text-[14px] font-medium text-white"
              >
                Decide
                <Icon name="expand_less" className="text-[18px]" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Full-screen decision sheet (below xl) */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[80] xl:hidden" role="dialog" aria-modal="true" aria-label="Make a decision">
          <div className="absolute inset-0 animate-fade-in bg-ink/40" onClick={() => setSheetOpen(false)} />
          <div className="absolute inset-0 flex animate-fade-up flex-col bg-background sm:inset-y-0 sm:left-auto sm:w-[420px] sm:animate-slide-in-right sm:shadow-lift">
            <div className="flex items-center justify-between border-b border-outline-variant/70 px-5 py-4">
              <div>
                <p className="text-[12px] text-outline">{item.id}</p>
                <p className="font-display text-[20px] font-medium tracking-tight">Decision</p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close decision panel"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-on-surface-variant hover:bg-surface-container"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <DecisionPanel {...panelProps} bare />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        tone={pending ? DECISIONS[pending].tone : 'primary'}
        icon={pending ? DECISIONS[pending].icon : undefined}
        title={
          pending === 'Approved'
            ? 'Approve and publish?'
            : pending === 'Rejected'
              ? 'Remove this content?'
              : 'Escalate to the regional office?'
        }
        description={
          pending === 'Approved'
            ? `The ${item.type.toLowerCase()} stays live on ${item.attraction} and the reports are closed.`
            : pending === 'Rejected'
              ? `It will be hidden from ${item.attraction}, and ${item.contributor} will be told why.`
              : `The ${item.region} office will pick this up. It stays visible until they respond.`
        }
        confirmLabel={pending ? DECISIONS[pending].confirm : 'Confirm'}
        onClose={() => setPending(null)}
        onConfirm={() => pending && decide(pending)}
      >
        <dl className="space-y-2 rounded-xl bg-surface-container-low p-4 text-[13px]">
          <div className="flex gap-3">
            <dt className="w-14 shrink-0 text-outline">Reason</dt>
            <dd className="font-medium text-on-surface">{reason}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-14 shrink-0 text-outline">Note</dt>
            <dd className="line-clamp-3 text-on-surface-variant">{note.trim() || 'None'}</dd>
          </div>
        </dl>
      </ConfirmDialog>

      <ToastViewport toasts={toasts} onDismiss={dismiss} raised="below-xl" />
    </PortalShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Decision panel                                                     */
/* ------------------------------------------------------------------ */

interface DecisionPanelProps {
  item: ModerationItem;
  status: ModerationStatus;
  reason: PolicyReason;
  setReason: (reason: PolicyReason) => void;
  note: string;
  setNote: (note: string) => void;
  canDecide: (decision: ModerationDecision) => boolean;
  onDecide: (decision: ModerationDecision) => void;
  onPostNote: () => void;
  bare?: boolean;
}

function DecisionPanel({
  item,
  status,
  reason,
  setReason,
  note,
  setNote,
  canDecide,
  onDecide,
  onPostNote,
  bare = false,
}: DecisionPanelProps) {
  const decided = isClosedStatus(status);
  const suggested = suggestReason(item);
  const idPrefix = bare ? 'sheet' : 'panel';

  return (
    <div className={bare ? '' : 'rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 shadow-soft'}>
      {!bare && (
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-on-surface">Decision</h2>
          <Pill tone={statusMeta[status].tone}>{statusMeta[status].label}</Pill>
        </div>
      )}

      {decided ? (
        <div className="mb-5 rounded-xl bg-surface-container-low p-4 text-[13px] leading-relaxed text-on-surface-variant">
          <p className="font-medium text-on-surface">This item is closed.</p>
          It was {statusMeta[status].label.toLowerCase()}. You can still add internal notes for the record.
        </div>
      ) : (
        <div className="mb-5 flex gap-3 rounded-xl bg-secondary-fixed/50 p-4 text-[13px] leading-relaxed text-on-secondary-fixed">
          <Icon name="lightbulb" className="text-[18px]" />
          <p>
            Suggested: <span className="font-semibold">{suggested === 'No violation found' ? 'approve' : 'remove'}</span>
            {suggested !== 'No violation found' && <> under “{suggested}”</>}.
            {item.severity === 'High Risk' && item.reasons.some((tag) => tag.toLowerCase().includes('damage')) && (
              <> Escalate as well so the site manager can act.</>
            )}
          </p>
        </div>
      )}

      <label htmlFor={`${idPrefix}-reason`} className="mb-1.5 block text-[13px] font-medium text-on-surface">
        Policy reason
      </label>
      <select
        id={`${idPrefix}-reason`}
        value={reason}
        onChange={(event) => setReason(event.target.value as PolicyReason)}
        disabled={decided}
        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-[14px] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
      >
        {POLICY_REASONS.map((option) => (
          <option key={option} value={option}>
            {option}
            {option === suggested ? ' (suggested)' : ''}
          </option>
        ))}
      </select>

      <label htmlFor={`${idPrefix}-note`} className="mb-1.5 mt-4 flex items-baseline justify-between text-[13px] font-medium text-on-surface">
        Internal note
        <span className="text-[12px] font-normal text-outline">Not shown to the contributor</span>
      </label>
      <textarea
        id={`${idPrefix}-note`}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={3}
        placeholder="e.g. Called the Elmina site manager; graffiti photographed for repair."
        className="w-full resize-none rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-3 text-[14px] leading-relaxed transition placeholder:text-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
      />
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={onPostNote}
          disabled={!note.trim()}
          className="press rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-primary transition-colors hover:bg-primary/[0.08] disabled:pointer-events-none disabled:text-outline"
        >
          Post note only
        </button>
      </div>

      <div className="mt-4 space-y-2 border-t border-outline-variant/60 pt-5">
        <DecisionButton
          icon="check"
          label="Approve"
          hint="A"
          className="bg-ink text-white hover:bg-primary"
          disabled={!canDecide('Approved')}
          onClick={() => onDecide('Approved')}
        />
        <div className="grid grid-cols-2 gap-2">
          <DecisionButton
            icon="delete"
            label="Remove"
            hint="R"
            className="border border-error/30 bg-error/[0.06] text-error hover:bg-error/10"
            disabled={!canDecide('Rejected')}
            onClick={() => onDecide('Rejected')}
          />
          <DecisionButton
            icon="flag"
            label="Escalate"
            hint="E"
            className="border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-on-surface/30"
            disabled={!canDecide('Escalated')}
            onClick={() => onDecide('Escalated')}
          />
        </div>
      </div>
      <p className="mt-4 hidden items-center gap-1.5 text-[12px] text-outline xl:flex">
        <Kbd>J</Kbd>
        <Kbd>K</Kbd> next / previous item
      </p>
    </div>
  );
}

function DecisionButton({
  icon,
  label,
  hint,
  className,
  disabled,
  onClick,
}: {
  icon: string;
  label: string;
  hint: string;
  className: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`press group flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${className}`}
    >
      <Icon name={icon} className="text-[18px]" />
      {label}
      <span className="ml-1 hidden opacity-60 xl:inline">{hint}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Small pieces                                                       */
/* ------------------------------------------------------------------ */

function NavArrow({ href, icon, label, hint }: { href?: string; icon: string; label: string; hint: string }) {
  const base = 'flex h-10 w-10 items-center justify-center text-on-surface-variant transition-colors';
  if (!href) {
    return (
      <span className={`${base} opacity-30`} aria-hidden="true">
        <Icon name={icon} className="text-[20px]" />
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} title={`${label} (${hint})`} className={`${base} hover:bg-surface-container hover:text-on-surface first:rounded-l-xl last:rounded-r-xl`}>
      <Icon name={icon} className="text-[20px]" />
    </Link>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-container-low px-5 py-3.5">
      <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-outline">{label}</dt>
      <dd className="mt-1 text-[13px] font-medium text-on-surface">{value}</dd>
    </div>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setWidth(value));
    return () => cancelAnimationFrame(frame);
  }, [value]);
  const color = value > 75 ? 'bg-error' : value > 45 ? 'bg-secondary' : 'bg-primary';
  return (
    <div className="mt-3">
      <div className="flex items-baseline justify-between">
        <span className="tabular font-display text-[28px] font-medium tracking-tight text-on-surface">{value.toFixed(1)}%</span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-container-high"
        role="meter"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Model confidence"
      >
        <div className={`h-full rounded-full transition-[width] duration-1000 ease-out-expo ${color}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

const timelineTone: Record<HistoryEntry['tone'], string> = {
  neutral: 'bg-surface-container text-on-surface-variant',
  danger: 'bg-error/10 text-error',
  success: 'bg-primary/10 text-primary',
  warning: 'bg-secondary-container/30 text-secondary',
  ink: 'bg-ink text-white',
};

function TimelineItem({ entry, last }: { entry: HistoryEntry; last: boolean }) {
  return (
    <li className={`relative flex gap-4 ${last ? '' : 'pb-6'} ${entry.time === 'Just now' ? 'animate-fade-up' : ''}`}>
      {!last && <span aria-hidden="true" className="absolute left-[15px] top-9 bottom-1 w-px bg-outline-variant" />}
      <span className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${timelineTone[entry.tone]}`}>
        <Icon name={entry.icon} className="text-[16px]" />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-[14px] text-on-surface-variant">{entry.title}</p>
          <span className="text-[12px] text-outline">{entry.time}</span>
        </div>
        {entry.body && <p className="mt-1 text-[13px] leading-relaxed text-on-surface-variant/90">{entry.body}</p>}
      </div>
    </li>
  );
}
