import { setRequestLocale } from 'next-intl/server';
import { AuthShell } from '@/components/auth/AuthShell';
import { EmailVerificationForm } from '@/components/auth/EmailVerificationForm';

export default function EmailVerificationTokenPage({
  params,
}: {
  params: { locale: string; token: string };
}) {
  setRequestLocale(params.locale);

  return (
    <AuthShell>
      <EmailVerificationForm token={params.token} />
    </AuthShell>
  );
}
