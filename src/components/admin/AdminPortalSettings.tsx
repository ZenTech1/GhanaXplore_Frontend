'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getAccessToken } from '@/lib/auth/session';
import { getApiErrorMessage } from '@/lib/api/client';
import { adminApi, type Permission, type Role } from '@/lib/api/admin';
import { PageHeading, PortalShell } from '@/components/portal/PortalShell';
import {
  AnalyticsIcon as Icon,
  AnalyticsPill,
  AnalyticsSegmented,
  AnalyticsSwitch,
  AnalyticsToastViewport,
  analyticsButton,
  analyticsInputClass,
  useAnalyticsToasts,
} from './shared/AnalyticsUi';

type Sensitivity = 'Low' | 'Normal' | 'High';
type ArchivePolicy = '12 months' | '24 months' | 'Never';
type PermissionKey = 'analytics' | 'verify' | 'moderate' | 'export' | 'settings';

interface Region {
  id: number;
  name: string;
  taxRate: string;
  headquarters?: boolean;
}

interface PortalSettings {
  displayName: string;
  contactEmail: string;
  timezone: string;
  mfaRequired: boolean;
  sessionTimeout: string;
  regions: Region[];
  confidenceThreshold: number;
  flaggingSensitivity: Sensitivity;
  archivePolicy: ArchivePolicy;
  /** Role id → granted permissions. Optional so older saved settings still load. */
  roles?: Record<string, PermissionKey[]>;
}

const STORAGE_KEY = 'ghanaxplore-admin-portal-settings';

const PERMISSIONS: { key: PermissionKey; label: string; short: string }[] = [
  { key: 'analytics', label: 'View analytics', short: 'Analytics' },
  { key: 'verify', label: 'Verify operators', short: 'Verify' },
  { key: 'moderate', label: 'Moderate content', short: 'Moderate' },
  { key: 'export', label: 'Export reports', short: 'Export' },
  { key: 'settings', label: 'Edit settings', short: 'Settings' },
];

const ROLES: { id: string; name: string; members: number; description: string; locked?: boolean }[] = [
  { id: 'super', name: 'Super administrator', members: 2, description: 'GTA head office, Accra', locked: true },
  { id: 'regional', name: 'Regional director', members: 16, description: 'One per regional office' },
  { id: 'verification', name: 'Verification officer', members: 6, description: 'Licensing & inspections' },
  { id: 'moderator', name: 'Content moderator', members: 8, description: 'Reviews, photos, listings' },
  { id: 'analyst', name: 'Analyst', members: 11, description: 'Read-only research access' },
];

const defaultRoles: Record<string, PermissionKey[]> = {
  super: ['analytics', 'verify', 'moderate', 'export', 'settings'],
  regional: ['analytics', 'verify', 'export'],
  verification: ['analytics', 'verify'],
  moderator: ['moderate'],
  analyst: ['analytics', 'export'],
};

const defaultSettings: PortalSettings = {
  displayName: 'GhanaXplore Admin Suite',
  contactEmail: 'admin@gta.gov.gh',
  timezone: '(GMT+00:00) Accra, Ghana',
  mfaRequired: true,
  sessionTimeout: '30',
  regions: [
    { id: 1, name: 'Greater Accra', taxRate: '12.5', headquarters: true },
    { id: 2, name: 'Ashanti Region', taxRate: '10.0' },
    { id: 3, name: 'Western Region', taxRate: '11.5' },
  ],
  confidenceThreshold: 85,
  flaggingSensitivity: 'Normal',
  archivePolicy: '12 months',
  roles: defaultRoles,
};

const integrations = [
  { name: 'MoMo Gateway', detail: 'MTN & Telecel settlement, levy collection', icon: 'payments', online: true, synced: '2 min ago' },
  { name: 'GTA Official DB', detail: 'Licence register & inspection records', icon: 'database', online: true, synced: '14 min ago' },
  { name: 'ReloM8 API', detail: 'Transport & relocation partner feed', icon: 'terminal', online: false, synced: '3 days ago' },
];

function isPortalSettings(value: unknown): value is PortalSettings {
  if (!value || typeof value !== 'object') return false;
  const settings = value as Record<string, unknown>;
  const regions = settings.regions;
  const validRegions =
    Array.isArray(regions) &&
    regions.every((region: unknown) => {
      if (!region || typeof region !== 'object') return false;
      const item = region as Record<string, unknown>;
      return (
        typeof item.id === 'number' &&
        typeof item.name === 'string' &&
        typeof item.taxRate === 'string' &&
        (item.headquarters === undefined || typeof item.headquarters === 'boolean')
      );
    });
  const roles = settings.roles;
  const validRoles =
    roles === undefined ||
    (!!roles &&
      typeof roles === 'object' &&
      Object.values(roles as Record<string, unknown>).every(
        (list) => Array.isArray(list) && list.every((item) => PERMISSIONS.some((p) => p.key === item)),
      ));

  return (
    typeof settings.displayName === 'string' &&
    typeof settings.contactEmail === 'string' &&
    typeof settings.timezone === 'string' &&
    typeof settings.mfaRequired === 'boolean' &&
    typeof settings.sessionTimeout === 'string' &&
    validRegions &&
    validRoles &&
    typeof settings.confidenceThreshold === 'number' &&
    settings.confidenceThreshold >= 50 &&
    settings.confidenceThreshold <= 99 &&
    (settings.flaggingSensitivity === 'Low' ||
      settings.flaggingSensitivity === 'Normal' ||
      settings.flaggingSensitivity === 'High') &&
    (settings.archivePolicy === '12 months' ||
      settings.archivePolicy === '24 months' ||
      settings.archivePolicy === 'Never')
  );
}

function readSavedSettings(): PortalSettings | null {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;

  const parsed: unknown = JSON.parse(saved);
  if (!isPortalSettings(parsed)) {
    throw new Error('Saved portal settings have an invalid format.');
  }
  return { ...parsed, roles: { ...defaultRoles, ...(parsed.roles ?? {}) } };
}

/* ------------------------------------------------------------------ */
/*  Layout helpers                                                     */
/* ------------------------------------------------------------------ */

function SettingsSection({
  id,
  title,
  description,
  children,
  aside,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-24 grid-cols-1 gap-5 border-t border-outline-variant/70 py-8 first:border-t-0 first:pt-2 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-12 lg:py-10"
    >
      <div className="animate-fade-up">
        <h2 id={`${id}-title`} className="font-display text-[22px] font-medium tracking-tight text-on-surface">
          {title}
        </h2>
        <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-on-surface-variant">{description}</p>
        {aside && <div className="mt-4">{aside}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function SettingsCard({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-outline-variant/60 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
      {children}
    </div>
  );
}

function SettingsRow({
  label,
  hint,
  htmlFor,
  children,
  stack = false,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  stack?: boolean;
}) {
  const labelClass = 'block text-[14px] font-medium text-on-surface';
  return (
    <div
      className={`flex gap-3 px-5 py-4 sm:px-6 ${
        stack ? 'flex-col' : 'flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-6'
      }`}
    >
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className={labelClass}>
            {label}
          </label>
        ) : (
          <p className={labelClass}>{label}</p>
        )}
        {hint && <p className="mt-0.5 text-[13px] text-on-surface-variant">{hint}</p>}
      </div>
      <div className={stack ? 'w-full' : 'w-full sm:w-auto sm:min-w-[260px] sm:max-w-[320px] sm:shrink-0'}>{children}</div>
    </div>
  );
}

function PermissionCheck({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`press inline-flex h-6 w-6 items-center justify-center rounded-md border transition-all duration-300 ease-out-quart focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed ${
        checked
          ? disabled
            ? 'border-on-surface/30 bg-on-surface/30 text-white'
            : 'border-primary bg-primary text-on-primary'
          : 'border-outline-variant bg-surface-container-lowest hover:border-on-surface/40'
      }`}
    >
      <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
        <path
          d="M2.5 6.2l2.2 2.2 4.8-4.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={checked ? 0 : 1}
          style={{ transition: 'stroke-dashoffset 300ms cubic-bezier(0.25, 1, 0.5, 1)' }}
        />
      </svg>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function AdminPortalSettings() {
  const [settings, setSettings] = useState<PortalSettings>(defaultSettings);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(defaultSettings));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [apiRoles, setApiRoles] = useState<Role[]>([]);
  const [apiPermissions, setApiPermissions] = useState<Permission[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState('');
  const { toasts, push, dismiss } = useAnalyticsToasts();
  const query = search.trim().toLowerCase();
  const roles = settings.roles ?? defaultRoles;
  const dirty = JSON.stringify(settings) !== savedSnapshot;

  const sections = [
    { id: 'general', label: 'General', terms: ['general settings', 'platform display name', 'primary contact email', 'system timezone'] },
    { id: 'integrations', label: 'Integrations', terms: ['integration hub', 'momo gateway', 'gta official db', 'relom8 api'] },
    {
      id: 'security',
      label: 'Security & access',
      terms: [
        'security access',
        'multi-factor authentication',
        'mfa',
        'session timeout',
        'roles permissions',
        ...ROLES.map((role) => role.name.toLowerCase()),
      ],
    },
    {
      id: 'regions',
      label: 'Regional config',
      terms: ['regional config', ...settings.regions.map((region) => region.name.toLowerCase()), 'tax rate', 'levy'],
    },
    {
      id: 'governance',
      label: 'Content governance',
      terms: ['content governance', 'ai moderation', 'confidence threshold', 'flagging sensitivity', 'archival policy'],
    },
  ];
  const visible = Object.fromEntries(
    sections.map((section) => [section.id, !query || section.terms.some((term) => term.includes(query))]),
  ) as Record<string, boolean>;

  useEffect(() => {
    try {
      const saved = readSavedSettings();
      if (saved) {
        setSettings(saved);
        setSavedSnapshot(JSON.stringify(saved));
      }
    } catch {
      push('Saved settings could not be loaded. Current defaults are shown.', 'error');
    }
  }, [push]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setRolesError('Sign in with an administrator account to view roles and permissions.');
      setRolesLoading(false);
      return;
    }
    let active = true;
    Promise.all([adminApi.roles(token), adminApi.allPermissions(token)])
      .then(([roles, permissions]) => {
        if (!active) return;
        setApiRoles(roles);
        setApiPermissions(permissions);
        setRolesError('');
      })
      .catch((error) => {
        if (active) setRolesError(getApiErrorMessage(error, 'Unable to load roles and permissions.'));
      })
      .finally(() => {
        if (active) setRolesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  function saveSettings() {
    setSaving(true);
    try {
      const serialised = JSON.stringify(settings);
      window.localStorage.setItem(STORAGE_KEY, serialised);
      setSavedSnapshot(serialised);
      push('Settings saved on this device.');
    } catch {
      push('Settings could not be saved in this browser.', 'error');
    } finally {
      setTimeout(() => setSaving(false), 400);
    }
  }

  function discardChanges() {
    try {
      setSettings(JSON.parse(savedSnapshot) as PortalSettings);
      push('Unsaved changes discarded.', 'info');
    } catch {
      setSettings(defaultSettings);
    }
  }

  function resetSettings() {
    setSettings(defaultSettings);
    push('Default values restored in the form. Select Save changes to keep them.', 'info');
  }

  function update<K extends keyof PortalSettings>(key: K, value: PortalSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function updateRegion(id: number, field: 'name' | 'taxRate', value: string) {
    setSettings((current) => ({
      ...current,
      regions: current.regions.map((region) => (region.id === id ? { ...region, [field]: value } : region)),
    }));
  }

  function addRegion() {
    const id = Math.max(0, ...settings.regions.map((region) => region.id)) + 1;
    setSettings((current) => ({
      ...current,
      regions: [...current.regions, { id, name: 'New Region', taxRate: '10.0' }],
    }));
    push('A region was added. Update its name and tax rate before saving.', 'info');
  }

  function togglePermission(roleId: string, key: PermissionKey) {
    setSettings((current) => {
      const currentRoles = current.roles ?? defaultRoles;
      const list = currentRoles[roleId] ?? [];
      const next = list.includes(key) ? list.filter((item) => item !== key) : [...list, key];
      return { ...current, roles: { ...currentRoles, [roleId]: PERMISSIONS.map((p) => p.key).filter((k) => next.includes(k)) } };
    });
  }

  const thresholdPct = ((settings.confidenceThreshold - 50) / 49) * 100;

  return (
    <PortalShell
      portal="admin"
      breadcrumbs={[{ label: 'Portal Settings' }]}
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
        eyebrow="Portal Settings"
        title="How the portal runs"
        description="Core parameters, security, regional levies and moderation rules for the Ghana Tourism Authority’s digital infrastructure. Changes apply to every GTA admin."
        actions={
          <>
            <button type="button" onClick={resetSettings} className={analyticsButton.secondary}>
              <Icon name="restart_alt" className="text-[18px]" />
              Reset to defaults
            </button>
            <button type="button" onClick={saveSettings} className={analyticsButton.primary}>
              Save changes
            </button>
          </>
        }
      />

      {/* Search + jump links */}
      <div className="mb-4 flex flex-col gap-3 animate-fade-up lg:flex-row lg:items-center" style={{ animationDelay: '120ms' }}>
        <label className="relative lg:w-80">
          <span className="sr-only">Search configurations</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search settings, e.g. MFA or levy"
            className={`${analyticsInputClass} pl-10`}
          />
        </label>
        <nav aria-label="Settings sections" className="hide-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-disabled={!visible[section.id]}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${
                visible[section.id]
                  ? 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  : 'pointer-events-none text-outline-variant'
              }`}
            >
              {section.label}
            </a>
          ))}
        </nav>
      </div>

      <div>
        {visible.general && (
          <SettingsSection
            id="general"
            title="General"
            description="How the portal identifies itself in emails, exports and the operator-facing app."
          >
            <SettingsCard>
              <SettingsRow label="Platform display name" hint="Shown in report headers and email footers." htmlFor="display-name">
                <input
                  id="display-name"
                  type="text"
                  value={settings.displayName}
                  onChange={(event) => update('displayName', event.target.value)}
                  className={analyticsInputClass}
                />
              </SettingsRow>
              <SettingsRow label="Primary contact email" hint="Operators reply here about verification." htmlFor="contact-email">
                <input
                  id="contact-email"
                  type="email"
                  value={settings.contactEmail}
                  onChange={(event) => update('contactEmail', event.target.value)}
                  className={analyticsInputClass}
                />
              </SettingsRow>
              <SettingsRow label="System timezone" hint="Used for report cut-offs and audit logs." htmlFor="timezone">
                <select
                  id="timezone"
                  value={settings.timezone}
                  onChange={(event) => update('timezone', event.target.value)}
                  className={analyticsInputClass}
                >
                  <option>(GMT+00:00) Accra, Ghana</option>
                  <option>(GMT-05:00) New York</option>
                  <option>(GMT+01:00) London</option>
                </select>
              </SettingsRow>
            </SettingsCard>
          </SettingsSection>
        )}

        {visible.integrations && (
          <SettingsSection
            id="integrations"
            title="Integrations"
            description="External systems the portal exchanges data with. Offline integrations pause their related reports."
          >
            <SettingsCard>
              {integrations.map((integration) => (
                <div key={integration.name} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-container text-on-surface-variant">
                    <Icon name={integration.icon} className="text-[20px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-medium text-on-surface">{integration.name}</p>
                      <AnalyticsPill tone={integration.online ? 'success' : 'danger'}>
                        {integration.online ? 'Active' : 'Offline'}
                      </AnalyticsPill>
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-on-surface-variant">
                      {integration.detail} · <span className="text-outline">synced {integration.synced}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Check ${integration.name} connection`}
                    onClick={() => push(`${integration.name} connection checks are not configured in this demo.`, 'info')}
                    className={`${analyticsButton.icon} group`}
                  >
                    <Icon
                      name={integration.online ? 'sync' : 'refresh'}
                      className="text-[18px] transition-transform duration-500 group-hover:rotate-180"
                    />
                  </button>
                </div>
              ))}
            </SettingsCard>
          </SettingsSection>
        )}

        {visible.security && (
          <SettingsSection
            id="security"
            title="Security & access"
            description="Sign-in requirements for GTA staff, and what each role can see and change."
          >
            <div className="space-y-5">
              <SettingsCard>
                <SettingsRow label="Multi-factor authentication" hint="Enforce for all administrator accounts.">
                  <div className="flex items-center justify-start gap-3 sm:justify-end">
                    <span className="text-[13px] text-on-surface-variant">{settings.mfaRequired ? 'Required' : 'Optional'}</span>
                    <AnalyticsSwitch
                      checked={settings.mfaRequired}
                      onChange={(checked) => update('mfaRequired', checked)}
                      label="Require multi-factor authentication"
                    />
                  </div>
                </SettingsRow>
                <SettingsRow label="Session timeout" hint="Idle admins are signed out after this long." htmlFor="session-timeout">
                  <div className="relative">
                    <input
                      id="session-timeout"
                      type="number"
                      min="1"
                      value={settings.sessionTimeout}
                      onChange={(event) => update('sessionTimeout', event.target.value)}
                      className={`${analyticsInputClass} pr-20 tabular`}
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px] text-outline">
                      minutes
                    </span>
                  </div>
                </SettingsRow>
              </SettingsCard>

              <div className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
                <div className="flex items-center justify-between gap-3 border-b border-outline-variant/60 px-5 py-4 sm:px-6">
                  <div>
                    <h3 className="text-[15px] font-semibold text-on-surface">Roles &amp; permissions</h3>
                    <p className="text-[13px] text-on-surface-variant">
                      Server-managed RBAC definitions
                    </p>
                  </div>
                  <Icon name="group_work" className="text-[22px] text-outline" />
                </div>
                {rolesLoading && (
                  <div className="px-5 py-8 text-center text-[14px] text-on-surface-variant">Loading roles…</div>
                )}
                {!rolesLoading && rolesError && (
                  <div className="px-5 py-4 text-[14px] text-error">{rolesError}</div>
                )}
                {!rolesLoading && !rolesError && (
                  <div className="divide-y divide-outline-variant/50">
                    {apiRoles.map((role) => (
                      <div key={role.id} className="px-5 py-4 sm:px-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-semibold text-on-surface">{role.name}</p>
                          <AnalyticsPill tone={role.is_active ? 'success' : 'neutral'}>{role.is_active ? 'Active' : 'Inactive'}</AnalyticsPill>
                          {role.is_system_role && <AnalyticsPill tone="neutral">System</AnalyticsPill>}
                        </div>
                        {role.description && <p className="mt-1 text-[13px] text-on-surface-variant">{role.description}</p>}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {role.permissions.map((permission) => (
                            <span key={permission.id} className="rounded-full bg-surface-container px-2.5 py-1 text-[12px] text-on-surface-variant">
                              {permission.code}
                            </span>
                          ))}
                          {role.permissions.length === 0 && <span className="text-[13px] text-outline">No permissions assigned</span>}
                        </div>
                      </div>
                    ))}
                    {apiRoles.length === 0 && (
                      <div className="px-5 py-8 text-center text-[14px] text-on-surface-variant">No roles returned by the API.</div>
                    )}
                  </div>
                )}
                {!rolesLoading && !rolesError && apiPermissions.length > 0 && (
                  <div className="border-t border-outline-variant/60 px-5 py-4 sm:px-6">
                    <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.1em] text-outline">Available permissions</p>
                    <div className="flex flex-wrap gap-1.5">
                      {apiPermissions.map((permission) => (
                        <span key={permission.id} className="rounded-full border border-outline-variant px-2.5 py-1 text-[12px] text-on-surface-variant">
                          {permission.code}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </SettingsSection>
        )}

        {visible.regions && (
          <SettingsSection
            id="regions"
            title="Regional configuration"
            description="Tourism levy rates applied to operator receipts in each region. Rates are percentages of gross receipts."
          >
            <SettingsCard>
              <div className="hidden grid-cols-[minmax(0,1fr)_140px] gap-4 px-6 py-3 text-[12px] font-medium uppercase tracking-[0.1em] text-outline sm:grid">
                <span>Region</span>
                <span className="text-right">Levy rate</span>
              </div>
              {settings.regions.map((region) => (
                <div
                  key={region.id}
                  className="grid animate-fade-in grid-cols-[minmax(0,1fr)_120px] items-center gap-3 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_140px] sm:gap-4 sm:px-6"
                >
                  <label className="flex min-w-0 items-center gap-2">
                    <span className="sr-only">Region name</span>
                    <input
                      value={region.name}
                      onChange={(event) => updateRegion(region.id, 'name', event.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-[14px] font-medium text-on-surface transition hover:border-outline-variant focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                    />
                    {region.headquarters && (
                      <span className="shrink-0 rounded-full bg-secondary-container/30 px-2 py-0.5 text-[11px] font-semibold text-on-secondary-container">
                        HQ
                      </span>
                    )}
                  </label>
                  <label className="relative">
                    <span className="sr-only">Tax rate for {region.name}</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={region.taxRate}
                      onChange={(event) => updateRegion(region.id, 'taxRate', event.target.value)}
                      className={`${analyticsInputClass} py-1.5 pr-8 text-right tabular`}
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-outline">%</span>
                  </label>
                </div>
              ))}
              <div className="px-5 py-3 sm:px-6">
                <button
                  type="button"
                  onClick={addRegion}
                  className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-primary"
                >
                  <Icon name="add" className="text-[18px] transition-transform duration-300 group-hover:rotate-90" />
                  Add region
                </button>
              </div>
            </SettingsCard>
          </SettingsSection>
        )}

        {visible.governance && (
          <SettingsSection
            id="governance"
            title="Content governance"
            description="How reviews, photos and listings are screened before they reach travellers."
            aside={
              <AnalyticsPill tone="success" pulse>
                AI moderation active
              </AnalyticsPill>
            }
          >
            <SettingsCard>
              <SettingsRow
                label="AI confidence threshold"
                hint="Content scored below this goes to a human moderator before publishing."
                htmlFor="confidence-threshold"
                stack
              >
                <div className="flex items-center gap-4">
                  <input
                    id="confidence-threshold"
                    type="range"
                    min="50"
                    max="99"
                    value={settings.confidenceThreshold}
                    onChange={(event) => update('confidenceThreshold', Number(event.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-primary"
                    style={{
                      background: `linear-gradient(to right, #0b6623 0%, #0369a1 ${thresholdPct}%, #d6ccbe ${thresholdPct}%, #d6ccbe 100%)`,
                    }}
                  />
                  <span className="w-14 shrink-0 text-right font-display text-[22px] font-medium tracking-tight text-on-surface tabular">
                    {settings.confidenceThreshold}%
                  </span>
                </div>
                <div className="mt-1.5 flex justify-between pr-[72px] text-[12px] text-outline">
                  <span>50% · permissive</span>
                  <span>99% · strict</span>
                </div>
              </SettingsRow>
              <SettingsRow label="Flagging sensitivity" hint="How aggressively user content is flagged for policy review.">
                <AnalyticsSegmented
                  label="Flagging sensitivity"
                  value={settings.flaggingSensitivity}
                  onChange={(level) => update('flaggingSensitivity', level)}
                  options={(['Low', 'Normal', 'High'] as const).map((level) => ({ value: level, label: level }))}
                />
              </SettingsRow>
              <SettingsRow
                label="Archival policy"
                hint="When reviewed operator content moves to long-term storage."
                htmlFor="archive-policy"
              >
                <select
                  id="archive-policy"
                  value={settings.archivePolicy}
                  onChange={(event) => update('archivePolicy', event.target.value as ArchivePolicy)}
                  className={analyticsInputClass}
                >
                  <option value="12 months">Archive after 12 months</option>
                  <option value="24 months">Archive after 24 months</option>
                  <option value="Never">Never archive (always live)</option>
                </select>
              </SettingsRow>
            </SettingsCard>
          </SettingsSection>
        )}

        {query && !Object.values(visible).some(Boolean) && (
          <div className="rounded-2xl border border-dashed border-outline-variant px-6 py-14 text-center">
            <Icon name="search_off" className="text-[28px] text-outline" />
            <p className="mt-2 text-[14px] text-on-surface-variant">No settings match “{search}”.</p>
            <button type="button" onClick={() => setSearch('')} className="mt-3 text-[13px] font-medium text-primary link-underline">
              Clear search
            </button>
          </div>
        )}
      </div>

      <footer className={`mt-10 border-t border-outline-variant/70 pt-5 text-[12px] text-outline ${dirty ? 'pb-24' : ''}`}>
        © 2024 Ghana Tourism Authority. Digital Infrastructure &amp; Security Unit (DISU).
      </footer>

      {/* Sticky save bar — direct child of the shell so `fixed` is never trapped by a transformed ancestor */}
      <div
        role="region"
        aria-label="Unsaved changes"
        aria-hidden={!dirty}
        className={`fixed inset-x-3 bottom-3 z-50 transition-all duration-500 ease-out-expo sm:inset-x-6 sm:bottom-5 lg:left-[calc(16rem+2.5rem)] lg:right-10 ${
          dirty ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[140%] opacity-0'
        }`}
      >
        <div className="mx-auto flex max-w-[1280px] items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-lift sm:px-5">
          <span className="relative hidden h-2 w-2 sm:flex">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary-container/60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-secondary-container" />
          </span>
          <p className="min-w-0 flex-1 text-[14px]">
            <span className="font-medium">Unsaved changes</span>
            <span className="hidden text-white/60 sm:inline"> — they apply to every GTA admin once saved.</span>
          </p>
          <button
            type="button"
            onClick={discardChanges}
            tabIndex={dirty ? 0 : -1}
            className="press rounded-xl px-3 py-2 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={saveSettings}
            tabIndex={dirty ? 0 : -1}
            disabled={saving}
            className="press inline-flex items-center gap-1.5 rounded-xl bg-secondary-container px-4 py-2 text-[13px] font-semibold text-on-secondary-fixed transition-colors hover:bg-secondary-fixed disabled:opacity-70"
          >
            <Icon name={saving ? 'progress_activity' : 'check'} className={`text-[18px] ${saving ? 'animate-spin' : ''}`} />
            Save changes
          </button>
        </div>
      </div>

      <AnalyticsToastViewport toasts={toasts} dismiss={dismiss} raised={dirty} />
    </PortalShell>
  );
}
