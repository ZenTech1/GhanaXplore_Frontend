'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '@/lib/auth/session';
import { getApiErrorMessage } from '@/lib/api/client';
import { adminApi, type AuditLog } from '@/lib/api/admin';
import { PageHeading, PortalShell } from '@/components/portal/PortalShell';
import { CountUp } from '@/components/ui/CountUp';
import { Reveal } from '@/components/ui/Reveal';
import { AnalyticsTrendChart, type AnalyticsTrendPoint } from './charts/AnalyticsTrendChart';
import { AnalyticsBarList } from './charts/AnalyticsBarList';
import {
  AnalyticsDelta,
  AnalyticsIcon as Icon,
  AnalyticsPanel,
  AnalyticsPill,
  AnalyticsSegmented,
  AnalyticsToastViewport,
  analyticsButton,
  analyticsInputClass,
  useAnalyticsToasts,
} from './shared/AnalyticsUi';
import { ANALYTICS_REGIONS, type AnalyticsRegion } from './shared/AnalyticsRegions';

/* ------------------------------------------------------------------ */
/*  Demo data — calendar year 2024 vs 2023                             */
/* ------------------------------------------------------------------ */

type Region = AnalyticsRegion;
const regions = ANALYTICS_REGIONS;

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const arrivals2024 = [86.2, 91.4, 99.8, 112.6, 94.1, 81.3, 118.7, 127.9, 103.2, 108.4, 101.5, 123.4];
const arrivals2023 = [77.1, 80.3, 88.2, 99.4, 85.0, 74.2, 105.1, 113.8, 92.6, 96.0, 90.7, 109.5];
const receipts2024 = [290, 307, 336, 379, 317, 273, 399, 430, 347, 365, 341, 416];
const receipts2023 = [268, 284, 311, 350, 293, 252, 369, 397, 321, 337, 315, 385];

type TrendMetric = 'arrivals' | 'receipts';
type RegionMetric = 'visitors' | 'revenue';

const originMarkets = [
  { name: 'Nigeria', share: 21.4 },
  { name: 'United States', share: 16.8 },
  { name: 'United Kingdom', share: 11.2 },
  { name: 'Côte d’Ivoire', share: 7.9 },
  { name: 'Germany', share: 5.6 },
  { name: 'China', share: 4.8 },
  { name: 'Netherlands', share: 3.7 },
];

const activity = [
  { time: '09:42', icon: 'verified_user', text: 'Kakum Canopy Tours Ltd. verified', who: 'Efua Asante', tone: 'success' as const },
  { time: '09:15', icon: 'flag', text: 'Review of Nzulezo Stilt Village flagged as spam', who: 'Auto-moderation', tone: 'warning' as const },
  { time: '08:50', icon: 'description', text: 'Q3 Central Region summary published', who: 'Reports service', tone: 'neutral' as const },
  { time: '08:12', icon: 'upload_file', text: 'Ada Foah Riverside Lodge submitted licence documents', who: 'Operator', tone: 'neutral' as const },
  { time: 'Yesterday', icon: 'tune', text: 'Western Region levy updated to 11.5%', who: 'Ama Owusu', tone: 'neutral' as const },
  { time: 'Yesterday', icon: 'gavel', text: 'Photo removed from Larabanga Mosque listing', who: 'Kojo Boateng', tone: 'danger' as const },
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatVisitors(thousands: number) {
  return Math.round(thousands * 1000).toLocaleString('en-US');
}

function formatCedisMillions(millions: number) {
  return millions >= 1000 ? `₵${(millions / 1000).toFixed(2)}B` : `₵${Math.round(millions)}M`;
}

function downloadCsv(data: Region[]) {
  const rows = [
    ['Region', 'Tourism hub', 'Visitor arrivals', 'Growth vs 2023', 'Receipts (GHS)', 'Trend'],
    ...data.map((region) => [
      region.name,
      region.hub,
      formatVisitors(region.visitors),
      `${region.growth > 0 ? '+' : ''}${region.growth}%`,
      `${region.revenue}M`,
      region.growth > 5 ? 'Rising' : region.growth >= 0 ? 'Stable' : 'Declining',
    ]),
  ];
  const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ghana-tourism-regional-analytics.csv';
  link.click();
  URL.revokeObjectURL(url);
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function AdminDashboard() {
  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('All regions');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [supportDispatched, setSupportDispatched] = useState(false);
  const [incidentExpanded, setIncidentExpanded] = useState(false);
  const [selectedQuickAction, setSelectedQuickAction] = useState('');
  const [isRegionalReportOpen, setIsRegionalReportOpen] = useState(false);
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('arrivals');
  const [regionMetric, setRegionMetric] = useState<RegionMetric>('visitors');
  const { toasts, push, dismiss } = useAnalyticsToasts();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [providerCount, setProviderCount] = useState<number | null>(null);
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardLoading, setDashboardLoading] = useState(true);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setDashboardError('Sign in with an administrator account to load live admin data.');
      setDashboardLoading(false);
      return;
    }
    let active = true;
    Promise.all([
      adminApi.providerReviewQueue(token, { page: 1, per_page: 1 }),
      adminApi.auditLogs(token, { page: 1, per_page: 6 }),
    ]).then(([providers, logs]) => {
      if (!active) return;
      setProviderCount(providers.pagination.total);
      setAuditLogs(logs.items);
      setDashboardError('');
    }).catch((error) => {
      if (active) setDashboardError(getApiErrorMessage(error, 'Unable to load live administrator activity.'));
    }).finally(() => {
      if (active) setDashboardLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredRegions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return regions.filter((region) => {
      const matchesSearch =
        !query || region.name.toLowerCase().includes(query) || region.hub.toLowerCase().includes(query);
      const matchesRegion = selectedRegion === 'All regions' || region.name === selectedRegion;
      return matchesSearch && matchesRegion;
    });
  }, [search, selectedRegion]);

  const rankedRegions = useMemo(
    () => [...filteredRegions].sort((a, b) => b[regionMetric] - a[regionMetric]),
    [filteredRegions, regionMetric],
  );
  const visibleRegions = isRegionalReportOpen ? rankedRegions : rankedRegions.slice(0, 8);
  const fastestGrowing = [...regions].sort((a, b) => b.growth - a.growth)[0];

  const trendData: AnalyticsTrendPoint[] = months.map((label, i) =>
    trendMetric === 'arrivals'
      ? { label, value: arrivals2024[i] * 1000, previous: arrivals2023[i] * 1000 }
      : { label, value: receipts2024[i], previous: receipts2023[i] },
  );

  function exportRegions() {
    downloadCsv(filteredRegions);
    push(`Exported ${filteredRegions.length} region${filteredRegions.length === 1 ? '' : 's'} to CSV.`);
  }

  const pending = [
    {
      label: 'Operator verifications',
      detail: 'Oldest waiting 3 days · Ada Foah Riverside Lodge',
      count: 14,
      href: '/admin/operator-verification',
      icon: 'verified_user',
      urgent: true,
    },
    {
      label: 'Flagged content',
      detail: '6 reviews, 4 photos, 13 listings',
      count: 23,
      href: '/admin/content-moderation',
      icon: 'gavel',
      urgent: false,
    },
    {
      label: 'Reports in progress',
      detail: 'Annual Accra hotels audit',
      count: 1,
      href: '/admin/revenue-tracking',
      icon: 'description',
      urgent: false,
    },
  ];

  return (
    <PortalShell portal="admin" breadcrumbs={[{ label: 'National Analytics' }]}>
      <PageHeading
        eyebrow="Ghana Tourism Authority"
        title={
          <>
            Tourism across Ghana, <span className="italic text-primary">2024</span>
          </>
        }
        description="Arrivals, receipts and operator activity across all sixteen regions. Figures are provisional and refresh daily at 06:00 GMT."
        actions={
          <>
            <button type="button" onClick={exportRegions} className={analyticsButton.secondary}>
              <Icon name="download" className="text-[18px]" />
              Export CSV
            </button>
            <Link href="/admin/revenue-tracking" className={analyticsButton.primary}>
              <Icon name="description" className="text-[18px]" />
              Generate report
            </Link>
          </>
        }
      />

      {/* KPI strip */}
      <section
        aria-label="National tourism key indicators"
        className="stagger grid grid-cols-2 overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest lg:grid-cols-4"
      >
        {[
          {
            label: 'Visitor arrivals',
            value: <CountUp value={1248500} />,
            delta: 12.4,
            note: 'Target 1.5M by Dec 2025',
            progress: 83,
          },
          {
            label: 'Tourism receipts',
            value: <CountUp value={4.2} decimals={1} prefix="₵" suffix="B" />,
            delta: 8.2,
            note: 'Fiscal year 2024',
          },
          {
            label: 'Licensed operators',
            value: <CountUp value={2854} />,
            delta: 6.9,
            note: '92% compliance rate',
          },
          {
            label: 'Average stay',
            value: <CountUp value={4.2} decimals={1} suffix=" days" />,
            delta: 7.7,
            note: 'Up from 3.9 days',
          },
        ].map((kpi, i) => (
          <div
            key={kpi.label}
            style={{ ['--i' as string]: i }}
            className={`p-4 sm:p-6 ${i % 2 === 1 ? 'border-l border-outline-variant/60' : ''} ${
              i >= 2 ? 'border-t border-outline-variant/60 lg:border-t-0' : ''
            } ${i === 2 ? 'lg:border-l' : ''}`}
          >
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-on-surface-variant">{kpi.label}</p>
            <p className="mt-2 font-display text-[26px] font-medium leading-none tracking-tight text-on-surface sm:text-[34px]">
              {kpi.value}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
              <AnalyticsDelta value={kpi.delta} label="versus 2023" />
              <span className="text-[12px] text-outline">{kpi.note}</span>
            </div>
            {kpi.progress !== undefined && (
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface-container" aria-hidden="true">
                <div className="admin-animate-bar h-full rounded-full bg-secondary-container" style={{ width: `${kpi.progress}%` }} />
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Trend + pending */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Reveal className="xl:col-span-8">
          <AnalyticsPanel
            title={trendMetric === 'arrivals' ? 'Monthly visitor arrivals' : 'Monthly tourism receipts'}
            description="2024 against 2023. Hover or use arrow keys to compare months."
            actions={
              <AnalyticsSegmented
                label="Trend measure"
                value={trendMetric}
                onChange={setTrendMetric}
                options={[
                  { value: 'arrivals', label: 'Arrivals' },
                  { value: 'receipts', label: 'Receipts' },
                ]}
                size="sm"
              />
            }
            bodyClassName="px-3 pb-4 pt-5 sm:px-5"
          >
            <AnalyticsTrendChart
              data={trendData}
              animationKey={trendMetric}
              seriesLabel="2024"
              previousLabel="2023"
              ariaLabel={
                trendMetric === 'arrivals'
                  ? 'Line chart of monthly visitor arrivals, 2024 versus 2023. Arrivals peak in August at 127,900.'
                  : 'Line chart of monthly tourism receipts, 2024 versus 2023. Receipts peak in August at 430 million cedis.'
              }
              format={
                trendMetric === 'arrivals'
                  ? (v) => Math.round(v).toLocaleString('en-US')
                  : (v) => `₵${Math.round(v)}M`
              }
              formatAxis={trendMetric === 'arrivals' ? (v) => `${Math.round(v / 1000)}k` : (v) => `₵${Math.round(v)}M`}
            />
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-2 text-[12px] text-on-surface-variant">
              <span className="flex items-center gap-2">
                <span className="h-0.5 w-4 rounded-full bg-primary" /> 2024
              </span>
              <span className="flex items-center gap-2">
                <span className="w-4 border-t border-dashed border-outline" /> 2023
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-secondary-container" /> Peak month — August (PANAFEST &amp; Homowo season)
              </span>
            </div>
          </AnalyticsPanel>
        </Reveal>

        <Reveal className="xl:col-span-4" delay={90}>
          <AnalyticsPanel
            title="Needs your attention"
            description="Queues waiting on GTA staff today."
            bodyClassName=""
            className="h-full"
          >
            <ul className="divide-y divide-outline-variant/60">
              {pending.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-container-low sm:px-6"
                  >
                    <span className="font-display text-[30px] font-medium leading-none tracking-tight text-on-surface tabular">
                      {item.count}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[14px] font-medium text-on-surface">
                        {item.label}
                        {item.urgent && <span className="h-1.5 w-1.5 rounded-full bg-clay" aria-label="Overdue" />}
                      </span>
                      <span className="block truncate text-[12px] text-on-surface-variant">{item.detail}</span>
                    </span>
                    <Icon
                      name="arrow_forward"
                      className="text-[18px] text-outline transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-outline-variant/60 px-5 py-4 sm:px-6">
              <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.1em] text-outline">Quick actions</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Audits', icon: 'assignment_turned_in', message: 'Site audit planner opened for Q1 2025.' },
                  { label: 'Policies', icon: 'policy', message: 'Policy library: 12 active guidelines.' },
                ].map((action) => {
                  const active = selectedQuickAction === action.label;
                  return (
                    <button
                      key={action.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedQuickAction(action.label);
                        push(action.message, 'info');
                      }}
                      className={`press flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-medium transition-colors ${
                        active
                          ? 'border-primary/40 bg-primary/[0.06] text-primary'
                          : 'border-outline-variant text-on-surface hover:border-on-surface/30'
                      }`}
                    >
                      <Icon name={action.icon} className="text-[18px]" filled={active} />
                      {action.label}
                    </button>
                  );
                })}
              </div>
              {selectedQuickAction && (
                <p role="status" className="mt-2 text-[12px] text-on-surface-variant">
                  {selectedQuickAction} selected
                </p>
              )}
            </div>
          </AnalyticsPanel>
        </Reveal>
      </div>

      {/* Regional breakdown + origins */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Reveal className="xl:col-span-8">
          <AnalyticsPanel
            id="regions"
            title="Regional breakdown"
            description={`All sixteen regions, ranked by ${regionMetric === 'visitors' ? 'visitor arrivals' : 'tourism receipts'}. ${fastestGrowing.name} is growing fastest (+${fastestGrowing.growth}%).`}
            actions={
              <AnalyticsSegmented
                label="Regional measure"
                value={regionMetric}
                onChange={setRegionMetric}
                options={[
                  { value: 'visitors', label: 'Visitors' },
                  { value: 'revenue', label: 'Receipts' },
                ]}
                size="sm"
              />
            }
          >
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search regions</span>
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search a region or hub, e.g. Mole"
                  className={`${analyticsInputClass} pl-10`}
                />
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1 sm:flex-none">
                  <button
                    type="button"
                    aria-expanded={isFilterOpen}
                    aria-controls="region-filter-menu"
                    onClick={() => setIsFilterOpen((open) => !open)}
                    className={`${analyticsButton.secondary} w-full ${selectedRegion !== 'All regions' ? 'border-primary/40 text-primary' : ''}`}
                  >
                    <Icon name="filter_list" className="text-[18px]" />
                    {selectedRegion === 'All regions' ? 'Filter' : selectedRegion}
                  </button>
                  {isFilterOpen && (
                    <div
                      id="region-filter-menu"
                      className="absolute right-0 z-20 mt-2 w-60 animate-slide-down rounded-xl border border-outline-variant bg-surface-container-lowest p-3 shadow-lift"
                    >
                      <label className="block text-[12px] font-medium text-on-surface-variant" htmlFor="region-filter">
                        Filter by region
                      </label>
                      <select
                        id="region-filter"
                        value={selectedRegion}
                        onChange={(event) => {
                          setSelectedRegion(event.target.value);
                          setIsFilterOpen(false);
                        }}
                        className={`${analyticsInputClass} mt-2`}
                      >
                        <option>All regions</option>
                        {regions.map((region) => (
                          <option key={region.name}>{region.name}</option>
                        ))}
                      </select>
                      {selectedRegion !== 'All regions' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRegion('All regions');
                            setIsFilterOpen(false);
                          }}
                          className="mt-2 text-[13px] font-medium text-primary link-underline"
                        >
                          Clear filter
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <button type="button" onClick={exportRegions} className={analyticsButton.icon} aria-label="Export regions as CSV" title="Export CSV">
                  <Icon name="download" className="text-[18px]" />
                </button>
              </div>
            </div>

            <AnalyticsBarList
              ranked
              highlightId={rankedRegions[0]?.name}
              max={Math.max(...regions.map((r) => r[regionMetric]))}
              emptyMessage="No regions match your search."
              items={visibleRegions.map((region) => ({
                id: region.name,
                label: region.name,
                caption: region.hub,
                value: region[regionMetric],
                display: regionMetric === 'visitors' ? formatVisitors(region.visitors) : formatCedisMillions(region.revenue),
                trailing: <AnalyticsDelta value={region.growth} label="growth versus 2023" />,
              }))}
            />

            {rankedRegions.length > 8 && (
              <button
                type="button"
                aria-expanded={isRegionalReportOpen}
                onClick={() => setIsRegionalReportOpen((open) => !open)}
                className="group mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary"
              >
                {isRegionalReportOpen ? 'Show top 8 only' : `Show all ${rankedRegions.length} regions`}
                <Icon
                  name="expand_more"
                  className={`text-[18px] transition-transform duration-300 ${isRegionalReportOpen ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </AnalyticsPanel>
        </Reveal>

        <Reveal className="xl:col-span-4" delay={90}>
          <AnalyticsPanel title="Where visitors come from" description="Share of 2024 arrivals." className="h-full">
            <div>
              <div className="flex items-baseline justify-between">
                <p className="text-[13px] font-medium text-on-surface">Domestic</p>
                <p className="text-[13px] font-medium text-on-surface">International</p>
              </div>
              <div className="mt-2 flex h-3 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                <div className="admin-animate-bar h-full rounded-l-full bg-primary" style={{ width: '58%' }} />
                <div className="admin-animate-bar h-full flex-1 rounded-r-full bg-ocean-bright" style={{ animationDelay: '200ms' }} />
              </div>
              <div className="mt-1.5 flex justify-between text-[22px] font-display font-medium tracking-tight text-on-surface tabular">
                <span>58%</span>
                <span>42%</span>
              </div>
              <p className="sr-only">Domestic travellers made up 58 percent of arrivals, international 42 percent.</p>
            </div>

            <div className="mt-6 border-t border-outline-variant/60 pt-5">
              <p className="mb-4 text-[12px] font-medium uppercase tracking-[0.1em] text-outline">Top international markets</p>
              <AnalyticsBarList
                dense
                items={originMarkets.map((market) => ({
                  id: market.name,
                  label: market.name,
                  value: market.share,
                  display: `${market.share.toFixed(1)}%`,
                }))}
                max={originMarkets[0].share}
              />
              <p className="mt-4 text-[12px] leading-relaxed text-outline">
                Share of international arrivals. Diaspora travel from the US and UK rose 19% after the December festival season.
              </p>
            </div>
          </AnalyticsPanel>
        </Reveal>
      </div>

      {/* Readiness + activity */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Reveal className="xl:col-span-7">
          <AnalyticsPanel
            id="readiness"
            title="Site readiness alerts"
            description="Attractions below the 60% readiness threshold."
            bodyClassName=""
            className="h-full"
          >
            <ul className="divide-y divide-outline-variant/60">
              <li className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start sm:px-6">
                <div className="flex flex-1 items-start gap-4">
                  <ReadinessGauge score={34} tone="danger" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15px] font-semibold text-on-surface">Mole National Park visitor hub</h3>
                      <AnalyticsPill tone="danger">Critical</AnalyticsPill>
                    </div>
                    <p className="mt-1 text-[13px] text-on-surface-variant">
                      Savannah Region · Power outage since Tuesday and two rangers on leave.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSupportDispatched(true);
                    push('Support team dispatched to Mole National Park.');
                  }}
                  disabled={supportDispatched}
                  className={`press inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-medium transition-colors ${
                    supportDispatched
                      ? 'cursor-default bg-primary/10 text-primary'
                      : 'bg-error text-on-error hover:bg-error/90'
                  }`}
                >
                  <Icon name={supportDispatched ? 'check' : 'local_shipping'} className="text-[18px]" />
                  {supportDispatched ? 'Support dispatched' : 'Dispatch support'}
                </button>
              </li>
              <li className="px-5 py-5 sm:px-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex flex-1 items-start gap-4">
                    <ReadinessGauge score={52} tone="warning" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold text-on-surface">Wli Falls upper trail</h3>
                        <AnalyticsPill tone="warning">Medium</AnalyticsPill>
                      </div>
                      <p className="mt-1 text-[13px] text-on-surface-variant">
                        Volta Region · Path maintenance required after heavy rain.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-expanded={incidentExpanded}
                    aria-controls="wli-incident"
                    onClick={() => setIncidentExpanded((expanded) => !expanded)}
                    className={`${analyticsButton.secondary} shrink-0 text-[13px]`}
                  >
                    {incidentExpanded ? 'Hide incident' : 'View incident'}
                    <Icon
                      name="expand_more"
                      className={`text-[18px] transition-transform duration-300 ${incidentExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>
                <div
                  id="wli-incident"
                  className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out-expo ${
                    incidentExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-surface-container-low p-4 text-[13px] sm:grid-cols-3">
                      <div>
                        <dt className="text-outline">Reported</dt>
                        <dd className="font-medium text-on-surface">14 Nov · Hohoe district office</dd>
                      </div>
                      <div>
                        <dt className="text-outline">Impact</dt>
                        <dd className="font-medium text-on-surface">Upper falls closed, lower falls open</dd>
                      </div>
                      <div>
                        <dt className="text-outline">Recommended</dt>
                        <dd className="font-medium text-on-surface">Access-path inspection and maintenance follow-up</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </li>
            </ul>
          </AnalyticsPanel>
        </Reveal>

        <Reveal className="xl:col-span-5" delay={90}>
          <AnalyticsPanel
            title="Recent activity"
            description="Across verification, moderation and reporting."
            className="h-full"
            actions={
              <span className="inline-flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                Live
              </span>
            }
          >
            <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-outline-variant/70">
              {activity.map((item, i) => (
                <li key={i} className="relative flex gap-4">
                  <span
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-surface-container-lowest ${
                      item.tone === 'success'
                        ? 'border-primary/30 text-primary'
                        : item.tone === 'warning'
                          ? 'border-sunset/40 text-sunset'
                          : item.tone === 'danger'
                            ? 'border-error/30 text-error'
                            : 'border-ocean/30 text-ocean'
                    }`}
                  >
                    <Icon name={item.icon} className="text-[16px]" />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-[14px] leading-snug text-on-surface">{item.text}</p>
                    <p className="mt-0.5 text-[12px] text-outline">
                      <span className="tabular">{item.time}</span> · {item.who}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </AnalyticsPanel>
        </Reveal>
      </div>

      <p className="mt-10 border-t border-outline-variant/60 pt-5 text-[12px] text-outline">
        Source: GTA arrivals register, Ghana Immigration Service and licensed operator returns. Receipts in Ghana cedis, nominal.
      </p>

      <AnalyticsToastViewport toasts={toasts} dismiss={dismiss} />
    </PortalShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Readiness gauge — small ring                                       */
/* ------------------------------------------------------------------ */

function ReadinessGauge({ score, tone }: { score: number; tone: 'danger' | 'warning' }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center" role="img" aria-label={`Readiness score ${score}%`}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-12 w-12 -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" strokeWidth="3.5" className="stroke-surface-container" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className={tone === 'danger' ? 'stroke-error' : 'stroke-secondary-container'}
        />
      </svg>
      <span className="text-[12px] font-semibold text-on-surface tabular">{score}%</span>
    </span>
  );
}
