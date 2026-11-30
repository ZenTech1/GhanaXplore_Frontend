import { setRequestLocale } from 'next-intl/server';
import { AuthShell } from '@/components/auth/AuthShell';
import { EmailVerificationForm } from '@/components/auth/EmailVerificationForm';

export default function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { token?: string | string[] };
}) {
  setRequestLocale(params.locale);
  const token = Array.isArray(searchParams.token) ? searchParams.token[0] : searchParams.token;

  return (
    <AuthShell>
      <EmailVerificationForm token={token} />
    </AuthShell>
  );
}
