import { createFileRoute } from '@tanstack/react-router';
import { extractTranslation } from '@/lib/extractTranslation.tsx';
import { SchedulePage } from '@/components/pages/SchedulePage.tsx';

export const Route = createFileRoute('/schedule')({
  component: SchedulePage,
  staticData: {
    titleData: extractTranslation('Schedule.navbarTitle', 'Harmonogram'),
    hideInNav: false,
    order: 3,
  },
});
