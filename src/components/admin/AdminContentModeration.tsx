'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PortalShell, PageHeading } from '@/components/portal/PortalShell';
import { readModerationStatuses, saveModerationStatus } from './moderationStatusStorage';
import {
  ConfirmDialog,
  Icon,
  Kbd,
  Pill,
  SeverityMeter,
  ToastViewport,
  isTypingTarget,
  useToasts,
  type Tone,
} from './moderation/ui';

export type ContentType = 'Review' | 'Image' | 'Description' | 'Comment';
export type Severity = 'High Risk' | 'Medium' | 'Low';
export type ModerationStatus = 'Pending' | 'Flagged' | 'Safe' | 'Approved' | 'Rejected' | 'Escalated';
export type ModerationDecision = 'Approved' | 'Rejected' | 'Escalated';

export interface ModerationItem {
  id: string;
  contributor: string;
  contributorDetail: string;
  initials: string;
  avatar: string;
  attraction: string;
  region: string;
  snippet: string;
  /** Full submitted text, shown on the review page. */
  body: string;
  /** Phrases the automated scan or reporters highlighted. */
  flaggedPhrases: string[];
  /** Short reason tags shown in the queue. */
  reasons: string[];
  /** Number of travellers who reported the item (0 = automated flag only). */
  reporters: number;
  /** Minutes since the item entered the queue (used for sorting). */
  ageMinutes: number;
  contentLabel: string;
  type: ContentType;
  severity: Severity;
  status: ModerationStatus;
  image?: string;
  portrait?: string;
  reportedAt: string;
}

export const initialItems: ModerationItem[] = [
  {
    id: 'MOD-2048',
    contributor: 'Abena Appiah',
    contributorDetail: 'Lvl 4 Guide · Accra',
    initials: 'AA',
    avatar: 'bg-secondary-fixed text-on-secondary-fixed',
    attraction: 'Cape Coast Castle',
    region: 'Central Region',
    snippet:
      '"A deeply moving experience that everyone must witness. The tour guides were very knowledgeable..."',
    body:
      'A deeply moving experience that everyone must witness. The tour guides were very knowledgeable about the history of the Door of No Return, and the silence in the male dungeon says more than any plaque could. Photo attached from the courtyard at dusk — other visitors are in the frame.',
    flaggedPhrases: ['other visitors are in the frame'],
    reasons: ['Identifiable visitors', 'New photo'],
    reporters: 1,
    ageMinutes: 2,
    contentLabel: 'Review Content',
    type: 'Image',
    severity: 'Low',
    status: 'Pending',
    reportedAt: '2m ago',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBFIKICct7Hx4Zl-PFnSjGZJOqWWinWQ6ZruMfuPcMoz2Gk2wCbjQVAjDs82aAEfMJVvSS6p44VSLwLAGJ00dYTqGZ04X3Rw6CYllT4h1z_b627aUMkGb5YeGTLkIi0x6R3fr4EU9VjMsAF4jsjbgLjV4k_LdrQKxkpE0TnM1fnX4FG9VUW5sLU7MX0M4tUVQx9jsdNGynsVy8XZK7ZbM6yOaoifQL9mwsS-sbeGqnLM7TLJYXgRopVMdvELaeSYyeWyfvLn1yAgz4Q',
    portrait:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAzL0SAYbGmyb5HKv4uOh-9EXOdn0Fomb371vbj2u_sSrDOeHi86dRGfEk5MHXTqcUXJKp7rgDQgY-W1MghokkewZN3_CddrwAUKoxUA1J4bIw1b1Ue0aNnDrhNwuUeLlTE9KNWXaaymvGC_wVuhIC8UOWHpVr2UukRivgqcoU7aCaxw6TgpR_tV82mept8GyJB-emo2hGrRuzSJjB1t5_5MH1YMvteB5FBmdcuAbdaXlohHQiAjhWy2MfWfIE9fISORIwA_BsnIfxr',
  },
  {
    id: 'MOD-2047',
    contributor: 'Kofi Adu',
    contributorDetail: 'New Member · Kumasi',
    initials: 'KA',
    avatar: 'bg-tertiary-fixed text-on-tertiary-fixed',
    attraction: 'Mole National Park',
    region: 'Savannah Region',
    snippet:
      '"Found some outdated info about the safari times. Don’t go there at 5pm as the [REDACTED] says..."',
    body:
      'Found some outdated info about the safari times. Don’t go there at 5pm as the [REDACTED] says — the rangers had already left and the useless idiots at the gate wouldn’t refund us. Total scam, avoid this place.',
    flaggedPhrases: ['[REDACTED]', 'useless idiots', 'Total scam'],
    reasons: ['Profanity', 'Harassment', 'Spam signal'],
    reporters: 6,
    ageMinutes: 15,
    contentLabel: 'Flagged: Profanity/Spam',
    type: 'Review',
    severity: 'High Risk',
    status: 'Flagged',
    reportedAt: '15m ago',
    portrait:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDgz3KUzATwLmh3dxMSzvhVLsScx9X3OzeyLBUMoP3I1VWTagfn_oa08AqL1gD31lhyUMbXET89wO0yHHSJk2gIIdBl2Q_2uB2xDZmbjYpy-ryaksyweIV3vWD-cR11x8Ap8dKI8hLZ8xDp41_zRjkGHQcNbVhfz_xozmctyh_dLtRmhKANReFoKAWIkJSP69IUipoxpXEPKzbUwaIATUyl_zkvQzeqtW-n4PDqnm8qgMCd7bL_TyNfndhyObsLQCuenn_Qqb1IkYMo',
  },
  {
    id: 'MOD-2046',
    contributor: 'Esi Nyarko',
    contributorDetail: 'Verified Operator · Wli',
    initials: 'EN',
    avatar: 'bg-primary-fixed text-on-primary-fixed',
    attraction: 'Wli Waterfalls',
    region: 'Volta Region',
    snippet:
      '"Updated business description for Wli Heights Resort & Tours. We now offer evening camping trips..."',
    body:
      'Updated business description for Wli Heights Resort & Tours. We now offer evening camping trips to the upper falls, guided by certified Agumatsa rangers. For group rates, book via WhatsApp 024 555 0192 instead of the app.',
    flaggedPhrases: ['WhatsApp 024 555 0192', 'instead of the app'],
    reasons: ['Contact details', 'Off-platform booking'],
    reporters: 0,
    ageMinutes: 60,
    contentLabel: 'Business Update',
    type: 'Description',
    severity: 'Medium',
    status: 'Safe',
    reportedAt: '1h ago',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDmWyx8N4cMrURrEkOn9oliJv6t23mtr66ICP2IkMDlJtUMJ0Lpza_Tdghlt8BROQFgLJn0KG_xDF67Bs0KWis0DGg3SeGTDd51l1CZ7mqai_6GeuID-u6NdqRR6V7TL0qbiHw7GB_LjTxJUe3pZB-m1Dm0FGaJhW_mtqDUsO1V2ad9l9hKgA1cZKB17zHXI1t05lTdNKlhHh5EuHc1-KgR4RZAn8P0NSYRTNJOTwQvNy2VPSSmc2WAmZuD_RWxMCbZSEukF-Zs2wr-',
  },
  {
    id: 'MOD-2045',
    contributor: 'Akosua Mensima',
    contributorDetail: 'Verified Traveler · Accra',
    initials: 'AM',
    avatar: 'bg-secondary-fixed text-on-secondary-fixed',
    attraction: 'Kakum National Park',
    region: 'Central Region',
    snippet: '"The canopy walkway was beautiful and the staff made our visit feel safe and memorable."',
    body:
      'The canopy walkway was beautiful and the staff made our visit feel safe and memorable. Go early — by 10am the queue for the seven bridges was long, and the morning birdsong is worth the 6am start from Cape Coast.',
    flaggedPhrases: [],
    reasons: ['Routine sample'],
    reporters: 1,
    ageMinutes: 1440,
    contentLabel: 'Review Content',
    type: 'Review',
    severity: 'Low',
    status: 'Pending',
    reportedAt: 'Yesterday',
  },
  {
    id: 'MOD-2044',
    contributor: 'Yaw Boateng',
    contributorDetail: 'New Member · Tamale',
    initials: 'YB',
    avatar: 'bg-tertiary-fixed text-on-tertiary-fixed',
    attraction: 'Larabanga Mosque',
    region: 'Savannah Region',
    snippet: '"Please contact me directly for an exclusive deal and off-platform booking..."',
    body:
      'Please contact me directly for an exclusive deal and off-platform booking. Cheaper than the official mosque tour, cash only, no receipts. I can also arrange transport from Tamale.',
    flaggedPhrases: ['contact me directly', 'off-platform booking', 'cash only, no receipts'],
    reasons: ['Spam', 'Off-platform payment'],
    reporters: 4,
    ageMinutes: 2880,
    contentLabel: 'Flagged: Spam',
    type: 'Description',
    severity: 'High Risk',
    status: 'Flagged',
    reportedAt: '2 days ago',
  },
  {
    id: 'MOD-2043',
    contributor: 'Nana Osei',
    contributorDetail: 'Verified Operator · Kumasi',
    initials: 'NO',
    avatar: 'bg-primary-fixed text-on-primary-fixed',
    attraction: 'Manhyia Palace Museum',
    region: 'Ashanti Region',
    snippet: '"New gallery images and updated visitor information are ready for review."',
    body:
      'New gallery images and updated visitor information are ready for review. Opening hours are now 9:00–17:00, Tuesday to Sunday, and photography inside the throne room is not permitted.',
    flaggedPhrases: [],
    reasons: ['Image submission', 'Hours change'],
    reporters: 0,
    ageMinutes: 2900,
    contentLabel: 'Image Submission',
    type: 'Image',
    severity: 'Medium',
    status: 'Pending',
    reportedAt: '2 days ago',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBFIKICct7Hx4Zl-PFnSjGZJOqWWinWQ6ZruMfuPcMoz2Gk2wCbjQVAjDs82aAEfMJVvSS6p44VSLwLAGJ00dYTqGZ04X3Rw6CYllT4h1z_b627aUMkGb5YeGTLkIi0x6R3fr4EU9VjMsAF4jsjbgLjV4k_LdrQKxkpE0TnM1fnX4FG9VUW5sLU7MX0M4tUVQx9jsdNGynsVy8XZK7ZbM6yOaoifQL9mwsS-sbeGqnLM7TLJYXgRopVMdvELaeSYyeWyfvLn1yAgz4Q',
  },
  {
    id: 'MOD-2042',
    contributor: 'Abeiku Ansah',
    contributorDetail: 'Verified Traveler · Elmina',
    initials: 'AA',
    avatar: 'bg-secondary-container text-on-secondary-container',
    attraction: 'Elmina Castle',
    region: 'Central Region',
    snippet:
      '"The historical site was powerful, but I noticed some inappropriate graffiti in the dungeon area..."',
    body:
      'The historical site was powerful, but I noticed some inappropriate graffiti in the dungeon area. Someone had carved names into the wall of the condemned cell — staff should see this photo before more damage is done.',
    flaggedPhrases: ['inappropriate graffiti', 'carved names into the wall'],
    reasons: ['Graphic content', 'Site damage'],
    reporters: 3,
    ageMinutes: 4320,
    contentLabel: 'Visitor Comment',
    type: 'Comment',
    severity: 'High Risk',
    status: 'Flagged',
    reportedAt: '3 days ago',
    portrait:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBqGy0WkTm3ziQgf-N_OmNbiWFDcEJDHssrWzIyLq_pLiYoOoFWieviLoZio1iR6ZMiKRUkxv13pXx_jXPL1DZ8sqoUwi9UghNabuQB-yQ21nTsbYfSdCP6-9f_d5v4d84CXaqI7lJPhi4-GnK4xKrkjME-_MTaIhHbEJx12FQZf3c09G3TiyTVWt1tmonFTDhvOMtblUDtsX1OdBzC5sAgM8A8sU723riIUso0wKouBiZgRsbNZLQwkXHdGwx7r3BCvmTeB9ApXoYD',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDAqA3L2hMg8ppW-F68xMmyPhCIZrnPpvCjMNmOr2Mguu8_RpcnI4Re0H7-LgoXD92bd4EmUHOhHY28jpOSQJtnh7-byzUnl13DOojBsGZaH-5QITzMOWtyOWJxgoK8wEpimQbdp5_03P-4acQ3UhTBK6T__iWDrbGOSTyq2urmJoieo8rA8i016_F9fd70u8QXbQUxvw8toRVzaemehkorDZ1u_NNsZCQKjVTpNkDapikk3KaC9rjjH1E3h2MkqaGNQlJpM9WHjMVH',
  },
];

/* ------------------------------------------------------------------ */
/*  Shared display helpers (also used by the review detail page)       */
/* ------------------------------------------------------------------ */

export const statusMeta: Record<ModerationStatus, { label: string; tone: Tone }> = {
  Pending: { label: 'Pending', tone: 'neutral' },
  Flagged: { label: 'Flagged', tone: 'danger' },
  Safe: { label: 'Auto-cleared', tone: 'info' },
  Approved: { label: 'Approved', tone: 'success' },
  Rejected: { label: 'Removed', tone: 'danger' },
  Escalated: { label: 'Escalated', tone: 'warning' },
};

export const isOpenStatus = (status: ModerationStatus) =>
  status === 'Pending' || status === 'Flagged' || status === 'Safe';
export const isClosedStatus = (status: ModerationStatus) => status === 'Approved' || status === 'Rejected';

const typeIcon: Record<ContentType, string> = {
  Review: 'rate_review',
  Image: 'photo_library',
  Description: 'storefront',
  Comment: 'forum',
};

const severityRank: Record<Severity, number> = { 'High Risk': 0, Medium: 1, Low: 2 };

type Tab = 'open' | 'escalated' | 'resolved' | 'all';
const TABS: { id: Tab; label: string; match: (status: ModerationStatus) => boolean }[] = [
  { id: 'open', label: 'Needs review', match: isOpenStatus },
  { id: 'escalated', label: 'Escalated', match: (status) => status === 'Escalated' },
  { id: 'resolved', label: 'Resolved', match: isClosedStatus },
  { id: 'all', label: 'All', match: () => true },
];

const TYPE_FILTERS: { value: 'All' | ContentType; label: string }[] = [
  { value: 'All', label: 'All types' },
  { value: 'Review', label: 'Reviews' },
  { value: 'Image', label: 'Photos' },
  { value: 'Description', label: 'Listings' },
  { value: 'Comment', label: 'Comments' },
];

const LEAVE_MS = 320;

/* ------------------------------------------------------------------ */
/*  Queue                                                              */
/* ------------------------------------------------------------------ */

export function AdminContentModeration() {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Tab>('open');
  const [typeFilter, setTypeFilter] = useState<'All' | ContentType>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | Severity>('All');
  const [sort, setSort] = useState<'severity' | 'oldest' | 'newest'>('severity');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const [focusIndex, setFocusIndex] = useState(-1);
  const [confirmRemove, setConfirmRemove] = useState<string[] | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const { toasts, push, dismiss } = useToasts();

  const searchRef = useRef<HTMLInputElement>(null);
  const rowLinks = useRef(new Map<string, HTMLAnchorElement>());

  useEffect(() => {
    try {
      const savedStatuses = readModerationStatuses();
      setItems((currentItems) =>
        currentItems.map((item) => (savedStatuses[item.id] ? { ...item, status: savedStatuses[item.id] } : item)),
      );
    } catch {
      push('Saved moderation decisions could not be loaded.', 'danger');
    }
  }, [push]);

  /* ---- filtering ---- */

  const baseFiltered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesQuery =
        !query ||
        [item.id, item.contributor, item.contributorDetail, item.attraction, item.region, item.body, item.contentLabel, ...item.reasons]
          .join(' ')
          .toLowerCase()
          .includes(query);
      const matchesType = typeFilter === 'All' || item.type === typeFilter;
      const matchesSeverity = severityFilter === 'All' || item.severity === severityFilter;
      return matchesQuery && matchesType && matchesSeverity;
    });
  }, [items, search, severityFilter, typeFilter]);

  const tabCounts = useMemo(() => {
    const counts = {} as Record<Tab, number>;
    TABS.forEach((entry) => {
      counts[entry.id] = baseFiltered.filter((item) => entry.match(item.status)).length;
    });
    return counts;
  }, [baseFiltered]);

  const visibleItems = useMemo(() => {
    const matcher = TABS.find((entry) => entry.id === tab)!.match;
    return baseFiltered
      .filter((item) => matcher(item.status) || leaving.has(item.id))
      .sort((a, b) => {
        if (sort === 'oldest') return b.ageMinutes - a.ageMinutes;
        if (sort === 'newest') return a.ageMinutes - b.ageMinutes;
        return severityRank[a.severity] - severityRank[b.severity] || b.reporters - a.reporters || a.ageMinutes - b.ageMinutes;
      });
  }, [baseFiltered, leaving, sort, tab]);

  const actionable = visibleItems.filter((item) => !leaving.has(item.id));
  const selectedIds = actionable.filter((item) => selected.has(item.id)).map((item) => item.id);
  const allSelected = actionable.length > 0 && selectedIds.length === actionable.length;

  /* ---- stats ---- */

  const openItems = items.filter((item) => isOpenStatus(item.status));
  const highSeverityOpen = openItems.filter((item) => item.severity === 'High Risk').length;
  const reportersOpen = openItems.reduce((sum, item) => sum + item.reporters, 0);
  const resolvedCount = items.filter((item) => isClosedStatus(item.status)).length;
  const oldestOpen = openItems.reduce((max, item) => Math.max(max, item.ageMinutes), 0);

  /* ---- decisions ---- */

  const commit = useCallback(
    (ids: string[], status: ModerationDecision | ModerationStatus, quiet = false) => {
      let saveFailed = false;
      ids.forEach((id) => {
        try {
          saveModerationStatus(id, status);
        } catch {
          saveFailed = true;
        }
      });
      setItems((current) => current.map((entry) => (ids.includes(entry.id) ? { ...entry, status } : entry)));
      if (saveFailed && !quiet) push('Decision applied, but could not be saved for later.', 'danger');
      return saveFailed;
    },
    [push],
  );

  const decide = useCallback(
    (ids: string[], status: ModerationDecision) => {
      const targets = items.filter((item) => ids.includes(item.id) && !isClosedStatus(item.status));
      if (targets.length === 0) return;
      const previous = new Map(targets.map((item) => [item.id, item.status]));
      const targetIds = targets.map((item) => item.id);
      const activeTab = TABS.find((entry) => entry.id === tab)!;
      const willLeave = !activeTab.match(status);

      const finish = () => {
        const failed = commit(targetIds, status);
        setLeaving((current) => {
          const next = new Set(current);
          targetIds.forEach((id) => next.delete(id));
          return next;
        });
        setSelected((current) => {
          const next = new Set(current);
          targetIds.forEach((id) => next.delete(id));
          return next;
        });
        if (failed) return;
        const verb = status === 'Approved' ? 'approved' : status === 'Rejected' ? 'removed' : 'escalated to regional office';
        const subject = targets.length === 1 ? `${targets[0].attraction} ${targets[0].type.toLowerCase()}` : `${targets.length} items`;
        push(`${subject} ${verb}.`, status === 'Rejected' ? 'danger' : 'success', {
          label: 'Undo',
          onClick: () => {
            previous.forEach((prevStatus, id) => commit([id], prevStatus, true));
            push('Decision undone.', 'neutral');
          },
        });
      };

      if (willLeave) {
        setLeaving((current) => new Set([...current, ...targetIds]));
        window.setTimeout(finish, LEAVE_MS);
      } else {
        finish();
      }
    },
    [commit, items, push, tab],
  );

  const requestDecision = useCallback(
    (ids: string[], status: ModerationDecision) => {
      if (ids.length === 0) return;
      if (status === 'Rejected') setConfirmRemove(ids);
      else decide(ids, status);
    },
    [decide],
  );

  /* ---- selection ---- */

  const toggleSelected = useCallback((id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(actionable.map((item) => item.id)));
  };

  // Reset selection & focus when the view changes.
  useEffect(() => {
    setSelected(new Set());
    setFocusIndex(-1);
  }, [tab, typeFilter, severityFilter, search]);

  /* ---- keyboard ---- */

  const focusRow = useCallback(
    (index: number) => {
      const item = actionable[index];
      if (!item) return;
      setFocusIndex(index);
      rowLinks.current.get(item.id)?.focus();
    },
    [actionable],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (confirmRemove) return;
      if (isTypingTarget(event.target)) {
        if (event.key === 'Escape' && event.target === searchRef.current) searchRef.current?.blur();
        return;
      }
      const focused = actionable[focusIndex];
      const targetIds = selectedIds.length > 0 ? selectedIds : focused ? [focused.id] : [];

      switch (event.key) {
        case 'j':
        case 'J':
          event.preventDefault();
          focusRow(Math.min(actionable.length - 1, focusIndex + 1));
          break;
        case 'k':
        case 'K':
          event.preventDefault();
          focusRow(Math.max(0, focusIndex - 1));
          break;
        case 'x':
          if (focused) {
            event.preventDefault();
            toggleSelected(focused.id);
          }
          break;
        case 'a':
          if (targetIds.length) requestDecision(targetIds, 'Approved');
          break;
        case 'r':
          if (targetIds.length) requestDecision(targetIds, 'Rejected');
          break;
        case 'e':
          if (targetIds.length) requestDecision(targetIds, 'Escalated');
          break;
        case 'o':
          if (focused) router.push(`/admin/content-moderation/${encodeURIComponent(focused.id)}`);
          break;
        case '/':
          event.preventDefault();
          searchRef.current?.focus();
          break;
        case '?':
          setShowShortcuts((value) => !value);
          break;
        case 'Escape':
          setSelected(new Set());
          setShowShortcuts(false);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [actionable, confirmRemove, focusIndex, focusRow, requestDecision, router, selectedIds, toggleSelected]);

  const firstOpen = [...items]
    .filter((item) => isOpenStatus(item.status))
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || b.reporters - a.reporters)[0];
  const filtersActive = search.trim() !== '' || typeFilter !== 'All' || severityFilter !== 'All';
  const removeTargets = confirmRemove ? items.filter((item) => confirmRemove.includes(item.id)) : [];

  return (
    <PortalShell
      portal="admin"
      breadcrumbs={[{ label: 'Trust & safety' }, { label: 'Content moderation' }]}
      topBarActions={
        <button
          type="button"
          onClick={() => setShowShortcuts((value) => !value)}
          aria-expanded={showShortcuts}
          className="hidden h-10 items-center gap-2 rounded-xl px-3 text-[13px] text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface md:flex"
        >
          <Icon name="keyboard" className="text-[20px]" />
          Shortcuts
          <Kbd>?</Kbd>
        </button>
      }
    >
      <PageHeading
        eyebrow="Trust & safety"
        title="Moderation queue"
        description="Reviews, photos and listing edits that travellers or the automated scan have flagged. Highest-risk items are sorted to the top."
        actions={
          firstOpen ? (
            <Link
              href={`/admin/content-moderation/${encodeURIComponent(firstOpen.id)}`}
              className="press group inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary"
            >
              Start reviewing
              <Icon name="arrow_forward" className="text-[18px] transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : undefined
        }
      />

      {/* Stats strip */}
      <section
        aria-label="Queue summary"
        className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-outline-variant/70 bg-outline-variant/70 animate-fade-up md:grid-cols-4"
        style={{ animationDelay: '120ms' }}
      >
        <Stat label="Awaiting review" value={openItems.length} note={`${reportersOpen} traveller reports`} />
        <Stat
          label="High severity"
          value={highSeverityOpen}
          note={highSeverityOpen ? 'Clear these first' : 'None outstanding'}
          accent={highSeverityOpen > 0}
        />
        <Stat label="Resolved" value={resolvedCount} note="Approved or removed" />
        <Stat label="Oldest open" value={formatAge(oldestOpen)} note="Target: under 48h" />
      </section>

      {/* Shortcuts panel */}
      {showShortcuts && (
        <div className="mb-6 animate-slide-down rounded-2xl bg-ink p-5 text-white">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-secondary-container">Keyboard</p>
            <button
              type="button"
              onClick={() => setShowShortcuts(false)}
              aria-label="Close shortcuts"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
            >
              <Icon name="close" className="text-[18px]" />
            </button>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] text-white/75 sm:grid-cols-4">
            {[
              ['J / K', 'Next / previous'],
              ['X', 'Select item'],
              ['A', 'Approve'],
              ['R', 'Remove'],
              ['E', 'Escalate'],
              ['O / Enter', 'Open review'],
              ['/', 'Search'],
              ['Esc', 'Clear selection'],
            ].map(([keys, label]) => (
              <div key={label} className="flex items-center gap-2">
                <dt className="flex gap-1">
                  {keys.split(' / ').map((key) => (
                    <Kbd key={key} dark>
                      {key}
                    </Kbd>
                  ))}
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <FilterTabs tab={tab} counts={tabCounts} onChange={setTab} />
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">Search the queue</span>
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search attraction, member, reason"
            className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-10 pr-10 text-[14px] transition placeholder:text-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
            <Kbd>/</Kbd>
          </span>
        </label>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="hide-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {TYPE_FILTERS.map((option) => {
            const active = typeFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter(option.value)}
                className={`press shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-on-surface/30 hover:text-on-surface'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-[13px] text-on-surface-variant">
            <span className="hidden sm:inline">Severity</span>
            <select
              value={severityFilter}
              onChange={(event) => setSeverityFilter(event.target.value as 'All' | Severity)}
              aria-label="Filter by severity"
              className="rounded-lg border border-outline-variant bg-surface-container-lowest py-1.5 pl-2.5 pr-8 text-[13px] font-medium text-on-surface focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            >
              <option value="All">Any</option>
              <option value="High Risk">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-[13px] text-on-surface-variant">
            <span className="hidden sm:inline">Sort</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              aria-label="Sort queue"
              className="rounded-lg border border-outline-variant bg-surface-container-lowest py-1.5 pl-2.5 pr-8 text-[13px] font-medium text-on-surface focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            >
              <option value="severity">Priority</option>
              <option value="oldest">Oldest first</option>
              <option value="newest">Newest first</option>
            </select>
          </label>
        </div>
      </div>

      {/* Queue list */}
      <section
        aria-label="Moderation items"
        className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest"
      >
        <div className="flex items-center gap-3 border-b border-outline-variant/70 bg-surface-container-low/60 px-4 py-2.5 sm:px-5">
          <Checkbox
            checked={allSelected}
            indeterminate={selectedIds.length > 0 && !allSelected}
            onChange={toggleAll}
            label={allSelected ? 'Deselect all items' : 'Select all visible items'}
            disabled={actionable.length === 0}
          />
          <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-outline">
            {selectedIds.length > 0 ? (
              <span className="text-on-surface">{selectedIds.length} selected</span>
            ) : (
              <>
                <span className="tabular">{actionable.length}</span> {actionable.length === 1 ? 'item' : 'items'}
              </>
            )}
          </p>
          <p className="ml-auto hidden items-center gap-1.5 text-[12px] text-outline md:flex">
            <Kbd>J</Kbd>
            <Kbd>K</Kbd> to move
            <span className="mx-1 text-outline-variant">·</span>
            <Kbd>X</Kbd> to select
          </p>
        </div>

        {visibleItems.length > 0 ? (
          <ul className="stagger divide-y divide-outline-variant/60">
            {visibleItems.map((item, index) => (
              <QueueRow
                key={item.id}
                item={item}
                index={index}
                leaving={leaving.has(item.id)}
                selected={selected.has(item.id)}
                focused={actionable[focusIndex]?.id === item.id}
                linkRef={(node) => {
                  if (node) rowLinks.current.set(item.id, node);
                  else rowLinks.current.delete(item.id);
                }}
                onFocus={() => {
                  const position = actionable.findIndex((entry) => entry.id === item.id);
                  if (position !== -1) setFocusIndex(position);
                }}
                onToggle={() => toggleSelected(item.id)}
                onDecision={(status) => requestDecision([item.id], status)}
              />
            ))}
          </ul>
        ) : tab === 'open' && !filtersActive ? (
          <QueueClear />
        ) : (
          <NoMatches
            onReset={() => {
              setSearch('');
              setTypeFilter('All');
              setSeverityFilter('All');
            }}
            canReset={filtersActive}
          />
        )}
      </section>

      <p className="mt-4 text-[12px] leading-relaxed text-outline">
        Decisions are stored on this device for the demo. Removed content is hidden from the attraction page and the
        contributor is notified with the reason you select on the review page.
      </p>

      {/* Bulk action bar */}
      <div
        aria-hidden={selectedIds.length === 0}
        className={`fixed inset-x-3 bottom-4 z-50 mx-auto max-w-xl transition-all duration-500 ease-out-expo sm:bottom-6 lg:left-64 lg:right-0 ${
          selectedIds.length > 0 ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[140%] opacity-0'
        }`}
      >
        <div className="flex items-center gap-2 rounded-2xl bg-ink p-2 pl-4 text-white shadow-lift">
          <p className="mr-auto text-[14px]">
            <span className="tabular font-semibold">{selectedIds.length}</span>
            <span className="text-white/60"> selected</span>
          </p>
          <BulkButton icon="check" label="Approve" hint="A" onClick={() => requestDecision(selectedIds, 'Approved')} />
          <BulkButton icon="flag" label="Escalate" hint="E" onClick={() => requestDecision(selectedIds, 'Escalated')} />
          <BulkButton
            icon="delete"
            label="Remove"
            hint="R"
            danger
            onClick={() => requestDecision(selectedIds, 'Rejected')}
          />
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            aria-label="Clear selection"
            tabIndex={selectedIds.length ? 0 : -1}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmRemove !== null}
        tone="danger"
        icon="delete"
        title={removeTargets.length > 1 ? `Remove ${removeTargets.length} items?` : 'Remove this content?'}
        description={
          removeTargets.length === 1 ? (
            <>
              <span className="font-medium text-on-surface">{removeTargets[0].contributor}</span>’s{' '}
              {removeTargets[0].type.toLowerCase()} on {removeTargets[0].attraction} will be hidden and they’ll be notified.
            </>
          ) : (
            'Each item will be hidden from its attraction page and the contributors will be notified.'
          )
        }
        confirmLabel={removeTargets.length > 1 ? `Remove ${removeTargets.length}` : 'Remove content'}
        onClose={() => setConfirmRemove(null)}
        onConfirm={() => {
          if (confirmRemove) decide(confirmRemove, 'Rejected');
          setConfirmRemove(null);
        }}
      />

      <ToastViewport toasts={toasts} onDismiss={dismiss} raised={selectedIds.length > 0} />
    </PortalShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Pieces                                                             */
/* ------------------------------------------------------------------ */

export function formatAge(minutes: number) {
  if (minutes <= 0) return '—';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h`;
  return `${Math.round(minutes / (60 * 24))}d`;
}

function Stat({ label, value, note, accent = false }: { label: string; value: number | string; note: string; accent?: boolean }) {
  return (
    <div className="bg-surface-container-lowest p-4 sm:p-5">
      <p className="text-[12px] font-medium text-on-surface-variant">{label}</p>
      <p
        className={`mt-1.5 font-display text-[30px] font-medium leading-none tracking-tight tabular md:text-[34px] ${
          accent ? 'text-error' : 'text-on-surface'
        }`}
      >
        {value}
      </p>
      <p className="mt-2 text-[12px] text-outline">{note}</p>
    </div>
  );
}

function FilterTabs({ tab, counts, onChange }: { tab: Tab; counts: Record<Tab, number>; onChange: (tab: Tab) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const measure = () => {
      const node = listRef.current?.querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`);
      if (node) setIndicator({ left: node.offsetLeft, width: node.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [tab, counts]);

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = TABS.findIndex((entry) => entry.id === tab);
    const next = TABS[(index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    onChange(next.id);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-tab="${next.id}"]`)?.focus();
  };

  return (
    <div className="hide-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div
        ref={listRef}
        role="tablist"
        aria-label="Queue status"
        onKeyDown={onKeyDown}
        className="relative flex w-max gap-1 border-b border-outline-variant/70"
      >
        {TABS.map((entry) => {
          const active = entry.id === tab;
          return (
            <button
              key={entry.id}
              data-tab={entry.id}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(entry.id)}
              className={`flex items-center gap-2 rounded-t-lg px-3 pb-3 pt-2 text-[14px] font-medium transition-colors focus:outline-none focus-visible:bg-surface-container ${
                active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {entry.label}
              <span
                className={`tabular min-w-[22px] rounded-full px-1.5 py-0.5 text-center text-[11px] font-semibold transition-colors ${
                  active
                    ? entry.id === 'open' && counts.open > 0
                      ? 'bg-clay text-white'
                      : 'bg-ink text-white'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                {counts[entry.id]}
              </span>
            </button>
          );
        })}
        {indicator && (
          <span
            aria-hidden="true"
            className="absolute -bottom-px h-[2px] rounded-full bg-ink transition-all duration-500 ease-out-expo"
            style={{ left: indicator.left, width: indicator.width }}
          />
        )}
      </div>
    </div>
  );
}

function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center ${disabled ? 'opacity-40' : 'cursor-pointer'}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        aria-label={label}
        ref={(node) => {
          if (node) node.indeterminate = indeterminate;
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border transition-all duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20 ${
          checked || indeterminate
            ? 'border-ink bg-ink text-white'
            : 'border-outline bg-surface-container-lowest hover:border-on-surface'
        }`}
      >
        {(checked || indeterminate) && (
          <Icon name={indeterminate ? 'remove' : 'check'} className="animate-scale-in text-[14px] font-bold" />
        )}
      </span>
    </label>
  );
}

function QueueRow({
  item,
  index,
  leaving,
  selected,
  focused,
  linkRef,
  onFocus,
  onToggle,
  onDecision,
}: {
  item: ModerationItem;
  index: number;
  leaving: boolean;
  selected: boolean;
  focused: boolean;
  linkRef: (node: HTMLAnchorElement | null) => void;
  onFocus: () => void;
  onToggle: () => void;
  onDecision: (status: ModerationDecision) => void;
}) {
  const closed = isClosedStatus(item.status);
  const meta = statusMeta[item.status];
  const href = `/admin/content-moderation/${encodeURIComponent(item.id)}`;

  return (
    <li
      style={{ ['--i' as string]: Math.min(index, 8) }}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out-quart ${
        leaving ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
      }`}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={`group relative flex gap-3 px-4 py-4 transition-[background-color,transform] duration-300 sm:gap-4 sm:px-5 ${
            leaving ? 'translate-x-6' : ''
          } ${selected ? 'bg-primary/[0.05]' : focused ? 'bg-surface-container-low' : 'hover:bg-surface-container-low'}`}
        >
          {/* focus / selection rail */}
          <span
            aria-hidden="true"
            className={`absolute inset-y-2 left-0 w-[3px] rounded-r-full transition-all duration-300 ${
              selected ? 'bg-primary' : focused ? 'bg-ink' : 'scale-y-0 bg-transparent'
            }`}
          />

          <div className="flex flex-col items-center gap-3 pt-0.5">
            <Checkbox
              checked={selected}
              onChange={onToggle}
              label={`Select ${item.attraction} ${item.type.toLowerCase()}`}
              disabled={closed || leaving}
            />
          </div>

          {/* Thumbnail */}
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface-container sm:h-16 sm:w-16">
            {item.image ? (
              <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
            ) : item.portrait ? (
              <img src={item.portrait} alt="" loading="lazy" className="h-full w-full object-cover" />
            ) : (
              <span className={`flex h-full w-full items-center justify-center font-display text-[18px] font-medium ${item.avatar}`}>
                {item.initials}
              </span>
            )}
            <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-md bg-ink/80 text-white">
              <Icon name={typeIcon[item.type]} className="text-[13px]" />
            </span>
          </div>

          {/* Body */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                ref={linkRef}
                href={href}
                onFocus={onFocus}
                className="truncate text-[15px] font-semibold text-on-surface after:absolute after:inset-0 after:content-[''] focus:outline-none"
              >
                {item.attraction}
              </Link>
              <span className="text-[13px] text-outline">
                {item.type} · <span className="tabular">{item.id}</span>
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[14px] leading-relaxed text-on-surface-variant">{item.snippet}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px] text-on-surface-variant">
              <span className="flex flex-wrap gap-1.5">
                {item.reasons.map((reason) => (
                  <span
                    key={reason}
                    className={`rounded-md px-1.5 py-0.5 font-medium ${
                      item.severity === 'High Risk' ? 'bg-error/[0.08] text-error' : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {reason}
                  </span>
                ))}
              </span>
              <span className="flex items-center gap-1">
                <Icon name={item.reporters ? 'group' : 'smart_toy'} className="text-[15px] text-outline" />
                {item.reporters ? (
                  <>
                    <span className="tabular">{item.reporters}</span> {item.reporters === 1 ? 'report' : 'reports'}
                  </>
                ) : (
                  'Auto-flag'
                )}
              </span>
              <span className="text-outline">
                {item.contributor} · {item.reportedAt}
              </span>
            </div>
          </div>

          {/* Right column */}
          <div className="flex shrink-0 flex-col items-end justify-between gap-3">
            <div className="flex items-center gap-3">
              <SeverityMeter level={item.severity} />
              <span className="hidden sm:inline-flex">
                <Pill tone={meta.tone} live={item.status === 'Flagged'}>
                  {meta.label}
                </Pill>
              </span>
            </div>
            <span className="tabular text-[12px] text-outline sm:hidden">{formatAge(item.ageMinutes)}</span>
            {!closed && (
              <div className="relative z-10 flex items-center gap-0.5 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <RowAction icon="check" label={`Approve ${item.attraction} ${item.type.toLowerCase()}`} onClick={() => onDecision('Approved')} tone="primary" />
                <RowAction
                  icon="flag"
                  label={`Escalate ${item.attraction} ${item.type.toLowerCase()}`}
                  onClick={() => onDecision('Escalated')}
                  tone="warning"
                  disabled={item.status === 'Escalated'}
                />
                <RowAction icon="delete" label={`Remove ${item.attraction} ${item.type.toLowerCase()}`} onClick={() => onDecision('Rejected')} tone="danger" />
              </div>
            )}
            {closed && (
              <span className="sm:hidden">
                <Pill tone={meta.tone}>{meta.label}</Pill>
              </span>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

function RowAction({
  icon,
  label,
  onClick,
  tone,
  disabled = false,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  tone: 'primary' | 'danger' | 'warning';
  disabled?: boolean;
}) {
  const hover =
    tone === 'primary' ? 'hover:bg-primary/10 hover:text-primary' : tone === 'danger' ? 'hover:bg-error/10 hover:text-error' : 'hover:bg-secondary-container/30 hover:text-secondary';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`press flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors disabled:pointer-events-none disabled:opacity-30 ${hover}`}
    >
      <Icon name={icon} className="text-[19px]" />
    </button>
  );
}

function BulkButton({
  icon,
  label,
  hint,
  onClick,
  danger = false,
}: {
  icon: string;
  label: string;
  hint: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition-colors ${
        danger ? 'bg-error/90 text-white hover:bg-error' : 'bg-white/10 text-white hover:bg-white/20'
      }`}
    >
      <Icon name={icon} className="text-[18px]" />
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
      <span className="ml-0.5 hidden md:inline-flex">
        <Kbd dark>{hint}</Kbd>
      </span>
    </button>
  );
}

function QueueClear() {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center animate-fade-up">
      <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon name="done_all" className="text-[30px]" />
      </span>
      <h2 className="mt-5 font-display text-[26px] font-medium tracking-tight text-on-surface">Queue clear</h2>
      <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-on-surface-variant">
        Nothing is waiting for a decision. New traveller reports usually arrive after the evening rush at Kakum and Cape
        Coast — check back then.
      </p>
      <div className="kente-rule mt-8 w-24 rounded-full" />
    </div>
  );
}

function NoMatches({ onReset, canReset }: { onReset: () => void; canReset: boolean }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Icon name="filter_alt_off" className="text-[30px] text-outline" />
      <p className="mt-3 text-[15px] font-semibold text-on-surface">Nothing matches this view</p>
      <p className="mt-1 text-[14px] text-on-surface-variant">Try another tab, or loosen the type and severity filters.</p>
      {canReset && (
        <button
          type="button"
          onClick={onReset}
          className="press mt-5 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13px] font-medium hover:border-on-surface/30"
        >
          Reset filters
        </button>
      )}
    </div>
  );
}
