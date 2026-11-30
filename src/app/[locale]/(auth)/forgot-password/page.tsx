import { setRequestLocale } from 'next-intl/server';
import { AuthShell } from '@/components/auth/AuthShell';
import { PasswordResetForm } from '@/components/auth/PasswordResetForm';

export default function ForgotPasswordPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { email?: string | string[] };
}) {
  setRequestLocale(params.locale);
  const initialEmail = Array.isArray(searchParams.email) ? searchParams.email[0] : searchParams.email;

  return (
    <AuthShell>
      <PasswordResetForm initialEmail={initialEmail} />
    </AuthShell>
  );
}
