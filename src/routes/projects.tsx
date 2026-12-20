import { createFileRoute } from '@tanstack/react-router';
import { extractTranslation } from '@/lib/extractTranslation.tsx';
import { ProjectsPage } from '@/components/pages/ProjectsPage.tsx';

export const Route = createFileRoute('/projects')({
  component: ProjectsPage,
  staticData: {
    titleData: extractTranslation('Projects.navbarTitle', 'Projekty'),
    hideInNav: false,
    order: 2,
  },
});
