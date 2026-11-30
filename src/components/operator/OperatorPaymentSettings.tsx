'use client';

import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { operatorApi } from '@/lib/api/operator';
import { getAccessToken } from '@/lib/auth/session';
import {
  Field,
  Icon,
  SaveBar,
  SegmentedControl,
  SettingsSection,
  SettingsShell,
  StatusPill,
  ToastViewport,
  Toggle,
  inputClass,
  primaryButton,
  secondaryButton,
  useToasts,
} from './settings/SettingsKit';

type PaymentMethodType = 'bank' | 'mobile-money';
type PayoutSchedule = 'weekly' | 'biweekly' | 'monthly';

interface PaymentMethod {
  id: string;
  type: PaymentMethodType;
  name: string;
  lastFour: string;
  primary: boolean;
}

interface PaymentMethodDraft {
  type: PaymentMethodType;
  name: string;
  lastFour: string;
  primary: boolean;
}

interface TaxInfo {
  entityName: string;
  tin: string;
  registrationNumber: string;
  vatNumber: string;
}

const initialMethods: PaymentMethod[] = [
  { id: 'bank-1', type: 'bank', name: 'EcoBank Ghana Ltd.', lastFour: '4829', primary: true },
  { id: 'momo-1', type: 'mobile-money', name: 'MTN Mobile Money', lastFour: '4567', primary: false },
  { id: 'voda-1', type: 'mobile-money', name: 'Vodafone Cash', lastFour: '8812', primary: false },
];

const initialPayouts = [
  { id: 'payout-1', reference: 'PO-20231012', amount: 'GH₵ 4,250.00', date: 'Oct 12, 2023', method: 'EcoBank', status: 'Paid' },
  { id: 'payout-2', reference: 'PO-20231005', amount: 'GH₵ 1,120.50', date: 'Oct 05, 2023', method: 'MTN MoMo', status: 'Paid' },
  { id: 'payout-3', reference: 'PO-20230928', amount: 'GH₵ 3,890.50', date: 'Sep 28, 2023', method: 'EcoBank', status: 'Paid' },
];

const initialTaxInfo: TaxInfo = {
  entityName: 'GhanaXplore Adventures Ltd.',
  tin: '',
  registrationNumber: '',
  vatNumber: '',
};

const scheduleOptions: Array<{ value: PayoutSchedule; label: string; detail: string }> = [
  { value: 'weekly', label: 'Weekly', detail: 'Every Monday' },
  { value: 'biweekly', label: 'Bi-weekly', detail: 'On the 1st and 15th' },
  { value: 'monthly', label: 'Monthly', detail: 'Last day of the month' },
];

const providerSuggestions: Record<PaymentMethodType, string[]> = {
  'mobile-money': ['MTN Mobile Money', 'Vodafone Cash', 'AirtelTigo Money'],
  bank: ['GCB Bank', 'EcoBank Ghana Ltd.', 'Fidelity Bank Ghana'],
};

const emptyDraft: PaymentMethodDraft = {
  type: 'bank',
  name: '',
  lastFour: '',
  primary: false,
};

function provider(method: Pick<PaymentMethod, 'type' | 'name'>) {
  const name = method.name.toLowerCase();
  if (method.type === 'mobile-money') {
    if (name.includes('mtn')) return { mark: 'MoMo', className: 'bg-gold text-ink', label: 'MTN Mobile Money' };
    if (name.includes('vodafone') || name.includes('telecel')) return { mark: 'VC', className: 'bg-sunset text-white', label: 'Mobile money' };
    if (name.includes('airtel') || name.includes('tigo')) return { mark: 'AT', className: 'bg-ocean text-white', label: 'Mobile money' };
    return { mark: 'MM', className: 'bg-brown text-white', label: 'Mobile money' };
  }
  return { mark: '', className: 'bg-ink text-white', label: 'Bank account' };
}

function nextPayoutDate(schedule: PayoutSchedule, from: Date) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  if (schedule === 'weekly') {
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  } else if (schedule === 'biweekly') {
    if (d.getDate() < 15) d.setDate(15);
    else d.setMonth(d.getMonth() + 1, 1);
  } else {
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    if (last.getDate() === d.getDate()) return new Date(d.getFullYear(), d.getMonth() + 2, 0);
    return last;
  }
  return d;
}

function sameTax(a: TaxInfo, b: TaxInfo) {
  return a.entityName === b.entityName && a.tin === b.tin && a.registrationNumber === b.registrationNumber && a.vatNumber === b.vatNumber;
}

export function OperatorPaymentSettings() {
  const [methods, setMethods] = useState(initialMethods);
  const [schedule, setSchedule] = useState<PayoutSchedule>('weekly');
  const [draft, setDraft] = useState<PaymentMethodDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [taxInfo, setTaxInfo] = useState<TaxInfo>(initialTaxInfo);
  const [saved, setSaved] = useState<{ schedule: PayoutSchedule; taxInfo: TaxInfo }>({ schedule: 'weekly', taxInfo: initialTaxInfo });
  const [today, setToday] = useState<Date | null>(null);
  const [payouts, setPayouts] = useState(initialPayouts);
  const { toasts, notify, dismiss } = useToasts();

  const dirty = schedule !== saved.schedule || !sameTax(taxInfo, saved.taxInfo);

  useEffect(() => setToday(new Date()), []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    let cancelled = false;
    operatorApi
      .operatorPaymentHistory(token, { per_page: 10 })
      .then((res) => {
        if (cancelled || !res.items?.length) return;
        const mapped = res.items.map((item, idx) => ({
          id: item.id || `pay-${idx}`,
          reference: item.reference || item.booking_id?.slice(0, 8).toUpperCase() || 'PAYOUT',
          amount: `GH₵ ${Number(item.amount_ghs ?? 0).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          date: item.created_at
            ? new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
            : '—',
          method: 'Paystack',
          status: item.status === 'completed' ? 'Paid' : item.status.charAt(0).toUpperCase() + item.status.slice(1),
        }));
        setPayouts(mapped);
      })
      .catch(() => {
        // Keep demo payouts on fallback.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!editingId) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && closeMethodDialog();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [editingId]);

  const nextPayout = useMemo(
    () =>
      today
        ? new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(nextPayoutDate(schedule, today))
        : null,
    [schedule, today],
  );

  function openAddMethod() {
    setDraft({ ...emptyDraft, primary: methods.length === 0 });
    setEditingId('new');
  }

  function openEditMethod(method: PaymentMethod) {
    setDraft({
      type: method.type,
      name: method.name,
      lastFour: method.lastFour,
      primary: method.primary,
    });
    setEditingId(method.id);
  }

  function closeMethodDialog() {
    setEditingId(null);
    setDraft(emptyDraft);
  }

  function saveMethod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const lastFour = draft.lastFour.trim();
    if (!name || !/^\d{4}$/.test(lastFour)) {
      notify('Enter a method name and exactly four account-ending digits.', 'error');
      return;
    }

    if (editingId === 'new') {
      const newMethod: PaymentMethod = {
        id: `method-${Date.now()}`,
        type: draft.type,
        name,
        lastFour,
        primary: draft.primary || methods.length === 0,
      };
      setMethods((current) => [
        ...current.map((method) => (newMethod.primary ? { ...method, primary: false } : method)),
        newMethod,
      ]);
    } else if (editingId) {
      setMethods((current) =>
        current.map((method) => ({
          ...(method.id === editingId
            ? { ...method, type: draft.type, name, lastFour, primary: draft.primary }
            : method),
          ...(draft.primary && method.id !== editingId ? { primary: false } : {}),
        })),
      );
    }

    closeMethodDialog();
    notify('Payout method updated in this demo only. No account information was sent or saved.', 'info');
  }

  function removeMethod(id: string) {
    const removed = methods.find((method) => method.id === id);
    if (!removed) return;
    const remaining = methods.filter((method) => method.id !== id);
    if (removed.primary && remaining.length > 0) {
      remaining[0] = { ...remaining[0], primary: true };
    }
    setMethods(remaining);
    notify('Payout method removed from this demo only. No payment account was changed.', 'info');
  }

  function makePrimary(id: string) {
    setMethods((current) => current.map((method) => ({ ...method, primary: method.id === id })));
    notify('Primary payout method changed in this demo only.', 'info');
  }

  function saveSettings() {
    setSaved({ schedule, taxInfo });
    notify('Schedule and tax details are preview-only in this demo. Nothing was sent or saved.', 'info');
  }

  function saveTaxInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveSettings();
  }

  function discardChanges() {
    setSchedule(saved.schedule);
    setTaxInfo(saved.taxInfo);
    notify('Changes discarded.', 'info');
  }

  const draftProvider = provider(draft);

  const methodDialog = editingId && (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeMethodDialog();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="method-dialog-title"
        className="max-h-[92vh] w-full max-w-md animate-fade-up overflow-y-auto rounded-t-3xl bg-surface-container-lowest p-5 shadow-lift sm:animate-scale-in sm:rounded-3xl sm:p-6"
      >
        <div className="mb-1 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-[11px] font-bold tracking-tight transition-colors duration-300 ${draftProvider.className}`}>
              {draftProvider.mark || <Icon name="account_balance" className="text-[20px]" />}
            </span>
            <h2 id="method-dialog-title" className="font-display text-[22px] font-medium tracking-tight">
              {editingId === 'new' ? 'Add payout method' : 'Edit payout method'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeMethodDialog}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>
        <p className="mb-5 text-[13px] leading-relaxed text-on-surface-variant">
          Demo only. Enter a display name and the last four digits — never a full account number.
        </p>
        <form onSubmit={saveMethod} className="space-y-5">
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-on-surface">
              Method type
            </p>
            <SegmentedControl
              label="Method type"
              options={[
                { value: 'bank', label: 'Bank account' },
                { value: 'mobile-money', label: 'Mobile money' },
              ]}
              value={draft.type}
              onChange={(next) => setDraft((current) => ({ ...current, type: next }))}
            />
          </div>
          <Field label="Bank or provider name" htmlFor="method-name">
            <input
              id="method-name"
              required
              autoFocus
              maxLength={60}
              value={draft.name}
              onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
              className={inputClass}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {providerSuggestions[draft.type].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setDraft((current) => ({ ...current, name: suggestion }))}
                  className={`press rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                    draft.name === suggestion
                      ? 'border-primary bg-primary/[0.06] text-primary'
                      : 'border-outline-variant text-on-surface-variant hover:border-on-surface/30 hover:text-on-surface'
                  }`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Field>
          <Field label={draft.type === 'bank' ? 'Account ending in' : 'Wallet number ending in'} htmlFor="method-last-four">
            <input
              id="method-last-four"
              required
              inputMode="numeric"
              autoComplete="off"
              pattern="\d{4}"
              maxLength={4}
              value={draft.lastFour}
              onChange={(event) => setDraft((current) => ({
                ...current,
                lastFour: event.target.value.replace(/\D/g, '').slice(0, 4),
              }))}
              placeholder="4 digits only"
              className={`${inputClass} tabular tracking-[0.2em]`}
            />
          </Field>
          <div className="flex items-center justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
            <span id="method-primary-label" className="text-[14px] text-on-surface">
              Make this my primary payout method
            </span>
            <Toggle
              checked={draft.primary}
              onChange={(next) => setDraft((current) => ({ ...current, primary: next }))}
              label="Make this my primary payout method"
            />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeMethodDialog} className={secondaryButton}>
              Cancel
            </button>
            <button type="submit" className={primaryButton}>
              Save method
            </button>
          </div>
        </form>
      </section>
    </div>
  );

  return (
    <SettingsShell
      section="payments"
      title="Payments"
      description="Where your earnings land, how often, and the details GRA needs for your invoices."
      actions={
        <button type="button" onClick={openAddMethod} className={primaryButton}>
          <Icon name="add" className="text-[18px]" />
          Add payout method
        </button>
      }
      floating={
        <>
          <SaveBar visible={dirty} onSave={saveSettings} onDiscard={discardChanges} />
          <ToastViewport toasts={toasts} onDismiss={dismiss} raised={dirty} />
          {methodDialog}
        </>
      }
    >
      <SettingsSection
        id="methods"
        title="Payout methods"
        description="We send each payout to your primary method. Keep a backup on file in case a transfer bounces."
      >
        <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2">
          {methods.map((method, index) => {
            const brand = provider(method);
            return (
              <article
                key={method.id}
                style={{ ['--i' as string]: index }}
                className={`group relative flex min-h-[10.5rem] flex-col rounded-2xl border bg-surface-container-lowest p-4 transition-[border-color,box-shadow] duration-300 hover:shadow-card sm:p-5 ${
                  method.primary ? 'border-primary/50 shadow-[inset_0_0_0_1px_rgba(13,99,27,0.25)]' : 'border-outline-variant/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-[11px] font-bold tracking-tight ${brand.className}`}>
                    {brand.mark || <Icon name="account_balance" className="text-[20px]" />}
                  </span>
                  {method.primary ? (
                    <StatusPill tone="success">Primary</StatusPill>
                  ) : (
                    <button
                      type="button"
                      onClick={() => makePrimary(method.id)}
                      aria-label={`Make ${method.name} primary`}
                      className="rounded-lg px-2 py-1 text-[12px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                    >
                      Make primary
                    </button>
                  )}
                </div>
                <div className="mt-4 min-w-0">
                  <p className="truncate text-[15px] font-semibold text-on-surface">{method.name}</p>
                  <p className="text-[12px] text-on-surface-variant">{method.type === 'bank' ? 'Bank account' : 'Mobile money wallet'}</p>
                </div>
                <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                  <p className="tabular font-display text-[19px] tracking-[0.12em] text-on-surface">
                    <span className="text-outline">•••• </span>
                    {method.lastFour}
                  </p>
                  <div className="flex gap-0.5 opacity-100 transition-opacity duration-300 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => openEditMethod(method)}
                      aria-label={`Edit ${method.name}`}
                      title="Edit"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                    >
                      <Icon name="edit" className="text-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeMethod(method.id)}
                      aria-label={`Remove ${method.name}`}
                      title="Remove"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
                    >
                      <Icon name="delete" className="text-[18px]" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          <button
            type="button"
            onClick={openAddMethod}
            className="press group flex min-h-[10.5rem] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-outline-variant text-on-surface-variant transition-colors hover:border-primary/60 hover:bg-primary/[0.03] hover:text-primary"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-current">
              <Icon name="add" className="text-[20px] transition-transform duration-300 group-hover:rotate-90" />
            </span>
            <span className="text-[14px] font-medium">Add a method</span>
            <span className="text-[12px] text-on-surface-variant">MoMo, Vodafone Cash or bank</span>
          </button>
        </div>
      </SettingsSection>

      <SettingsSection
        id="schedule"
        title="Payout schedule"
        description="Payouts include every completed booking up to the day before. Transfers to MoMo land within minutes; banks can take a working day."
      >
        <div className="max-w-md">
          <SegmentedControl label="Payout schedule" options={scheduleOptions} value={schedule} onChange={setSchedule} />
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-outline-variant/70 bg-surface-container-lowest px-4 py-3.5">
            <Icon name="event" className="mt-0.5 text-[20px] text-primary" />
            <div className="min-w-0">
              <p className="text-[12px] uppercase tracking-[0.1em] text-on-surface-variant">Next payout</p>
              <p key={nextPayout ?? 'pending'} className="animate-fade-in text-[15px] font-medium text-on-surface">
                {nextPayout ?? '—'}
              </p>
              <p className="mt-0.5 text-[12px] text-on-surface-variant">
                {scheduleOptions.find((option) => option.value === schedule)?.detail} · preview only in this demo
              </p>
            </div>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        id="tax"
        title="Tax information"
        description="Printed on the invoices we issue to travellers and shared with the Ghana Revenue Authority."
      >
        <form id="tax-form" onSubmit={saveTaxInfo} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Business entity name" htmlFor="entity-name" className="sm:col-span-2">
            <input
              id="entity-name"
              value={taxInfo.entityName}
              maxLength={100}
              onChange={(event) => setTaxInfo((current) => ({ ...current, entityName: event.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="Tax Identification Number (TIN)" htmlFor="tin" hint="Starts with P00 or C00 — 11 characters.">
            <input
              id="tin"
              value={taxInfo.tin}
              maxLength={30}
              autoComplete="off"
              onChange={(event) => setTaxInfo((current) => ({ ...current, tin: event.target.value }))}
              placeholder="C00XXXXXXXX"
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="Business registration number" htmlFor="registration-number">
            <input
              id="registration-number"
              value={taxInfo.registrationNumber}
              maxLength={40}
              autoComplete="off"
              onChange={(event) => setTaxInfo((current) => ({ ...current, registrationNumber: event.target.value }))}
              placeholder="ORC registration no."
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Field label="VAT registration number" htmlFor="vat-number" aside="Optional" className="sm:col-span-2">
            <input
              id="vat-number"
              value={taxInfo.vatNumber}
              maxLength={40}
              autoComplete="off"
              onChange={(event) => setTaxInfo((current) => ({ ...current, vatNumber: event.target.value }))}
              placeholder="Only if you’re VAT registered"
              className={`${inputClass} font-mono`}
            />
          </Field>
        </form>
      </SettingsSection>

      <SettingsSection
        id="history"
        title="Recent payouts"
        description="Your last three transfers."
        aside={
          <button
            type="button"
            onClick={() => notify('Full payout history is not connected in this demo.', 'info')}
            className="group inline-flex items-center gap-1 text-[13px] font-medium text-primary"
          >
            <span className="link-underline">View all transactions</span>
            <Icon name="arrow_forward" className="text-[16px] transition-transform duration-300 group-hover:translate-x-0.5" />
          </button>
        }
      >
        <div className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          <table className="hidden w-full text-left sm:table">
            <thead>
              <tr className="border-b border-outline-variant/70 bg-surface-container-low text-[12px] uppercase tracking-[0.1em] text-on-surface-variant">
                <th scope="col" className="px-4 py-2.5 font-medium">Date</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Reference</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Method</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Amount</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 text-[14px]">
              {payouts.map((payout) => (
                <tr key={payout.id} className="transition-colors hover:bg-surface-container-low">
                  <td className="tabular whitespace-nowrap px-4 py-3 text-on-surface">{payout.date}</td>
                  <td className="tabular px-4 py-3 font-mono text-[13px] text-on-surface-variant">{payout.reference}</td>
                  <td className="px-4 py-3 text-on-surface-variant">{payout.method}</td>
                  <td className="tabular whitespace-nowrap px-4 py-3 text-right font-medium text-on-surface">{payout.amount}</td>
                  <td className="px-4 py-3 text-right">
                    <StatusPill tone={payout.status === 'Paid' ? 'success' : 'warning'}>{payout.status}</StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-outline-variant/60 sm:hidden">
            {payouts.map((payout) => (
              <li key={payout.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="tabular text-[15px] font-medium text-on-surface">{payout.amount}</p>
                  <p className="mt-0.5 truncate text-[12px] text-on-surface-variant">
                    {payout.date} · {payout.method} · <span className="font-mono">{payout.reference}</span>
                  </p>
                </div>
                <StatusPill tone={payout.status === 'Paid' ? 'success' : 'warning'}>{payout.status}</StatusPill>
              </li>
            ))}
          </ul>
        </div>
      </SettingsSection>

      <div aria-hidden="true" className="h-16" />
    </SettingsShell>
  );
}
