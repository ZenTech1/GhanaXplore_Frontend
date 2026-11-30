'use client';

import { type ChangeEvent, type DragEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api/client';
import { operatorApi } from '@/lib/api/operator';
import { getAccessToken } from '@/lib/auth/session';
import {
  Field,
  Icon,
  SaveBar,
  SettingsSection,
  SettingsShell,
  StatusPill,
  ToastViewport,
  inputClass,
  useToasts,
} from './settings/SettingsKit';

interface OperatorProfile {
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  bio: string;
}

const STORAGE_KEY = 'ghanaxplore-operator-profile';
const BIO_LIMIT = 300;
const defaultProfile: OperatorProfile = {
  fullName: 'Kwame Mensah',
  email: 'kwame.mensah@ghanaxplore.com',
  phone: '55 123 4567',
  businessName: "Kwame's Heritage Tours",
  bio: 'Passionate local guide specializing in cultural heritage tours across the Ashanti region. Over 10 years of experience connecting travelers with authentic Ghanaian stories.',
};

function isOperatorProfile(value: unknown): value is OperatorProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile.fullName === 'string' &&
    typeof profile.email === 'string' &&
    typeof profile.phone === 'string' &&
    typeof profile.businessName === 'string' &&
    typeof profile.bio === 'string' &&
    profile.bio.length <= BIO_LIMIT
  );
}

function readSavedProfile(): OperatorProfile | null {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;

  const parsed: unknown = JSON.parse(saved);
  if (!isOperatorProfile(parsed)) {
    throw new Error('Saved profile details have an invalid format.');
  }
  return parsed;
}

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'OP'
  );
}

function sameProfile(a: OperatorProfile, b: OperatorProfile) {
  return (Object.keys(a) as Array<keyof OperatorProfile>).every((key) => a[key] === b[key]);
}

export function OperatorSettings() {
  const [profile, setProfile] = useState<OperatorProfile>(defaultProfile);
  const [savedProfile, setSavedProfile] = useState<OperatorProfile>(defaultProfile);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toasts, notify, dismiss } = useToasts();

  const dirty = !sameProfile(profile, savedProfile);

  useEffect(() => {
    const token = getAccessToken();
    if (token) {
      let cancelled = false;
      Promise.all([operatorApi.me(token), operatorApi.getProfile(token)])
        .then(([user, opProfile]) => {
          if (cancelled) return;
          const loaded: OperatorProfile = {
            fullName: [user.first_name, user.last_name].filter(Boolean).join(' ') || defaultProfile.fullName,
            email: user.email || defaultProfile.email,
            phone: user.phone_number || '',
            businessName: opProfile.business_name || '',
            bio: (opProfile.business_description || '').slice(0, BIO_LIMIT),
          };
          setProfile(loaded);
          setSavedProfile(loaded);
          if (opProfile.logo_url || user.avatar_url) {
            setAvatarUrl(opProfile.logo_url || user.avatar_url);
          }
        })
        .catch(() => {
          try {
            const saved = readSavedProfile();
            if (!cancelled && saved) {
              setProfile(saved);
              setSavedProfile(saved);
            }
          } catch {
            // Keep default profile on fallback error.
          }
        });
      return () => {
        cancelled = true;
      };
    }

    try {
      const saved = readSavedProfile();
      if (saved) {
        setProfile(saved);
        setSavedProfile(saved);
      }
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'Unable to load saved profile details.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    if (!avatarUrl) return;
    return () => URL.revokeObjectURL(avatarUrl);
  }, [avatarUrl]);

  function updateProfile(field: keyof OperatorProfile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function acceptAvatar(file: File | undefined) {
    if (!file) return;

    const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!supportedTypes.includes(file.type)) {
      notify('Choose a JPG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('The profile photo must be 5MB or smaller.', 'error');
      return;
    }

    setAvatarUrl(URL.createObjectURL(file));
    setAvatarChanged(true);
    notify('Photo preview updated. It will not be uploaded in this demo.', 'info');
  }

  function selectAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    acceptAvatar(file);
  }

  function dropAvatar(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    acceptAvatar(event.dataTransfer.files[0]);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (token) {
      try {
        const parts = profile.fullName.trim().split(/\s+/).filter(Boolean);
        const firstName = parts[0] || profile.fullName;
        const lastName = parts.slice(1).join(' ') || firstName;
        await Promise.all([
          operatorApi.updateMe(token, {
            first_name: firstName,
            last_name: lastName,
            phone_number: profile.phone || undefined,
          }),
          operatorApi.updateProfile(token, {
            business_name: profile.businessName || null,
            business_description: profile.bio || null,
          }),
        ]);
        setSavedProfile(profile);
        notify('Profile details saved to your operator account.');
        return;
      } catch (err) {
        notify(getApiErrorMessage(err, 'Could not save profile to the server.'), 'error');
        return;
      }
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      setSavedProfile(profile);
      notify(
        avatarChanged
          ? 'Profile details saved on this device. Photo changes are preview-only in this demo.'
          : 'Profile details saved on this device.',
      );
    } catch {
      notify('Profile details could not be saved in this browser.', 'error');
    }
  }

  function discardChanges() {
    setProfile(savedProfile);
    notify('Changes discarded.', 'info');
  }

  function removeAvatar() {
    setAvatarUrl(null);
    setAvatarChanged(true);
    notify('Photo removed from the preview. This change is not uploaded in the demo.', 'info');
  }

  const initials = initialsOf(profile.fullName);
  const bioRatio = profile.bio.length / BIO_LIMIT;

  const avatar = (size: string, text: string) => (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-display font-medium text-primary ${size} ${text}`}>
      {avatarUrl ? <img src={avatarUrl} alt="Selected profile photo preview" className="h-full w-full object-cover" /> : initials}
    </span>
  );

  return (
    <SettingsShell
      section="profile"
      title="Profile"
      description="How travellers see you on GhanaXplore — on your attraction pages, booking confirmations and in messages."
      actions={
        <StatusPill tone="success" pulse>
          Active · Gold tier operator
        </StatusPill>
      }
      floating={
        <>
          <SaveBar visible={dirty} formId="profile-form" onDiscard={discardChanges} />
          <ToastViewport toasts={toasts} onDismiss={dismiss} raised={dirty} />
        </>
      }
    >
      <SettingsSection
        id="photo"
        title="Profile photo"
        description="A clear, well-lit photo of you or your business logo. Square images of at least 500 × 500px look sharpest."
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="group relative w-fit">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Choose profile photo"
              className="relative block rounded-full ring-4 ring-surface-container-lowest focus-visible:outline-none focus-visible:ring-primary/30"
            >
              {avatar('h-24 w-24', 'text-[30px]')}
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/45 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <Icon name="photo_camera" className="text-[24px]" />
              </span>
            </button>
          </div>

          <div
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (event.currentTarget === event.target) setDragging(false);
            }}
            onDrop={dropAvatar}
            className={`flex flex-1 flex-col gap-3 rounded-2xl border border-dashed p-4 transition-colors duration-300 sm:flex-row sm:items-center sm:justify-between ${
              dragging ? 'border-primary bg-primary/[0.04]' : 'border-outline-variant bg-surface-container-low/60'
            }`}
          >
            <div className="flex items-start gap-3">
              <Icon
                name="upload"
                className={`mt-0.5 text-[20px] transition-transform duration-300 ${dragging ? '-translate-y-0.5 text-primary' : 'text-outline'}`}
              />
              <p className="text-[13px] leading-relaxed text-on-surface-variant">
                <span className="font-medium text-on-surface">Drop an image here</span> or browse your files.
                <br />
                JPG, PNG or WebP, up to 5MB.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="press rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13px] font-medium transition-colors hover:border-on-surface/30"
              >
                Upload
              </button>
              <button
                type="button"
                onClick={removeAvatar}
                disabled={!avatarUrl}
                className="press rounded-xl px-3 py-2 text-[13px] font-medium text-error transition-colors hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Upload a profile photo"
            onChange={selectAvatar}
            className="sr-only"
          />
        </div>
      </SettingsSection>

      <form id="profile-form" onSubmit={saveProfile}>
        <SettingsSection
          id="personal"
          title="Personal details"
          description="Used for booking confirmations and the GTA operator register. Your email and phone are never shown publicly."
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fullName" className="sm:col-span-2">
              <div className="group relative">
                <Icon name="person" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline transition-colors group-focus-within:text-primary" />
                <input
                  id="fullName"
                  type="text"
                  required
                  autoComplete="name"
                  value={profile.fullName}
                  onChange={(event) => updateProfile('fullName', event.target.value)}
                  className={`${inputClass} pl-11`}
                />
              </div>
            </Field>

            <Field label="Email address" htmlFor="email">
              <div className="group relative">
                <Icon name="mail" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline transition-colors group-focus-within:text-primary" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={profile.email}
                  onChange={(event) => updateProfile('email', event.target.value)}
                  className={`${inputClass} pl-11`}
                />
              </div>
            </Field>

            <Field label="Phone number" htmlFor="phone">
              <div className="flex">
                <span className="flex items-center gap-1.5 rounded-l-xl border border-r-0 border-outline-variant bg-surface-container-low px-3 text-[14px] font-medium text-on-surface-variant">
                  <span aria-hidden="true" className="flex h-3 w-4 flex-col overflow-hidden rounded-[2px]">
                    <span className="flex-1 bg-error" />
                    <span className="flex flex-1 items-center justify-center bg-secondary-container">
                      <span className="h-1 w-1 rounded-full bg-ink" />
                    </span>
                    <span className="flex-1 bg-primary" />
                  </span>
                  +233
                </span>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel-national"
                  value={profile.phone}
                  onChange={(event) => updateProfile('phone', event.target.value)}
                  className={`${inputClass} tabular min-w-0 flex-1 rounded-l-none`}
                />
              </div>
            </Field>
          </div>
        </SettingsSection>

        <SettingsSection
          id="business"
          title="Business"
          description="The name and story travellers read before they book. Be specific — routes, languages, what makes a day with you different."
        >
          <div className="grid grid-cols-1 gap-5">
            <Field label="Business name" htmlFor="businessName">
              <div className="group relative">
                <Icon name="storefront" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline transition-colors group-focus-within:text-primary" />
                <input
                  id="businessName"
                  type="text"
                  value={profile.businessName}
                  onChange={(event) => updateProfile('businessName', event.target.value)}
                  className={`${inputClass} pl-11`}
                />
              </div>
            </Field>

            <Field
              label="Short bio"
              htmlFor="bio"
              aside={
                <span className={`tabular transition-colors ${bioRatio > 0.9 ? 'text-clay' : ''}`}>
                  {profile.bio.length} / {BIO_LIMIT}
                </span>
              }
              hint="Tip: mention the places you know best — Manhyia Palace, Kejetia, Bonwire kente weavers."
            >
              <textarea
                id="bio"
                rows={5}
                maxLength={BIO_LIMIT}
                value={profile.bio}
                onChange={(event) => updateProfile('bio', event.target.value)}
                className={`${inputClass} resize-none leading-relaxed`}
              />
              <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-surface-container" aria-hidden="true">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out-expo ${bioRatio > 0.9 ? 'bg-clay' : 'bg-primary/60'}`}
                  style={{ width: `${Math.min(100, bioRatio * 100)}%` }}
                />
              </div>
            </Field>
          </div>
        </SettingsSection>
      </form>

      <SettingsSection
        id="preview"
        title="Listing preview"
        description="A live look at the operator card shown on your attraction pages."
      >
        <article className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          <div className="kente-rule" aria-hidden="true" />
          <div className="p-5">
            <div className="flex items-center gap-3.5">
              {avatar('h-12 w-12', 'text-[17px]')}
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-[15px] font-semibold text-on-surface">
                  <span className="truncate">{profile.businessName || 'Your business name'}</span>
                  <Icon name="verified" filled className="shrink-0 text-[17px] text-primary" />
                </p>
                <p className="truncate text-[13px] text-on-surface-variant">
                  Hosted by {profile.fullName || 'you'} · Kumasi, Ashanti
                </p>
              </div>
            </div>
            <p className="mt-4 line-clamp-3 font-display text-[16px] leading-relaxed text-on-surface/90">
              {profile.bio ? `“${profile.bio}”` : 'Your bio will appear here.'}
            </p>
            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-outline-variant/60 pt-4 text-[13px]">
              <div className="flex gap-1.5">
                <dt className="text-on-surface-variant">Rating</dt>
                <dd className="tabular font-medium">4.9</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-on-surface-variant">Replies in</dt>
                <dd className="font-medium">about an hour</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-on-surface-variant">Hosting since</dt>
                <dd className="tabular font-medium">2014</dd>
              </div>
            </dl>
          </div>
        </article>
      </SettingsSection>

      <div aria-hidden="true" className="h-16" />
    </SettingsShell>
  );
}
