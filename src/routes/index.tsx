import { createFileRoute } from '@tanstack/react-router';
import { Hello } from '../components/Hello.tsx';
import { extractTranslation } from '../lib/extractTranslation.tsx';
import { AboutPage } from '@/components/pages/AboutPage.tsx';
import { SectionsPage } from '@/components/pages/SectionsPage.tsx';
import { ProjectsPage } from '@/components/pages/ProjectsPage.tsx';
import { ContactPage } from '@/components/pages/ContactPage.tsx';
import { SchedulePage } from '@/components/pages/SchedulePage.tsx';

export const Route = createFileRoute('/')({
  component: RouteComponent,
  staticData: {
    titleData: extractTranslation('Home.title', ''),
    hideInNav: true,
    order: -1,
  },
});

function RouteComponent() {
  //       <Partners />

  return (
    <>
      <Hello />
      <SchedulePage />
      <AboutPage />
      <SectionsPage />
      <ProjectsPage />
      <ContactPage />
    </>
  );
}
