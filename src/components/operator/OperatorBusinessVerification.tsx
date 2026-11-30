'use client';

import { type ChangeEvent, type DragEvent, useEffect, useRef, useState } from 'react';
import {
  Field,
  Icon,
  SettingsSection,
  SettingsShell,
  StatusPill,
  ToastViewport,
  inputClass,
  primaryButton,
  useToasts,
} from './settings/SettingsKit';

type DocumentStatus = 'verified' | 'expiring' | 'missing' | 'pending';
type DocumentId = 'incorporation' | 'license' | 'insurance';

interface ComplianceDocument {
  id: DocumentId;
  name: string;
  status: DocumentStatus;
  uploadedAt: string | null;
  fileName: string | null;
  size: number | null;
}

interface VerificationState {
  documents: ComplianceDocument[];
  submitted: boolean;
}

const STORAGE_KEY = 'ghanaxplore-operator-verification';
const initialDocuments: ComplianceDocument[] = [
  {
    id: 'incorporation',
    name: 'Certificate of Incorporation',
    status: 'verified',
    uploadedAt: 'Jan 12, 2023',
    fileName: 'certificate-of-incorporation.pdf',
    size: 1.2 * 1024 * 1024,
  },
  {
    id: 'license',
    name: 'GTA Operating License',
    status: 'expiring',
    uploadedAt: 'Nov 01, 2023',
    fileName: 'gta-operating-license.pdf',
    size: 2.5 * 1024 * 1024,
  },
  {
    id: 'insurance',
    name: 'Liability Insurance Policy',
    status: 'missing',
    uploadedAt: null,
    fileName: null,
    size: null,
  },
];

const documentHints: Record<DocumentId, string> = {
  incorporation: 'Issued by the Office of the Registrar of Companies',
  license: 'Renew at least 30 days before the expiry date',
  insurance: 'Public liability cover of at least GH₵ 500,000',
};

const acceptedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
const maximumFileSize = 10 * 1024 * 1024;

function isDocumentStatus(value: unknown): value is DocumentStatus {
  return value === 'verified' || value === 'expiring' || value === 'missing' || value === 'pending';
}

function isComplianceDocument(value: unknown): value is ComplianceDocument {
  if (!value || typeof value !== 'object') return false;
  const document = value as Record<string, unknown>;
  return (
    (document.id === 'incorporation' || document.id === 'license' || document.id === 'insurance') &&
    typeof document.name === 'string' &&
    isDocumentStatus(document.status) &&
    (document.uploadedAt === null || typeof document.uploadedAt === 'string') &&
    (document.fileName === null || typeof document.fileName === 'string') &&
    (document.size === null || (typeof document.size === 'number' && document.size >= 0))
  );
}

function isVerificationState(value: unknown): value is VerificationState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Record<string, unknown>;
  return (
    Array.isArray(state.documents) &&
    state.documents.length === initialDocuments.length &&
    state.documents.every(isComplianceDocument) &&
    typeof state.submitted === 'boolean'
  );
}

function readSavedState(): VerificationState | null {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;

  const parsed: unknown = JSON.parse(saved);
  if (!isVerificationState(parsed)) {
    throw new Error('Saved verification documents have an invalid format.');
  }
  return parsed;
}

function formatFileSize(size: number) {
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function statusPresentation(status: DocumentStatus) {
  switch (status) {
    case 'verified':
      return { label: 'Verified', tone: 'success' as const, icon: 'task', iconClass: 'bg-primary/10 text-primary' };
    case 'expiring':
      return { label: 'Expiring soon', tone: 'warning' as const, icon: 'schedule', iconClass: 'bg-sunset-tint text-sunset' };
    case 'missing':
      return { label: 'Required', tone: 'danger' as const, icon: 'note_add', iconClass: 'bg-error/10 text-error' };
    case 'pending':
      return { label: 'In review', tone: 'info' as const, icon: 'hourglass_top', iconClass: 'bg-ocean-tint text-ocean' };
  }
}

type StepState = 'done' | 'current' | 'upcoming';

export function OperatorBusinessVerification() {
  const [documents, setDocuments] = useState(initialDocuments);
  const [submitted, setSubmitted] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<DocumentId>('license');
  const [isDragging, setIsDragging] = useState(false);
  const [recentId, setRecentId] = useState<DocumentId | null>(null);
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toasts, notify, dismiss } = useToasts(5600);

  useEffect(() => {
    try {
      const saved = readSavedState();
      if (saved) {
        setDocuments(saved.documents);
        setSubmitted(saved.submitted);
      }
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Unable to load saved verification documents.', 'error');
    }
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, [notify]);

  useEffect(() => {
    if (!recentId) return;
    const timer = window.setTimeout(() => setRecentId(null), 1800);
    return () => window.clearTimeout(timer);
  }, [recentId]);

  const hasOutstandingDocuments = documents.some(
    (document) => document.status === 'missing' || document.status === 'expiring',
  );
  const canSubmit = !hasOutstandingDocuments && !submitted;
  const readyCount = documents.filter((document) => document.status === 'verified' || document.status === 'pending').length;

  const steps: Array<{ title: string; detail: string; state: StepState }> = [
    { title: 'Business details', detail: 'Company profile complete', state: 'done' },
    {
      title: 'Documents',
      detail: `${readyCount} of ${documents.length} ready`,
      state: hasOutstandingDocuments ? 'current' : 'done',
    },
    {
      title: 'GTA review',
      detail: submitted ? '3–5 business days' : 'Submit when ready',
      state: submitted ? 'current' : hasOutstandingDocuments ? 'upcoming' : 'current',
    },
    { title: 'Verified', detail: 'Badge on your listings', state: 'upcoming' },
  ];

  const progress = Math.round(
    ((1 + (hasOutstandingDocuments ? readyCount / documents.length : 1) + (submitted ? 0.5 : 0)) / 4) * 100,
  );

  function persistState(nextDocuments: ComplianceDocument[], nextSubmitted: boolean) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ documents: nextDocuments, submitted: nextSubmitted }),
      );
      return true;
    } catch {
      return false;
    }
  }

  function processFile(file: File | undefined) {
    if (!file) return;
    if (!acceptedTypes.includes(file.type)) {
      notify('Choose a PDF, JPEG, or PNG file.', 'error');
      return;
    }
    if (file.size > maximumFileSize) {
      notify('Documents must be 10MB or smaller.', 'error');
      return;
    }

    const updatedDocuments = documents.map((document) =>
      document.id === selectedDocumentId
        ? {
            ...document,
            status: 'pending' as const,
            uploadedAt: new Intl.DateTimeFormat('en', {
              month: 'short',
              day: '2-digit',
              year: 'numeric',
            }).format(new Date()),
            fileName: file.name,
            size: file.size,
          }
        : document,
    );
    setDocuments(updatedDocuments);
    setSubmitted(false);
    setRecentId(selectedDocumentId);
    const saved = persistState(updatedDocuments, false);
    notify(
      saved
        ? `${file.name} added to ${documents.find((document) => document.id === selectedDocumentId)?.name}. This is a local demo; the file was not uploaded.`
        : 'The document preview was updated, but its details could not be saved in this browser.',
      saved ? 'success' : 'error',
    );
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    processFile(event.target.files?.[0]);
    event.target.value = '';
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    processFile(event.dataTransfer.files[0]);
  }

  function submitForReview() {
    if (!canSubmit) return;
    setSubmitted(true);
    if (persistState(documents, true)) {
      notify('Your documents have been submitted for review in this demo.');
    } else {
      setSubmitted(false);
      notify('Your documents could not be submitted because browser storage is unavailable.', 'error');
    }
  }

  function chooseDocument(documentId: DocumentId) {
    setSelectedDocumentId(documentId);
    fileInputRef.current?.click();
  }

  const submitHelp = canSubmit
    ? 'Your documents are ready to submit.'
    : submitted
      ? 'Your documents are in review.'
      : 'Upload all required documents and renew your license to submit.';

  return (
    <SettingsShell
      section="verification"
      title="Business verification"
      description="Keep your Ghana Tourism Authority documents current to hold on to your verified badge and stay bookable."
      actions={
        <button type="button" onClick={submitForReview} disabled={!canSubmit} title={submitHelp} className={primaryButton}>
          <Icon name={submitted ? 'check_circle' : 'send'} className="text-[18px]" />
          {submitted ? 'Submitted for review' : 'Submit for review'}
        </button>
      }
      floating={<ToastViewport toasts={toasts} onDismiss={dismiss} />}
    >
      <SettingsSection
        id="progress"
        title="Progress"
        description={submitHelp}
        aside={
          <StatusPill tone={submitted ? 'info' : hasOutstandingDocuments ? 'warning' : 'success'} pulse={submitted}>
            {submitted ? 'Submitted for review' : hasOutstandingDocuments ? 'Action needed' : 'Ready to submit'}
          </StatusPill>
        }
      >
        <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-6">
          <div className="flex items-end justify-between gap-4">
            <p className="font-display text-[44px] font-medium leading-none tracking-tight text-on-surface">
              <span className="tabular">{progress}</span>
              <span className="text-[22px] text-on-surface-variant">%</span>
            </p>
            <p className="pb-1 text-right text-[13px] text-on-surface-variant">
              {submitted ? 'Next update within 3–5 business days' : 'Annual GTA verification · 2026'}
            </p>
          </div>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-surface-container"
            role="progressbar"
            aria-label="Verification progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-out-expo"
              style={{ width: mounted ? `${progress}%` : '0%' }}
            />
          </div>

          <ol className="mt-6 grid grid-cols-1 gap-0 sm:grid-cols-4 sm:gap-3">
            {steps.map((step, index) => (
              <li key={step.title} className="relative flex gap-3 pb-5 last:pb-0 sm:flex-col sm:gap-2.5 sm:pb-0">
                {index < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px sm:hidden ${step.state === 'done' ? 'bg-primary/50' : 'bg-outline-variant'}`}
                  />
                )}
                <span
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold transition-all duration-500 ease-spring ${
                    step.state === 'done'
                      ? 'bg-primary text-on-primary'
                      : step.state === 'current'
                        ? 'bg-surface-container-lowest text-primary ring-2 ring-primary'
                        : 'bg-surface-container text-on-surface-variant'
                  } ${mounted ? 'scale-100' : 'scale-50'}`}
                  style={{ transitionDelay: `${index * 90}ms` }}
                >
                  {step.state === 'done' ? <Icon name="check" className="text-[16px]" /> : <span className="tabular">{index + 1}</span>}
                </span>
                <div className="min-w-0 pt-0.5 sm:pt-0">
                  <p className={`text-[14px] font-medium ${step.state === 'upcoming' ? 'text-on-surface-variant' : 'text-on-surface'}`}>
                    {step.title}
                    {step.state === 'current' && <span className="sr-only"> (current step)</span>}
                  </p>
                  <p className="text-[12px] text-on-surface-variant">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </SettingsSection>

      <SettingsSection
        id="compliance-documents"
        title="Compliance documents"
        description="All three are required. We’ll remind you 60 and 30 days before anything expires."
      >
        <ul className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          {documents.map((document, index) => {
            const status = statusPresentation(document.status);
            const actionable = document.status !== 'verified' && document.status !== 'pending';
            return (
              <li
                key={document.id}
                className={`flex flex-col gap-3 px-4 py-4 transition-colors duration-700 sm:flex-row sm:items-center sm:gap-4 ${
                  index > 0 ? 'border-t border-outline-variant/70' : ''
                } ${recentId === document.id ? 'bg-primary/[0.06]' : 'hover:bg-surface-container-low/60'}`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${status.iconClass}`}>
                    <Icon name={status.icon} className="text-[20px]" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-medium text-on-surface">{document.name}</h3>
                    {document.status === 'missing' ? (
                      <p className="mt-0.5 text-[12px] text-error">Required for verification · {documentHints[document.id]}</p>
                    ) : (
                      <p className="mt-0.5 break-all text-[12px] text-on-surface-variant">
                        Uploaded {document.uploadedAt}
                        {document.fileName && document.size !== null && (
                          <>
                            {' · '}
                            {document.fileName} · <span className="tabular">{formatFileSize(document.size)}</span>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pl-[3.375rem] sm:justify-end sm:pl-0">
                  <StatusPill tone={status.tone} pulse={document.status === 'pending'}>
                    {status.label}
                  </StatusPill>
                  {actionable && (
                    <button
                      type="button"
                      onClick={() => chooseDocument(document.id)}
                      className="press inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-1.5 text-[13px] font-medium text-on-surface transition-colors hover:border-primary/60 hover:text-primary"
                    >
                      <Icon name="upload" className="text-[16px]" />
                      {document.status === 'missing' ? 'Upload' : 'Replace'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </SettingsSection>

      <SettingsSection
        id="upload"
        title="Upload a document"
        description="PDF, JPEG or PNG up to 10MB. Scans should be flat, in colour, with all four corners visible."
      >
        <Field label="Document type" htmlFor="document-type" className="mb-4 max-w-sm">
          <div className="relative">
            <select
              id="document-type"
              value={selectedDocumentId}
              onChange={(event) => {
                const selected = documents.find((document) => document.id === event.target.value);
                if (selected) setSelectedDocumentId(selected.id);
              }}
              className={`${inputClass} appearance-none pr-10`}
            >
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.name}
                </option>
              ))}
            </select>
            <Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant" />
          </div>
        </Field>
        <div
          role="button"
          tabIndex={0}
          aria-label="Choose or drop a compliance document"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragEnter={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => {
            if (event.currentTarget === event.target) setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 ${
            isDragging
              ? 'scale-[1.01] border-primary bg-primary/[0.05]'
              : 'border-outline-variant bg-surface-container-low/50 hover:border-on-surface/30 hover:bg-surface-container-low'
          }`}
        >
          <span
            className={`mb-3 flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-300 ${
              isDragging ? '-translate-y-1 border-primary text-primary' : 'border-outline-variant text-on-surface-variant group-hover:-translate-y-0.5'
            }`}
          >
            <Icon name="cloud_upload" className="text-[22px]" />
          </span>
          <p className="text-[15px] font-medium text-on-surface">
            {isDragging ? 'Release to add the file' : 'Drag a file here, or browse'}
          </p>
          <p className="mt-1 text-[13px] text-on-surface-variant">
            Adding to <span className="font-medium text-on-surface">{documents.find((document) => document.id === selectedDocumentId)?.name}</span>
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            aria-label="Upload compliance document"
            onChange={handleFileChange}
            className="sr-only"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        id="guidelines"
        title="Annual verification"
        description="The Ghana Tourism Authority requires certified operators to submit current licensing and insurance documents each year."
      >
        <ol className="space-y-4">
          {[
            ['Make every page legible', 'Blurry photos are the most common reason a submission is returned.'],
            ['Renew 30 days ahead', 'Submit licence renewals at least a month before the expiry date to avoid a gap in bookings.'],
            ['Allow 3–5 business days', 'Reviews are handled by the GTA operator desk in Accra. We’ll email you the outcome.'],
          ].map(([title, body], index) => (
            <li key={title} className="flex gap-4">
              <span className="tabular w-6 shrink-0 font-display text-[22px] leading-none text-primary">{index + 1}</span>
              <div>
                <p className="text-[14px] font-medium text-on-surface">{title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-on-surface-variant">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </SettingsSection>
    </SettingsShell>
  );
}
