import { Fragment, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  RiAppleFill,
  RiArrowRightLine,
  RiArrowRightUpLine,
  RiCalendar2Line,
  RiCalendarCheckLine,
  RiCalendarEventLine,
  RiCheckLine,
  RiDownload2Line,
  RiFileCopyLine,
  RiGoogleFill,
  RiHashtag,
  RiHourglassLine,
  RiMapPinLine,
  RiMicrosoftFill,
  RiTimeLine,
} from '@remixicon/react';

import { matchSectionByCalendarName, type Section } from '@/lib/sections.ts';
import { cn } from '@/lib/utils';
import {
  extractLocation,
  formatEventDateTime,
  formatEventSchedule,
  getEventDurationParts,
  getEventProgress,
  useCalendarLinks,
  type ActionMode,
  type CalendarApp,
  type CalendarTargets,
  type EventType,
} from '@/lib/useCalendarLinks.tsx';
import {
  EventCalendarButtonGroup,
  EventProgressBar,
  OngoingEventBadge,
} from '@/components/ScheduleEventShared.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.tsx';
import { Separator } from '@/components/ui/separator.tsx';

const URL_REGEX = /(https?:\/\/[^\s<]+)/g;

function renderDescriptionWithLinks(description: string): ReactNode[] {
  const parts = description.split(URL_REGEX);
  const linkOccurrences = new Map<string, number>();
  const nodes: ReactNode[] = [];

  for (const part of parts) {
    if (!part) continue;
    if (/^https?:\/\//.test(part)) {
      const trimmed = part.replace(/[.,;:!?)]+$/, '');
      const trailing = part.slice(trimmed.length);
      const occurrence = (linkOccurrences.get(trimmed) ?? 0) + 1;
      linkOccurrences.set(trimmed, occurrence);
      nodes.push(
        <Fragment key={`${trimmed}#${occurrence}`}>
          <a
            href={trimmed}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-primary underline underline-offset-4 transition-colors hover:text-primary/80"
          >
            {trimmed}
          </a>
          {trailing}
        </Fragment>
      );
    } else {
      nodes.push(part);
    }
  }

  return nodes;
}

function formatDurationLabel(
  durationParts: ReturnType<typeof getEventDurationParts>,
  t: TFunction
): string {
  if (!durationParts) return '';
  const segments: string[] = [];
  if (durationParts.days > 0) {
    segments.push(
      t('Schedule.eventDialog.durationDays', '{{count}} d', {
        count: durationParts.days,
      })
    );
  }
  if (durationParts.hours > 0) {
    segments.push(
      t('Schedule.eventDialog.durationHours', '{{count}} h', {
        count: durationParts.hours,
      })
    );
  }
  if (durationParts.minutes > 0 || segments.length === 0) {
    segments.push(
      t('Schedule.eventDialog.durationMinutes', '{{count}} min', {
        count: durationParts.minutes,
      })
    );
  }
  return segments.join(' ');
}

interface DirectCalendarLinkItem {
  id: string;
  href: string;
  icon: typeof RiGoogleFill;
  label: string;
  external: boolean;
}

function getDirectCalendarLinks(
  targets: CalendarTargets,
  t: TFunction
): DirectCalendarLinkItem[] {
  const candidates: Array<
    Omit<DirectCalendarLinkItem, 'href'> & { href: string }
  > = [
    {
      id: 'google-singular',
      href: targets.singular.googleUrl,
      icon: RiGoogleFill,
      label: t('Schedule.eventDialog.addToGoogle', 'Dodaj do Google Calendar'),
      external: true,
    },
    {
      id: 'outlook-live',
      href: targets.singular.outlookLiveUrl,
      icon: RiMicrosoftFill,
      label: t('Schedule.eventDialog.addToOutlookLive', 'Dodaj do Outlook.com'),
      external: true,
    },
    {
      id: 'outlook-office',
      href: targets.singular.outlookOfficeUrl,
      icon: RiMicrosoftFill,
      label: t(
        'Schedule.eventDialog.addToOutlookOffice',
        'Dodaj do Outlook 365'
      ),
      external: true,
    },
    {
      id: 'google-subscribe',
      href: targets.subscribe.googleUrl,
      icon: RiGoogleFill,
      label: t(
        'Schedule.eventDialog.subscribeGoogle',
        'Subskrybuj w Google Calendar'
      ),
      external: true,
    },
    {
      id: 'webcal-subscribe',
      href: targets.subscribe.webcalUrl,
      icon: RiAppleFill,
      label: t(
        'Schedule.eventDialog.subscribeWebcal',
        'Subskrybuj przez webcal://'
      ),
      external: false,
    },
  ];

  return candidates.filter((item) => Boolean(item.href));
}

function CopyableCodeRow({
  label,
  value,
  copyLabel,
  copiedLabel,
  copiedAnnouncement,
}: {
  label: string;
  value: string;
  copyLabel: string;
  copiedLabel: string;
  copiedAnnouncement: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-muted/60 p-2 pl-3 ring-1 ring-foreground/10">
        <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
          {value}
        </code>
        <Button
          type="button"
          variant="secondary"
          size="xs"
          onClick={handleCopy}
          className="shrink-0 cursor-pointer gap-1.5 rounded-lg"
        >
          {copied ? (
            <>
              <RiCheckLine
                aria-hidden="true"
                className="size-3.5 text-emerald-500"
              />
              <span>{copiedLabel}</span>
            </>
          ) : (
            <>
              <RiFileCopyLine aria-hidden="true" className="size-3.5" />
              <span>{copyLabel}</span>
            </>
          )}
        </Button>
        <span className="sr-only" aria-live="polite">
          {copied ? copiedAnnouncement : ''}
        </span>
      </div>
    </div>
  );
}

export function EventDetailDialog({
  event,
  preferredApp,
  now,
  onClose,
  onRequestAppChoice,
}: {
  event: EventType | null;
  preferredApp: CalendarApp | null;
  now: number;
  onClose: () => void;
  onRequestAppChoice: (event: EventType, mode: ActionMode) => void;
}) {
  const { t } = useTranslation();

  return (
    <Dialog
      open={event !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="max-w-3xl gap-0 p-0 sm:gap-0 sm:p-0"
        closeLabel={t('Schedule.calendarDialog.close', 'Zamknij')}
      >
        {event && (
          <EventDetailDialogBody
            key={`${event.id}-${event.calendarName}-${event.start.getTime()}`}
            event={event}
            preferredApp={preferredApp}
            now={now}
            onClose={onClose}
            onRequestAppChoice={onRequestAppChoice}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EventStatusBadge({
  eventProgress,
  isPast,
  matchedSection,
}: {
  eventProgress: number | null;
  isPast: boolean;
  matchedSection: Section | undefined;
}) {
  const { t } = useTranslation();

  if (eventProgress !== null) {
    return (
      <OngoingEventBadge
        progress={eventProgress}
        matchedSection={matchedSection}
        showPercent
        className="py-1"
      />
    );
  }

  return (
    <Badge variant="secondary" className="px-2.5 py-1 text-xs">
      {isPast
        ? t('Schedule.eventDialog.statusPast', 'Zakończone')
        : t('Schedule.eventDialog.statusUpcoming', 'Nadchodzące')}
    </Badge>
  );
}

function EventDetailHeader({
  event,
  matchedSection,
  eventProgress,
  isPast,
  dateLabel,
  timeLabel,
}: {
  event: EventType;
  matchedSection: Section | undefined;
  eventProgress: number | null;
  isPast: boolean;
  dateLabel: string;
  timeLabel: string;
}) {
  const SectionIcon = matchedSection?.icon;

  return (
    <DialogHeader className="gap-3 pr-10">
      <div className="flex flex-wrap items-center gap-2">
        {matchedSection && (
          <Badge
            variant="secondary"
            className={cn(
              'px-3 py-1 text-sm font-medium',
              matchedSection.colors.badge
            )}
          >
            {SectionIcon && (
              <SectionIcon aria-hidden="true" className="mr-1.5 size-4" />
            )}
            {matchedSection.title}
          </Badge>
        )}

        {event.calendarName && (
          <Badge variant="outline" className="px-3 py-1 text-xs font-medium">
            <RiCalendar2Line aria-hidden="true" className="mr-1.5 size-3.5" />
            {event.calendarName}
          </Badge>
        )}

        <EventStatusBadge
          eventProgress={eventProgress}
          isPast={isPast}
          matchedSection={matchedSection}
        />
      </div>

      <DialogTitle className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        {event.title}
      </DialogTitle>

      <DialogDescription className="text-sm text-muted-foreground sm:text-base">
        {dateLabel} · {timeLabel}
      </DialogDescription>
    </DialogHeader>
  );
}

function EventMetadataCard({
  icon: Icon,
  iconClassName,
  label,
  value,
  className,
}: {
  icon: typeof RiCalendarEventLine;
  iconClassName: string;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border/60 bg-muted/40 p-4',
        className
      )}
    >
      <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <Icon aria-hidden="true" className={cn('size-4', iconClassName)} />
        <span>{label}</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

function EventMetadataGrid({
  startFull,
  endFull,
  durationLabel,
  calendarName,
  location,
  accentIconClass,
}: {
  startFull: string;
  endFull: string;
  durationLabel: string;
  calendarName: string;
  location: string;
  accentIconClass: string;
}) {
  const { t } = useTranslation();

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <EventMetadataCard
        icon={RiCalendarEventLine}
        iconClassName={accentIconClass}
        label={t('Schedule.eventDialog.startLabel', 'Początek')}
        value={startFull}
      />
      <EventMetadataCard
        icon={RiCalendarCheckLine}
        iconClassName={accentIconClass}
        label={t('Schedule.eventDialog.endLabel', 'Koniec')}
        value={endFull}
      />
      {durationLabel && (
        <EventMetadataCard
          icon={RiHourglassLine}
          iconClassName={accentIconClass}
          label={t('Schedule.eventDialog.durationLabel', 'Czas trwania')}
          value={durationLabel}
        />
      )}
      {calendarName && (
        <EventMetadataCard
          icon={RiCalendar2Line}
          iconClassName={accentIconClass}
          label={t('Schedule.eventDialog.calendarLabel', 'Kalendarz')}
          value={calendarName}
        />
      )}
      {location && (
        <EventMetadataCard
          icon={RiMapPinLine}
          iconClassName={accentIconClass}
          label={t('Schedule.eventDialog.locationLabel', 'Lokalizacja')}
          value={location}
          className="sm:col-span-2 lg:col-span-2"
        />
      )}
      <EventMetadataCard
        icon={RiTimeLine}
        iconClassName={accentIconClass}
        label={t('Schedule.eventDialog.timezoneLabel', 'Strefa czasowa')}
        value="Europe/Warsaw"
      />
    </div>
  );
}

function EventDescriptionSection({ description }: { description?: string }) {
  const { t } = useTranslation();
  const hasDescription = Boolean(description?.trim());

  return (
    <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/30 p-5 sm:p-6">
      <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {t('Schedule.eventDialog.descriptionLabel', 'Opis spotkania')}
      </h2>
      {hasDescription ? (
        <p className="text-base leading-relaxed whitespace-pre-line text-foreground">
          {renderDescriptionWithLinks(description!)}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground italic">
          {t(
            'Schedule.eventDialog.noDescription',
            'Brak dodatkowego opisu dla tego spotkania.'
          )}
        </p>
      )}
    </div>
  );
}

function CalendarDirectLink({
  href,
  icon: Icon,
  label,
  external,
}: {
  href: string;
  icon: typeof RiGoogleFill;
  label: string;
  external: boolean;
}) {
  const { t } = useTranslation();

  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
    >
      <span className="flex items-center gap-2.5">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span>{label}</span>
      </span>
      <RiArrowRightUpLine
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
      />
      {external && (
        <span className="sr-only">
          {' '}
          ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
        </span>
      )}
    </a>
  );
}

function EventDirectLinksSection({
  event,
  targets,
}: {
  event: EventType;
  targets: CalendarTargets;
}) {
  const { t } = useTranslation();
  const directLinks = getDirectCalendarLinks(targets, t);
  const googleSingularLink = directLinks.find(
    (item) => item.id === 'google-singular'
  );
  const otherLinks = directLinks.filter(
    (item) => item.id !== 'google-singular'
  );
  const hasValidTimestamps =
    !Number.isNaN(event.start.getTime()) && !Number.isNaN(event.end.getTime());

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {t(
          'Schedule.eventDialog.linksLabel',
          'Bezpośrednie linki do kalendarzy'
        )}
      </h2>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {googleSingularLink && (
          <CalendarDirectLink
            href={googleSingularLink.href}
            icon={googleSingularLink.icon}
            label={googleSingularLink.label}
            external={googleSingularLink.external}
          />
        )}

        <button
          type="button"
          onClick={targets.singular.downloadIcs}
          className="group flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-muted"
        >
          <span className="flex items-center gap-2.5">
            <RiDownload2Line aria-hidden="true" className="size-4 shrink-0" />
            <span>
              {t(
                'Schedule.eventDialog.downloadIcs',
                'Pobierz plik wydarzenia (.ics)'
              )}
            </span>
          </span>
          <RiDownload2Line
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
        </button>

        {otherLinks.map((item) => (
          <CalendarDirectLink
            key={item.id}
            href={item.href}
            icon={item.icon}
            label={item.label}
            external={item.external}
          />
        ))}
      </div>

      <div className="grid gap-3 pt-1 sm:grid-cols-2">
        {targets.subscribe.httpsFeedUrl && (
          <CopyableCodeRow
            label={t(
              'Schedule.eventDialog.icalFeedLabel',
              'Adres kanału iCal (.ics)'
            )}
            value={targets.subscribe.httpsFeedUrl}
            copyLabel={t('Schedule.calendarDialog.copy', 'Kopiuj')}
            copiedLabel={t('Schedule.calendarDialog.copied', 'Skopiowano')}
            copiedAnnouncement={t(
              'Schedule.calendarDialog.copiedAnnouncement',
              'Skopiowano adres kalendarza do schowka'
            )}
          />
        )}

        {event.id && (
          <CopyableCodeRow
            label={t('Schedule.eventDialog.eventIdLabel', 'ID wydarzenia')}
            value={event.id}
            copyLabel={t('Schedule.calendarDialog.copy', 'Kopiuj')}
            copiedLabel={t('Schedule.calendarDialog.copied', 'Skopiowano')}
            copiedAnnouncement={t(
              'Schedule.eventDialog.copiedIdAnnouncement',
              'Skopiowano ID wydarzenia do schowka'
            )}
          />
        )}
      </div>

      {hasValidTimestamps && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-mono">
            <RiHashtag aria-hidden="true" className="size-3.5" />
            <span>
              {t('Schedule.eventDialog.rawStart', 'Start (ISO):')}{' '}
              {event.start.toISOString()}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-mono">
            <RiHashtag aria-hidden="true" className="size-3.5" />
            <span>
              {t('Schedule.eventDialog.rawEnd', 'Koniec (ISO):')}{' '}
              {event.end.toISOString()}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}

function EventDetailDialogBody({
  event,
  preferredApp,
  now,
  onClose,
  onRequestAppChoice,
}: {
  event: EventType;
  preferredApp: CalendarApp | null;
  now: number;
  onClose: () => void;
  onRequestAppChoice: (event: EventType, mode: ActionMode) => void;
}) {
  const { t } = useTranslation();
  const targets = useCalendarLinks(event);
  const matchedSection = matchSectionByCalendarName(event.calendarName);
  const { timeLabel, dateLabel } = formatEventSchedule(event.start, event.end);
  const startFull = formatEventDateTime(event.start);
  const endFull = formatEventDateTime(event.end);
  const durationLabel = formatDurationLabel(
    getEventDurationParts(event.start, event.end),
    t
  );
  const location = extractLocation(event.eventLinks);
  const eventProgress = getEventProgress(event.start, event.end, now);
  const isOngoing = eventProgress !== null;
  const isPast = !isOngoing && event.end.getTime() <= now;
  const accentIconClass = matchedSection
    ? matchedSection.colors.textAccent
    : 'text-primary';

  return (
    <div className="relative flex min-h-full w-full flex-col">
      {isOngoing && (
        <EventProgressBar
          eventTitle={event.title}
          progress={eventProgress}
          matchedSection={matchedSection}
          className="sticky top-0 z-10"
        />
      )}

      <div className="flex w-full flex-col gap-5 p-5 sm:gap-6 sm:p-6">
        <EventDetailHeader
          event={event}
          matchedSection={matchedSection}
          eventProgress={eventProgress}
          isPast={isPast}
          dateLabel={dateLabel}
          timeLabel={timeLabel}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <EventCalendarButtonGroup
            targets={targets}
            preferredApp={preferredApp}
            onRequestAppChoice={(mode) => onRequestAppChoice(event, mode)}
            className="w-full sm:w-auto"
          />

          {matchedSection && (
            <Button
              variant="outline"
              nativeButton={false}
              className="w-full gap-1.5 sm:w-auto"
              onClick={onClose}
              render={
                <Link to={`/sections/${matchedSection.path}`}>
                  <span>
                    {t(
                      'Schedule.eventDialog.viewSection',
                      'Zobacz sekcję {{section}}',
                      {
                        section: matchedSection.title,
                      }
                    )}
                  </span>
                  <RiArrowRightLine aria-hidden="true" className="size-4" />
                </Link>
              }
            />
          )}
        </div>

        <EventMetadataGrid
          startFull={startFull}
          endFull={endFull}
          durationLabel={durationLabel}
          calendarName={event.calendarName}
          location={location}
          accentIconClass={accentIconClass}
        />

        <EventDescriptionSection description={event.description} />

        <Separator />

        <EventDirectLinksSection event={event} targets={targets} />
      </div>
    </div>
  );
}
