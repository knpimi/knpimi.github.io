import { createFileRoute } from '@tanstack/react-router';
import { extractTranslation } from '@/lib/extractTranslation.tsx';
import { ContactPage } from '@/components/pages/ContactPage.tsx';

export const Route = createFileRoute('/contact')({
  component: ContactPage,
  staticData: {
    titleData: extractTranslation('Contact.navbarTitle', 'Kontakt'),
    hideInNav: false,
    order: 4,
  },
});
