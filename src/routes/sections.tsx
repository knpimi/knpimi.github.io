import { createFileRoute } from '@tanstack/react-router';
import { extractTranslation } from '@/lib/extractTranslation.tsx';
import { SectionsPage } from '@/components/pages/SectionsPage.tsx';

export const Route = createFileRoute('/sections')({
  component: SectionsPage,
  staticData: {
    titleData: extractTranslation('Sections.navbarTitle', 'Sekcje'),
    hideInNav: false,
    order: 1,
  },
});
