'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Icon,
  SaveBar,
  SegmentedControl,
  SettingsSection,
  SettingsShell,
  ToastViewport,
  Toggle,
  secondaryButton,
  useToasts,
} from './settings/SettingsKit';

type ChannelKey = 'email' | 'push' | 'sms';
type EventKey =
  | 'newBooking'
  | 'cancellations'
  | 'itineraryChanges'
  | 'guestReviews'
  | 'payoutInitiated'
  | 'payoutFailed'
  | 'monthlyInvoice'
  | 'directMessages'
  | 'responseWarnings'
  | 'featureAnnouncements'
  | 'marketingTips';
type ReportFrequency = 'daily' | 'weekly' | 'monthly' | 'none';
type ChannelMatrix = Record<ChannelKey, boolean>;

interface NotificationPreferences {
  channels: Record<ChannelKey, boolean>;
  /** Per-event, per-channel delivery matrix. */
  events: Record<EventKey, ChannelMatrix>;
  reportFrequency: ReportFrequency;
}

const STORAGE_KEY = 'ghanaxplore-operator-notification-preferences';
const CHANNEL_KEYS: ChannelKey[] = ['email', 'sms', 'push'];
const EVENT_KEYS: EventKey[] = [
  'newBooking',
  'cancellations',
  'itineraryChanges',
  'guestReviews',
  'payoutInitiated',
  'payoutFailed',
  'monthlyInvoice',
  'directMessages',
  'responseWarnings',
  'featureAnnouncements',
  'marketingTips',
];

const m = (email: boolean, sms: boolean, push: boolean): ChannelMatrix => ({ email, sms, push });

const defaultPreferences: NotificationPreferences = {
  channels: { email: true, push: true, sms: false },
  events: {
    newBooking: m(true, false, true),
    cancellations: m(true, true, true),
    itineraryChanges: m(true, false, true),
    guestReviews: m(false, false, false),
    payoutInitiated: m(true, false, true),
    payoutFailed: m(true, true, true),
    monthlyInvoice: m(false, false, false),
    directMessages: m(true, false, true),
    responseWarnings: m(true, false, true),
    featureAnnouncements: m(false, false, false),
    marketingTips: m(false, false, false),
  },
  reportFrequency: 'weekly',
};

const channels: Array<{ key: ChannelKey; title: string; short: string; description: string; icon: string }> = [
  { key: 'email', title: 'Email', short: 'Email', description: 'Sent to kwame@ghanaxplore.com', icon: 'mail' },
  { key: 'sms', title: 'SMS', short: 'SMS', description: '+233 24 *** **67 · urgent issues only', icon: 'sms' },
  { key: 'push', title: 'Push', short: 'Push', description: 'Browser and the GhanaXplore Operator app', icon: 'notifications_active' },
];

const eventGroups: Array<{
  title: string;
  description: string;
  icon: string;
  events: Array<{ key: EventKey; title: string; description: string }>;
}> = [
  {
    title: 'Bookings & reservations',
    description: 'New bookings, cancellations and changes.',
    icon: 'event_available',
    events: [
      { key: 'newBooking', title: 'New booking confirmed', description: 'The moment a traveller pays' },
      { key: 'cancellations', title: 'Booking cancelled', description: 'When a guest cancels a trip' },
      { key: 'itineraryChanges', title: 'Itinerary changed', description: 'Dates, group size or pickup point' },
      { key: 'guestReviews', title: 'New guest review', description: 'When a traveller reviews your experience' },
    ],
  },
  {
    title: 'Payouts & financials',
    description: 'Revenue, transfers and statements.',
    icon: 'payments',
    events: [
      { key: 'payoutInitiated', title: 'Payout sent', description: 'Money is on its way to you' },
      { key: 'payoutFailed', title: 'Payout failed', description: 'A transfer bounced or was rejected' },
      { key: 'monthlyInvoice', title: 'Monthly statement ready', description: 'Your statement is available' },
    ],
  },
  {
    title: 'Guest communications',
    description: 'Messages from prospective travellers.',
    icon: 'chat',
    events: [
      { key: 'directMessages', title: 'New direct message', description: 'Questions from travellers' },
      { key: 'responseWarnings', title: 'Response time reminder', description: 'A guest has waited over 2 hours' },
    ],
  },
  {
    title: 'Platform & marketing',
    description: 'Product updates and growth ideas.',
    icon: 'campaign',
    events: [
      { key: 'featureAnnouncements', title: 'New features', description: 'Updates to GhanaXplore' },
      { key: 'marketingTips', title: 'Marketing tips', description: 'Seasonal ideas — Easter, PANAFEST, Detty December' },
    ],
  },
];

const reportOptions: Array<{ value: ReportFrequency; label: string; detail: string }> = [
  { value: 'daily', label: 'Daily', detail: 'A short summary every morning at 8:00 AM.' },
  { value: 'weekly', label: 'Weekly', detail: 'One digest every Monday — bookings, payouts and reviews from the past week.' },
  { value: 'monthly', label: 'Monthly', detail: 'Monthly insights on the 1st, with season-on-season comparisons.' },
  { value: 'none', label: 'Off', detail: 'No automated reports. You’ll still get the alerts selected above.' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object';
}

function isReportFrequency(value: unknown): value is ReportFrequency {
  return value === 'daily' || value === 'weekly' || value === 'monthly' || value === 'none';
}

/** Accepts the current matrix format and the legacy one-boolean-per-event format. */
function normalizePreferences(value: unknown): NotificationPreferences | null {
  if (!isRecord(value)) return null;
  const savedChannels = value.channels;
  const savedEvents = value.events;
  if (!isRecord(savedChannels) || !isRecord(savedEvents)) return null;
  if (!CHANNEL_KEYS.every((key) => typeof savedChannels[key] === 'boolean')) return null;
  if (!isReportFrequency(value.reportFrequency)) return null;

  const events = {} as Record<EventKey, ChannelMatrix>;
  for (const key of EVENT_KEYS) {
    const entry = savedEvents[key];
    if (typeof entry === 'boolean') {
      events[key] = { email: entry, push: entry, sms: entry && defaultPreferences.events[key].sms };
    } else if (isRecord(entry) && CHANNEL_KEYS.every((channel) => typeof entry[channel] === 'boolean')) {
      events[key] = { email: entry.email as boolean, sms: entry.sms as boolean, push: entry.push as boolean };
    } else {
      return null;
    }
  }

  return {
    channels: { email: savedChannels.email as boolean, sms: savedChannels.sms as boolean, push: savedChannels.push as boolean },
    events,
    reportFrequency: value.reportFrequency,
  };
}

function readSavedPreferences(): NotificationPreferences | null {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;

  const parsed = normalizePreferences(JSON.parse(saved) as unknown);
  if (!parsed) {
    throw new Error('Saved notification preferences have an invalid format.');
  }
  return parsed;
}

const matrixGrid = 'grid grid-cols-[minmax(0,1fr)_repeat(3,2.75rem)] items-center gap-x-1 sm:grid-cols-[minmax(0,1fr)_repeat(3,4.5rem)] sm:gap-x-2';

export function OperatorNotificationPreferences() {
  const [preferences, setPreferences] = useState<NotificationPreferences>(defaultPreferences);
  const [saved, setSaved] = useState<NotificationPreferences>(defaultPreferences);
  const { toasts, notify, dismiss } = useToasts();

  const dirty = useMemo(() => JSON.stringify(preferences) !== JSON.stringify(saved), [preferences, saved]);
  const activeAlerts = EVENT_KEYS.reduce(
    (total, key) => total + CHANNEL_KEYS.filter((channel) => preferences.channels[channel] && preferences.events[key][channel]).length,
    0,
  );

  useEffect(() => {
    try {
      const stored = readSavedPreferences();
      if (stored) {
        setPreferences(stored);
        setSaved(stored);
      }
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Unable to load notification preferences.', 'error');
    }
  }, [notify]);

  function updateChannel(key: ChannelKey, enabled: boolean) {
    setPreferences((current) => ({
      ...current,
      channels: { ...current.channels, [key]: enabled },
    }));
  }

  function updateEvent(key: EventKey, channel: ChannelKey, enabled: boolean) {
    setPreferences((current) => ({
      ...current,
      events: { ...current.events, [key]: { ...current.events[key], [channel]: enabled } },
    }));
  }

  function savePreferences() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
      setSaved(preferences);
      notify('Notification preferences saved on this device.');
    } catch {
      notify('Notification preferences could not be saved in this browser.', 'error');
    }
  }

  function discardChanges() {
    setPreferences(saved);
    notify('Changes discarded.', 'info');
  }

  function resetPreferences() {
    setPreferences(defaultPreferences);
    notify('Default preferences restored. Select Save changes to keep them.', 'info');
  }

  const report = reportOptions.find((option) => option.value === preferences.reportFrequency) ?? reportOptions[1];

  return (
    <SettingsShell
      section="notifications"
      title="Notifications"
      description="Choose what reaches you, and where. Urgent booking issues can come by SMS; everything else can wait for your inbox."
      actions={
        <button type="button" onClick={resetPreferences} className={secondaryButton}>
          <Icon name="restart_alt" className="text-[18px]" />
          Restore defaults
        </button>
      }
      floating={
        <>
          <SaveBar visible={dirty} onSave={savePreferences} onDiscard={discardChanges} />
          <ToastViewport toasts={toasts} onDismiss={dismiss} raised={dirty} />
        </>
      }
    >
      <SettingsSection
        id="channels"
        title="Delivery channels"
        description="Turn a channel off to pause every alert sent through it, without losing your choices below."
      >
        <ul className="divide-y divide-outline-variant/70 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          {channels.map((channel) => {
            const on = preferences.channels[channel.key];
            return (
              <li key={channel.key} className="flex items-center gap-3.5 px-4 py-3.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
                    on ? 'bg-primary/10 text-primary' : 'bg-surface-container text-outline'
                  }`}
                >
                  <Icon name={channel.icon} className="text-[19px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-on-surface">{channel.title}</p>
                  <p id={`channel-${channel.key}-desc`} className="truncate text-[13px] text-on-surface-variant">
                    {channel.description}
                  </p>
                </div>
                <Toggle
                  checked={on}
                  onChange={(next) => updateChannel(channel.key, next)}
                  label={`${channel.title} notifications`}
                  describedBy={`channel-${channel.key}-desc`}
                />
              </li>
            );
          })}
        </ul>
      </SettingsSection>

      <SettingsSection
        id="alerts"
        title="Alerts"
        description="Pick a channel for each kind of update."
        aside={
          <p className="text-[13px] text-on-surface-variant">
            <span className="tabular font-display text-[28px] leading-none text-on-surface">{activeAlerts}</span>
            <span className="ml-2">alerts switched on</span>
          </p>
        }
      >
        <div className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          <div className={`${matrixGrid} border-b border-outline-variant/70 bg-surface-container-low px-4 py-2.5`}>
            <span className="text-[12px] font-medium uppercase tracking-[0.1em] text-on-surface-variant">Event</span>
            {channels.map((channel) => (
              <span
                key={channel.key}
                className={`text-center text-[12px] font-medium uppercase tracking-[0.1em] transition-colors ${
                  preferences.channels[channel.key] ? 'text-on-surface-variant' : 'text-outline-variant line-through'
                }`}
              >
                {channel.short}
              </span>
            ))}
          </div>

          {eventGroups.map((group, groupIndex) => (
            <div key={group.title} className={groupIndex > 0 ? 'border-t border-outline-variant/70' : ''}>
              <div className="flex items-center gap-2.5 px-4 pb-1 pt-4">
                <Icon name={group.icon} className="text-[18px] text-primary" />
                <h3 className="text-[13px] font-semibold text-on-surface">{group.title}</h3>
                <span className="hidden text-[13px] text-on-surface-variant sm:inline">— {group.description}</span>
              </div>
              <ul>
                {group.events.map((event) => (
                  <li key={event.key} className={`${matrixGrid} px-4 py-2.5 transition-colors hover:bg-surface-container-low/70`}>
                    <div className="min-w-0 pr-2">
                      <p className="text-[14px] text-on-surface">{event.title}</p>
                      <p className="truncate text-[12px] text-on-surface-variant">{event.description}</p>
                    </div>
                    {channels.map((channel) => (
                      <span key={channel.key} className="flex justify-center">
                        <Toggle
                          size="sm"
                          checked={preferences.events[event.key][channel.key]}
                          disabled={!preferences.channels[channel.key]}
                          onChange={(next) => updateEvent(event.key, channel.key, next)}
                          label={`${event.title} by ${channel.title}`}
                        />
                      </span>
                    ))}
                  </li>
                ))}
                {group.title === 'Platform & marketing' && (
                  <li className={`${matrixGrid} px-4 py-2.5`}>
                    <div className="min-w-0 pr-2">
                      <p className="flex flex-wrap items-center gap-2 text-[14px] text-on-surface">
                        Critical system alerts
                        <span className="rounded-full bg-error/10 px-2 py-0.5 text-[11px] font-medium text-error">Required</span>
                      </p>
                      <p className="truncate text-[12px] text-on-surface-variant">Security and legal notices</p>
                    </div>
                    {channels.map((channel) => (
                      <span key={channel.key} className="flex justify-center" title="Always on">
                        <Icon name="lock" className="text-[16px] text-outline" />
                        <span className="sr-only">Critical system alerts are always enabled by {channel.title}</span>
                      </span>
                    ))}
                  </li>
                )}
              </ul>
              <div className="h-2" />
            </div>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        id="reports"
        title="Automated reports"
        description="A single consolidated email instead of a steady drip of pings."
      >
        <div className="max-w-md">
          <SegmentedControl
            label="Automated report frequency"
            options={reportOptions}
            value={preferences.reportFrequency}
            onChange={(next) => setPreferences((current) => ({ ...current, reportFrequency: next }))}
          />
          <p key={report.value} className="mt-3 animate-fade-in text-[13px] leading-relaxed text-on-surface-variant">
            {report.detail}
          </p>
        </div>
      </SettingsSection>

      <div aria-hidden="true" className="h-16" />
    </SettingsShell>
  );
}
