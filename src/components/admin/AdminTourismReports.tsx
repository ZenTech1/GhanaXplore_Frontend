'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PageHeading, PortalShell } from '@/components/portal/PortalShell';
import { CountUp } from '@/components/ui/CountUp';
import { Reveal } from '@/components/ui/Reveal';
import { AnalyticsBarList } from './charts/AnalyticsBarList';
import {
  AnalyticsDelta,
  AnalyticsIcon as Icon,
  AnalyticsPanel,
  AnalyticsPill,
  AnalyticsSegmented,
  AnalyticsSwitch,
  AnalyticsToastViewport,
  analyticsButton,
  analyticsInputClass,
  useAnalyticsToasts,
} from './shared/AnalyticsUi';
import { ANALYTICS_REGIONS, ANALYTICS_TOTAL_RECEIPTS, ANALYTICS_TOTAL_VISITORS } from './shared/AnalyticsRegions';

/* ------------------------------------------------------------------ */
/*  Types & demo data                                                  */
/* ------------------------------------------------------------------ */

type ReportStatus = 'Ready' | 'Processing';
type ReportFormat = 'PDF' | 'CSV' | 'XLSX';

interface Report {
  id: number;
  name: string;
  type: string;
  date: string;
  status: ReportStatus;
  format: ReportFormat;
  size?: string;
}

interface ReportTemplate {
  name: string;
  description: string;
  icon: string;
  format: ReportFormat;
}

const templates: ReportTemplate[] = [
  {
    name: 'Quarterly Regional Growth',
    description: 'Visitor surges and economic impact across all sixteen regions, with year-on-year comparison.',
    icon: 'insights',
    format: 'PDF',
  },
  {
    name: 'Annual Infrastructure Audit',
    description: 'Road access, landmark condition and hospitality facility status from district inspections.',
    icon: 'construction',
    format: 'XLSX',
  },
  {
    name: 'Revenue & Tax Compliance',
    description: 'Receipts, the 1% tourism levy and operator tax contributions by licence class.',
    icon: 'receipt_long',
    format: 'CSV',
  },
  {
    name: 'Visitor Demographic Analysis',
    description: 'Age, origin market and interest patterns, including diaspora and festival travel.',
    icon: 'group',
    format: 'PDF',
  },
];

const initialReports: Report[] = [
  { id: 1, name: 'Q3_Eastern_Region_Summary', type: 'Regional Growth', date: 'Oct 12, 2024', status: 'Ready', format: 'PDF', size: '2.4 MB' },
  { id: 2, name: 'Annual_Accra_Hotels_2024', type: 'Infrastructure Audit', date: 'Oct 10, 2024', status: 'Processing', format: 'XLSX' },
  { id: 3, name: 'Demographics_Festivals_24', type: 'Visitor Analysis', date: 'Oct 08, 2024', status: 'Ready', format: 'PDF', size: '5.1 MB' },
  { id: 4, name: 'Tax_Compliance_Log_Final', type: 'Revenue & Tax', date: 'Sep 30, 2024', status: 'Ready', format: 'CSV', size: '812 KB' },
];

const initialSchedules = [
  { id: 1, name: 'Monthly ROI', cadence: 'Every 1st of month', email: 'stakeholders@gta.gov', enabled: true },
  { id: 2, name: 'Weekly Arrivals', cadence: 'Every Monday, 8:00 AM', email: 'kwame.m@gta.gov', enabled: true },
  { id: 3, name: 'Heritage Audit', cadence: 'Biannual Schedule', email: '', enabled: false },
];

type Period = 'month' | 'quarter' | 'year';

const periods: { value: Period; label: string; caption: string; factor: number; growth: number }[] = [
  { value: 'month', label: '30 days', caption: 'Dec 2024', factor: 0.099, growth: 8.1 },
  { value: 'quarter', label: 'Quarter', caption: 'Q4 2024', factor: 0.267, growth: 7.4 },
  { value: 'year', label: 'Year', caption: 'Calendar 2024', factor: 1, growth: 8.2 },
];

const categories = [
  { name: 'Accommodation', share: 0.38, note: 'Hotels, guesthouses, eco-lodges' },
  { name: 'Food & beverage', share: 0.19, note: 'Restaurants, chop bars, beach bars' },
  { name: 'Tours & attractions', share: 0.16, note: 'Park fees, guided tours, canopy walks' },
  { name: 'Transport', share: 0.14, note: 'Domestic flights, VIP coaches, car hire' },
  { name: 'Events & festivals', share: 0.08, note: 'PANAFEST, Homowo, Chale Wote' },
  { name: 'Crafts & retail', share: 0.05, note: 'Kente, beads, Bonwire & Ntonso' },
];

const formatTone: Record<ReportFormat, string> = {
  PDF: 'bg-error/[0.08] text-error',
  CSV: 'bg-primary/10 text-primary',
  XLSX: 'bg-secondary-container/30 text-on-secondary-container',
};

function downloadReportsCsv(reports: Report[], filename: string) {
  const rows = [
    ['Report Name', 'Type', 'Date', 'Status', 'Format'],
    ...reports.map((report) => [report.name, report.type, report.date, report.status, report.format]),
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function formatCedis(millions: number) {
  if (millions >= 1000) return { value: millions / 1000, suffix: 'B', decimals: 2 };
  if (millions >= 1) return { value: millions, suffix: 'M', decimals: millions >= 100 ? 0 : 1 };
  return { value: millions * 1000, suffix: 'K', decimals: 0 };
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function AdminTourismReports() {
  const [reports, setReports] = useState(initialReports);
  const [schedules, setSchedules] = useState(initialSchedules);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All types');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [nextId, setNextId] = useState(5);
  const [period, setPeriod] = useState<Period>('year');
  const [region, setRegion] = useState('All regions');
  const [downloads, setDownloads] = useState<Record<number, number | 'done'>>({});
  const { toasts, push, dismiss } = useAnalyticsToasts();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((timer) => clearTimeout(timer));
  }, []);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reports.filter((report) => {
      const matchesSearch =
        !query || `${report.name} ${report.type} ${report.status} ${report.format}`.toLowerCase().includes(query);
      return matchesSearch && (typeFilter === 'All types' || report.type === typeFilter);
    });
  }, [reports, search, typeFilter]);

  const reportTypes = Array.from(new Set(reports.map((report) => report.type)));

  /* --- Metrics for the selected period / region ------------------- */
  const periodInfo = periods.find((p) => p.value === period) ?? periods[2];
  const regionInfo = ANALYTICS_REGIONS.find((r) => r.name === region);
  const receipts = (regionInfo?.revenue ?? ANALYTICS_TOTAL_RECEIPTS) * periodInfo.factor;
  const visitors = (regionInfo?.visitors ?? ANALYTICS_TOTAL_VISITORS) * 1000 * periodInfo.factor;
  const growth = regionInfo ? regionInfo.growth * (periodInfo.growth / 8.2) : periodInfo.growth;
  const levy = receipts * 0.01;
  const spendPerVisitor = (receipts * 1_000_000) / Math.max(1, visitors);
  const receiptsFmt = formatCedis(receipts);
  const levyFmt = formatCedis(levy);

  const categoryItems = categories.map((category) => {
    const amount = receipts * category.share;
    const fmt = formatCedis(amount);
    return {
    id: category.name,
    label: category.name,
    caption: category.note,
    value: amount,
    display: `₵${fmt.value.toFixed(fmt.decimals)}${fmt.suffix}`,
    trailing: (
      <span className="text-[12px] text-on-surface-variant tabular">{Math.round(category.share * 100)}%</span>
    ),
    };
  });

  /* --- Actions ---------------------------------------------------- */
  function generateReport(template?: ReportTemplate) {
    const name = template?.name ?? 'Tourism_Operational_Overview';
    const type = template
      ? template.name.includes('Growth')
        ? 'Regional Growth'
        : template.name.includes('Infrastructure')
          ? 'Infrastructure Audit'
          : template.name.includes('Tax')
            ? 'Revenue & Tax'
            : 'Visitor Analysis'
      : 'Operational Overview';
    const id = nextId;
    const report: Report = {
      id,
      name: `${name.replaceAll(/[^a-zA-Z0-9]+/g, '_')}_${id}`,
      type,
      date: new Intl.DateTimeFormat('en', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date()),
      status: 'Processing',
      format: template?.format ?? 'PDF',
    };
    setReports((current) => [report, ...current]);
    setNextId((value) => value + 1);
    setSearch('');
    setTypeFilter('All types');
    push(`${template?.name ?? 'Tourism report'} added to the report queue.`, 'info');

    // Simulate the report service finishing the job.
    timers.current.push(
      setTimeout(() => {
        setReports((current) =>
          current.map((item) => (item.id === id ? { ...item, status: 'Ready', size: '1.8 MB' } : item)),
        );
        push(`${report.name} is ready to download.`);
      }, 4500),
    );
  }

  function startDownload(report: Report) {
    if (downloads[report.id] !== undefined) return;
    let progress = 0;
    setDownloads((current) => ({ ...current, [report.id]: 0 }));
    const interval = setInterval(() => {
      progress = Math.min(100, progress + 9 + Math.round(Math.random() * 10));
      if (progress < 100) {
        setDownloads((current) => ({ ...current, [report.id]: progress }));
        return;
      }
      clearInterval(interval);
      downloadReportsCsv([report], `${report.name}.csv`);
      setDownloads((current) => ({ ...current, [report.id]: 'done' }));
      timers.current.push(
        setTimeout(
          () =>
            setDownloads((latest) => {
              const copy = { ...latest };
              delete copy[report.id];
              return copy;
            }),
          1800,
        ),
      );
    }, 80);
    timers.current.push(interval);
  }

  function toggleSchedule(id: number) {
    setSchedules((current) =>
      current.map((schedule) => (schedule.id === id ? { ...schedule, enabled: !schedule.enabled } : schedule)),
    );
  }

  function addSchedule() {
    const id = Math.max(0, ...schedules.map((schedule) => schedule.id)) + 1;
    setSchedules((current) => [...current, { id, name: 'New Tourism Report', cadence: 'Monthly', email: '', enabled: true }]);
    push('A monthly report schedule was added.');
  }

  function shareReport(report: Report) {
    if (!navigator.clipboard) {
      push('Clipboard access is unavailable in this browser.', 'error');
      return;
    }
    navigator.clipboard
      .writeText(report.name)
      .then(() => push(`Copied "${report.name}" to the clipboard.`))
      .catch(() => push('Could not copy the report name to the clipboard.', 'error'));
  }

  function renderDownload(report: Report, compact = false) {
    const state = downloads[report.id];
    if (report.status !== 'Ready') {
      return (
        <span
          className={`inline-flex items-center justify-center text-outline ${compact ? 'h-10 w-10' : 'h-9 w-9'}`}
          title="Report is processing"
        >
          <Icon name="hourglass_top" className="animate-pulse text-[18px]" />
          <span className="sr-only">Report is processing</span>
        </span>
      );
    }
    const r = 14;
    const c = 2 * Math.PI * r;
    return (
      <button
        type="button"
        onClick={() => startDownload(report)}
        aria-label={
          state === 'done'
            ? `${report.name} downloaded`
            : typeof state === 'number'
              ? `Downloading ${report.name}, ${state}%`
              : `Download ${report.name} data`
        }
        title="Download report data"
        className={`press relative inline-flex items-center justify-center rounded-full transition-colors ${
          compact ? 'h-10 w-10' : 'h-9 w-9'
        } ${
          state === 'done'
            ? 'bg-primary text-on-primary'
            : typeof state === 'number'
              ? 'text-primary'
              : 'text-on-surface-variant hover:bg-primary/10 hover:text-primary'
        }`}
      >
        {typeof state === 'number' && (
          <svg viewBox="0 0 32 32" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="16" cy="16" r={r} fill="none" strokeWidth="2" className="stroke-primary/15" />
            <circle
              cx="16"
              cy="16"
              r={r}
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - state / 100)}
              className="stroke-primary transition-[stroke-dashoffset] duration-100"
            />
          </svg>
        )}
        {state === 'done' ? (
          <Icon name="check" className="animate-scale-in text-[18px]" />
        ) : typeof state === 'number' ? (
          <span className="text-[9px] font-semibold tabular">{state}</span>
        ) : (
          <Icon name="download" className="text-[20px]" />
        )}
      </button>
    );
  }

  function renderFormatBadge(format: ReportFormat) {
    return (
      <span
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold tracking-wide ${formatTone[format]}`}
        aria-label={`${format} file`}
      >
        {format}
      </span>
    );
  }

  return (
    <PortalShell
      portal="admin"
      breadcrumbs={[{ label: 'Tourism Reports' }]}
      topBarActions={
        <button
          type="button"
          onClick={() => push('Emergency response contact is not configured in this demo.', 'error')}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-[13px] font-medium text-error transition-colors hover:bg-error/10"
          aria-label="Emergency response"
        >
          <Icon name="emergency_home" className="text-[20px]" />
          <span className="hidden md:inline">Emergency</span>
        </button>
      }
    >
      <PageHeading
        eyebrow="Tourism Reports"
        title="Receipts & reporting"
        description="Where Ghana’s tourism cedi is earned, and the reports that go to the Ministry, regional directorates and Parliament."
        actions={
          <button type="button" onClick={() => generateReport()} className={analyticsButton.primary}>
            <Icon name="add_chart" className="text-[18px]" />
            Generate new report
          </button>
        }
      />

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between animate-fade-up" style={{ animationDelay: '120ms' }}>
        <AnalyticsSegmented
          label="Reporting period"
          value={period}
          onChange={setPeriod}
          options={periods.map((p) => ({ value: p.value, label: p.label }))}
          className="sm:w-[280px]"
        />
        <div className="flex items-center gap-2">
          <label htmlFor="report-region" className="shrink-0 text-[13px] text-on-surface-variant">
            Region
          </label>
          <select
            id="report-region"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className={`${analyticsInputClass} py-2 sm:w-56`}
          >
            <option>All regions</option>
            {ANALYTICS_REGIONS.map((r) => (
              <option key={r.name}>{r.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary metrics */}
      <section
        aria-label={`Summary for ${region}, ${periodInfo.caption}`}
        className="grid grid-cols-2 overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest lg:grid-cols-4"
      >
        {[
          {
            label: 'Gross receipts',
            node: <CountUp key={`r-${period}-${region}`} value={receiptsFmt.value} decimals={receiptsFmt.decimals} prefix="₵" suffix={receiptsFmt.suffix} />,
            foot: <AnalyticsDelta value={growth} label="versus prior period" />,
          },
          {
            label: 'Tourism levy (1%)',
            node: <CountUp key={`l-${period}-${region}`} value={levyFmt.value} decimals={levyFmt.decimals} prefix="₵" suffix={levyFmt.suffix} />,
            foot: <span className="text-[12px] text-outline">96.8% collected on time</span>,
          },
          {
            label: 'Visitor arrivals',
            node: <CountUp key={`v-${period}-${region}`} value={Math.round(visitors)} />,
            foot: <span className="text-[12px] text-outline">{periodInfo.caption}</span>,
          },
          {
            label: 'Spend per visitor',
            node: <CountUp key={`s-${period}-${region}`} value={Math.round(spendPerVisitor)} prefix="₵" />,
            foot: <span className="text-[12px] text-outline">{region === 'All regions' ? 'National average' : region}</span>,
          },
        ].map((metric, i) => (
          <div
            key={metric.label}
            className={`p-4 sm:p-6 ${i % 2 === 1 ? 'border-l border-outline-variant/60' : ''} ${
              i >= 2 ? 'border-t border-outline-variant/60 lg:border-t-0' : ''
            } ${i === 2 ? 'lg:border-l' : ''}`}
          >
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-on-surface-variant">{metric.label}</p>
            <p className="mt-2 font-display text-[24px] font-medium leading-none tracking-tight text-on-surface sm:text-[32px]">
              {metric.node}
            </p>
            <div className="mt-3">{metric.foot}</div>
          </div>
        ))}
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Revenue by category */}
        <Reveal className="xl:col-span-7">
          <AnalyticsPanel
            title="Receipts by category"
            description={`${region === 'All regions' ? 'Nationwide' : `${region} Region`} · ${periodInfo.caption}. Accommodation leads, as it has every year since 2019.`}
            className="h-full"
          >
            <AnalyticsBarList items={categoryItems} highlightId="Accommodation" />
            <p className="mt-5 border-t border-outline-variant/60 pt-4 text-[12px] leading-relaxed text-outline">
              Category shares are estimated from operator returns and MoMo settlement data. Values in Ghana cedis.
            </p>
          </AnalyticsPanel>
        </Reveal>

        {/* Templates */}
        <Reveal className="xl:col-span-5" delay={90}>
          <AnalyticsPanel
            title="Start from a template"
            description="Each template queues a new report with this period’s data."
            bodyClassName=""
            className="h-full"
          >
            <ol className="divide-y divide-outline-variant/60">
              {templates.map((template, i) => (
                <li key={template.name} className="group flex items-start gap-4 px-5 py-4 sm:px-6">
                  <span className="pt-0.5 font-display text-[20px] font-medium leading-none text-outline tabular">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-2 text-[14px] font-semibold text-on-surface">
                      {template.name}
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${formatTone[template.format]}`}>
                        {template.format}
                      </span>
                    </h3>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-on-surface-variant">{template.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => generateReport(template)}
                    aria-label={`Generate ${template.name}`}
                    className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-outline-variant text-on-surface-variant transition-colors hover:border-ink hover:bg-ink hover:text-white"
                  >
                    <Icon name="arrow_forward" className="text-[18px] transition-transform duration-300 group-hover:translate-x-0.5" />
                  </button>
                </li>
              ))}
            </ol>
          </AnalyticsPanel>
        </Reveal>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Report library */}
        <section aria-labelledby="recent-reports-title" className="min-w-0 xl:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
            <div className="flex flex-col gap-3 border-b border-outline-variant/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 id="recent-reports-title" className="text-[15px] font-semibold text-on-surface">Report library</h2>
                <p className="text-[13px] text-on-surface-variant">Generated in the last 90 days.</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                  <span className="sr-only">Search reports</span>
                  <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search reports"
                    className={`${analyticsInputClass} py-2 pl-9`}
                  />
                </label>
                <button
                  type="button"
                  aria-label={isFilterOpen ? 'Hide report filters' : 'Show report filters'}
                  aria-expanded={isFilterOpen}
                  onClick={() => setIsFilterOpen((open) => !open)}
                  className={`${analyticsButton.icon} ${isFilterOpen || typeFilter !== 'All types' ? 'border-primary/40 text-primary' : ''}`}
                >
                  <Icon name="filter_list" className="text-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadReportsCsv(filteredReports, 'ghanaxplore-tourism-reports.csv');
                    push(`Exported ${filteredReports.length} report${filteredReports.length === 1 ? '' : 's'}.`);
                  }}
                  aria-label="Export visible reports as CSV"
                  className={analyticsButton.icon}
                >
                  <Icon name="download" className="text-[18px]" />
                </button>
              </div>
            </div>

            <div
              className={`grid border-b transition-[grid-template-rows] duration-500 ease-out-expo ${
                isFilterOpen ? 'grid-rows-[1fr] border-outline-variant/60' : 'grid-rows-[0fr] border-transparent'
              }`}
            >
              <div className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 px-5 py-3 sm:px-6">
                  <span className="text-[12px] font-medium uppercase tracking-[0.1em] text-outline">Type</span>
                  {['All types', ...reportTypes].map((type) => {
                    const active = typeFilter === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={active}
                        tabIndex={isFilterOpen ? 0 : -1}
                        onClick={() => setTypeFilter(type)}
                        className={`press rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                          active
                            ? 'border-ink bg-ink text-white'
                            : 'border-outline-variant text-on-surface-variant hover:border-on-surface/30 hover:text-on-surface'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60">
                    {['Report', 'Type', 'Date', 'Status', ''].map((label, i) => (
                      <th
                        key={label || 'actions'}
                        scope="col"
                        className={`px-6 py-3 text-[12px] font-medium uppercase tracking-[0.1em] text-outline ${i === 4 ? 'text-right' : ''}`}
                      >
                        {label || <span className="sr-only">Actions</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50">
                  {filteredReports.map((report) => (
                    <tr key={report.id} className="animate-fade-in transition-colors hover:bg-surface-container-low">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {renderFormatBadge(report.format)}
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-on-surface">{report.name}</p>
                            <p className="text-[12px] text-outline tabular">{report.size ?? 'Size pending'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[13px] text-on-surface-variant">{report.type}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-[13px] text-on-surface-variant tabular">{report.date}</td>
                      <td className="px-6 py-4">
                        <AnalyticsPill tone={report.status === 'Ready' ? 'success' : 'warning'} pulse={report.status === 'Processing'}>
                          {report.status}
                        </AnalyticsPill>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          {renderDownload(report)}
                          {report.status === 'Ready' && (
                            <button
                              type="button"
                              onClick={() => shareReport(report)}
                              aria-label={`Copy ${report.name} name`}
                              title="Copy report name"
                              className="press flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                            >
                              <Icon name="link" className="text-[19px]" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-outline-variant/50 md:hidden">
              {filteredReports.map((report) => (
                <li key={report.id} className="flex items-center gap-3 px-4 py-4">
                  {renderFormatBadge(report.format)}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-on-surface">{report.name}</p>
                    <p className="truncate text-[12px] text-on-surface-variant">
                      {report.type} · <span className="tabular">{report.date}</span>
                    </p>
                    <div className="mt-1.5">
                      <AnalyticsPill tone={report.status === 'Ready' ? 'success' : 'warning'} pulse={report.status === 'Processing'}>
                        {report.status}
                      </AnalyticsPill>
                    </div>
                  </div>
                  {report.status === 'Ready' && (
                    <button
                      type="button"
                      onClick={() => shareReport(report)}
                      aria-label={`Copy ${report.name} name`}
                      className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container"
                    >
                      <Icon name="link" className="text-[19px]" />
                    </button>
                  )}
                  {renderDownload(report, true)}
                </li>
              ))}
            </ul>

            {filteredReports.length === 0 && (
              <div className="px-6 py-12 text-center">
                <Icon name="search_off" className="text-[28px] text-outline" />
                <p className="mt-2 text-[14px] text-on-surface-variant">No reports match your search.</p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-outline-variant/60 px-5 py-3.5 text-[13px] text-on-surface-variant sm:px-6">
              <span className="tabular">
                Showing {filteredReports.length} of {reports.length} reports
              </span>
              <button
                type="button"
                onClick={() => setReports(initialReports)}
                disabled={reports.length === initialReports.length}
                className={`${analyticsButton.ghost} disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <Icon name="restart_alt" className="text-[16px]" />
                Reset demo data
              </button>
            </div>
          </div>
        </section>

        {/* Schedules */}
        <section aria-labelledby="scheduled-title" className="xl:col-span-1">
          <div className="h-full rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
            <div className="flex items-center justify-between border-b border-outline-variant/60 px-5 py-4 sm:px-6">
              <div>
                <h2 id="scheduled-title" className="text-[15px] font-semibold text-on-surface">Scheduled delivery</h2>
                <p className="text-[13px] text-on-surface-variant">
                  {schedules.filter((s) => s.enabled).length} of {schedules.length} active
                </p>
              </div>
              <button type="button" onClick={addSchedule} aria-label="Add scheduled report" className={analyticsButton.icon}>
                <Icon name="add" className="text-[18px]" />
              </button>
            </div>
            <ul className="divide-y divide-outline-variant/50">
              {schedules.map((schedule) => (
                <li
                  key={schedule.id}
                  className={`flex items-start gap-3 px-5 py-4 transition-opacity duration-300 sm:px-6 ${schedule.enabled ? '' : 'opacity-60'}`}
                >
                  <Icon
                    name={schedule.name.includes('Weekly') ? 'update' : schedule.name.includes('Heritage') ? 'history' : 'calendar_month'}
                    className="mt-0.5 text-[20px] text-outline"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-on-surface">{schedule.name}</p>
                    <p className="text-[12px] text-on-surface-variant">{schedule.cadence}</p>
                    {schedule.email ? (
                      <p className="mt-1 flex items-center gap-1 truncate text-[12px] text-outline">
                        <Icon name="mail" className="text-[14px]" />
                        {schedule.email}
                      </p>
                    ) : (
                      <p className="mt-1 text-[12px] italic text-outline">No recipients yet</p>
                    )}
                  </div>
                  <AnalyticsSwitch
                    checked={schedule.enabled}
                    onChange={() => toggleSchedule(schedule.id)}
                    label={`Enable ${schedule.name}`}
                  />
                </li>
              ))}
            </ul>
            <div className="m-5 flex gap-3 rounded-xl bg-surface-container-low p-4 sm:m-6">
              <Icon name="lock" className="text-[18px] text-primary" />
              <p className="text-[13px] leading-relaxed text-on-surface-variant">
                Automated reports are delivered to encrypted government endpoints only.{' '}
                <button
                  type="button"
                  onClick={() => push('Report delivery policy settings are not configured in this demo.', 'info')}
                  className="font-medium text-primary link-underline"
                >
                  Manage policy
                </button>
              </p>
            </div>
          </div>
        </section>
      </div>

      <AnalyticsToastViewport toasts={toasts} dismiss={dismiss} />
    </PortalShell>
  );
}
