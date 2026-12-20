import { createFileRoute } from '@tanstack/react-router';
import { extractTranslation } from '@/lib/extractTranslation.tsx';
import { AboutPage } from '@/components/pages/AboutPage.tsx';

export const Route = createFileRoute('/about')({
  component: AboutPage,
  staticData: {
    titleData: extractTranslation('About.navbarTitle', 'O Nas'),
    hideInNav: false,
    order: 0,
  },
});
