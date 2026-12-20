import { Link, useLocation } from '@tanstack/react-router';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  RiArrowRightLine,
  RiPaletteLine,
  RiTerminalBoxFill,
} from '@remixicon/react';
import { useTranslation, Trans } from 'react-i18next';

export function AboutPage() {
  const { t } = useTranslation();
  const Heading = useLocation().pathname !== '/' ? 'h1' : 'h2';
  return (
    <div className={'bg-background'}>
      <section
        id="about"
        className="container mx-auto max-w-4xl px-4 py-16 md:py-24"
      >
        {/*
        bg-muted/50 gives it a very subtle background tint that adapts to
        your light/dark mode automatically, pulling it off the page just a bit.
      */}
        <Card className="border-none bg-muted/50 shadow-sm">
          <CardContent className="p-8 md:p-12">
            <div className="flex flex-col space-y-6">
              {/* The Badge + Icon instantly gives it that modern shadcn aesthetic */}
              <div className="flex items-center space-x-2">
                <Badge
                  variant="secondary"
                  className="px-3 py-1 text-sm font-medium"
                >
                  <RiTerminalBoxFill
                    aria-hidden="true"
                    className="mr-2 h-4 w-4"
                  />
                  {t('About.badge', 'Kim jesteśmy')}
                </Badge>
              </div>

              <Heading className="text-3xl font-bold tracking-tight md:text-4xl">
                {t('About.title', 'O NAS')}
              </Heading>

              <p className="text-lg leading-relaxed text-muted-foreground text-pretty">
                <Trans i18nKey={'About.paragraph'}>
                  <span>
                    Koło Naukowe Programistów i Miłośników Informatyki działa
                    przy Wydziale Mechanicznym Politechniki Krakowskiej. Zrzesza
                    studentów zainteresowanych szeroko rozumianym
                    programowaniem. Organizujemy cotygodniowe zajęcia
                    programowania z{' '}
                    <strong className="bg-(image:--primary-text-gradient) bg-clip-text font-bold text-transparent ">
                      zakresu tworzenia aplikacji internetowych, uczenia
                      maszynowego i analizy danych, cyberbezpieczeństwa oraz
                      programowania niskopoziomowego
                    </strong>
                    . Zajmujemy się również projektami, które pozwalają
                    uczestnikom na rozwój umiejętności programistycznych.
                  </span>
                </Trans>
              </p>

              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  className="cursor-pointer gap-2"
                  render={
                    <Link to="/identity/2026">
                      <RiPaletteLine aria-hidden="true" className="h-4 w-4" />
                      <span>
                        {t('About.identityCta', 'Identyfikacja wizualna')}
                      </span>
                      <RiArrowRightLine
                        aria-hidden="true"
                        className="h-4 w-4"
                      />
                    </Link>
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
