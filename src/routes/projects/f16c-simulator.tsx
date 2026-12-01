import { useEffect, useRef, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
  RiArrowDownLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiArrowRightUpLine,
  RiCpuLine,
  RiDashboard3Line,
  RiDiscordFill,
  RiEqualizerLine,
  RiFlightTakeoffLine,
  RiFocus3Line,
  RiGithubFill,
  RiPauseLine,
  RiPlayLine,
  RiPlugLine,
  RiRadarLine,
  RiServerLine,
  RiShieldCheckLine,
  RiStackLine,
  RiTerminalBoxLine,
  RiVolumeMuteLine,
  RiVolumeUpLine,
} from '@remixicon/react';

import { extractTranslation } from '@/lib/extractTranslation.tsx';
import { F16ExcalidrawViewer } from '@/components/F16ExcalidrawViewer.tsx';
import {
  AnimatedCounter,
  RevealBlock,
  RotatingTelemetryLine,
  ScrambleText,
  TelemetryMarquee,
} from '@/components/F16Motion.tsx';
import {
  ProjectOtherAndCta,
  type ProjectPageData,
} from '@/components/ProjectPageLayout.tsx';

export const Route = createFileRoute('/projects/f16c-simulator')({
  component: F16CSimulator,
  staticData: {
    titleData: extractTranslation(
      'F16CSimulator.navbarTitle',
      'F-16C Simulator'
    ),
    hideInNav: false,
    order: 5,
  },
});

interface DVIDSVideoFeed {
  id: 'demo-flight' | 'pilot-cam' | 'exterior-refuel';
  camCode: string;
  dvidsId: string;
  mp4: string;
  poster: string;
  pageUrl: string;
}

const DVIDS_VIDEO_FEEDS: readonly DVIDSVideoFeed[] = [
  {
    id: 'demo-flight',
    camCode: 'CAM 01',
    dvidsId: '1021403',
    mp4: 'https://d34w7g4gy10iej.cloudfront.net/video/2609/DOD_111941870/DOD_111941870.mp4',
    poster:
      'https://d1ldvf68ux039x.cloudfront.net/thumbs/frames/video/2609/1021403/DOD_111941870.0000001/800x450_q95.jpg',
    pageUrl: 'https://www.dvidshub.net/video/1021403',
  },
  {
    id: 'pilot-cam',
    camCode: 'CAM 02',
    dvidsId: '883796',
    mp4: 'https://d34w7g4gy10iej.cloudfront.net/video/2305/DOD_109645707/DOD_109645707.mp4',
    poster:
      'https://d1ldvf68ux039x.cloudfront.net/thumbs/frames/video/2305/883796/DOD_109645707.0000001/1000w_q95.jpg',
    pageUrl: 'https://www.dvidshub.net/video/883796',
  },
  {
    id: 'exterior-refuel',
    camCode: 'CAM 03',
    dvidsId: '968846',
    mp4: 'https://d34w7g4gy10iej.cloudfront.net/video/2507/DOD_111112380/DOD_111112380.mp4',
    poster:
      'https://d1ldvf68ux039x.cloudfront.net/thumbs/frames/video/2507/968846/DOD_111112380.0000031/1000w_q95.jpg',
    pageUrl: 'https://www.dvidshub.net/video/968846',
  },
];

const HAZARD_STRIPE_STYLE = {
  backgroundImage:
    'repeating-linear-gradient(-45deg, #facc15 0px, #facc15 8px, #09090b 8px, #09090b 16px)',
};

const panelCardClass =
  'relative overflow-hidden rounded-md border border-zinc-400/55 bg-white/82 shadow-sm backdrop-blur-md transition-all duration-300 dark:border-zinc-800/90 dark:bg-[#11161d]/86';

const ROW_A_RIVETS_X = [
  18, 72, 108, 162, 216, 270, 324, 378, 432, 468, 522, 576, 630, 684,
];

const ROW_B_RIVETS_X = [
  36, 90, 144, 198, 252, 288, 342, 396, 450, 504, 558, 612, 648, 702,
];

const ROW_A_COL_RIVETS_Y = [189, 251];
const ROW_B_COL_RIVETS_Y = [31, 409];

function RivetMark({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r="2.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeOpacity="0.18"
      />
      <circle cx={cx} cy={cy} r="1.6" fill="currentColor" fillOpacity="0.26" />
    </g>
  );
}

function RivetedSheetMetalBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Matte, seamless aircraft fuselage panels & flush rivets */}
      <svg
        className="h-full w-full text-zinc-700/14 dark:text-zinc-300/9"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="f16-riveted-metal"
            width="720"
            height="440"
            patternUnits="userSpaceOnUse"
          >
            <rect
              x="90"
              y="110"
              width="360"
              height="220"
              fill="currentColor"
              fillOpacity="0.025"
            />
            <rect
              x="270"
              y="0"
              width="360"
              height="110"
              fill="currentColor"
              fillOpacity="0.025"
            />
            <rect
              x="270"
              y="330"
              width="360"
              height="110"
              fill="currentColor"
              fillOpacity="0.025"
            />

            {/* Strictly interior seams (zero edge clipping) */}
            <path
              d="M0 110 H720 M0 330 H720 M90 110 V330 M450 110 V330 M270 0 V110 M630 0 V110 M270 330 V440 M630 330 V440"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.4"
            />

            {ROW_A_RIVETS_X.map((x) => (
              <g key={`ra-${x}`}>
                <RivetMark cx={x} cy={128} />
                <RivetMark cx={x} cy={312} />
              </g>
            ))}

            {ROW_B_RIVETS_X.map((x) => (
              <g key={`rb-${x}`}>
                <RivetMark cx={x} cy={92} />
                <RivetMark cx={x} cy={348} />
              </g>
            ))}

            {ROW_A_COL_RIVETS_Y.map((y) => (
              <g key={`va-${y}`}>
                <RivetMark cx={72} cy={y} />
                <RivetMark cx={108} cy={y} />
                <RivetMark cx={432} cy={y} />
                <RivetMark cx={468} cy={y} />
              </g>
            ))}

            {ROW_B_COL_RIVETS_Y.map((y) => (
              <g key={`vb-${y}`}>
                <RivetMark cx={252} cy={y} />
                <RivetMark cx={288} cy={y} />
                <RivetMark cx={612} cy={y} />
                <RivetMark cx={648} cy={y} />
              </g>
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#f16-riveted-metal)" />
      </svg>

      {/* Enlarged low-visibility airframe fuselage side stencil markings */}
      <div className="pointer-events-none absolute top-24 right-3 hidden font-mono text-lg font-black tracking-[0.26em] text-zinc-700/22 uppercase [writing-mode:vertical-rl] xl:block 2xl:right-6 2xl:text-2xl dark:text-zinc-400/15">
        NO STEP // STATIC PORT // DO NOT PAINT
      </div>
      <div className="pointer-events-none absolute top-[38rem] left-3 hidden rotate-180 font-mono text-lg font-black tracking-[0.26em] text-zinc-700/22 uppercase [writing-mode:vertical-rl] xl:block 2xl:left-6 2xl:text-2xl dark:text-zinc-400/15">
        STA 142.0 // F-16C BLK 50/52 // AF 03-0056
      </div>
      <div className="pointer-events-none absolute top-[84rem] right-3 hidden font-mono text-lg font-black tracking-[0.26em] text-zinc-700/22 uppercase [writing-mode:vertical-rl] xl:block 2xl:right-6 2xl:text-2xl dark:text-zinc-400/15">
        DANGER • JET INTAKE • KEEP CLEAR
      </div>
      <div className="pointer-events-none absolute top-[128rem] left-3 hidden rotate-180 font-mono text-lg font-black tracking-[0.26em] text-zinc-700/22 uppercase [writing-mode:vertical-rl] xl:block 2xl:left-6 2xl:text-2xl dark:text-zinc-400/15">
        RESCUE ▸▸ CANOPY JETTISON // ACES II
      </div>
      <div className="pointer-events-none absolute top-[168rem] right-3 hidden font-mono text-lg font-black tracking-[0.26em] text-zinc-700/22 uppercase [writing-mode:vertical-rl] xl:block 2xl:right-6 2xl:text-2xl dark:text-zinc-400/15">
        JACK POINT // FUEL JP-8 // CCIP
      </div>
    </div>
  );
}

function EjectionSeatTriangleSvg() {
  return (
    <svg
      viewBox="8 8 164 142"
      className="h-28 w-32 shrink-0 text-zinc-700 transition-transform duration-300 group-hover:scale-105 dark:text-zinc-300"
      aria-hidden="true"
    >
      <defs>
        <mask id="f16-ejection-seat-cutout">
          <rect x="0" y="0" width="180" height="160" fill="white" />
          <text
            x="90"
            y="60"
            textAnchor="middle"
            fontSize="15"
            fontWeight="800"
            fontFamily="Inter, Arial, Helvetica, sans-serif"
            letterSpacing="0.5"
            fill="black"
          >
            EJECTION
          </text>
          <text
            x="90"
            y="79"
            textAnchor="middle"
            fontSize="15"
            fontWeight="800"
            fontFamily="Inter, Arial, Helvetica, sans-serif"
            letterSpacing="0.8"
            fill="black"
          >
            SEAT
          </text>
        </mask>
      </defs>

      {/* Authentic USAF F-16C low-visibility stencil ejection seat triangle */}
      <polygon
        points="33,39 147,39 90,138"
        fill="currentColor"
        mask="url(#f16-ejection-seat-cutout)"
      />

      {/* DANGER stenciled along all three outer edges (3-fold symmetry around centroid 90,72) */}
      <g
        fill="currentColor"
        fontSize="16.5"
        fontWeight="800"
        fontFamily="Inter, Arial, Helvetica, sans-serif"
        letterSpacing="1.2"
        textAnchor="middle"
      >
        <text x="90" y="32">
          DANGER
        </text>
        <text x="90" y="32" transform="rotate(120 90 72)">
          DANGER
        </text>
        <text x="90" y="32" transform="rotate(240 90 72)">
          DANGER
        </text>
      </g>
    </svg>
  );
}

function RescueChevronMark({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-xs border border-zinc-950/80 bg-[#facc15] px-2.5 py-0.5 font-mono text-[11px] font-black tracking-widest text-zinc-950 uppercase">
      <span>{label}</span>
      <span aria-hidden="true" className="text-red-700">
        ▸▸
      </span>
    </span>
  );
}

function F16CSimulator() {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeFeedIndex, setActiveFeedIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isMuted, setIsMuted] = useState(true);

  const activeFeed = DVIDS_VIDEO_FEEDS[activeFeedIndex];

  const feedMeta: Record<
    DVIDSVideoFeed['id'],
    { shortLabel: string; ariaLabel: string }
  > = {
    'demo-flight': {
      shortLabel: t('F16CSimulator.video.camDemo', 'Demo'),
      ariaLabel: t(
        'F16CSimulator.video.ariaDemo',
        'Nagranie myśliwca F-16C Fighting Falcon w locie — USAF F-16 Viper Demonstration Team, Oshkosh 2026'
      ),
    },
    'pilot-cam': {
      shortLabel: t('F16CSimulator.video.camPilot', 'Pilot'),
      ariaLabel: t(
        'F16CSimulator.video.ariaPilot',
        'Widok kamery z kokpitu na pilota myśliwca F-16C podczas treningu manewrów BFM — 177th Fighter Wing'
      ),
    },
    'exterior-refuel': {
      shortLabel: t('F16CSimulator.video.camExterior', 'Zewnątrz'),
      ariaLabel: t(
        'F16CSimulator.video.ariaExterior',
        'Widok zewnętrzny z tankowca KC-135 na myśliwiec F-16C podczas tankowania w locie — 91st ARS'
      ),
    },
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    if (!isPlaying) {
      video.pause();
      return;
    }
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
  }, [isPlaying, activeFeedIndex, isMuted]);

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    if (video) {
      video.muted = nextMuted;
    }
    setIsMuted(nextMuted);
  };

  const telemetryLines = [
    t(
      'F16CSimulator.hero.ticker1',
      'AF 03-0056 // CCIP BLOCK 50/52 • WYDZIAŁ MECHANICZNY PK'
    ),
    t(
      'F16CSimulator.hero.ticker2',
      '43 MODUŁY KOKPITU // 327 FIZYCZNYCH INTERFEJSÓW I/O'
    ),
    t(
      'F16CSimulator.hero.ticker3',
      'TELEMETRIA // FALCON BMS SHARED MEMORY → DCS-BIOS / EXPORT.LUA'
    ),
    t(
      'F16CSimulator.hero.ticker4',
      'ACES II SEAT BAY // PLATFORM 6-DOF STEWART // HUD VGA'
    ),
  ];

  const marqueeItems = [
    'F-16C BLOCK 50/52',
    'AF 03-0056',
    '43 MODUŁY',
    '327 INTERFEJSÓW',
    'ACES II EJECTION BAY',
    'FALCON BMS',
    'DCS WORLD VIPER',
    'POKEYS57E / PSCOCKPIT',
    '6-DOF STEWART',
    'OBSIDIAN + EXCALIDRAW',
    'KNPiMI PK',
  ];

  const wiringMilestones = [
    {
      code: 'M0',
      title: t('F16CSimulator.milestones.m0.title', 'Zasilanie, PC & I/O'),
      desc: t(
        'F16CSimulator.milestones.m0.desc',
        '230V AC, szyny DC 5–24V, ekrany i inwentaryzacja kontrolerów'
      ),
    },
    {
      code: 'M1',
      title: t('F16CSimulator.milestones.m1.title', 'Minimum do lotu'),
      desc: t(
        'F16CSimulator.milestones.m1.desc',
        'HOTAS, pedały, HUD, konsola środkowa i podwozie'
      ),
    },
    {
      code: 'M2',
      title: t('F16CSimulator.milestones.m2.title', 'Cold-Start & Nav'),
      desc: t(
        'F16CSimulator.milestones.m2.desc',
        'ELEC/JFS/Avionics, ICP, oba MFD i zegary silnika'
      ),
    },
    {
      code: 'M3',
      title: t('F16CSimulator.milestones.m3.title', 'Walka & Sensory'),
      desc: t(
        'F16CSimulator.milestones.m3.desc',
        'Uzbrojenie MISC, SNSR PWR, RWR, TWA oraz funkcje bojowe'
      ),
    },
    {
      code: 'M4',
      title: t('F16CSimulator.milestones.m4.title', 'Wykończenie & Sim'),
      desc: t(
        'F16CSimulator.milestones.m4.desc',
        'HUD Ctrl, podświetlenie kabiny, audio i klawisze skrótów'
      ),
    },
    {
      code: 'M5',
      title: t('F16CSimulator.milestones.m5.title', 'Zapasowe & BIT'),
      desc: t(
        'F16CSimulator.milestones.m5.desc',
        'Zapasowe radio UHF, TACAN, ręczne trymery i testy BIT'
      ),
    },
    {
      code: 'M6',
      title: t('F16CSimulator.milestones.m6.title', 'Poza zakresem'),
      desc: t(
        'F16CSimulator.milestones.m6.desc',
        'Elementy kosmetyczne lub nieaktywne w Block 50/52'
      ),
    },
  ];

  const data: ProjectPageData = {
    projectPath: 'f16c-simulator',
    badge: t('F16CSimulator.hero.badge', 'Projekt F-16C Simulator'),
    status: t(
      'F16CSimulator.hero.status',
      'AF 03-0056 • 43 moduły • Falcon BMS / DCS'
    ),
    titlePrefix: t('F16CSimulator.hero.titlePrefix', 'Symulator kokpitu'),
    titleHighlight: t('F16CSimulator.hero.titleHighlight', 'F-16C Block 50/52'),
    subtitle: t(
      'F16CSimulator.hero.subtitle',
      'Dokumentacja sprzętowa, schematy okablowania oraz integracja fizycznego kokpitu myśliwca F-16C Block 50/52 (CCIP) na Wydziale Mechanicznym Politechniki Krakowskiej — od inwentaryzacji 43 paneli w vaultcie Obsidian i Excalidraw po telemetrię Falcon BMS i migrację na DCS World.'
    ),
    highlights: [
      {
        id: 'airframe',
        label: t('F16CSimulator.highlights.airframe.label', 'Konfiguracja'),
        value: t(
          'F16CSimulator.highlights.airframe.value',
          'F-16C Block 50/52 (AF 03-0056)'
        ),
      },
      {
        id: 'modules',
        label: t('F16CSimulator.highlights.modules.label', 'Zakres sprzętu'),
        value: t(
          'F16CSimulator.highlights.modules.value',
          '43 moduły w 7 strefach kokpitu'
        ),
      },
      {
        id: 'sims',
        label: t('F16CSimulator.highlights.sims.label', 'Oprogramowanie'),
        value: t(
          'F16CSimulator.highlights.sims.value',
          'Falcon BMS & DCS World (Viper)'
        ),
      },
    ],
    featuresBadge: t('F16CSimulator.features.badge', 'Zakres projektu'),
    featuresTitle: t(
      'F16CSimulator.features.title',
      'Co obejmuje dokumentacja i integracja?'
    ),
    featuresSubtitle: t(
      'F16CSimulator.features.subtitle',
      'Łączymy inżynierię elektryczną, okablowanie paneli awioniki oraz warstwę programową łączącą fizyczny kokpit z silnikiem symulacji.'
    ),
    features: [
      {
        id: 'vault',
        icon: RiFocus3Line,
        badge: t('F16CSimulator.features.vault.badge', '43 schematy'),
        title: t(
          'F16CSimulator.features.vault.title',
          'Interaktywna Mapa Kokpitu (Obsidian + Excalidraw)'
        ),
        description: t(
          'F16CSimulator.features.vault.description',
          'Każdy z 43 modułów posiada osobny schemat z pojedynczymi blokami interfejsów, przypisanymi zdjęciami referencyjnymi oraz diagramami Mermaid (8 stref) do bezpośredniego łączenia z kontrolerami.'
        ),
      },
      {
        id: 'hardware',
        icon: RiPlugLine,
        badge: t('F16CSimulator.features.hardware.badge', 'Elektronika & I/O'),
        title: t(
          'F16CSimulator.features.hardware.title',
          'Magistrale USB HID, Ethernet I/O i Zasilanie'
        ),
        description: t(
          'F16CSimulator.features.hardware.description',
          'Inwentaryzacja przewodów zasilania 230V AC / DC (5V, 12V, 24V), przepustnicy TQS, pedałów steru kierunku oraz płyt PoKeys57E / PSCockpit obsługujących dziesiątki przełączników i diod.'
        ),
      },
      {
        id: 'simBridge',
        icon: RiRadarLine,
        badge: t('F16CSimulator.features.simBridge.badge', 'BMS → DCS'),
        title: t(
          'F16CSimulator.features.simBridge.title',
          'Kompatybilność Falcon BMS i DCS World'
        ),
        description: t(
          'F16CSimulator.features.simBridge.description',
          'Kokpit pierwotnie zbudowany pod Falcon BMS Shared Memory przygotowujemy do pracy w DCS World F-16C Viper poprzez DCS-BIOS, Export.lua, MonitorSetup.lua oraz Helios.'
        ),
      },
      {
        id: 'displays',
        icon: RiDashboard3Line,
        badge: t(
          'F16CSimulator.features.displays.badge',
          'Wyświetlacze & 6-DOF'
        ),
        title: t(
          'F16CSimulator.features.displays.title',
          'HUD, Ekrany MFD/PFL, Zegary i Platforma 6-DOF'
        ),
        description: t(
          'F16CSimulator.features.displays.description',
          'Obsługa projektora HUD przez konwerter VGA, dwóch ekranów MFD, panelu konsoli środkowej, zegarów krokowych (OIL, NOZ POS, RPM, FTIT, HYD, EPU) i miniaturowej platformy Stewarta 6-DOF.'
        ),
      },
    ],
    techBadge: t('F16CSimulator.tech.badge', 'Technologie i sprzęt'),
    techTitle: t(
      'F16CSimulator.tech.title',
      'Od fizycznych przełączników po skrypty symulatora'
    ),
    techSubtitle: t(
      'F16CSimulator.tech.subtitle',
      'Interdyscyplinarny stos łączący awionikę, elektronikę pomiarową, sieci Ethernet/USB oraz narzędzia Open Source.'
    ),
    techGroups: [
      {
        id: 'hardware',
        title: t(
          'F16CSimulator.tech.hardware.title',
          'Sprzęt & Interfejsy I/O'
        ),
        description: t(
          'F16CSimulator.tech.hardware.description',
          'Fizyczne panele kokpitu Block 50/52, kontrolery i dystrybucja sygnałów.'
        ),
        items: [
          'PoKeys57E / PSCockpit',
          'USB HID (TQS & Pedals)',
          'Stepper / Servo Gauges',
          'HUD VGA Projector',
          '6-DOF Stewart Demo',
        ],
      },
      {
        id: 'simulation',
        title: t(
          'F16CSimulator.tech.simulation.title',
          'Symulatory & Telemetria'
        ),
        description: t(
          'F16CSimulator.tech.simulation.description',
          'Warstwa integracji wejść/wyjść oraz eksportu ekranów awioniki.'
        ),
        items: [
          'Falcon BMS (Shared Memory)',
          'DCS World (F-16C Viper)',
          'DCS-BIOS',
          'Export.lua',
          'MonitorSetup.lua',
          'Helios',
        ],
      },
      {
        id: 'docs',
        title: t('F16CSimulator.tech.docs.title', 'Dokumentacja & Inżynieria'),
        description: t(
          'F16CSimulator.tech.docs.description',
          'Dwujęzyczne źródło prawdy (PL/EN) ze schematami okablowania i checklistami.'
        ),
        items: [
          'Obsidian Vault',
          'Excalidraw (43 moduły)',
          'Mermaid.js (8 stref)',
          'Milestones M0–M6',
          'Git & GitHub',
        ],
      },
    ],
    architectureBadge: t(
      'F16CSimulator.architecture.badge',
      'Architektura sygnałów'
    ),
    architectureTitle: t(
      'F16CSimulator.architecture.title',
      'Od przełącznika w kokpicie do symulatora lotu'
    ),
    architectureSubtitle: t(
      'F16CSimulator.architecture.subtitle',
      'Trójwarstwowy tor sygnałów spinający fizyczne panele konsol z komputerem głównym w nosie kadłuba.'
    ),
    architectureSteps: [
      {
        step: '01',
        icon: RiEqualizerLine,
        title: t(
          'F16CSimulator.architecture.step1.title',
          'Panele fizyczne (DIN / ROT / AIN / OUT)'
        ),
        description: t(
          'F16CSimulator.architecture.step1.description',
          'Przełączniki, enkodery, potencjometry, zegary krokowe, 32-polowa tablica ostrzegawcza i ekrany rozmieszczone w 43 modułach kokpitu.'
        ),
      },
      {
        step: '02',
        icon: RiCpuLine,
        title: t(
          'F16CSimulator.architecture.step2.title',
          'Kontrolery I/O, USB & Switch Ethernet'
        ),
        description: t(
          'F16CSimulator.architecture.step2.description',
          'Zasilacz DC pod fotelem zasila panele i zegary, a sygnały trafiają przez huby USB HID oraz 5-portowy switch Ethernet (PoKeys57E / PSCockpit) do nosa kadłuba.'
        ),
      },
      {
        step: '03',
        icon: RiServerLine,
        title: t(
          'F16CSimulator.architecture.step3.title',
          'Main Sim PC (Falcon BMS / DCS World)'
        ),
        description: t(
          'F16CSimulator.architecture.step3.description',
          'Główny PC przetwarza zdarzenia wejściowe, wystawia telemetrię na zegary i diody (Shared Memory / DCS-BIOS) oraz eksportuje obraz na HUD, MFD i pedestal.'
        ),
      },
    ],
    repositories: [
      {
        name: 'f16c-sim-docs',
        description: t(
          'F16CSimulator.repos.docs.description',
          'Dwujęzyczny vault Obsidian z dokumentacją sprzętową, 43 schematami Excalidraw, diagramami Mermaid, zdjęciami referencyjnymi oraz planem kamieni milowych M0–M6.'
        ),
        url: 'https://github.com/grupadotnet/f16c-sim-docs',
        language: 'Markdown / Excalidraw',
      },
    ],
    ctaTitle: t(
      'F16CSimulator.cta.title',
      'Chcesz uruchomić z nami kokpit F-16C na Wydziale Mechanicznym?'
    ),
    ctaDescription: t(
      'F16CSimulator.cta.description',
      'Szukamy osób zainteresowanych elektroniką, mikrokontrolerami, skryptowaniem Lua/C++ oraz lotnictwem. Zajrzyj do dokumentacji na GitHubie i odezwij się na Discordzie KNPiMI.'
    ),
  };

  const signalLegend = [
    {
      code: 'DIN',
      badgeClass: 'border-blue-400/50 bg-blue-500/20 text-blue-200',
      label: t('F16CSimulator.hero.sigDin', 'Wejścia cyfrowe'),
      detail: t(
        'F16CSimulator.hero.sigDinDetail',
        'Przełączniki, przyciski, haty HOTAS'
      ),
    },
    {
      code: 'ROT',
      badgeClass: 'border-teal-400/50 bg-teal-500/20 text-teal-200',
      label: t('F16CSimulator.hero.sigRot', 'Obrotowe & Enkodery'),
      detail: t(
        'F16CSimulator.hero.sigRotDetail',
        'Selektory kanałów, tryby, EHSI'
      ),
    },
    {
      code: 'AIN',
      badgeClass: 'border-purple-400/50 bg-purple-500/20 text-purple-200',
      label: t('F16CSimulator.hero.sigAin', 'Wejścia analogowe'),
      detail: t(
        'F16CSimulator.hero.sigAinDetail',
        'Potencjometry, trymery, osie lotu'
      ),
    },
    {
      code: 'OUT',
      badgeClass: 'border-amber-400/50 bg-amber-500/20 text-amber-200',
      label: t('F16CSimulator.hero.sigOut', 'Wyjścia & Ekrany'),
      detail: t(
        'F16CSimulator.hero.sigOutDetail',
        'LED, zegary krokowe, HUD, MFD, PFL'
      ),
    },
    {
      code: 'BUS/PWR',
      badgeClass: 'border-zinc-500/60 bg-zinc-700/60 text-zinc-100',
      label: t('F16CSimulator.hero.sigBus', 'Magistrale & Zasilanie'),
      detail: t(
        'F16CSimulator.hero.sigBusDetail',
        'USB HID, Ethernet, 230V AC / DC 5–24V'
      ),
    },
  ];

  const cautionTiles = [
    {
      label: 'SEAT NOT ARMED',
      className: 'border-amber-400/60 bg-amber-500/20 text-amber-200',
    },
    {
      label: 'CANOPY',
      className: 'border-zinc-600 bg-zinc-800/80 text-zinc-400',
    },
    {
      label: 'FLCS',
      className: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
    },
    {
      label: 'HUD / MFD',
      className: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
    },
  ];

  const heroStats = [
    {
      value: 43,
      suffix: '',
      label: t('F16CSimulator.stats.modules', 'Moduły kokpitu'),
    },
    {
      value: 327,
      suffix: '',
      label: t('F16CSimulator.stats.interfaces', 'Fizycznych interfejsów'),
    },
    {
      value: 7,
      suffix: '',
      label: t('F16CSimulator.stats.zones', 'Stref okablowania'),
    },
    {
      value: 6,
      suffix: '-DOF',
      label: t('F16CSimulator.stats.platform', 'Platforma Stewarta'),
    },
  ];

  return (
    <div className="min-h-screen bg-[#dde2e8] text-zinc-950 dark:bg-[#0d1117] dark:text-zinc-100">
      {/* FULL-BLEED CINEMATIC LOOPING F-16C VIDEO HERO */}
      <section className="relative flex min-h-[88vh] flex-col justify-between overflow-hidden bg-[#06090e] text-white">
        {/* Background Looping DVIDS F-16C Flight Footage */}
        <video
          key={activeFeed.id}
          ref={videoRef}
          autoPlay={isPlaying}
          loop
          muted={isMuted}
          playsInline
          preload="auto"
          poster={activeFeed.poster}
          aria-label={feedMeta[activeFeed.id].ariaLabel}
          className="pointer-events-none absolute inset-0 h-full w-full scale-[1.01] object-cover object-center opacity-70"
        >
          <source src={activeFeed.mp4} type="video/mp4" />
        </video>

        {/* Cinematic layered scrims for razor-sharp readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-b from-zinc-950/75 via-zinc-950/45 to-[#080c12]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-r from-zinc-950/85 via-zinc-950/45 to-transparent"
        />

        {/* Minimal HUD corner reticles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 hidden sm:block md:inset-6"
        >
          <span className="absolute top-0 left-0 h-5 w-5 border-t border-l border-emerald-400/45" />
          <span className="absolute top-0 right-0 h-5 w-5 border-t border-r border-emerald-400/45" />
          <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-emerald-400/45" />
          <span className="absolute right-0 bottom-0 h-5 w-5 border-r border-b border-emerald-400/45" />
        </div>

        {/* Top Floating Glass Bar */}
        <div className="relative z-10 container mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-6 md:pt-8">
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 rounded-sm border border-white/20 bg-zinc-950/55 px-3.5 py-2 font-mono text-xs font-bold tracking-wider text-zinc-100 uppercase backdrop-blur-md transition-colors hover:border-[#facc15] hover:bg-[#facc15] hover:text-zinc-950"
          >
            <RiArrowLeftLine aria-hidden="true" className="h-4 w-4" />
            <span>{t('ProjectPage.backToProjects', 'Wszystkie projekty')}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold">
            <RescueChevronMark
              label={t('F16CSimulator.hero.rescueMark', 'RESCUE')}
            />
            <span className="rounded-xs border border-emerald-400/40 bg-zinc-950/65 px-3 py-1 text-emerald-300 backdrop-blur-md">
              <ScrambleText text="AF 03-0056 // BLK 50/52" replayOnHover />
            </span>
          </div>
        </div>

        {/* Main Hero Editorial Copy */}
        <div className="relative z-10 container mx-auto max-w-6xl px-4 py-14 md:py-20">
          <div className="max-w-3xl space-y-6">
            {/* Live rotating HUD telemetry line */}
            <div className="inline-flex max-w-full items-center gap-2.5 rounded-xs border border-emerald-400/30 bg-zinc-950/60 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-emerald-300 uppercase backdrop-blur-md">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <RotatingTelemetryLine items={telemetryLines} />
            </div>

            <h1 className="text-4xl leading-[1.04] font-black tracking-tight text-balance uppercase sm:text-6xl lg:text-7xl">
              <span className="block text-white/95">{data.titlePrefix}</span>
              <ScrambleText
                text={data.titleHighlight}
                durationMs={850}
                replayOnHover
                className="mt-1 inline-block bg-linear-to-r from-emerald-300 via-emerald-400 to-[#facc15] bg-clip-text text-transparent"
              />
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-pretty text-zinc-200/90 sm:text-lg">
              {data.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#cockpit-zones"
                className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[#facc15] px-5 py-3 font-mono text-xs font-black tracking-wider text-zinc-950 uppercase shadow-lg shadow-amber-500/10 transition-all hover:-translate-y-0.5 hover:bg-amber-300"
              >
                <RiFlightTakeoffLine aria-hidden="true" className="h-4 w-4" />
                <span>
                  {t('F16CSimulator.hero.ctaZones', '43 moduły & strefy')}
                </span>
              </a>
              <a
                href="#repozytoria"
                className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-white/25 bg-zinc-950/55 px-5 py-3 font-mono text-xs font-bold tracking-wider text-white uppercase backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:text-emerald-300"
              >
                <RiGithubFill aria-hidden="true" className="h-4 w-4" />
                <span>{t('ProjectPage.heroRepos', 'Repozytoria GitHub')}</span>
              </a>
              <Link
                to="/contact"
                className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-white/20 bg-white/10 px-5 py-3 font-mono text-xs font-bold tracking-wider text-white uppercase backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/20"
              >
                <RiDiscordFill aria-hidden="true" className="h-4 w-4" />
                <span>{t('ProjectPage.heroJoin', 'Dołącz do projektu')}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Hero Dock: Animated Counters + Video Controls */}
        <div className="relative z-10 container mx-auto max-w-6xl px-4 pb-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            {/* 4 Dynamic Animated Telemetry Counters */}
            <div className="grid grid-cols-2 divide-x divide-y divide-white/10 rounded-md border border-white/15 bg-zinc-950/60 backdrop-blur-md sm:grid-cols-4 sm:divide-y-0">
              {heroStats.map((stat) => (
                <div key={stat.label} className="px-5 py-3.5">
                  <div className="font-mono text-2xl font-black tracking-tight text-white sm:text-3xl">
                    <AnimatedCounter
                      value={stat.value}
                      suffix={stat.suffix}
                      className="text-emerald-400"
                    />
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] font-semibold tracking-widest text-zinc-300 uppercase">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Multi-Camera HUD Feed Switcher & Playback Controls */}
            <div className="flex flex-col items-start gap-2 font-mono text-[11px] lg:items-end">
              <div
                role="group"
                aria-label={t(
                  'F16CSimulator.video.cameraSwitcherAria',
                  'Wybór kamery nagrania F-16C'
                )}
                className="flex flex-wrap items-center gap-1 rounded-sm border border-white/15 bg-zinc-950/70 p-1 backdrop-blur-md"
              >
                {DVIDS_VIDEO_FEEDS.map((feed, idx) => {
                  const isActive = idx === activeFeedIndex;
                  return (
                    <button
                      key={feed.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveFeedIndex(idx)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xs px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-all ${
                        isActive
                          ? 'bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/60'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive
                            ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                            : 'bg-zinc-600'
                        }`}
                      />
                      <span className="text-zinc-400">{feed.camCode}</span>
                      <span>{feedMeta[feed.id].shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={
                    isPlaying
                      ? t(
                          'F16CSimulator.video.pauseBg',
                          'Wstrzymaj wideo w tle'
                        )
                      : t('F16CSimulator.video.playBg', 'Odtwórz wideo w tle')
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-white/20 bg-zinc-950/65 px-3 py-2 font-bold text-zinc-100 uppercase backdrop-blur-md transition-colors hover:border-emerald-400 hover:text-emerald-300"
                >
                  {isPlaying ? (
                    <RiPauseLine aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <RiPlayLine aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isPlaying
                      ? t('F16CSimulator.video.pause', 'Pauza')
                      : t('F16CSimulator.video.play', 'Odtwórz')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={
                    isMuted
                      ? t('F16CSimulator.video.unmuteBg', 'Włącz dźwięk wideo')
                      : t('F16CSimulator.video.muteBg', 'Wycisz dźwięk wideo')
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-white/20 bg-zinc-950/65 px-3 py-2 font-bold text-zinc-100 uppercase backdrop-blur-md transition-colors hover:border-emerald-400 hover:text-emerald-300"
                >
                  {isMuted ? (
                    <RiVolumeMuteLine
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    />
                  ) : (
                    <RiVolumeUpLine
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    />
                  )}
                </button>

                <a
                  href={activeFeed.pageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-sm border border-white/15 bg-zinc-950/65 px-3 py-2 text-zinc-300 backdrop-blur-md transition-colors hover:border-[#facc15] hover:text-[#facc15]"
                >
                  <span>USAF / DVIDS #{activeFeed.dvidsId}</span>
                  <RiArrowRightUpLine
                    aria-hidden="true"
                    className="h-3.5 w-3.5"
                  />
                  <span className="sr-only">
                    {' '}
                    ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
                  </span>
                </a>

                <a
                  href="#cockpit-zones"
                  aria-label={t(
                    'F16CSimulator.hero.scrollDown',
                    'Przewiń do mapy kokpitu'
                  )}
                  className="hidden items-center justify-center rounded-sm border border-white/15 bg-zinc-950/65 p-2 text-emerald-400 backdrop-blur-md transition-colors hover:border-emerald-400 sm:inline-flex"
                >
                  <RiArrowDownLine aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DYNAMIC KINETIC TELEMETRY MARQUEE */}
      <TelemetryMarquee items={marqueeItems} />

      {/* ENGINEERING DECK WITH SUBTLE MATTE RIVETED FUSELAGE BACKGROUND */}
      <div className="relative overflow-hidden">
        <RivetedSheetMetalBackground />

        <div className="relative z-10">
          {/* ASYMMETRIC BENTO: ACES II EJECTION SEAT + AVIONICS SIGNALS */}
          <section className="container mx-auto max-w-6xl px-4 pt-12 pb-6 md:pt-16">
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left 7 cols: ACES II Ejection Seat Stencil Panel */}
              <RevealBlock className="lg:col-span-7">
                <div className={`${panelCardClass} group h-full`}>
                  <div
                    aria-hidden="true"
                    className="h-2 w-full"
                    style={HAZARD_STRIPE_STYLE}
                  />
                  <div className="flex h-full flex-col justify-between gap-6 p-6 sm:p-8">
                    <div className="flex flex-col items-center gap-5 sm:flex-row">
                      <EjectionSeatTriangleSvg />
                      <div className="space-y-2.5 text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                          <span className="rounded-xs bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-black tracking-wider text-[#facc15] uppercase dark:bg-zinc-800">
                            {t(
                              'F16CSimulator.ejection.badge',
                              'ACES II • REPLIKA SYMULATORA'
                            )}
                          </span>
                          <span className="rounded-xs border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-900 uppercase dark:text-emerald-300">
                            {t(
                              'F16CSimulator.ejection.status',
                              'WEJŚCIA CYFROWE • BEZ PIROTECHNIKI'
                            )}
                          </span>
                        </div>
                        <h2 className="text-xl font-black tracking-tight uppercase sm:text-2xl">
                          <ScrambleText
                            text={t(
                              'F16CSimulator.ejection.title',
                              'Replika stanowiska fotela ACES II'
                            )}
                            durationMs={600}
                          />
                        </h2>
                        <div className="inline-flex items-center gap-2 rounded-xs border border-zinc-900 bg-zinc-950 px-3 py-1 font-mono text-[11px] font-black tracking-widest text-[#facc15] uppercase">
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-5"
                            style={HAZARD_STRIPE_STYLE}
                          />
                          <span>
                            {t(
                              'F16CSimulator.ejection.handleLabel',
                              'SYMULACJA I/O // MAPOWANIE BMS & DCS'
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-zinc-300/80 pt-5 dark:border-zinc-800">
                      <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                        {t(
                          'F16CSimulator.ejection.description',
                          'W podłodze kokpitu zamontowane są aluminiowe szyny pod replikę fotela ACES II (obecnie nieobsadzoną). Zamiast prawdziwej pirotechniki wszystkie dźwignie i uchwyty są projektowane jako cyfrowe przełączniki (DIN) wysyłające sygnały do Falcon BMS i DCS World — w tym obsługę wirtualnej lampki SEAT NOT ARMED na prawej konsoli.'
                        )}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {[
                          {
                            id: 'seat_bay_1',
                            label: t(
                              'F16CSimulator.ejection.if1',
                              'Uchwyt katapultowania (przycisk w BMS/DCS)'
                            ),
                          },
                          {
                            id: 'seat_bay_2',
                            label: t(
                              'F16CSimulator.ejection.if2',
                              'Dźwignia ARM / SAFE (przełącznik symulatora)'
                            ),
                          },
                          {
                            id: 'seat_bay_3',
                            label: t(
                              'F16CSimulator.ejection.if3',
                              'Pierścień Emergency O2 (wejście cyfrowe)'
                            ),
                          },
                          {
                            id: 'seat_bay_4',
                            label: t(
                              'F16CSimulator.ejection.if4',
                              'Regulacja wysokości fotela w grze (UP / DN)'
                            ),
                          },
                        ].map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2 rounded-xs border border-zinc-300/80 bg-zinc-100/80 px-3 py-2 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-900/75"
                          >
                            <span className="border border-blue-500/40 bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 dark:text-blue-300">
                              DIN
                            </span>
                            <span className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </RevealBlock>

              {/* Right 5 cols: Avionics Signal Bus & Telemetry Bridge Card */}
              <RevealBlock delayMs={100} className="lg:col-span-5">
                <div className="flex h-full flex-col justify-between overflow-hidden rounded-md border border-zinc-700/80 bg-[#0b1016]/95 text-zinc-100 shadow-lg backdrop-blur-md">
                  <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/90 px-5 py-3 font-mono text-xs">
                    <span className="inline-flex items-center gap-2 font-bold tracking-wider text-emerald-400 uppercase">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      {t(
                        'F16CSimulator.hero.cardTitle',
                        'f16c-cockpit.signals'
                      )}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      PN 16VE0056-50
                    </span>
                  </div>

                  <div className="space-y-2.5 p-5">
                    {signalLegend.map((sig) => (
                      <div
                        key={sig.code}
                        className="flex items-center justify-between gap-3 rounded-xs border border-zinc-800/90 bg-zinc-900/75 px-3 py-2 text-xs transition-colors hover:border-zinc-700"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex min-w-16 justify-center border px-1.5 py-0.5 font-mono text-[10px] font-bold ${sig.badgeClass}`}
                          >
                            {sig.code}
                          </span>
                          <span className="font-semibold text-zinc-100">
                            {sig.label}
                          </span>
                        </div>
                        <span className="hidden text-right font-mono text-[11px] text-zinc-400 sm:inline">
                          {sig.detail}
                        </span>
                      </div>
                    ))}

                    {/* Mini Caution Light Strip */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1 sm:grid-cols-4">
                      {cautionTiles.map((tile) => (
                        <div
                          key={tile.label}
                          className={`border px-1.5 py-1 text-center font-mono text-[9px] font-bold tracking-tight uppercase ${tile.className}`}
                        >
                          {tile.label}
                        </div>
                      ))}
                    </div>

                    {/* HUD-green BMS -> DCS Bridge */}
                    <div className="flex items-center justify-between gap-2 rounded-xs border border-emerald-500/35 bg-emerald-950/35 px-3 py-2.5 font-mono text-[11px] text-emerald-300">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <RiTerminalBoxLine
                          aria-hidden="true"
                          className="h-3.5 w-3.5"
                        />
                        Falcon BMS
                      </span>
                      <RiArrowRightLine
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                      />
                      <span className="font-bold text-emerald-400">
                        DCS-BIOS / Export.lua
                      </span>
                    </div>
                  </div>
                </div>
              </RevealBlock>
            </div>
          </section>

          {/* INTERACTIVE COCKPIT CONTROLS MAP & WIRING MILESTONES */}
          <section
            id="cockpit-zones"
            className="container mx-auto max-w-6xl scroll-mt-20 space-y-8 px-4 py-8 md:py-12"
          >
            <RevealBlock>
              <div className={`${panelCardClass} p-5 sm:p-8`}>
                <div className="mb-6 flex flex-col items-start justify-between gap-4 border-b border-zinc-300/80 pb-5 md:flex-row md:items-end dark:border-zinc-800">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xs bg-zinc-900 px-3 py-1 font-mono text-xs font-bold tracking-wider text-emerald-400 uppercase">
                      <RiFlightTakeoffLine
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                      />
                      {t('F16CSimulator.zones.badge', 'Inwentaryzacja kokpitu')}
                    </span>
                    <h2 className="text-2xl font-black tracking-tight uppercase md:text-3xl">
                      <ScrambleText
                        text={t(
                          'F16CSimulator.zones.title',
                          'Natywne schematy Excalidraw (43 moduły)'
                        )}
                        durationMs={650}
                      />
                    </h2>
                  </div>
                  <p className="max-w-md text-sm text-zinc-700 dark:text-zinc-300">
                    {t(
                      'F16CSimulator.zones.subtitle',
                      'Schematy pobierane automatycznie przez CI Bridge z repozytorium grupadotnet/f16c-sim-docs i renderowane natywnie. Kliknij dowolny panel, aby otworzyć jego schemat modułowy lub zdjęcie referencyjne.'
                    )}
                  </p>
                </div>

                <F16ExcalidrawViewer />
              </div>
            </RevealBlock>

            {/* M0-M6 Wiring Bring-Up Roadmap */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {wiringMilestones.map((milestone, idx) => (
                <RevealBlock key={milestone.code} delayMs={idx * 45}>
                  <div
                    className={`h-full rounded-md border p-4 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 ${
                      milestone.code === 'M6'
                        ? 'border-dashed border-zinc-400/70 bg-white/50 dark:border-zinc-700 dark:bg-zinc-900/45'
                        : 'border-zinc-400/55 bg-white/80 hover:border-emerald-500/60 dark:border-zinc-800 dark:bg-[#11161d]/85 dark:hover:border-emerald-400/60'
                    }`}
                  >
                    <span className="inline-flex rounded-xs bg-[#facc15] px-2 py-0.5 font-mono text-xs font-black text-zinc-950">
                      {milestone.code}
                    </span>
                    <h3 className="pt-2.5 text-xs font-black tracking-tight uppercase">
                      {milestone.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {milestone.desc}
                    </p>
                  </div>
                </RevealBlock>
              ))}
            </div>
          </section>

          {/* FEATURES SECTION */}
          <section
            id="funkcjonalnosci"
            className="container mx-auto max-w-6xl scroll-mt-20 px-4 py-10 md:py-14"
          >
            <RevealBlock>
              <div className="mb-8 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
                <div className="space-y-3">
                  <span className="inline-block rounded-xs bg-zinc-900 px-3 py-1 font-mono text-xs font-bold tracking-wider text-emerald-400 uppercase">
                    {data.featuresBadge}
                  </span>
                  <h2 className="text-3xl font-black tracking-tight uppercase md:text-4xl">
                    <ScrambleText text={data.featuresTitle} durationMs={650} />
                  </h2>
                </div>
                <p className="max-w-xl text-sm leading-relaxed text-zinc-700 md:text-base dark:text-zinc-300">
                  {data.featuresSubtitle}
                </p>
              </div>
            </RevealBlock>

            <div className="grid gap-5 sm:grid-cols-2">
              {data.features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <RevealBlock key={feature.id} delayMs={index * 75}>
                    <div
                      className={`${panelCardClass} group h-full hover:-translate-y-0.5 hover:border-emerald-500/60 dark:hover:border-emerald-400/50`}
                    >
                      <div className="flex items-center justify-between border-b border-zinc-300/70 bg-zinc-900/95 px-5 py-2.5 text-zinc-100 dark:border-zinc-800">
                        <span className="font-mono text-xs font-bold tracking-wider uppercase">
                          SYS-0{index + 1} // {feature.badge}
                        </span>
                        <span className="h-2 w-2 rounded-full bg-emerald-400 transition-shadow group-hover:shadow-[0_0_8px_#34d399]" />
                      </div>
                      <div className="space-y-3 p-6">
                        <div className="flex items-center gap-3">
                          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-[#facc15] text-zinc-950">
                            <Icon aria-hidden="true" className="h-5 w-5" />
                          </div>
                          <h3 className="text-lg font-black tracking-tight">
                            {feature.title}
                          </h3>
                        </div>
                        <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </RevealBlock>
                );
              })}
            </div>
          </section>

          {/* SIGNAL ARCHITECTURE SECTION */}
          <section className="container mx-auto max-w-6xl px-4 py-10 md:py-14">
            <RevealBlock>
              <div className="mb-8 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
                <div className="space-y-3">
                  <span className="inline-block rounded-xs bg-[#facc15] px-3 py-1 font-mono text-xs font-black tracking-wider text-zinc-950 uppercase">
                    {data.architectureBadge}
                  </span>
                  <h2 className="text-3xl font-black tracking-tight uppercase md:text-4xl">
                    <ScrambleText
                      text={data.architectureTitle}
                      durationMs={650}
                    />
                  </h2>
                </div>
                <p className="max-w-xl text-sm leading-relaxed text-zinc-700 md:text-base dark:text-zinc-300">
                  {data.architectureSubtitle}
                </p>
              </div>
            </RevealBlock>

            <div className="grid gap-5 md:grid-cols-3">
              {data.architectureSteps.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <RevealBlock key={step.step} delayMs={idx * 85}>
                    <div
                      className={`${panelCardClass} h-full hover:-translate-y-0.5 hover:border-emerald-500/60 dark:hover:border-emerald-400/50`}
                    >
                      <div className="flex items-center justify-between border-b border-zinc-300/70 bg-zinc-900/95 px-5 py-2.5 font-mono text-xs font-bold text-zinc-100 uppercase dark:border-zinc-800">
                        <span>BUS STAGE {step.step}</span>
                        <Icon
                          aria-hidden="true"
                          className="h-4 w-4 text-emerald-400"
                        />
                      </div>
                      <div className="space-y-2.5 p-6">
                        <h3 className="text-lg font-black tracking-tight">
                          {step.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  </RevealBlock>
                );
              })}
            </div>
          </section>

          {/* TECH STACK & GITHUB REPOSITORY */}
          <section
            id="repozytoria"
            className="container mx-auto max-w-6xl scroll-mt-20 space-y-8 px-4 py-10 md:py-14"
          >
            <RevealBlock>
              <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
                <div className="space-y-3">
                  <span className="inline-block rounded-xs bg-zinc-900 px-3 py-1 font-mono text-xs font-bold tracking-wider text-emerald-400 uppercase">
                    {data.techBadge}
                  </span>
                  <h2 className="text-3xl font-black tracking-tight uppercase md:text-4xl">
                    <ScrambleText text={data.techTitle} durationMs={650} />
                  </h2>
                </div>
                <p className="max-w-xl text-sm leading-relaxed text-zinc-700 md:text-base dark:text-zinc-300">
                  {data.techSubtitle}
                </p>
              </div>
            </RevealBlock>

            <div className="grid gap-5 md:grid-cols-3">
              {data.techGroups.map((group, idx) => (
                <RevealBlock key={group.id} delayMs={idx * 80}>
                  <div
                    className={`${panelCardClass} h-full hover:-translate-y-0.5 hover:border-emerald-500/60 dark:hover:border-emerald-400/50`}
                  >
                    <div className="flex items-center justify-between border-b border-zinc-300/70 bg-zinc-900/95 px-5 py-2.5 font-mono text-xs font-bold text-zinc-100 uppercase dark:border-zinc-800">
                      <span>SPEC-0{idx + 1}</span>
                      <RiShieldCheckLine
                        aria-hidden="true"
                        className="h-4 w-4 text-emerald-400"
                      />
                    </div>
                    <div className="space-y-4 p-6">
                      <div>
                        <h3 className="text-lg font-black">{group.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {group.description}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {group.items.map((item) => (
                          <span
                            key={item}
                            className="rounded-xs border border-zinc-400/50 bg-zinc-200/75 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-100"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </RevealBlock>
              ))}
            </div>

            {data.repositories?.[0] && (
              <RevealBlock>
                <div
                  className={`${panelCardClass} hover:border-emerald-500/60 dark:hover:border-emerald-400/50`}
                >
                  <div className="flex flex-col items-start justify-between gap-6 p-6 sm:p-8 md:flex-row md:items-center">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className="rounded-xs bg-[#facc15] px-2.5 py-0.5 font-black text-zinc-950 uppercase">
                          {t(
                            'F16CSimulator.repos.badge',
                            'Dokumentacja na GitHubie'
                          )}
                        </span>
                        <span className="rounded-xs bg-zinc-900 px-2.5 py-0.5 font-bold text-emerald-400">
                          {data.repositories[0].language}
                        </span>
                      </div>
                      <h3 className="font-mono text-xl font-black sm:text-2xl">
                        grupadotnet / {data.repositories[0].name}
                      </h3>
                      <p className="max-w-2xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                        {data.repositories[0].description}
                      </p>
                    </div>

                    <a
                      href={data.repositories[0].url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-2 rounded-sm bg-zinc-900 px-5 py-3 font-mono text-xs font-black tracking-wider text-emerald-400 uppercase transition-all hover:-translate-y-0.5 hover:bg-[#facc15] hover:text-zinc-950"
                    >
                      <RiGithubFill aria-hidden="true" className="h-4 w-4" />
                      <span>
                        {t(
                          'F16CSimulator.repos.openRepo',
                          'Otwórz repozytorium'
                        )}
                      </span>
                      <RiArrowRightUpLine
                        aria-hidden="true"
                        className="h-4 w-4"
                      />
                      <span className="sr-only">
                        {' '}
                        (
                        {t(
                          'Common.opensInNewTab',
                          'otwiera się w nowej karcie'
                        )}
                        )
                      </span>
                    </a>
                  </div>
                </div>
              </RevealBlock>
            )}
          </section>

          {/* F-16C STENCIL CTA */}
          <section className="container mx-auto max-w-6xl px-4 pt-4 pb-8">
            <RevealBlock>
              <div className="relative overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-xl">
                <div
                  aria-hidden="true"
                  className="h-2 w-full"
                  style={HAZARD_STRIPE_STYLE}
                />
                <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-12">
                  <div className="space-y-2.5 md:col-span-8">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                      <RescueChevronMark
                        label={t('F16CSimulator.hero.rescueMark', 'RESCUE')}
                      />
                      <span className="text-emerald-400">
                        GROUND CREW & AVIONICS // KNPiMI PK
                      </span>
                    </div>
                    <h2 className="text-2xl font-black tracking-tight uppercase md:text-3xl">
                      {data.ctaTitle}
                    </h2>
                    <p className="text-sm leading-relaxed text-zinc-300 md:text-base">
                      {data.ctaDescription}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 md:col-span-4 md:justify-end">
                    <Link
                      to="/contact"
                      className="inline-flex items-center gap-2 rounded-sm bg-[#facc15] px-4 py-2.5 font-mono text-xs font-black tracking-wider text-zinc-950 uppercase transition-all hover:-translate-y-0.5 hover:bg-amber-300"
                    >
                      <RiDiscordFill aria-hidden="true" className="h-4 w-4" />
                      <span>
                        {t('ProjectPage.ctaContact', 'Skontaktuj się z nami')}
                      </span>
                    </Link>
                    <Link
                      to="/sections"
                      className="inline-flex items-center gap-2 rounded-sm border border-zinc-700 bg-zinc-900 px-4 py-2.5 font-mono text-xs font-bold tracking-wider text-zinc-100 uppercase transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:text-emerald-300"
                    >
                      <RiStackLine aria-hidden="true" className="h-4 w-4" />
                      <span>
                        {t('ProjectPage.ctaSections', 'Zobacz sekcje koła')}
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </RevealBlock>
          </section>

          <ProjectOtherAndCta data={data} hideCta />
        </div>
      </div>
    </div>
  );
}
