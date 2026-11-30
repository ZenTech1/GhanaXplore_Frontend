'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '@/lib/auth/session';
import { getApiErrorMessage } from '@/lib/api/client';
import { adminApi, type IdentityVerification } from '@/lib/api/admin';
import { PortalShell, PageHeading } from '@/components/portal/PortalShell';
import { ConfirmDialog, Icon, Pill, ToastViewport, useOverlay, useToasts, type Tone } from './moderation/ui';
import {
  getRegion,
  initialApplications,
  type Application,
  type ApplicationDocument,
  type ApplicationStatus,
  type ApplicationType,
  type DocumentStatus,
  type RiskFlag,
  type VerificationTier,
} from './verification/data';

type Decision = 'Approved' | 'Rejected' | 'Info Requested';

const STAGES: { status: ApplicationStatus; label: string; hint: string }[] = [
  { status: 'Pending', label: 'Submitted', hint: 'Not yet opened' },
  { status: 'Under Review', label: 'In review', hint: 'Checks running' },
  { status: 'Info Requested', label: 'Awaiting applicant', hint: 'More info asked' },
  { status: 'Approved', label: 'Approved', hint: 'Listed on GhanaXplore' },
  { status: 'Rejected', label: 'Declined', hint: 'Closed' },
];

const statusTone: Record<ApplicationStatus, Tone> = {
  Pending: 'neutral',
  'Under Review': 'warning',
  'Info Requested': 'info',
  Approved: 'success',
  Rejected: 'danger',
};

const statusLabel: Record<ApplicationStatus, string> = {
  Pending: 'Submitted',
  'Under Review': 'In review',
  'Info Requested': 'Awaiting applicant',
  Approved: 'Approved',
  Rejected: 'Declined',
};

const isOpen = (status: ApplicationStatus) => status !== 'Approved' && status !== 'Rejected';

const REJECT_REASONS = [
  'Identity could not be verified',
  'Licence invalid or expired',
  'Linked to a previously de-listed business',
  'Incomplete application after reminder',
];

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function AdminOperatorVerification() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [identityDetails, setIdentityDetails] = useState<IdentityVerification | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All Types' | ApplicationType>('All Types');
  const [tierFilter, setTierFilter] = useState<'All Tiers' | VerificationTier>('All Tiers');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [stageFilter, setStageFilter] = useState<'All' | ApplicationStatus>('All');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<Decision | null>(null);
  const [message, setMessage] = useState('');
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0]);
  const [sessionDecisions, setSessionDecisions] = useState<Record<string, string>>({});
  const { toasts, push, dismiss } = useToasts();

  const regions = useMemo(
    () => [...new Set(applications.map((application) => getRegion(application.location)))],
    [applications],
  );

  const stageCounts = useMemo(() => {
    const counts = {} as Record<ApplicationStatus, number>;
    STAGES.forEach((stage) => {
      counts[stage.status] = applications.filter((application) => application.status === stage.status).length;
    });
    return counts;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return applications.filter((application) => {
      const matchesQuery =
        !normalizedQuery ||
        [application.name, application.location, application.id, application.type, application.specialty]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesType = typeFilter === 'All Types' || application.type === typeFilter;
      const matchesTier = tierFilter === 'All Tiers' || application.tier === tierFilter;
      const matchesRegion = regionFilter === 'All Regions' || getRegion(application.location) === regionFilter;
      const matchesStage = stageFilter === 'All' || application.status === stageFilter;
      return matchesQuery && matchesType && matchesTier && matchesRegion && matchesStage;
    });
  }, [applications, query, regionFilter, stageFilter, tierFilter, typeFilter]);

  const selectedApplication =
    filteredApplications.find((application) => application.id === selectedId) ?? filteredApplications[0] ?? null;
  const openCount = applications.filter((application) => isOpen(application.status)).length;

  useOverlay(drawerOpen && pendingDecision === null, () => setDrawerOpen(false));

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setLoadError('Sign in with an administrator account to review provider applications.');
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    adminApi
      .providerReviewQueue(token, { page: 1, per_page: 100 })
      .then((result) => {
        if (!active) return;
        const mapped = result.items.map((user): Application => {
          const name = [user.first_name, user.middle_name, user.last_name].filter(Boolean).join(' ') || user.email || user.id;
          const accountReview = typeof user.account_review_status === 'string' ? user.account_review_status : 'Pending';
          return {
            id: user.id,
            name,
            location: typeof user.region === 'string' ? user.region : 'Region unavailable',
            type: user.role === 'guide' ? 'Independent Guide' : 'Tour Operator',
            applied: 'Provider review queue',
            submittedAgo: 'Pending account review',
            status: accountReview.toLowerCase() === 'approved' ? 'Approved' : accountReview.toLowerCase() === 'declined' ? 'Rejected' : 'Pending',
            initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'OP',
            tier: 'Silver',
            cardId: 'Identity verification',
            certification: 'Persona',
            portrait: '',
            cardImage: '',
            legalForm: 'Provider identity',
            specialty: 'Identity and account review',
            yearsActive: 0,
            phone: typeof user.phone_number === 'string' ? user.phone_number : 'Unavailable',
            email: typeof user.email === 'string' ? user.email : 'Unavailable',
            documents: [],
            risks: [],
          };
        });
        setApplications(mapped);
        setSelectedId((current) => current || mapped[0]?.id || '');
        setLoadError('');
      })
      .catch((error) => {
        if (active) setLoadError(getApiErrorMessage(error, 'Unable to load the provider review queue.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Close the drawer if the viewport grows to the split layout.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1280px)');
    const onChange = () => media.matches && setDrawerOpen(false);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  function openApplication(id: string) {
    setSelectedId(id);
    setIdentityDetails(null);
    const token = getAccessToken();
    if (token) {
      adminApi.getIdentityVerification(token, id).then(setIdentityDetails).catch((error) => {
        push(getApiErrorMessage(error, 'Unable to load identity verification details.'), 'danger');
      });
    }
    if (!window.matchMedia('(min-width: 1280px)').matches) setDrawerOpen(true);
  }

  function requestDecision(decision: Decision) {
    if (!selectedApplication) return;
    if (decision === 'Info Requested') {
      push('Requesting more information is not supported by the documented API.', 'neutral');
      return;
    }
    setMessage('');
    setPendingDecision(decision);
  }

  async function decideApplication(decision: Decision) {
    if (!selectedApplication) return;
    const target = selectedApplication;
    const token = getAccessToken();
    if (!token) {
      push('Your administrator session has ended. Sign in again.', 'danger');
      return;
    }
    if (decision === 'Info Requested') return;
    try {
      await adminApi.accountReview(
        token,
        target.id,
        decision === 'Approved' ? 'approved' : 'declined',
        decision === 'Rejected' ? rejectReason : '',
      );
      setApplications((current) => current.filter((application) => application.id !== target.id));
      setSessionDecisions((current) => ({
        ...current,
        [target.id]: decision === 'Rejected' ? `Declined: ${rejectReason}` : 'Approved',
      }));
      setPendingDecision(null);
      push(decision === 'Approved' ? `${target.name} approved.` : `${target.name} declined.`, decision === 'Rejected' ? 'danger' : 'success');
    } catch (error) {
      push(getApiErrorMessage(error, 'Unable to submit the account review decision.'), 'danger');
      return;
    }

    const nextApplication = filteredApplications.find(
      (application) =>
        application.id !== target.id && (application.status === 'Pending' || application.status === 'Under Review'),
    );
    if (nextApplication) setSelectedId(nextApplication.id);
    else setDrawerOpen(false);
  }

  async function shareApplication(application: Application) {
    const shareData = {
      title: `GTA verification: ${application.name}`,
      text: `Review ${application.name}'s ${application.type.toLowerCase()} application (Ref: ${application.id}).`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        push(`Application for ${application.name} shared.`, 'success');
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        push('Unable to share this application. Please try again.', 'danger');
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      push('Application link copied.', 'success');
    } catch {
      push('Sharing is unavailable in this browser.', 'danger');
    }
  }

  const unverifiedDocs = selectedApplication
    ? selectedApplication.documents.filter((doc) => doc.status !== 'verified').length
    : 0;
  const filtersActive =
    query.trim() !== '' || typeFilter !== 'All Types' || tierFilter !== 'All Tiers' || regionFilter !== 'All Regions' || stageFilter !== 'All';

  const panel = selectedApplication && (
    <ApplicantPanel
      application={selectedApplication}
      sessionNote={sessionDecisions[selectedApplication.id]}
      onDecision={requestDecision}
      onShare={() => void shareApplication(selectedApplication)}
    />
  );

  return (
    <PortalShell portal="admin" breadcrumbs={[{ label: 'Operator verification' }]}>
      <PageHeading
        eyebrow="Operator onboarding"
        title="Verification"
        description="Guides and tour operators applying to sell on GhanaXplore. Check identity, licences and insurance before anything goes live."
        actions={
          <button
            type="button"
            disabled
            title="CSV export is not supported by the API"
            className="press inline-flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
          >
            <Icon name="download" className="text-[18px]" />
            Export list
          </button>
        }
      />

      {/* Pipeline */}
      <section aria-label="Verification pipeline" className="mb-8 animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="hide-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ol className="flex min-w-max overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest sm:min-w-0">
            {STAGES.map((stage, index) => {
              const active = stageFilter === stage.status;
              return (
                <li key={stage.status} className="relative flex-1">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStageFilter(active ? 'All' : stage.status)}
                    className={`group relative flex h-full w-full min-w-[150px] flex-col items-start px-4 py-4 text-left transition-colors sm:px-5 ${
                      active ? 'bg-ink text-white' : 'hover:bg-surface-container-low'
                    }`}
                  >
                    <span className={`text-[12px] font-medium ${active ? 'text-white/70' : 'text-on-surface-variant'}`}>
                      <span className="tabular mr-1.5 text-outline">{String(index + 1).padStart(2, '0')}</span>
                      {stage.label}
                    </span>
                    <span
                      className={`tabular mt-1 font-display text-[30px] font-medium leading-none tracking-tight ${
                        active ? 'text-white' : stage.status === 'Rejected' ? 'text-on-surface-variant' : 'text-on-surface'
                      }`}
                    >
                      {stageCounts[stage.status]}
                    </span>
                    <span className={`mt-1.5 text-[12px] ${active ? 'text-white/60' : 'text-outline'}`}>{stage.hint}</span>
                  </button>
                  {index < STAGES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-outline-variant/70 bg-surface-container-lowest text-outline"
                    >
                      <Icon name="chevron_right" className="text-[16px]" />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
        <p className="mt-3 text-[13px] text-on-surface-variant">
          <span className="tabular font-semibold text-on-surface">{openCount}</span> open applications
          {stageFilter !== 'All' && (
            <>
              {' · '}
              <button type="button" onClick={() => setStageFilter('All')} className="link-underline font-medium text-primary">
                Show all stages
              </button>
            </>
          )}
        </p>
      </section>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">Search applications</span>
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, reference or speciality"
            className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-10 pr-4 text-[14px] transition placeholder:text-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
          />
        </label>
        <div className="flex gap-2">
          <select
            aria-label="Filter by application type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as 'All Types' | ApplicationType)}
            className="min-w-0 flex-1 rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-3 pr-8 text-[14px] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 lg:flex-none"
          >
            <option value="All Types">All types</option>
            <option value="Independent Guide">Independent guides</option>
            <option value="Tour Operator">Tour operators</option>
          </select>
          <select
            aria-label="Filter by verification tier"
            value={tierFilter}
            onChange={(event) => setTierFilter(event.target.value as 'All Tiers' | VerificationTier)}
            className="min-w-0 flex-1 rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-3 pr-8 text-[14px] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 lg:flex-none"
          >
            <option value="All Tiers">All tiers</option>
            <option value="Platinum">Platinum</option>
            <option value="Gold">Gold</option>
            <option value="Silver">Silver</option>
          </select>
        </div>
        <div className="hide-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:ml-auto lg:px-0">
          {['All Regions', ...regions].map((region) => {
            const active = regionFilter === region;
            return (
              <button
                key={region}
                type="button"
                aria-pressed={active}
                onClick={() => setRegionFilter(region)}
                className={`press shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-on-surface/30 hover:text-on-surface'
                }`}
              >
                {region === 'All Regions' ? 'All regions' : region}
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="mb-4 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest px-5 py-8 text-center text-[14px] text-on-surface-variant">
          Loading provider review applications…
        </div>
      )}
      {!loading && loadError && (
        <div className="mb-4 rounded-2xl border border-error/20 bg-error/[0.06] px-5 py-4 text-[14px] text-error">
          {loadError}
        </div>
      )}
      {!loading && !loadError && identityDetails && (
        <div className="mb-4 rounded-2xl border border-primary/20 bg-primary/[0.04] px-5 py-3 text-[13px] text-on-surface-variant">
          Identity verification: <span className="font-medium text-on-surface">
            {typeof identityDetails.identity_verification_status === 'string'
              ? identityDetails.identity_verification_status
              : typeof identityDetails.verification_status === 'string'
                ? identityDetails.verification_status
                : 'Status unavailable'}
          </span>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Applicant list */}
        <section
          aria-label="Applications"
          className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest"
        >
          <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_110px_150px_20px] gap-4 border-b border-outline-variant/70 bg-surface-container-low/60 px-5 py-3 text-[12px] font-medium uppercase tracking-[0.12em] text-outline md:grid">
            <span>Applicant</span>
            <span>Documents</span>
            <span>Applied</span>
            <span>Status</span>
            <span />
          </div>
          {filteredApplications.length > 0 ? (
            <ul className="stagger divide-y divide-outline-variant/60">
              {filteredApplications.map((application, index) => (
                <ApplicantRow
                  key={application.id}
                  application={application}
                  index={index}
                  selected={selectedApplication?.id === application.id}
                  onOpen={() => openApplication(application.id)}
                />
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <Icon name={filtersActive ? 'filter_alt_off' : 'task_alt'} className="text-[30px] text-outline" />
              <p className="mt-3 text-[15px] font-semibold text-on-surface">
                {filtersActive ? 'No applications match' : 'No applications waiting'}
              </p>
              <p className="mt-1 text-[14px] text-on-surface-variant">
                {filtersActive ? 'Try a different stage, region or search term.' : 'New applications appear here as they’re submitted.'}
              </p>
              {filtersActive && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setTypeFilter('All Types');
                    setTierFilter('All Tiers');
                    setRegionFilter('All Regions');
                    setStageFilter('All');
                  }}
                  className="press mt-5 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13px] font-medium hover:border-on-surface/30"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}
        </section>

        {/* Detail panel (xl+) */}
        <aside className="sticky top-24 hidden max-h-[calc(100vh-7rem)] xl:flex">
          {panel ? (
            <div key={selectedApplication?.id} className="flex min-h-0 w-full animate-slide-in-right">
              {panel}
            </div>
          ) : (
            <div className="flex w-full items-center justify-center rounded-2xl border border-dashed border-outline-variant p-10 text-center text-[14px] text-on-surface-variant">
              Select an application to review it here.
            </div>
          )}
        </aside>
      </div>

      {/* Drawer (below xl) */}
      {drawerOpen && selectedApplication && (
        <div className="fixed inset-0 z-[80] xl:hidden" role="dialog" aria-modal="true" aria-label={`Application from ${selectedApplication.name}`}>
          <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-full animate-slide-in-right flex-col bg-background shadow-lift sm:w-[460px]">
            <div className="flex items-center justify-between border-b border-outline-variant/70 px-4 py-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-1 rounded-xl px-2 py-2 text-[14px] font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              >
                <Icon name="arrow_back" className="text-[20px]" />
                Applications
              </button>
              <span className="tabular text-[12px] text-outline">{selectedApplication.id}</span>
            </div>
            <div key={selectedApplication.id} className="flex min-h-0 flex-1 animate-fade-in">
              <ApplicantPanel
                application={selectedApplication}
                sessionNote={sessionDecisions[selectedApplication.id]}
                onDecision={requestDecision}
                onShare={() => void shareApplication(selectedApplication)}
                bare
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirm */}
      <ConfirmDialog
        open={pendingDecision !== null && selectedApplication !== null}
        tone={pendingDecision === 'Rejected' ? 'danger' : pendingDecision === 'Info Requested' ? 'warning' : 'primary'}
        icon={pendingDecision === 'Rejected' ? 'block' : pendingDecision === 'Info Requested' ? 'mail' : 'verified'}
        title={
          pendingDecision === 'Approved'
            ? `Approve ${selectedApplication?.name}?`
            : pendingDecision === 'Rejected'
              ? `Decline ${selectedApplication?.name}?`
              : 'Ask for more information'
        }
        description={
          pendingDecision === 'Approved' ? (
            unverifiedDocs > 0 ? (
              <>
                <span className="font-medium text-error">
                  {unverifiedDocs} {unverifiedDocs === 1 ? 'document isn’t' : 'documents aren’t'} verified yet.
                </span>{' '}
                Approving now lists them with a “documents pending” note until the checks clear.
              </>
            ) : (
              'All documents are verified. Their listings will go live and they’ll receive the GTA Verified badge.'
            )
          ) : pendingDecision === 'Rejected' ? (
            'They’ll be emailed the reason below and can re-apply after 90 days.'
          ) : (
            `We’ll email ${selectedApplication?.email} and pause the clock until they reply.`
          )
        }
        confirmLabel={
          pendingDecision === 'Approved' ? 'Approve' : pendingDecision === 'Rejected' ? 'Decline application' : 'Send request'
        }
        onClose={() => setPendingDecision(null)}
        onConfirm={() => pendingDecision && decideApplication(pendingDecision)}
      >
        {pendingDecision === 'Rejected' && (
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-on-surface">Reason</span>
            <select
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-[14px] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            >
              {REJECT_REASONS.map((reason) => (
                <option key={reason}>{reason}</option>
              ))}
            </select>
          </label>
        )}
        {pendingDecision === 'Info Requested' && (
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-on-surface">Message to applicant</span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              className="w-full resize-none rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-3 text-[14px] leading-relaxed focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
          </label>
        )}
      </ConfirmDialog>

      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </PortalShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Row                                                                */
/* ------------------------------------------------------------------ */

function DocProgress({ documents, compact = false }: { documents: ApplicationDocument[]; compact?: boolean }) {
  const verified = documents.filter((doc) => doc.status === 'verified').length;
  const problems = documents.filter((doc) => doc.status === 'missing' || doc.status === 'expired').length;
  return (
    <span className="flex min-w-0 flex-col gap-1.5">
      <span className="flex gap-1" aria-hidden="true">
        {documents.map((doc) => (
          <span
            key={doc.name}
            className={`h-1.5 ${compact ? 'w-4' : 'flex-1'} rounded-full ${
              doc.status === 'verified'
                ? 'bg-primary'
                : doc.status === 'pending'
                  ? 'bg-secondary-container'
                  : 'bg-error/60'
            }`}
          />
        ))}
      </span>
      <span className="text-[12px] text-on-surface-variant">
        <span className="tabular font-medium text-on-surface">
          {verified}/{documents.length}
        </span>{' '}
        verified{problems > 0 && <span className="text-error"> · {problems} missing</span>}
      </span>
    </span>
  );
}

function ApplicantRow({
  application,
  index,
  selected,
  onOpen,
}: {
  application: Application;
  index: number;
  selected: boolean;
  onOpen: () => void;
}) {
  const highRisk = application.risks.some((risk) => risk.level === 'high');
  return (
    <li style={{ ['--i' as string]: index }}>
      <button
        type="button"
        onClick={onOpen}
        aria-current={selected ? 'true' : undefined}
        className={`group relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-4 text-left transition-colors focus:outline-none focus-visible:bg-surface-container-low sm:px-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_110px_150px_20px] ${
          selected ? 'hover:bg-surface-container-low xl:bg-primary/[0.05]' : 'hover:bg-surface-container-low'
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-primary transition-transform duration-300 ${
            selected ? 'scale-y-100' : 'scale-y-0'
          } hidden xl:block`}
        />
        <span className="flex min-w-0 items-center gap-3">
          <span className="relative shrink-0">
            <img src={application.portrait} alt="" loading="lazy" className="h-11 w-11 rounded-xl object-cover" />
            {highRisk && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-error text-white ring-2 ring-surface-container-lowest">
                <Icon name="priority_high" className="text-[11px]" />
              </span>
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold text-on-surface">{application.name}</span>
            <span className="block truncate text-[13px] text-on-surface-variant">
              {application.type} · {getRegion(application.location)}
            </span>
          </span>
        </span>

        <span className="md:hidden">
          <Pill tone={statusTone[application.status]} live={application.status === 'Under Review'}>
            {statusLabel[application.status]}
          </Pill>
        </span>

        <span className="col-span-2 flex items-center gap-4 md:col-span-1">
          <span className="min-w-0 flex-1">
            <DocProgress documents={application.documents} />
          </span>
          <span className="tabular shrink-0 text-[12px] text-outline md:hidden">{application.submittedAgo}</span>
        </span>

        <span className="hidden md:block">
          <span className="tabular block text-[13px] text-on-surface">{application.applied}</span>
          <span className="block text-[12px] text-outline">{application.submittedAgo}</span>
        </span>

        <span className="hidden md:block">
          <Pill tone={statusTone[application.status]} live={application.status === 'Under Review'}>
            {statusLabel[application.status]}
          </Pill>
        </span>

        <Icon
          name="chevron_right"
          className="hidden text-[20px] text-outline transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-on-surface md:block"
        />
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/*  Detail panel                                                       */
/* ------------------------------------------------------------------ */

const docStatusMeta: Record<DocumentStatus, { icon: string; label: string; className: string }> = {
  verified: { icon: 'check_circle', label: 'Verified', className: 'text-primary' },
  pending: { icon: 'schedule', label: 'Checking', className: 'text-secondary' },
  missing: { icon: 'radio_button_unchecked', label: 'Missing', className: 'text-error' },
  expired: { icon: 'event_busy', label: 'Expired', className: 'text-error' },
};

const riskStyles: Record<RiskFlag['level'], { tone: string; label: string }> = {
  high: { tone: 'border-error/30 bg-error/[0.05]', label: 'High' },
  medium: { tone: 'border-secondary-container/60 bg-secondary-container/10', label: 'Medium' },
  low: { tone: 'border-outline-variant bg-surface-container-low', label: 'Low' },
};

function ApplicantPanel({
  application,
  sessionNote,
  onDecision,
  onShare,
  bare = false,
}: {
  application: Application;
  sessionNote?: string;
  onDecision: (decision: Decision) => void;
  onShare: () => void;
  bare?: boolean;
}) {
  const [openDoc, setOpenDoc] = useState<string | null>(null);
  const open = isOpen(application.status);
  const verified = application.documents.filter((doc) => doc.status === 'verified').length;

  return (
    <div
      className={`flex min-h-0 w-full flex-col ${
        bare ? '' : 'overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-soft'
      }`}
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* Header */}
        <div className="border-b border-outline-variant/60 p-5">
          <div className="flex items-start gap-4">
            <img src={application.portrait} alt={`${application.name}`} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-[22px] font-medium leading-tight tracking-tight text-on-surface">
                {application.name}
              </h2>
              <p className="mt-0.5 text-[13px] text-on-surface-variant">
                {application.type} · {application.location}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <Pill tone={statusTone[application.status]} live={application.status === 'Under Review'}>
                  {statusLabel[application.status]}
                </Pill>
                <span className="inline-flex items-center gap-1 rounded-full border border-outline-variant px-2.5 py-1 text-[12px] font-medium text-on-surface-variant">
                  <Icon name="workspace_premium" className="text-[14px] text-secondary" />
                  {application.tier} tier
                </span>
              </div>
            </div>
            <button
              type="button"
              aria-label={`Share application for ${application.name}`}
              title="Share"
              onClick={onShare}
              className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            >
              <Icon name="ios_share" className="text-[19px]" />
            </button>
          </div>
          {sessionNote && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface-container-low px-3 py-2.5 text-[13px] text-on-surface-variant animate-fade-in">
              <Icon name="history" className="text-[16px]" />
              <span>
                <span className="font-medium text-on-surface">{sessionNote}</span> this session. Demo decisions aren’t sent to
                the verification API.
              </span>
            </p>
          )}
        </div>

        {/* Business */}
        <section className="border-b border-outline-variant/60 p-5" aria-labelledby={`biz-${application.id}`}>
          <h3 id={`biz-${application.id}`} className="mb-3 text-[15px] font-semibold text-on-surface">
            Business
          </h3>
          <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[13px]">
            <dt className="text-outline">Reference</dt>
            <dd className="tabular text-on-surface">{application.id}</dd>
            <dt className="text-outline">Legal form</dt>
            <dd className="text-on-surface">{application.legalForm}</dd>
            <dt className="text-outline">Speciality</dt>
            <dd className="text-on-surface">{application.specialty}</dd>
            <dt className="text-outline">Operating</dt>
            <dd className="text-on-surface">
              {application.yearsActive} {application.yearsActive === 1 ? 'year' : 'years'}
            </dd>
            <dt className="text-outline">Phone</dt>
            <dd className="tabular text-on-surface">{application.phone}</dd>
            <dt className="text-outline">Email</dt>
            <dd className="truncate text-on-surface">{application.email}</dd>
            <dt className="text-outline">Applied</dt>
            <dd className="text-on-surface">{application.applied}</dd>
          </dl>
        </section>

        {/* Documents */}
        <section className="border-b border-outline-variant/60 p-5" aria-labelledby={`docs-${application.id}`}>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 id={`docs-${application.id}`} className="text-[15px] font-semibold text-on-surface">
              Documents
            </h3>
            <span className="tabular text-[12px] text-on-surface-variant">
              {verified} of {application.documents.length} verified
            </span>
          </div>
          <div className="mb-4 h-1 overflow-hidden rounded-full bg-surface-container-high">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out-expo"
              style={{ width: `${(verified / application.documents.length) * 100}%` }}
            />
          </div>
          <ul className="-mx-2 space-y-0.5">
            {application.documents.map((doc) => {
              const meta = docStatusMeta[doc.status];
              const expanded = openDoc === doc.name;
              return (
                <li key={doc.name}>
                  <div className="flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-container-low">
                    <Icon name={meta.icon} filled={doc.status === 'verified'} className={`mt-0.5 text-[20px] ${meta.className}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium text-on-surface">{doc.name}</p>
                      <p className="text-[12px] text-on-surface-variant">{doc.detail}</p>
                    </div>
                    <span className={`mt-0.5 text-[12px] font-medium ${meta.className}`}>{meta.label}</span>
                    {doc.preview && (
                      <button
                        type="button"
                        onClick={() => setOpenDoc(expanded ? null : doc.name)}
                        aria-expanded={expanded}
                        aria-label={`${expanded ? 'Hide' : 'View'} ${doc.name}`}
                        className="press -my-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                      >
                        <Icon
                          name="expand_more"
                          className={`text-[20px] transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                    )}
                  </div>
                  {expanded && doc.preview && (
                    <div className="animate-slide-down px-2 pb-3 pt-1">
                      {doc.preview === 'card' ? (
                        <div className="group overflow-hidden rounded-xl border border-outline-variant">
                          <div className="img-zoom aspect-[1.58/1]">
                            <img src={application.cardImage} alt={`${doc.name} submitted by ${application.name}`} className="h-full w-full object-cover" />
                          </div>
                          <p className="border-t border-outline-variant bg-surface-container-low px-3 py-2 text-[12px] text-on-surface-variant">
                            Card no. <span className="tabular">{application.cardId}</span>
                          </p>
                        </div>
                      ) : (
                        <Certificate application={application} />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Risk */}
        <section className="p-5" aria-labelledby={`risk-${application.id}`}>
          <h3 id={`risk-${application.id}`} className="mb-3 text-[15px] font-semibold text-on-surface">
            Risk flags
          </h3>
          {application.risks.length ? (
            <ul className="space-y-2">
              {application.risks.map((risk) => (
                <li key={risk.label} className={`rounded-xl border p-3.5 ${riskStyles[risk.level].tone}`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[14px] font-medium text-on-surface">{risk.label}</p>
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${
                        risk.level === 'high' ? 'text-error' : risk.level === 'medium' ? 'text-secondary' : 'text-outline'
                      }`}
                    >
                      {riskStyles[risk.level].label}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-on-surface-variant">{risk.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-primary/[0.06] px-3.5 py-3 text-[13px] text-primary">
              <Icon name="verified_user" className="text-[18px]" />
              No risk signals. Identity, licence and references all check out.
            </p>
          )}
        </section>
      </div>

      {/* Actions */}
      <div className="border-t border-outline-variant/70 bg-surface-container-lowest p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {open ? (
          <div className="grid grid-cols-[1fr_1fr] gap-2">
            <button
              type="button"
              onClick={() => onDecision('Rejected')}
              className="press flex h-11 items-center justify-center gap-1.5 rounded-xl border border-error/30 text-[14px] font-medium text-error transition-colors hover:bg-error/[0.06]"
            >
              <Icon name="block" className="text-[18px]" />
              Decline
            </button>
            <button
              type="button"
              onClick={() => onDecision('Info Requested')}
              disabled={application.status === 'Info Requested'}
              className="press flex h-11 items-center justify-center gap-1.5 rounded-xl border border-outline-variant text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30 disabled:pointer-events-none disabled:opacity-40"
            >
              <Icon name="mail" className="text-[18px]" />
              Request info
            </button>
            <button
              type="button"
              onClick={() => onDecision('Approved')}
              className="press col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-ink text-[14px] font-medium text-white transition-colors hover:bg-primary"
            >
              <Icon name="verified" className="text-[18px]" />
              Approve applicant
            </button>
          </div>
        ) : (
          <p className="flex items-center justify-center gap-2 py-2 text-[13px] text-on-surface-variant">
            <Icon name="lock" className="text-[16px]" />
            Decision made: {statusLabel[application.status].toLowerCase()}
          </p>
        )}
      </div>
    </div>
  );
}

function Certificate({ application }: { application: Application }) {
  return (
    <div className="aspect-[1.41/1] rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
      <div className="flex h-full flex-col justify-between rounded-lg border border-secondary-container/60 bg-sand/40 p-3 text-[10px] text-on-surface-variant">
        <div className="flex items-start justify-between">
          <Icon name="verified_user" className="text-[28px] text-primary/50" />
          <div className="text-right">
            <p className="font-semibold tracking-[0.1em] text-on-surface">GHANA TOURISM AUTHORITY</p>
            <p>Official certification</p>
          </div>
        </div>
        <div className="text-center">
          <p className="font-display text-[14px] font-medium text-on-surface">
            {application.type === 'Tour Operator' ? 'Licence to Operate' : 'Certificate of Training'}
          </p>
          <p className="mx-auto mt-1 max-w-[85%] leading-relaxed">
            This certifies that {application.name.toUpperCase()}{' '}
            {application.type === 'Tour Operator'
              ? 'is licensed to operate tours within the Republic of Ghana.'
              : 'has completed the advanced guide course.'}
          </p>
        </div>
        <div className="flex items-end justify-between">
          <span className="h-6 w-16 border-b border-outline" />
          <span className="tabular opacity-60">{application.certification}</span>
        </div>
      </div>
    </div>
  );
}
