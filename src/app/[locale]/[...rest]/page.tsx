import { notFound } from 'next/navigation';

// Routes unknown paths under a locale to [locale]/not-found.tsx.
export default function CatchAllPage() {
  notFound();
}
