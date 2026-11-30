import { setRequestLocale } from 'next-intl/server';
import { AuthForm } from '@/components/auth/AuthForm';
import { AuthShell } from '@/components/auth/AuthShell';

export default function RegisterPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);

  return (
    <AuthShell>
      <AuthForm defaultTab="signup" />
    </AuthShell>
  );
}
