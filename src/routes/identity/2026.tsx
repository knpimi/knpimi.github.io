import { createFileRoute, Navigate } from '@tanstack/react-router';
import { extractTranslation } from '@/lib/extractTranslation.tsx';

export const Route = createFileRoute('/identity/2026')({
  component: Identity2026Redirect,
  staticData: {
    titleData: extractTranslation(
      'Identity.navbarTitle',
      'Identyfikacja wizualna'
    ),
    hideInNav: true,
    order: -1,
  },
});

function Identity2026Redirect() {
  return <Navigate to="/identity/2027" replace />;
}
