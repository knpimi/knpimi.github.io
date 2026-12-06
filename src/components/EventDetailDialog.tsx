import { Fragment, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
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

import { matchSectionByCalendarName } from '@/lib/sections.ts';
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
  type EventType,
} from '@/lib/useCalendarLinks.tsx';
import { CalendarActionButton } from '@/components/ScheduleCalendarDialog.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { ButtonGroup } from '@/components/ui/button-group.tsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.tsx';
import { Progress } from '@/components/ui/progress.tsx';
import { Separator } from '@/components/ui/separator.tsx';

const URL_REGEX = /(https?:\/\/[^\s<]+)/g;

function renderDescriptionWithLinks(description: string) {
  const parts = description.split(URL_REGEX);
  return parts.map((part, index) => {
    if (/^https?:\/\//.test(part)) {
      const trimmed = part.replace(/[.,;:!?)]+$/, '');
      const trailing = part.slice(trimmed.length);
      return (
        <Fragment key={`${trimmed}-${index}`}>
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
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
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
  const { t, i18n } = useTranslation();
  const targets = useCalendarLinks(event);
  const matchedSection = matchSectionByCalendarName(event.calendarName);
  const SectionIcon = matchedSection?.icon;
  const { timeLabel, dateLabel } = formatEventSchedule(event.start, event.end);
  const startFull = formatEventDateTime(event.start);
  const endFull = formatEventDateTime(event.end);
  const durationParts = getEventDurationParts(event.start, event.end);
  const location = extractLocation(event.eventLinks);
  const eventProgress = getEventProgress(event.start, event.end, now);
  const progressLocale =
    i18n.resolvedLanguage === 'ua' ? 'uk' : i18n.resolvedLanguage || 'pl';

  const isOngoing = eventProgress !== null;
  const isPast = !isOngoing && event.end.getTime() <= now;

  const durationLabel = (() => {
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
  })();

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
      : () => onRequestAppChoice(event, 'singular');

  const subscribeTarget = preferredApp
    ? subscribeUrlByApp[preferredApp]
    : undefined;

  const accentIconClass = matchedSection
    ? matchedSection.colors.textAccent
    : 'text-primary';

  return (
    <div className="relative flex min-h-full w-full flex-col">
      {isOngoing && (
        <Progress
          value={eventProgress}
          locale={progressLocale}
          aria-label={t(
            'Schedule.eventProgress',
            'Postęp spotkania: {{title}}',
            { title: event.title }
          )}
          className="sticky top-0 z-10 w-full gap-0"
          trackClassName={cn(
            'h-1.5 rounded-none',
            matchedSection
              ? matchedSection.colors.progressTrack
              : 'bg-foreground/10 dark:bg-foreground/15'
          )}
          indicatorClassName={cn(
            'transition-[width] duration-500 ease-out motion-reduce:transition-none',
            eventProgress < 100 && 'rounded-r-full',
            matchedSection
              ? matchedSection.colors.progressIndicator
              : 'bg-transparent bg-(image:--primary-gradient)'
          )}
        />
      )}

      <div className="flex w-full flex-col gap-5 p-5 sm:gap-6 sm:p-6">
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
              <Badge
                variant="outline"
                className="px-3 py-1 text-xs font-medium"
              >
                <RiCalendar2Line
                  aria-hidden="true"
                  className="mr-1.5 size-3.5"
                />
                {event.calendarName}
              </Badge>
            )}

            {isOngoing ? (
              <Badge
                variant="secondary"
                className={cn(
                  'gap-1.5 px-2.5 py-1 text-xs font-medium',
                  matchedSection
                    ? matchedSection.colors.badge
                    : 'border-primary/25 bg-primary/10 text-primary dark:border-primary/30 dark:bg-primary/15'
                )}
              >
                <span
                  aria-hidden="true"
                  className="relative flex size-2 shrink-0"
                >
                  <span
                    className={cn(
                      'absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:hidden',
                      matchedSection
                        ? matchedSection.colors.progressIndicator
                        : 'bg-primary'
                    )}
                  />
                  <span
                    className={cn(
                      'relative inline-flex size-2 rounded-full',
                      matchedSection
                        ? matchedSection.colors.progressIndicator
                        : 'bg-primary'
                    )}
                  />
                </span>
                {t('Schedule.ongoingBadge', 'W trakcie')} ({eventProgress}%)
              </Badge>
            ) : isPast ? (
              <Badge variant="secondary" className="px-2.5 py-1 text-xs">
                {t('Schedule.eventDialog.statusPast', 'Zakończone')}
              </Badge>
            ) : (
              <Badge variant="secondary" className="px-2.5 py-1 text-xs">
                {t('Schedule.eventDialog.statusUpcoming', 'Nadchodzące')}
              </Badge>
            )}
          </div>

          <DialogTitle className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            {event.title}
          </DialogTitle>

          <DialogDescription className="text-sm text-muted-foreground sm:text-base">
            {dateLabel} · {timeLabel}
          </DialogDescription>
        </DialogHeader>

        {/* Primary actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <ButtonGroup className="w-full sm:w-auto">
            <CalendarActionButton
              label={t('Schedule.joinEvent', 'Wbijam!!')}
              href={singularHref}
              external={Boolean(singularHref)}
              onClick={singularOnClick}
            />
            <CalendarActionButton
              label={t(
                'Schedule.subscribeCalendar',
                'Przypominaj o spotkaniach!'
              )}
              href={subscribeTarget?.href}
              external={subscribeTarget?.external}
              onClick={() => onRequestAppChoice(event, 'subscribe')}
            />
          </ButtonGroup>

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

        {/* Metadata cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-border/60 bg-muted/40 p-4">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              <RiCalendarEventLine
                aria-hidden="true"
                className={cn('size-4', accentIconClass)}
              />
              <span>{t('Schedule.eventDialog.startLabel', 'Początek')}</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
              {startFull}
            </p>
          </div>

          <div className="rounded-2xl border border-border/60 bg-muted/40 p-4">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              <RiCalendarCheckLine
                aria-hidden="true"
                className={cn('size-4', accentIconClass)}
              />
              <span>{t('Schedule.eventDialog.endLabel', 'Koniec')}</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
              {endFull}
            </p>
          </div>

          {durationLabel && (
            <div className="rounded-2xl border border-border/60 bg-muted/40 p-4">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                <RiHourglassLine
                  aria-hidden="true"
                  className={cn('size-4', accentIconClass)}
                />
                <span>
                  {t('Schedule.eventDialog.durationLabel', 'Czas trwania')}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {durationLabel}
              </p>
            </div>
          )}

          {event.calendarName && (
            <div className="rounded-2xl border border-border/60 bg-muted/40 p-4">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                <RiCalendar2Line
                  aria-hidden="true"
                  className={cn('size-4', accentIconClass)}
                />
                <span>
                  {t('Schedule.eventDialog.calendarLabel', 'Kalendarz')}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {event.calendarName}
              </p>
            </div>
          )}

          {location && (
            <div className="rounded-2xl border border-border/60 bg-muted/40 p-4 sm:col-span-2 lg:col-span-2">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                <RiMapPinLine
                  aria-hidden="true"
                  className={cn('size-4', accentIconClass)}
                />
                <span>
                  {t('Schedule.eventDialog.locationLabel', 'Lokalizacja')}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {location}
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-border/60 bg-muted/40 p-4">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              <RiTimeLine
                aria-hidden="true"
                className={cn('size-4', accentIconClass)}
              />
              <span>
                {t('Schedule.eventDialog.timezoneLabel', 'Strefa czasowa')}
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
              Europe/Warsaw
            </p>
          </div>
        </div>

        {/* Full description */}
        <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/30 p-5 sm:p-6">
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {t('Schedule.eventDialog.descriptionLabel', 'Opis spotkania')}
          </h2>
          {event.description?.trim() ? (
            <p className="text-base leading-relaxed whitespace-pre-line text-foreground">
              {renderDescriptionWithLinks(event.description)}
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

        <Separator />

        {/* Direct API calendar links */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {t(
              'Schedule.eventDialog.linksLabel',
              'Bezpośrednie linki do kalendarzy'
            )}
          </h2>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {targets.singular.googleUrl && (
              <a
                href={targets.singular.googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2.5">
                  <RiGoogleFill
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span>
                    {t(
                      'Schedule.eventDialog.addToGoogle',
                      'Dodaj do Google Calendar'
                    )}
                  </span>
                </span>
                <RiArrowRightUpLine
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
                <span className="sr-only">
                  {' '}
                  ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
                </span>
              </a>
            )}

            <button
              type="button"
              onClick={targets.singular.downloadIcs}
              className="group flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-muted"
            >
              <span className="flex items-center gap-2.5">
                <RiDownload2Line
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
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

            {targets.singular.outlookLiveUrl && (
              <a
                href={targets.singular.outlookLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2.5">
                  <RiMicrosoftFill
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span>
                    {t(
                      'Schedule.eventDialog.addToOutlookLive',
                      'Dodaj do Outlook.com'
                    )}
                  </span>
                </span>
                <RiArrowRightUpLine
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
                <span className="sr-only">
                  {' '}
                  ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
                </span>
              </a>
            )}

            {targets.singular.outlookOfficeUrl && (
              <a
                href={targets.singular.outlookOfficeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2.5">
                  <RiMicrosoftFill
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span>
                    {t(
                      'Schedule.eventDialog.addToOutlookOffice',
                      'Dodaj do Outlook 365'
                    )}
                  </span>
                </span>
                <RiArrowRightUpLine
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
                <span className="sr-only">
                  {' '}
                  ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
                </span>
              </a>
            )}

            {targets.subscribe.googleUrl && (
              <a
                href={targets.subscribe.googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2.5">
                  <RiGoogleFill
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span>
                    {t(
                      'Schedule.eventDialog.subscribeGoogle',
                      'Subskrybuj w Google Calendar'
                    )}
                  </span>
                </span>
                <RiArrowRightUpLine
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
                <span className="sr-only">
                  {' '}
                  ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
                </span>
              </a>
            )}

            {targets.subscribe.webcalUrl && (
              <a
                href={targets.subscribe.webcalUrl}
                className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2.5">
                  <RiAppleFill aria-hidden="true" className="size-4 shrink-0" />
                  <span>
                    {t(
                      'Schedule.eventDialog.subscribeWebcal',
                      'Subskrybuj przez webcal://'
                    )}
                  </span>
                </span>
                <RiArrowRightUpLine
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </a>
            )}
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

          {!Number.isNaN(event.start.getTime()) &&
            !Number.isNaN(event.end.getTime()) && (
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
      </div>
    </div>
  );
}
