import LogoBotland from '/logo_botland_kn.png';
import LogoBotlandW from '/white-logo-botland.png';
import LogoPK from '/svg/PK/PK_POZIOM_CMYK.svg';
import LogoPK_w from '/svg/PK/PK_POZIOM_CMYK_w.svg';
import LogoWM from '/svg/PK/PK_WM_CMYK.svg';
import LogoWM_w from '/svg/PK/PK_WM_CMYK_w.svg';

import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiDiscordFill,
  RiFacebookBoxLine,
  RiGithubFill,
  RiLinkedinBoxLine,
  RiMailSendLine,
  RiMastodonLine,
  RiPaletteLine,
  RiPauseLine,
  RiPlayLine,
} from '@remixicon/react';
import { Link } from '@tanstack/react-router';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card.tsx';
//import { useScrollAndWidth } from '@/lib/useScrollAndWidth.tsx';
import { useTranslation } from 'react-i18next';
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from '@/components/ui/carousel.tsx';

// MapLibre (~1 MB of JS + CSS, a WebGL context and tile requests) is only
// loaded once the footer map is about to scroll into view.
const FooterMap = lazy(() => import('./FooterMap.tsx'));

const MAP_CONTAINER_CLASS = 'absolute size-full inset-0 rounded-xl';
const MAP_PLACEHOLDER = (
  <div className={`${MAP_CONTAINER_CLASS} bg-muted/60`} aria-hidden="true" />
);

class FooterMapErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function LazyFooterMap() {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  // Without IntersectionObserver support, just load the map right away.
  const [shouldLoad, setShouldLoad] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || shouldLoad) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  return (
    <div ref={sentinelRef} className={MAP_CONTAINER_CLASS}>
      {shouldLoad ? (
        <FooterMapErrorBoundary fallback={MAP_PLACEHOLDER}>
          <Suspense fallback={MAP_PLACEHOLDER}>
            <FooterMap className={MAP_CONTAINER_CLASS} />
          </Suspense>
        </FooterMapErrorBoundary>
      ) : (
        MAP_PLACEHOLDER
      )}
    </div>
  );
}

function MatrixIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 3H4v18h3" />
      <path d="M17 3h3v18h-3" />
      <path d="M8 15V9l4 4 4-4v6" />
    </svg>
  );
}

interface Social {
  href: string;
  icon: React.ElementType;
  name: string;
  me?: boolean;
}

const socials: Social[] = [
  {
    href: 'mailto:knpimi@pk.edu.pl',
    icon: RiMailSendLine,
    name: 'E-mail',
  },
  {
    href: 'https://discord.gg/XQwaABveDb',
    icon: RiDiscordFill,
    name: 'Discord',
  },
  {
    href: 'https://www.facebook.com/grupa.pk.net',
    icon: RiFacebookBoxLine,
    name: 'Facebook',
  },
  {
    href: 'https://matrix.to/#/@knpimi:matrix.org',
    icon: MatrixIcon,
    name: 'Matrix',
  },
  {
    href: 'https://mastodon.social/@knpimi',
    icon: RiMastodonLine,
    name: 'Mastodon',
    me: true,
  },
  {
    href: 'https://www.linkedin.com/company/knpimi-politechnika-krakowska',
    icon: RiLinkedinBoxLine,
    name: 'LinkedIn',
  },
];

// Moved to module scope so it's created once and reused across renders
type PartnerLogo = {
  src: string;
  width: number;
  height: number;
};

type Partner = {
  name: string;
  url: string;
  logos: {
    light: PartnerLogo;
    dark: PartnerLogo;
  };
};

const footerPartners: Partner[] = [
  {
    name: 'Politechnika Krakowska',
    url: 'https://www.pk.edu.pl',
    logos: {
      light: { src: LogoPK, width: 1691, height: 378 },
      dark: { src: LogoPK_w, width: 1691, height: 378 },
    },
  },
  {
    name: 'Wydział Mechaniczny PK',
    url: 'https://mech.pk.edu.pl/',
    logos: {
      light: { src: LogoWM, width: 1691, height: 378 },
      dark: { src: LogoWM_w, width: 1691, height: 378 },
    },
  },
  {
    name: 'Botland',
    url: 'https://botland.com.pl/',
    logos: {
      light: { src: LogoBotland, width: 288, height: 66 },
      dark: { src: LogoBotlandW, width: 265, height: 61 },
    },
  },
];

function PartnerCarouselControls({
  isPaused,
  isManuallyPaused,
  onToggleManualPause,
}: {
  isPaused: boolean;
  isManuallyPaused: boolean;
  onToggleManualPause: () => void;
}) {
  const { t } = useTranslation();
  const { api, scrollPrev, scrollNext } = useCarousel();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [autoplayTick, setAutoplayTick] = useState(0);

  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      setCurrentSlide(api.selectedScrollSnap());
    };
    const onPointerDown = () => setIsDragging(true);
    const onSettle = () => setIsDragging(false);

    onSelect();
    api.on('select', onSelect);
    api.on('reInit', onSelect);
    api.on('pointerDown', onPointerDown);
    api.on('pointerUp', onSettle);
    api.on('settle', onSettle);

    return () => {
      api.off('select', onSelect);
      api.off('reInit', onSelect);
      api.off('pointerDown', onPointerDown);
      api.off('pointerUp', onSettle);
      api.off('settle', onSettle);
    };
  }, [api]);

  useEffect(() => {
    if (!api || isPaused || isManuallyPaused || isDragging) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timerId = setTimeout(() => {
      api.scrollNext();
    }, 3500);

    return () => {
      clearTimeout(timerId);
    };
  }, [api, currentSlide, autoplayTick, isPaused, isManuallyPaused, isDragging]);

  const handlePrev = () => {
    scrollPrev();
    setAutoplayTick((tick) => tick + 1);
  };

  const handleNext = () => {
    scrollNext();
    setAutoplayTick((tick) => tick + 1);
  };

  return (
    <div className="mt-2 flex items-center justify-center gap-0.5 md:mt-3 md:gap-1.5">
      <button
        type="button"
        onClick={handlePrev}
        aria-label={t('Footer.prevSlide', 'Poprzedni partner')}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:h-7 md:w-7"
      >
        <RiArrowLeftSLine
          aria-hidden="true"
          className="h-5 w-5 md:h-4 md:w-4"
        />
      </button>

      <div className="flex items-center justify-center">
        {footerPartners.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              api?.scrollTo(index);
              setAutoplayTick((tick) => tick + 1);
            }}
            aria-label={t(
              'Footer.goToSlide',
              'Przejdź do slajdu {{index}}: {{name}}',
              { index: index + 1, name }
            )}
            aria-current={currentSlide === index ? 'true' : undefined}
            className="group flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-1 focus-visible:outline-2 focus-visible:outline-ring md:min-h-6 md:min-w-6"
          >
            <span
              className={`block h-2 rounded-full transition-all duration-300 ${
                currentSlide === index
                  ? 'w-6 bg-primary'
                  : 'w-2 bg-muted-foreground/55 group-hover:bg-muted-foreground/85'
              }`}
            />
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={handleNext}
        aria-label={t('Footer.nextSlide', 'Następny partner')}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:h-7 md:w-7"
      >
        <RiArrowRightSLine
          aria-hidden="true"
          className="h-5 w-5 md:h-4 md:w-4"
        />
      </button>

      <button
        type="button"
        onClick={onToggleManualPause}
        aria-pressed={isManuallyPaused}
        aria-label={
          isManuallyPaused
            ? t('Footer.playCarousel', 'Wznów pokaz slajdów')
            : t('Footer.pauseCarousel', 'Wstrzymaj pokaz slajdów')
        }
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:h-7 md:w-7"
      >
        {isManuallyPaused ? (
          <RiPlayLine
            aria-hidden="true"
            className="h-4 w-4 md:h-3.5 md:w-3.5"
          />
        ) : (
          <RiPauseLine
            aria-hidden="true"
            className="h-4 w-4 md:h-3.5 md:w-3.5"
          />
        )}
      </button>
    </div>
  );
}

function PartnerCarousel() {
  const { t } = useTranslation();
  const [isPaused, setIsPaused] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);

  return (
    <Carousel
      opts={{ loop: true, align: 'center' }}
      className="w-full select-none"
      aria-label={t('Footer.partnersCarousel', 'Partnerzy koła')}
      aria-roledescription={t('Footer.carouselRole', 'karuzela')}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
    >
      <CarouselContent>
        {footerPartners.map(({ logos, url, name }, index) => (
          <CarouselItem
            key={url}
            aria-roledescription={t('Footer.slideRole', 'slajd')}
            aria-label={t(
              'Footer.slideLabel',
              'Slajd {{current}} z {{total}}: {{name}}',
              {
                current: index + 1,
                total: footerPartners.length,
                name,
              }
            )}
            className="flex items-center justify-center"
          >
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              aria-label={`${name} (${t('Common.opensInNewTab', 'otwiera się w nowej karcie')})`}
              className="flex h-24 w-full max-w-80 items-center justify-center rounded-lg px-2 py-2 transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-28"
            >
              <div className="relative flex size-full items-center justify-center">
                <img
                  src={logos.light.src}
                  alt={name}
                  width={logos.light.width}
                  height={logos.light.height}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="max-h-full max-w-full h-auto w-auto object-contain opacity-100 transition-opacity duration-(--theme-transition-duration) ease-(--theme-transition-easing) dark:opacity-0"
                />
                <img
                  src={logos.dark.src}
                  alt=""
                  width={logos.dark.width}
                  height={logos.dark.height}
                  loading="lazy"
                  decoding="async"
                  aria-hidden="true"
                  draggable={false}
                  className="absolute inset-0 m-auto max-h-full max-w-full h-auto w-auto object-contain opacity-0 transition-opacity duration-(--theme-transition-duration) ease-(--theme-transition-easing) dark:opacity-100"
                />
              </div>
            </a>
          </CarouselItem>
        ))}
      </CarouselContent>
      <PartnerCarouselControls
        isPaused={isPaused}
        isManuallyPaused={isManuallyPaused}
        onToggleManualPause={() => setIsManuallyPaused((prev) => !prev)}
      />
    </Carousel>
  );
}

export default function Footer() {
  const { t } = useTranslation();
  // const { isMobile } = useScrollAndWidth(useRef(null), '', 1024);

  return (
    <footer
      className={
        'relative z-0 md:w-10/12 w-9/11 m-auto text-center *:my-20 text-white'
      }
    >
      <section
        className={
          'grid md:grid-cols-3 md:grid-rows-1 grid-cols-1 grid-rows-3 justify-items-stretch content-stretch gap-5'
        }
      >
        <Card className="flex w-full min-w-0 flex-col items-center gap-8 py-8 sm:items-start sm:text-left bg-background">
          <CardHeader className="w-full">
            <CardTitle as="h2">
              <span className="text-foreground">
                {t('Footer.socialTitle', 'Znajdziesz nas też na')}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="w-full">
            <div className="grid grid-cols-3 justify-items-center gap-x-10 gap-y-6 sm:grid-cols-2 sm:justify-items-start md:grid-cols-1 md:gap-y-4 xl:grid-cols-2 xl:gap-x-8 xl:gap-y-6 2xl:grid-cols-3 2xl:gap-x-5 2xl:gap-y-8">
              {socials.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel={social.me ? 'me noreferrer' : 'noreferrer'}
                  className="group flex min-w-0 items-center gap-3 2xl:gap-2.5 text-foreground transition-colors duration-500"
                  aria-label={
                    social.href.startsWith('http')
                      ? `${social.name} (${t('Common.opensInNewTab', 'otwiera się w nowej karcie')})`
                      : social.name
                  }
                >
                  <social.icon
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 stroke-[1.5]"
                  />

                  <span className="hidden text-[11px] font-light uppercase tracking-[0.2em] transition-transform duration-500 group-hover:translate-x-1 sm:block after:content-[''] relative after:absolute after:border-b-2 after:inset-0 after:scale-x-[0.01] after:opacity-0 group-hover:after:scale-x-100 group-hover:after:opacity-100 after:transition-[scale,opacity] after:duration-300 after:ease-in-out after-gradient-border">
                    {social.name}
                  </span>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="relative min-h-64 min-w-0">
          <div
            role="region"
            aria-label={t(
              'Footer.mapLabel',
              'Mapa lokalizacji Politechniki Krakowskiej, al. Jana Pawła II 37, Kraków'
            )}
            className="absolute size-full inset-0 rounded-xl"
          >
            <LazyFooterMap />
          </div>
        </div>
        <Card className="bg-background w-full min-w-0 justify-center">
          <CardContent className="flex w-full flex-col items-center justify-center px-4 sm:px-6">
            <PartnerCarousel />
          </CardContent>
        </Card>
      </section>
      <div className="mx-auto flex w-fit flex-col items-center justify-center gap-3 rounded-2xl bg-black/25 px-5 py-2 text-sm backdrop-blur-xs sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
        <span>
          {t(
            'Footer.copyright',
            '© 2025-2026 Koło Naukowe Programistów i Miłośników Informatyki na Politechnice Krakowskiej'
          )}
        </span>
        <Link
          to="/identity/2026"
          className="inline-flex items-center gap-1.5 font-medium text-white underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <RiPaletteLine aria-hidden="true" className="h-4 w-4" />
          <span>{t('Footer.identityLink', 'Identyfikacja wizualna')}</span>
        </Link>
        <a
          href="https://github.com/knpimi/knpimi.github.io"
          target="_blank"
          rel="noreferrer"
          aria-label={`${t('Footer.sourceLink', 'Kod źródłowy strony')} (${t('Common.opensInNewTab', 'otwiera się w nowej karcie')})`}
          className="inline-flex items-center gap-1.5 font-medium text-white underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <RiGithubFill aria-hidden="true" className="h-4 w-4" />
          <span>{t('Footer.sourceLink', 'Kod źródłowy strony')}</span>
        </a>
      </div>
    </footer>
  );
}
