import { useTranslation } from 'react-i18next';

import { CalendarActionButton } from '@/components/ScheduleCalendarDialog.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { ButtonGroup } from '@/components/ui/button-group.tsx';
import { Progress } from '@/components/ui/progress.tsx';
import type { Section } from '@/lib/sections.ts';
import type {
  ActionMode,
  CalendarApp,
  CalendarTargets,
} from '@/lib/useCalendarLinks.tsx';
import { cn } from '@/lib/utils';

function resolveCalendarActionProps(
  targets: CalendarTargets,
  preferredApp: CalendarApp | null,
  onRequestAppChoice: (mode: ActionMode) => void
) {
  const singularUrlByApp: Partial<Record<CalendarApp, string>> = {
    google: targets.singular.googleUrl,
    'outlook-live': targets.singular.outlookLiveUrl,
    'outlook-office': targets.singular.outlookOfficeUrl,
  };

  const subscribeUrlByApp: Partial<
    Record<CalendarApp, { href?: string; external: boolean }>
  > = {
    google: { href: targets.subscribe.googleUrl, external: true },
    apple: { href: targets.subscribe.webcalUrl, external: false },
    'outlook-live': { href: targets.subscribe.outlookLiveUrl, external: true },
    'outlook-office': {
      href: targets.subscribe.outlookOfficeUrl,
      external: true,
    },
  };

  const singularHref = preferredApp
    ? singularUrlByApp[preferredApp]
    : undefined;
  const singularOnClick =
    preferredApp === 'apple' || preferredApp === 'other'
      ? targets.singular.downloadIcs
      : () => onRequestAppChoice('singular');
  const subscribeTarget = preferredApp
    ? subscribeUrlByApp[preferredApp]
    : undefined;

  return {
    singularHref,
    singularOnClick,
    subscribeHref: subscribeTarget?.href,
    subscribeExternal: subscribeTarget?.external,
  };
}

export function EventProgressBar({
  eventTitle,
  progress,
  matchedSection,
  className,
}: {
  eventTitle: string;
  progress: number;
  matchedSection: Section | undefined;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const progressLocale =
    i18n.resolvedLanguage === 'ua' ? 'uk' : i18n.resolvedLanguage || 'pl';
  const trackClass = matchedSection
    ? matchedSection.colors.progressTrack
    : 'bg-foreground/10 dark:bg-foreground/15';
  const indicatorClass = matchedSection
    ? matchedSection.colors.progressIndicator
    : 'bg-transparent bg-(image:--primary-gradient)';

  return (
    <Progress
      value={progress}
      locale={progressLocale}
      aria-label={t('Schedule.eventProgress', 'Postęp spotkania: {{title}}', {
        title: eventTitle,
      })}
      className={cn('w-full gap-0', className)}
      trackClassName={cn('h-1.5 rounded-none', trackClass)}
      indicatorClassName={cn(
        'transition-[width] duration-500 ease-out motion-reduce:transition-none',
        progress < 100 && 'rounded-r-full',
        indicatorClass
      )}
    />
  );
}

export function OngoingEventBadge({
  progress,
  matchedSection,
  showPercent = false,
  className,
}: {
  progress: number;
  matchedSection: Section | undefined;
  showPercent?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const badgeClass = matchedSection
    ? matchedSection.colors.badge
    : 'border-primary/25 bg-primary/10 text-primary dark:border-primary/30 dark:bg-primary/15';
  const dotClass = matchedSection
    ? matchedSection.colors.progressIndicator
    : 'bg-primary';

  return (
    <Badge
      variant="secondary"
      className={cn(
        'gap-1.5 px-2.5 text-xs font-medium',
        badgeClass,
        className
      )}
    >
      <span aria-hidden="true" className="relative flex size-2 shrink-0">
        <span
          className={cn(
            'absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:hidden',
            dotClass
          )}
        />
        <span
          className={cn('relative inline-flex size-2 rounded-full', dotClass)}
        />
      </span>
      {t('Schedule.ongoingBadge', 'W trakcie')}
      {showPercent ? ` (${progress}%)` : ''}
    </Badge>
  );
}

export function EventCalendarButtonGroup({
  targets,
  preferredApp,
  onRequestAppChoice,
  className,
}: {
  targets: CalendarTargets;
  preferredApp: CalendarApp | null;
  onRequestAppChoice: (mode: ActionMode) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const { singularHref, singularOnClick, subscribeHref, subscribeExternal } =
    resolveCalendarActionProps(targets, preferredApp, onRequestAppChoice);

  return (
    <ButtonGroup className={className}>
      <CalendarActionButton
        label={t('Schedule.joinEvent', 'Wbijam!!')}
        href={singularHref}
        external={Boolean(singularHref)}
        onClick={singularOnClick}
      />
      <CalendarActionButton
        label={t('Schedule.subscribeCalendar', 'Przypominaj o spotkaniach!')}
        href={subscribeHref}
        external={subscribeExternal}
        onClick={() => onRequestAppChoice('subscribe')}
      />
    </ButtonGroup>
  );
}
