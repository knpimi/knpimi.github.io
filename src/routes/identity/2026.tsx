import { useRef, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { extractTranslation } from '@/lib/extractTranslation.tsx';
import { Card, CardContent, CardFooter } from '@/components/ui/card.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { ButtonGroup } from '@/components/ui/button-group.tsx';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area.tsx';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select.tsx';
import { createZipBlob } from '@/lib/zip.ts';
import {
  RiPaletteLine,
  RiDownloadLine,
  RiFileCopyLine,
  RiCheckLine,
  RiExternalLinkLine,
  RiShapesLine,
  RiCodeSSlashLine,
  RiCloseLine,
  RiShieldCheckLine,
  RiTerminalBoxLine,
  RiInformationLine,
  RiArtboardLine,
  RiFolderZipLine,
  RiLoader4Line,
  RiArrowRightUpLine,
} from '@remixicon/react';

export const Route = createFileRoute('/identity/2026')({
  component: Identity2026,
  staticData: {
    titleData: extractTranslation(
      'Identity2026.navbarTitle',
      'Identyfikacja wizualna 2026'
    ),
    hideInNav: true,
    order: -1,
  },
});

const PK_IDENTITY_URL = 'https://pk.edu.pl/system-identyfikacji-wizualnej/';
const PK_WM_IDENTITY_URL =
  'https://pk.edu.pl/system-identyfikacji-wizualnej/#accordion-item-7';

type LogoFormat = 'svg' | 'png' | 'webp';
type LogoLayout = 'horizontal' | 'symmetric' | 'sygnet';
type LogoColor = 'gradient' | 'light' | 'dark';

type ShowcaseType = LogoFormat | 'all';
type ShowcaseLayout = LogoLayout | 'all';
type ShowcaseColor = LogoColor | 'all';

interface LogoFormatOption {
  id: LogoFormat;
  label: string;
  mime: string;
  badgeText: string;
}

const LOGO_FORMAT_OPTIONS: LogoFormatOption[] = [
  {
    id: 'svg',
    label: 'SVG',
    mime: 'image/svg+xml',
    badgeText: 'SVG (Wektor)',
  },
  {
    id: 'png',
    label: 'PNG',
    mime: 'image/png',
    badgeText: 'PNG (Raster)',
  },
  {
    id: 'webp',
    label: 'WebP',
    mime: 'image/webp',
    badgeText: 'WebP (Web)',
  },
];

interface LogoAsset {
  id: string;
  name: string;
  category: string;
  description: string;
  baseName: string;
  layout: LogoLayout;
  color: LogoColor;
  previewBg: 'light' | 'dark';
  aspectRatio: string;
  rasterDimensions: string;
}

const logoAssets: LogoAsset[] = [
  {
    id: 'mark-gradient',
    name: 'Sygnet Podstawowy (Gradient)',
    category: 'Znak główny',
    description:
      'Główny znak koła z oficjalnym gradientem marki. Rekomendowany na jasne tła, do awatarów, ikon aplikacji oraz materiałów cyfrowych.',
    baseName: 'Logo_KNPiMI',
    layout: 'sygnet',
    color: 'gradient',
    previewBg: 'light',
    aspectRatio: '1:1 (Kwadrat)',
    rasterDimensions: '2048×2048 px',
  },
  {
    id: 'mark-black',
    name: 'Sygnet Monochromatyczny (Ciemny)',
    category: 'Wersja monochromatyczna',
    description:
      'Monochromatyczny wariant sygnetu w kolorze grafitowym (#1D1D1B). Dedykowany na jasne tła, do druku jednobarwnego, pieczątek oraz graweru.',
    baseName: 'Logo_KNPiMI_black',
    layout: 'sygnet',
    color: 'dark',
    previewBg: 'light',
    aspectRatio: '1:1 (Kwadrat)',
    rasterDimensions: '2048×2048 px',
  },
  {
    id: 'mark-white',
    name: 'Sygnet Monochromatyczny (Biały)',
    category: 'Wersja inwersyjna',
    description:
      'Monochromatyczny wariant sygnetu. Dedykowany na ciemne jednolite tła, fotografie oraz materiały o nasyconych barwach.',
    baseName: 'Logo_KNPiMI_white',
    layout: 'sygnet',
    color: 'light',
    previewBg: 'dark',
    aspectRatio: '1:1 (Kwadrat)',
    rasterDimensions: '2048×2048 px',
  },
  {
    id: 'full-dark',
    name: 'Logotyp Pełny (Gradient)',
    category: 'Logotyp horyzontalny',
    description:
      'Kompletny znak z sygnetem i typografią w oficjalnym gradiencie marki. Podstawowa forma reprezentacyjna na jasne tła i dokumenty.',
    baseName: 'Logo_KNPiMI_with_text',
    layout: 'horizontal',
    color: 'gradient',
    previewBg: 'light',
    aspectRatio: '3.7:1 (Horyzontalny)',
    rasterDimensions: '2400×649 px',
  },
  {
    id: 'full-black',
    name: 'Logotyp Pełny (Monochromatyczny)',
    category: 'Logotyp horyzontalny (Mono)',
    description:
      'Jednobarwny logotyp horyzontalny w kolorze grafitowym (#1D1D1B). Przeznaczony do druku czarno-białego, dokumentów formalnych i jasnych materiałów bez gradientu.',
    baseName: 'Logo_KNPiMI_black_with_text',
    layout: 'horizontal',
    color: 'dark',
    previewBg: 'light',
    aspectRatio: '3.7:1 (Horyzontalny)',
    rasterDimensions: '2400×649 px',
  },
  {
    id: 'full-white',
    name: 'Logotyp Pełny (Wersja biała)',
    category: 'Logotyp horyzontalny (Inwersja)',
    description:
      'Kompletny znak z sygnetem i białą typografią (#FFFFFF). Dedykowany do stron w trybie nocnym, ciemnych slajdów i banerów.',
    baseName: 'Logo_KNPiMI_white_with_text',
    layout: 'horizontal',
    color: 'light',
    previewBg: 'dark',
    aspectRatio: '3.7:1 (Horyzontalny)',
    rasterDimensions: '2400×649 px',
  },
  {
    id: 'vertical-dark',
    name: 'Logotyp Wertykalny (Gradient)',
    category: 'Logotyp wertykalny',
    description:
      'Pionowy, symetryczny układ znaku z sygnetem nad typografią w oficjalnym gradiencie marki. Idealny na plakaty, roll-upy, okładki oraz materiały o węższym formacie na jasnych tłach.',
    baseName: 'Logo_KNPiMI_with_text_vertical',
    layout: 'symmetric',
    color: 'gradient',
    previewBg: 'light',
    aspectRatio: '1.4:1 (Wertykalny)',
    rasterDimensions: '1850×1300 px',
  },
  {
    id: 'vertical-black',
    name: 'Logotyp Wertykalny (Monochromatyczny)',
    category: 'Logotyp wertykalny (Mono)',
    description:
      'Jednobarwny pionowy układ znaku w kolorze grafitowym (#1D1D1B). Przeznaczony do druku monochromatycznego, certyfikatów oraz jasnych materiałów bez gradientu.',
    baseName: 'Logo_KNPiMI_black_with_text_vertical',
    layout: 'symmetric',
    color: 'dark',
    previewBg: 'light',
    aspectRatio: '1.4:1 (Wertykalny)',
    rasterDimensions: '1850×1300 px',
  },
  {
    id: 'vertical-white',
    name: 'Logotyp Wertykalny (Wersja biała)',
    category: 'Logotyp wertykalny (Inwersja)',
    description:
      'Pionowy układ znaku z sygnetem i białą typografią (#FFFFFF). Dedykowany do ciemnych plakatów, grafik w mediach społecznościowych oraz prezentacji.',
    baseName: 'Logo_KNPiMI_white_with_text_vertical',
    layout: 'symmetric',
    color: 'light',
    previewBg: 'dark',
    aspectRatio: '1.4:1 (Wertykalny)',
    rasterDimensions: '1850×1300 px',
  },
];

function getAssetPath(asset: LogoAsset, format: LogoFormat): string {
  return `/${format}/KNPIMI/${asset.baseName}.${format}`;
}

function getAssetFilename(asset: LogoAsset, format: LogoFormat): string {
  return `${asset.baseName}.${format}`;
}

function getLogoImageSizing(
  layout: LogoLayout,
  context: 'showcase-single' | 'showcase-strip' | 'masonry'
): string {
  if (layout === 'horizontal') {
    if (context === 'showcase-single') {
      return 'w-full max-w-[520px] aspect-[1575/425] h-auto';
    }
    if (context === 'showcase-strip') {
      return 'w-[300px] sm:w-[420px] aspect-[1575/425] h-auto';
    }
    return 'w-full max-w-[300px] aspect-[1575/425] h-auto';
  }

  if (layout === 'symmetric') {
    if (context === 'showcase-single') {
      return 'h-36 sm:h-44 w-auto max-w-full aspect-[925/650]';
    }
    if (context === 'showcase-strip') {
      return 'h-32 sm:h-40 w-auto aspect-[925/650]';
    }
    return 'h-32 w-auto max-w-full aspect-[925/650]';
  }

  // sygnet (1:1)
  if (context === 'showcase-single') {
    return 'h-36 sm:h-44 w-auto max-w-full aspect-square';
  }
  if (context === 'showcase-strip') {
    return 'h-32 sm:h-40 w-auto aspect-square';
  }
  return 'h-36 w-auto max-w-full aspect-square';
}

function getLogoIntrinsicSize(layout: LogoLayout): {
  width: number;
  height: number;
} {
  if (layout === 'horizontal') return { width: 1575, height: 425 };
  if (layout === 'symmetric') return { width: 925, height: 650 };
  return { width: 425, height: 425 };
}

function getFormatOption(format: LogoFormat): LogoFormatOption {
  return (
    LOGO_FORMAT_OPTIONS.find((option) => option.id === format) ??
    LOGO_FORMAT_OPTIONS[0]
  );
}

interface ColorDef {
  name: string;
  role: string;
  hex: string;
  rgb: string;
  cmyk: string;
  description: string;
  badgeBg: string;
  textColor: string;
}

const brandColors: ColorDef[] = [
  {
    name: 'KNPiMI Blue',
    role: 'Główny kolor marki (Primary)',
    hex: '#2E64AE',
    rgb: 'rgb(46, 100, 174)',
    cmyk: 'C80 M50 Y0 K0',
    description:
      'Podstawowy błękit marki, symbolizujący inżynierię, technologię i tradycję akademicką Politechniki Krakowskiej.',
    badgeBg: 'bg-[#2E64AE]',
    textColor: 'text-white',
  },
  {
    name: 'KNPiMI Violet',
    role: 'Akcent gradientu (Accent)',
    hex: '#9F64A6',
    rgb: 'rgb(159, 100, 166)',
    cmyk: 'C35 M65 Y0 K0',
    description:
      'Kreatywny fiolet zamykający gradient znaku. Reprezentuje innowacyjność, otwartość i pasję członków koła.',
    badgeBg: 'bg-[#9F64A6]',
    textColor: 'text-white',
  },
  {
    name: 'Dark Graphite',
    role: 'Typografia logotypu',
    hex: '#1D1D1B',
    rgb: 'rgb(29, 29, 27)',
    cmyk: 'C0 M0 Y0 K90',
    description:
      'Kolor typografii logotypu "Koło Naukowe Programistów i Miłośników Informatyki" na jasnych tłach.',
    badgeBg: 'bg-[#1D1D1B]',
    textColor: 'text-white',
  },
  {
    name: 'Pure White',
    role: 'Kontrast & Wypełnienie',
    hex: '#FFFFFF',
    rgb: 'rgb(255, 255, 255)',
    cmyk: 'C0 M0 Y0 K0',
    description:
      'Wypełnienie terminala, znaczniki kodu oraz biel typografii w wariantach inwersyjnych logotypu.',
    badgeBg: 'bg-white border border-border/80',
    textColor: 'text-neutral-900',
  },
];

type CopiedMode = 'file' | 'url' | 'text';

interface CopiedState {
  key: string;
  mode: CopiedMode;
}

function supportsClipboardForFormat(format: LogoFormat): boolean {
  if (
    typeof window === 'undefined' ||
    typeof ClipboardItem === 'undefined' ||
    typeof navigator.clipboard?.write !== 'function'
  ) {
    return false;
  }
  const { mime } = getFormatOption(format);
  if (typeof ClipboardItem.supports === 'function') {
    return ClipboardItem.supports(mime);
  }
  return format === 'png' || format === 'svg';
}

interface CopyHandlerProps {
  copiedState: CopiedState | null;
  onCopy: (text: string, key: string) => void;
}

function IdentityHeroSection() {
  const { t } = useTranslation();

  return (
    <section className="container mx-auto max-w-6xl px-4 pt-16 pb-12 md:pt-24 md:pb-16">
      <div className="flex flex-col items-center text-center space-y-6">
        <Badge variant="secondary" className="px-3 py-1 text-sm font-medium">
          <RiPaletteLine className="mr-2 h-4 w-4 text-blue-500" />
          {t('Identity2026.badge', 'Księga Znaku & Identyfikacja Wizualna')}
        </Badge>

        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl text-balance">
          {t('Identity2026.titlePrefix', 'Identyfikacja Wizualna')}{' '}
          <span className="bg-(image:--primary-text-gradient) bg-clip-text text-transparent">
            2026
          </span>
        </h1>

        <p className="max-w-3xl text-lg text-muted-foreground leading-relaxed text-pretty">
          {t(
            'Identity2026.subtitle',
            'Oficjalny przewodnik po identyfikacji wizualnej Koła Naukowego Programistów i Miłośników Informatyki działającego przy Wydziale Mechanicznym Politechniki Krakowskiej. Poznaj zasady kompozycji, oficjalne kolory i pobierz aktualne pliki logo w formatach SVG, PNG i WebP.'
          )}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            nativeButton={false}
            className="cursor-pointer gap-2"
            render={
              <a href="#konfigurator-logo">
                <RiDownloadLine className="h-4 w-4" />
                <span>{t('Identity2026.heroCta', 'Pobierz pliki logo')}</span>
              </a>
            }
          />
          <Button
            variant="outline"
            nativeButton={false}
            className="cursor-pointer gap-2"
            render={
              <a href="#kolorystyka">
                <RiPaletteLine className="h-4 w-4" />
                <span>
                  {t('Identity2026.heroColors', 'Kolorystyka & Kody')}
                </span>
              </a>
            }
          />
          <Button
            variant="secondary"
            nativeButton={false}
            className="cursor-pointer gap-2"
            render={
              <a href="#zasady">
                <RiShieldCheckLine className="h-4 w-4" />
                <span>{t('Identity2026.heroRules', 'Zasady stosowania')}</span>
              </a>
            }
          />
        </div>
      </div>
    </section>
  );
}

function ColorSwatchDot({ color }: { color: ShowcaseColor }) {
  if (color === 'gradient') {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-3 shrink-0 rounded-full bg-(image:--primary-gradient) ring-1 ring-black/15 dark:ring-white/25"
      />
    );
  }
  if (color === 'light') {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-3 shrink-0 rounded-full bg-white ring-1 ring-neutral-400 dark:ring-neutral-500"
      />
    );
  }
  if (color === 'dark') {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-3 shrink-0 rounded-full bg-[#1D1D1B] ring-1 ring-black/20 dark:ring-white/30"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-block size-3 shrink-0 rounded-full bg-[conic-gradient(#2E64AE_0deg_120deg,#9F64A6_120deg_210deg,#ffffff_210deg_285deg,#1D1D1B_285deg_360deg)] ring-1 ring-black/20 dark:ring-white/30"
    />
  );
}

interface LogoShowcaseProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  selectedType: ShowcaseType;
  selectedLayout: ShowcaseLayout;
  selectedColor: ShowcaseColor;
  onChangeType: (value: ShowcaseType) => void;
  onChangeLayout: (value: ShowcaseLayout) => void;
  onChangeColor: (value: ShowcaseColor) => void;
  onSelectSingleAsset: (asset: LogoAsset) => void;
  copiedState: CopiedState | null;
  onCopyAsset: (asset: LogoAsset, format: LogoFormat) => void;
}

function LogoShowcaseSection({
  sectionRef,
  selectedType,
  selectedLayout,
  selectedColor,
  onChangeType,
  onChangeLayout,
  onChangeColor,
  onSelectSingleAsset,
  copiedState,
  onCopyAsset,
}: LogoShowcaseProps) {
  const { t } = useTranslation();
  const [isPackingZip, setIsPackingZip] = useState(false);
  const [zipJustDownloaded, setZipJustDownloaded] = useState(false);

  const typeItems: Record<ShowcaseType, string> = {
    svg: 'SVG',
    webp: 'WebP',
    png: 'PNG',
    all: t('Identity2026.showcase.allOption', 'Wszystkie'),
  };

  const layoutItems: Record<ShowcaseLayout, string> = {
    horizontal: t('Identity2026.showcase.layoutHorizontal', 'Horyzontalny'),
    symmetric: t('Identity2026.showcase.layoutSymmetric', 'Symetryczny'),
    sygnet: t('Identity2026.showcase.layoutSygnet', 'Sygnet'),
    all: t('Identity2026.showcase.allOption', 'Wszystkie'),
  };

  const colorItems: Record<ShowcaseColor, string> = {
    gradient: t('Identity2026.showcase.colorGradient', 'Gradient'),
    light: t('Identity2026.showcase.colorLight', 'Jasny'),
    dark: t('Identity2026.showcase.colorDark', 'Ciemny'),
    all: t('Identity2026.showcase.allOption', 'Wszystkie'),
  };

  const matchedAssets = logoAssets.filter(
    (asset) =>
      (selectedLayout === 'all' || asset.layout === selectedLayout) &&
      (selectedColor === 'all' || asset.color === selectedColor)
  );

  const matchedTypes: LogoFormat[] =
    selectedType === 'all' ? ['svg', 'webp', 'png'] : [selectedType];

  const isZipBundle =
    selectedType === 'all' ||
    selectedLayout === 'all' ||
    selectedColor === 'all';

  const totalFiles = matchedAssets.length * matchedTypes.length;
  const singleAsset = matchedAssets[0];
  const singleType = matchedTypes[0];
  const singleCopyKey = `${singleAsset.id}-${singleType}`;
  const singleCopiedMode =
    copiedState?.key === singleCopyKey ? copiedState.mode : null;
  const canCopySingleFile = supportsClipboardForFormat(singleType);

  const zipNameParts = ['KNPiMI_logo'];
  if (selectedLayout !== 'all') zipNameParts.push(selectedLayout);
  if (selectedColor !== 'all') zipNameParts.push(selectedColor);
  if (selectedType !== 'all') zipNameParts.push(selectedType);
  if (zipNameParts.length === 1) zipNameParts.push('all');
  const zipFilename = `${zipNameParts.join('_')}.zip`;

  const handleDownloadZip = async () => {
    if (isPackingZip) return;
    setIsPackingZip(true);
    try {
      const filesToFetch = matchedAssets.flatMap((asset) =>
        matchedTypes.map((type) => ({
          url: getAssetPath(asset, type),
          entryName:
            matchedTypes.length > 1
              ? `${type}/${getAssetFilename(asset, type)}`
              : getAssetFilename(asset, type),
        }))
      );

      const entries = await Promise.all(
        filesToFetch.map(async ({ url, entryName }) => {
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`Failed to fetch ${url}`);
          }
          const buffer = await response.arrayBuffer();
          return {
            name: entryName,
            data: new Uint8Array(buffer),
          };
        })
      );

      const zipBlob = createZipBlob(entries);
      const blobUrl = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = zipFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      setZipJustDownloaded(true);
      setTimeout(() => setZipJustDownloaded(false), 2200);
    } catch {
      // Download failed
    } finally {
      setIsPackingZip(false);
    }
  };

  const allRequireDarkBg = matchedAssets.every(
    (asset) => asset.previewBg === 'dark'
  );
  const allRequireLightBg = matchedAssets.every(
    (asset) => asset.previewBg === 'light'
  );
  const hasMixedContrast = !allRequireDarkBg && !allRequireLightBg;

  const isCanvasSurfaceDark = allRequireDarkBg || hasMixedContrast;

  const canvasClassName = allRequireDarkBg
    ? 'bg-[#0f172a] border border-slate-800'
    : hasMixedContrast
      ? 'bg-[#6b7a8f] border border-slate-500/40 bg-[linear-gradient(45deg,rgba(255,255,255,0.08)_25%,transparent_25%,transparent_75%,rgba(255,255,255,0.08)_75%),linear-gradient(45deg,rgba(255,255,255,0.08)_25%,transparent_25%,transparent_75%,rgba(255,255,255,0.08)_75%)] bg-[length:20px_20px] bg-[position:0_0,10px_10px]'
      : 'bg-white border border-neutral-200 dark:border-neutral-800';

  const triggerClassName =
    'border-y-0 border-r-0 border-l! border-foreground/15 bg-foreground/10 px-2.5 text-xs font-medium text-foreground hover:bg-foreground/15 sm:px-3 sm:text-sm dark:border-primary-foreground/20 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90';

  return (
    <section
      ref={sectionRef}
      id="konfigurator-logo"
      className="container mx-auto max-w-6xl px-4 pb-8 md:pb-12 scroll-mt-24"
    >
      <Card className="relative overflow-hidden border border-border/60 bg-muted/40 shadow-sm rounded-3xl p-5 sm:p-8 md:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[36rem] -translate-x-1/2 rounded-full bg-(image:--primary-gradient) opacity-[0.09] blur-3xl"
        />

        <div className="relative flex flex-col items-center gap-6">
          <div className="w-full max-w-3xl">
            <div
              className={`relative flex min-h-[260px] sm:min-h-[300px] w-full flex-col items-center justify-center rounded-2xl px-4 pt-12 pb-6 sm:px-8 sm:pt-14 sm:pb-8 transition-colors duration-300 ${canvasClassName}`}
            >
              {!hasMixedContrast && (
                <div className="absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-[0.06] text-foreground pointer-events-none" />
              )}

              <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-full backdrop-blur-sm ${
                    isCanvasSurfaceDark
                      ? 'bg-black/30 text-white/90 border border-white/10'
                      : 'bg-neutral-100/90 text-neutral-700 border border-neutral-200/80 dark:bg-neutral-800/90 dark:text-neutral-200 dark:border-neutral-700/80'
                  }`}
                >
                  {matchedAssets.length === 1
                    ? singleAsset.name
                    : t(
                        'Identity2026.showcase.bundlePreview',
                        'Podgląd wariantów w paczce ({{count}})',
                        { count: matchedAssets.length }
                      )}
                </span>

                <span
                  className={`text-[10px] font-mono px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm ${
                    isCanvasSurfaceDark
                      ? 'bg-black/30 text-white/85 border border-white/10'
                      : 'bg-neutral-100/90 text-neutral-600 border border-neutral-200/80 dark:bg-neutral-800/90 dark:text-neutral-300 dark:border-neutral-700/80'
                  }`}
                >
                  {selectedType === 'all'
                    ? 'SVG • WebP • PNG'
                    : matchedAssets.length === 1
                      ? singleType === 'svg'
                        ? getFormatOption('svg').badgeText
                        : `${getFormatOption(singleType).label} • ${singleAsset.rasterDimensions}`
                      : getFormatOption(singleType).label}
                </span>
              </div>

              {matchedAssets.length === 1 ? (
                <div
                  className={`relative z-10 flex max-w-full items-center justify-center ${
                    singleAsset.layout === 'horizontal'
                      ? 'w-full max-w-[520px]'
                      : 'w-fit'
                  }`}
                >
                  <img
                    src={getAssetPath(singleAsset, 'svg')}
                    alt={singleAsset.name}
                    width={getLogoIntrinsicSize(singleAsset.layout).width}
                    height={getLogoIntrinsicSize(singleAsset.layout).height}
                    className={`relative z-10 object-contain drop-shadow-xs transition-transform duration-300 ${getLogoImageSizing(singleAsset.layout, 'showcase-single')}`}
                  />
                </div>
              ) : (
                <ScrollArea className="relative z-10 w-full rounded-xl">
                  <div className="mx-auto flex w-max items-center gap-6 px-2 pt-2 pb-5">
                    {matchedAssets.map((asset) => {
                      const intrinsic = getLogoIntrinsicSize(asset.layout);
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => onSelectSingleAsset(asset)}
                          className={`group/tile relative flex shrink-0 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl p-4 transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            isCanvasSurfaceDark
                              ? 'border border-white/10 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.1]'
                              : 'border border-black/[0.08] bg-black/[0.02] hover:border-black/25 hover:bg-black/[0.05]'
                          }`}
                          title={asset.name}
                        >
                          <img
                            src={getAssetPath(asset, 'svg')}
                            alt={asset.name}
                            width={intrinsic.width}
                            height={intrinsic.height}
                            className={`object-contain drop-shadow-xs transition-transform duration-200 group-hover/tile:scale-[1.03] ${getLogoImageSizing(asset.layout, 'showcase-strip')}`}
                          />
                          <span
                            className={`text-xs font-mono transition-colors ${
                              isCanvasSurfaceDark
                                ? 'text-white/75 group-hover/tile:text-white'
                                : 'text-neutral-600 group-hover/tile:text-neutral-950'
                            }`}
                          >
                            {layoutItems[asset.layout]} •{' '}
                            {colorItems[asset.color]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 w-full">
            <ButtonGroup className="max-w-full shadow-xs rounded-4xl">
              {isZipBundle ? (
                <Button
                  size="default"
                  type="button"
                  disabled={isPackingZip}
                  onClick={handleDownloadZip}
                  className="cursor-pointer gap-1.5 px-3 text-xs sm:px-4 sm:text-sm"
                >
                  {isPackingZip ? (
                    <RiLoader4Line
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin"
                    />
                  ) : zipJustDownloaded ? (
                    <RiCheckLine
                      aria-hidden="true"
                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                    />
                  ) : (
                    <RiFolderZipLine aria-hidden="true" className="h-4 w-4" />
                  )}
                  <span>
                    {isPackingZip
                      ? t('Identity2026.showcase.packingZip', 'Pakowanie...')
                      : zipJustDownloaded
                        ? t(
                            'Identity2026.showcase.downloadedZip',
                            'Pobrano ZIP!'
                          )
                        : t(
                            'Identity2026.showcase.downloadZip',
                            'Pobierz ZIP ({{count}})',
                            { count: totalFiles }
                          )}
                  </span>
                </Button>
              ) : (
                <Button
                  size="default"
                  nativeButton={false}
                  className="cursor-pointer gap-1.5 px-3 text-xs sm:px-4 sm:text-sm"
                  render={
                    <a
                      href={getAssetPath(singleAsset, singleType)}
                      download={getAssetFilename(singleAsset, singleType)}
                    >
                      <RiDownloadLine aria-hidden="true" className="h-4 w-4" />
                      <span>{t('Identity2026.download', 'Pobierz')}</span>
                    </a>
                  }
                />
              )}

              <Select
                items={typeItems}
                value={selectedType}
                onValueChange={(value) => {
                  if (
                    value === 'svg' ||
                    value === 'webp' ||
                    value === 'png' ||
                    value === 'all'
                  ) {
                    onChangeType(value);
                  }
                }}
              >
                <SelectTrigger
                  aria-label={t(
                    'Identity2026.showcase.typeLabel',
                    'Wybierz typ pliku'
                  )}
                  className={triggerClassName}
                >
                  <span className="hidden opacity-70 sm:inline">
                    {t('Identity2026.showcase.typePrefix', 'Typ:')}
                  </span>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>
                      {t('Identity2026.showcase.typeGroupLabel', 'Typ pliku')}
                    </SelectLabel>
                    <SelectItem value="svg" className="text-xs">
                      <span className="font-mono font-semibold">SVG</span>
                      <span className="ml-auto text-[11px] opacity-65">
                        Wektor
                      </span>
                    </SelectItem>
                    <SelectItem value="webp" className="text-xs">
                      <span className="font-mono font-semibold">WebP</span>
                      <span className="ml-auto text-[11px] opacity-65">
                        Web
                      </span>
                    </SelectItem>
                    <SelectItem value="png" className="text-xs">
                      <span className="font-mono font-semibold">PNG</span>
                      <span className="ml-auto text-[11px] opacity-65">
                        Raster
                      </span>
                    </SelectItem>
                    <SelectItem value="all" className="text-xs font-medium">
                      <span>
                        {t(
                          'Identity2026.showcase.allTypes',
                          'Wszystkie (SVG, WebP, PNG)'
                        )}
                      </span>
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select
                items={layoutItems}
                value={selectedLayout}
                onValueChange={(value) => {
                  if (
                    value === 'horizontal' ||
                    value === 'symmetric' ||
                    value === 'sygnet' ||
                    value === 'all'
                  ) {
                    onChangeLayout(value);
                  }
                }}
              >
                <SelectTrigger
                  aria-label={t(
                    'Identity2026.showcase.formatLabel',
                    'Wybierz format logotypu'
                  )}
                  className={triggerClassName}
                >
                  <span className="hidden opacity-70 sm:inline">
                    {t('Identity2026.showcase.formatPrefix', 'Format:')}
                  </span>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>
                      {t(
                        'Identity2026.showcase.formatGroupLabel',
                        'Format logotypu'
                      )}
                    </SelectLabel>
                    <SelectItem value="horizontal" className="text-xs">
                      <span>{layoutItems.horizontal}</span>
                      <span className="ml-auto font-mono text-[11px] opacity-65">
                        3.7:1
                      </span>
                    </SelectItem>
                    <SelectItem value="symmetric" className="text-xs">
                      <span>{layoutItems.symmetric}</span>
                      <span className="ml-auto font-mono text-[11px] opacity-65">
                        1.4:1
                      </span>
                    </SelectItem>
                    <SelectItem value="sygnet" className="text-xs">
                      <span>{layoutItems.sygnet}</span>
                      <span className="ml-auto font-mono text-[11px] opacity-65">
                        1:1
                      </span>
                    </SelectItem>
                    <SelectItem value="all" className="text-xs font-medium">
                      {t(
                        'Identity2026.showcase.allFormats',
                        'Wszystkie układy'
                      )}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select
                items={colorItems}
                value={selectedColor}
                onValueChange={(value) => {
                  if (
                    value === 'gradient' ||
                    value === 'light' ||
                    value === 'dark' ||
                    value === 'all'
                  ) {
                    onChangeColor(value);
                  }
                }}
              >
                <SelectTrigger
                  aria-label={t(
                    'Identity2026.showcase.colorLabel',
                    'Wybierz kolorystykę logotypu'
                  )}
                  className={triggerClassName}
                >
                  <ColorSwatchDot color={selectedColor} />
                  <span className="hidden opacity-70 sm:inline">
                    {t('Identity2026.showcase.colorPrefix', 'Kolor:')}
                  </span>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>
                      {t(
                        'Identity2026.showcase.colorGroupLabel',
                        'Kolorystyka'
                      )}
                    </SelectLabel>
                    <SelectItem value="gradient" className="text-xs">
                      <ColorSwatchDot color="gradient" />
                      <span>{colorItems.gradient}</span>
                    </SelectItem>
                    <SelectItem value="light" className="text-xs">
                      <ColorSwatchDot color="light" />
                      <span>
                        {t(
                          'Identity2026.showcase.colorLightDesc',
                          'Jasny (Biały)'
                        )}
                      </span>
                    </SelectItem>
                    <SelectItem value="dark" className="text-xs">
                      <ColorSwatchDot color="dark" />
                      <span>
                        {t(
                          'Identity2026.showcase.colorDarkDesc',
                          'Ciemny (Grafit)'
                        )}
                      </span>
                    </SelectItem>
                    <SelectItem value="all" className="text-xs font-medium">
                      <ColorSwatchDot color="all" />
                      <span>
                        {t(
                          'Identity2026.showcase.allColors',
                          'Wszystkie kolory'
                        )}
                      </span>
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </ButtonGroup>

            {isZipBundle ? (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">{zipFilename}</span>
                <span aria-hidden="true">•</span>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {matchedTypes.map((type) => (
                    <span
                      key={type}
                      className="rounded-full bg-background/80 px-2 py-0.5 font-mono text-[11px] border border-border/60"
                    >
                      {matchedTypes.length > 1
                        ? `${type}/`
                        : type.toUpperCase()}{' '}
                      ({matchedAssets.length})
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">
                  {getAssetFilename(singleAsset, singleType)} •{' '}
                  {singleType === 'svg'
                    ? getFormatOption('svg').badgeText
                    : singleAsset.rasterDimensions}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">
                  •
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="xs"
                    nativeButton={false}
                    className="cursor-pointer gap-1"
                    render={
                      <a
                        href={getAssetPath(singleAsset, singleType)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <RiExternalLinkLine
                          aria-hidden="true"
                          className="size-3.5"
                        />
                        <span>Podgląd</span>
                      </a>
                    }
                  />
                  <Button
                    variant="ghost"
                    size="xs"
                    type="button"
                    onClick={() => onCopyAsset(singleAsset, singleType)}
                    className="cursor-pointer gap-1"
                  >
                    {singleCopiedMode ? (
                      <>
                        <RiCheckLine
                          aria-hidden="true"
                          className="size-3.5 text-emerald-700 dark:text-emerald-400"
                        />
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {singleCopiedMode === 'file'
                            ? t('Identity2026.copiedFile', 'Skopiowano plik!')
                            : t('Identity2026.copiedUrl', 'Skopiowano URL!')}
                        </span>
                      </>
                    ) : (
                      <>
                        <RiFileCopyLine
                          aria-hidden="true"
                          className="size-3.5"
                        />
                        <span>
                          {canCopySingleFile
                            ? t('Identity2026.copyFile', 'Kopiuj plik')
                            : t('Identity2026.copyUrl', 'Kopiuj URL')}
                        </span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </section>
  );
}

const MASONRY_GALLERY_ITEMS: { assetId: string; heightClass: string }[] = [
  // Column 1 (staggered: short light -> tall dark -> medium light)
  { assetId: 'full-dark', heightClass: 'min-h-[172px]' },
  { assetId: 'mark-white', heightClass: 'min-h-[280px]' },
  { assetId: 'vertical-black', heightClass: 'min-h-[224px]' },
  // Column 2 (staggered: medium light -> short dark -> tall light)
  { assetId: 'vertical-dark', heightClass: 'min-h-[246px]' },
  { assetId: 'full-white', heightClass: 'min-h-[164px]' },
  { assetId: 'mark-gradient', heightClass: 'min-h-[266px]' },
  // Column 3 (staggered: tall light -> medium dark -> short light)
  { assetId: 'mark-black', heightClass: 'min-h-[264px]' },
  { assetId: 'vertical-white', heightClass: 'min-h-[236px]' },
  { assetId: 'full-black', heightClass: 'min-h-[176px]' },
];

function LogoAssetsSection({
  activeSingleAssetId,
  onSelectAsset,
}: {
  activeSingleAssetId: string | null;
  onSelectAsset: (asset: LogoAsset) => void;
}) {
  const { t } = useTranslation();

  const layoutLabels: Record<LogoLayout, string> = {
    horizontal: t('Identity2026.showcase.layoutHorizontal', 'Horyzontalny'),
    symmetric: t('Identity2026.showcase.layoutSymmetric', 'Symetryczny'),
    sygnet: t('Identity2026.showcase.layoutSygnet', 'Sygnet'),
  };

  const colorLabels: Record<LogoColor, string> = {
    gradient: t('Identity2026.showcase.colorGradient', 'Gradient'),
    light: t('Identity2026.showcase.colorLight', 'Jasny'),
    dark: t('Identity2026.showcase.colorDark', 'Ciemny'),
  };

  return (
    <section
      id="pliki-logo"
      className="container mx-auto max-w-6xl px-4 py-12 md:py-16 scroll-mt-20"
    >
      <div className="flex flex-col space-y-8">
        <div className="flex flex-col items-center text-center space-y-3">
          <Badge variant="secondary" className="px-3 py-1 text-sm font-medium">
            <RiArtboardLine className="mr-2 h-4 w-4" />
            {t('Identity2026.logosSection.badge', 'Galeria Wariantów')}
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t(
              'Identity2026.logosSection.title',
              'Oficjalne Warianty Logotypu'
            )}
          </h2>
          <p className="max-w-2xl text-base text-muted-foreground">
            {t(
              'Identity2026.logosSection.paragraph',
              'Przegląd wszystkich 9 oficjalnych wariantów znaku KNPiMI. Kliknij wybrany element, aby otworzyć go w konfiguratorze, sprawdzić tło i pobrać w formacie SVG, PNG lub WebP.'
            )}
          </p>
        </div>

        <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
          {MASONRY_GALLERY_ITEMS.map(({ assetId, heightClass }) => {
            const asset = logoAssets.find((item) => item.id === assetId);
            if (!asset) return null;
            const isDark = asset.previewBg === 'dark';
            const isActive = activeSingleAssetId === asset.id;

            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectAsset(asset)}
                className={`group relative flex w-full break-inside-avoid cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-5 text-left transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${heightClass} ${
                  isDark
                    ? 'bg-[#0f172a] border border-slate-800 hover:border-slate-600'
                    : 'bg-white border border-neutral-200 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600'
                } ${
                  isActive
                    ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-background'
                    : ''
                }`}
              >
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_50%,#000_70%,transparent_100%)] opacity-[0.06] text-foreground" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      isDark
                        ? 'bg-slate-800/90 text-slate-200'
                        : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    <ColorSwatchDot color={asset.color} />
                    <span>{layoutLabels[asset.layout]}</span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isDark
                          ? 'bg-slate-800/90 text-slate-300 group-hover:bg-white group-hover:text-slate-900'
                          : 'bg-neutral-100 text-neutral-600 group-hover:bg-neutral-900 group-hover:text-white'
                    }`}
                  >
                    <span>
                      {isActive
                        ? t('Identity2026.gallery.selected', 'Wybrany')
                        : colorLabels[asset.color]}
                    </span>
                    <RiArrowRightUpLine
                      aria-hidden="true"
                      className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </div>

                <div className="relative z-10 flex w-full flex-1 items-center justify-center py-6 px-3">
                  <img
                    src={getAssetPath(asset, 'svg')}
                    alt={asset.name}
                    width={getLogoIntrinsicSize(asset.layout).width}
                    height={getLogoIntrinsicSize(asset.layout).height}
                    className={`object-contain drop-shadow-xs transition-transform duration-300 group-hover:scale-[1.04] ${getLogoImageSizing(asset.layout, 'masonry')}`}
                  />
                </div>

                <div className="relative z-10 flex items-end justify-between gap-2 pt-1">
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-semibold ${
                        isDark ? 'text-white' : 'text-neutral-900'
                      }`}
                    >
                      {asset.name}
                    </p>
                    <p
                      className={`truncate font-mono text-[11px] ${
                        isDark ? 'text-slate-400' : 'text-neutral-500'
                      }`}
                    >
                      {asset.baseName} • {asset.aspectRatio}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100 ${
                      isDark ? 'text-sky-300' : 'text-blue-600'
                    }`}
                  >
                    {t('Identity2026.gallery.configure', 'Konfiguruj')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ColorSwatchCard({
  color,
  isCopied,
  onCopy,
}: {
  color: ColorDef;
  isCopied: boolean;
  onCopy: (text: string, key: string) => void;
}) {
  return (
    <Card className="border-none bg-muted/50 shadow-sm transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between">
      <div>
        <div
          className={`h-32 w-full rounded-t-xl ${color.badgeBg} p-4 flex flex-col justify-between`}
        >
          <span
            className={`text-xs font-mono font-bold px-2 py-1 rounded-md backdrop-blur-md bg-black/20 w-fit ${color.textColor}`}
          >
            {color.hex}
          </span>
        </div>

        <CardContent className="p-5 space-y-4">
          <div>
            <h3 className="font-bold text-lg">{color.name}</h3>
            <p className="text-xs text-muted-foreground font-medium">
              {color.role}
            </p>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {color.description}
          </p>

          <div className="space-y-1.5 pt-2 border-t border-border/40 font-mono text-xs">
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">HEX:</span>
              <span className="font-semibold">{color.hex}</span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">RGB:</span>
              <span className="font-semibold">{color.rgb}</span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">CMYK:</span>
              <span className="font-semibold">{color.cmyk}</span>
            </div>
          </div>
        </CardContent>
      </div>

      <CardFooter className="p-5 pt-0">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onCopy(color.hex, `hex-${color.hex}`)}
          className="w-full cursor-pointer gap-1.5 font-mono text-xs"
        >
          {isCopied ? (
            <>
              <RiCheckLine
                aria-hidden="true"
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
              />
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                Skopiowano HEX!
              </span>
            </>
          ) : (
            <>
              <RiFileCopyLine aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Kopiuj HEX ({color.hex})</span>
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

function ColorPaletteSection({ copiedState, onCopy }: CopyHandlerProps) {
  const { t } = useTranslation();

  return (
    <section
      id="kolorystyka"
      className="container mx-auto max-w-6xl px-4 py-12 md:py-16 scroll-mt-20"
    >
      <div className="flex flex-col space-y-10">
        <div className="flex flex-col items-center text-center space-y-3">
          <Badge variant="secondary" className="px-3 py-1 text-sm font-medium">
            <RiPaletteLine className="mr-2 h-4 w-4" />
            {t('Identity2026.colorsSection.badge', 'Kolorystyka Marki')}
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t('Identity2026.colorsSection.title', 'Oficjalna Paleta Barw')}
          </h2>
          <p className="max-w-2xl text-base text-muted-foreground">
            {t(
              'Identity2026.colorsSection.paragraph',
              'Barwy identyfikacji wizualnej oparte są o charakterystyczny gradient przechodzący z inżynieryjnego błękitu w kreatywny fiolet.'
            )}
          </p>
        </div>

        <Card className="border-none bg-muted/50 shadow-sm overflow-hidden p-6 md:p-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center lg:text-left">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Kluczowy gradient znaku
              </span>
              <h3 className="text-2xl font-bold tracking-tight">
                KNPiMI Brand Gradient
              </h3>
              <p className="text-sm text-muted-foreground max-w-xl">
                Gradient łączący błękit (#2E64AE) oraz fiolet (#9F64A6) pod
                kątem 201°, stanowiący główny motyw wizualny koła.
              </p>
            </div>

            <div className="flex flex-col items-center sm:items-end gap-3 w-full lg:w-auto">
              <div className="h-14 w-full sm:w-80 rounded-xl shadow-inner bg-(image:--primary-gradient) border border-white/20" />
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  onCopy(
                    'linear-gradient(201deg, #9F64A6 0%, #2E64AE 100%)',
                    'css-gradient'
                  )
                }
                className="cursor-pointer gap-2 font-mono text-xs"
              >
                {copiedState?.key === 'css-gradient' ? (
                  <>
                    <RiCheckLine
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                    />
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Skopiowano kod CSS!
                    </span>
                  </>
                ) : (
                  <>
                    <RiFileCopyLine
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    />
                    <span>Kopiuj CSS Gradient</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {brandColors.map((color) => (
            <ColorSwatchCard
              key={color.name}
              color={color}
              isCopied={copiedState?.key === `hex-${color.hex}`}
              onCopy={onCopy}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function TypographySection() {
  const { t } = useTranslation();

  return (
    <section className="container mx-auto max-w-6xl px-4 py-12 md:py-16">
      <div className="flex flex-col space-y-8">
        <div className="flex flex-col items-center text-center space-y-3">
          <Badge variant="secondary" className="px-3 py-1 text-sm font-medium">
            <RiCodeSSlashLine className="mr-2 h-4 w-4" />
            {t('Identity2026.typography.badge', 'Typografia')}
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t('Identity2026.typography.title', 'Kroje Pisma & Hierarchia')}
          </h2>
          <p className="max-w-2xl text-base text-muted-foreground">
            {t(
              'Identity2026.typography.paragraph',
              'Wybrane kroje pisma odzwierciedlają techniczny, a zarazem przystępny charakter koła programistycznego.'
            )}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-none bg-muted/50 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-xs">
                Font Logotypu
              </Badge>
              <span className="text-xs text-muted-foreground font-mono">
                Geometric Sans
              </span>
            </div>
            <div>
              <h3 className="text-2xl font-bold tracking-tight">
                Fieldwork Geo
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Krój geometryczny o czystych liniach, wykorzystywany w
                oficjalnym napisie znaku KNPiMI.
              </p>
            </div>
            <div className="space-y-3 rounded-lg bg-background p-4 border border-border/40">
              <div>
                <span className="text-xs text-muted-foreground font-mono block">
                  Fieldwork Geo Bold (700):
                </span>
                <span className="text-lg font-bold tracking-tight">
                  Koło Naukowe
                </span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground font-mono block">
                  Fieldwork Geo Regular (400):
                </span>
                <span className="text-base font-normal">
                  Programistów i Miłośników Informatyki
                </span>
              </div>
            </div>
          </Card>

          <Card className="border-none bg-muted/50 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-xs">
                Interfejs & Kod
              </Badge>
              <span className="text-xs text-muted-foreground font-mono">
                System & Monospace
              </span>
            </div>
            <div>
              <h3 className="text-2xl font-bold tracking-tight">
                Inter & JetBrains Mono
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Kombinacja bezszeryfowego fontu do treści czytanych oraz
                monospace dedykowanego fragmentom kodu i parametrom technicznym.
              </p>
            </div>
            <div className="space-y-3 rounded-lg bg-background p-4 border border-border/40">
              <div>
                <span className="text-xs text-muted-foreground font-mono block">
                  Inter Variable (Body & Headings):
                </span>
                <span className="text-sm text-muted-foreground">
                  Nowoczesny, czytelny font zoptymalizowany pod kątem ekranów
                  cyfrowych.
                </span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground font-mono block">
                  JetBrains Mono (Kod & Terminal):
                </span>
                <code className="text-xs font-mono text-blue-600 dark:text-blue-400">
                  knpimi --version 2026.1 --status active
                </code>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

function AnatomySection() {
  const { t } = useTranslation();

  return (
    <section className="container mx-auto max-w-6xl px-4 py-12 md:py-16">
      <Card className="border-none bg-muted/50 shadow-sm p-8 md:p-12">
        <div className="flex flex-col space-y-8">
          <div className="flex items-center space-x-2">
            <Badge
              variant="secondary"
              className="px-3 py-1 text-sm font-medium"
            >
              <RiShapesLine className="mr-2 h-4 w-4" />
              {t('Identity2026.anatomy.badge', 'Anatomia Znaku')}
            </Badge>
          </div>

          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t('Identity2026.anatomy.title', 'Symbolika & Konstrukcja')}
          </h2>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-3 rounded-xl bg-background/60 p-5 border border-border/40">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                <RiArtboardLine aria-hidden="true" className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base">Baszta Krakowska</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Zewnętrzny kontur zębatych murów obronnych nawiązuje do
                heraldyki miasta Krakowa oraz tradycji Politechniki Krakowskiej.
              </p>
            </div>

            <div className="space-y-3 rounded-xl bg-background/60 p-5 border border-border/40">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                <RiTerminalBoxLine aria-hidden="true" className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base">Monitor i Sprzęt</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Wewnętrzna ramka z podstawką stanowi sylwetkę monitora
                komputerowego, odzwierciedlając pracę inżynierską i technologię.
              </p>
            </div>

            <div className="space-y-3 rounded-xl bg-background/60 p-5 border border-border/40">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                <RiCodeSSlashLine aria-hidden="true" className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base">Składnia i Kod `&gt; _`</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Nawiasy ostrokątne oraz ukośnik na ekranie symbolizują pisanie
                kodu, terminal poleceń i zamiłowanie do programowania.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}

function RulesSection() {
  const { t } = useTranslation();

  return (
    <section
      id="zasady"
      className="container mx-auto max-w-6xl px-4 py-12 md:py-20 scroll-mt-20"
    >
      <div className="flex flex-col space-y-8">
        <div className="flex flex-col items-center text-center space-y-3">
          <Badge variant="secondary" className="px-3 py-1 text-sm font-medium">
            <RiShieldCheckLine className="mr-2 h-4 w-4" />
            {t('Identity2026.rules.badge', 'Dobre Praktyki')}
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t('Identity2026.rules.title', 'Zasady Stosowania Znaku')}
          </h2>
          <p className="max-w-2xl text-base text-muted-foreground">
            {t(
              'Identity2026.rules.paragraph',
              'Aby zachować spójność wizualną marki KNPiMI, prosimy o przestrzeganie poniższych reguł.'
            )}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-none bg-emerald-950/10 border-l-4 border-l-emerald-500 shadow-sm p-6 space-y-4">
            <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-400">
              <RiCheckLine aria-hidden="true" className="h-5 w-5" />
              <h3 className="font-bold text-lg">Zalecane Stosowanie (Do's)</h3>
            </div>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <RiCheckLine className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  Stosuj oryginalne pliki wektorowe SVG gwarantujące najwyższą
                  ostrość na dowolnym nośniku.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <RiCheckLine className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  Wybieraj wersję białą (inwersyjną) na ciemnych tłach lub tłach
                  fotograficznych o niskim kontraście.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <RiCheckLine className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  Zachowaj pole ochronne wokół znaku równe co najmniej
                  szerokości pojedynczego zęba korony baszty.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <RiCheckLine className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  Dbaj o minimalną czytelność: nie zmniejszaj sygnetu poniżej
                  24×24 pikseli na ekranie.
                </span>
              </li>
            </ul>
          </Card>

          <Card className="border-none bg-rose-950/10 border-l-4 border-l-rose-500 shadow-sm p-6 space-y-4">
            <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400">
              <RiCloseLine className="h-5 w-5" />
              <h3 className="font-bold text-lg">
                Niedozwolone Modyfikacje (Don'ts)
              </h3>
            </div>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <RiCloseLine className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  Nie zmieniaj kolorów, składowych ani kąta nachylenia
                  oficjalnego gradientu znaku.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <RiCloseLine className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  Nie deformuj proporcji znaku (niedopuszczalne jest rozciąganie
                  horyzontalne lub wertykalne).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <RiCloseLine className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  Nie dodawaj sztucznych cieni, obrysów, filtrów 3D ani
                  gradientów innego typu.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <RiCloseLine className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  Nie umieszczaj ciemnego logotypu na ciemnym tle, ani białego
                  na jasnym tle bez odpowiedniego kontrastu.
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}

function AffiliationSection() {
  const { t } = useTranslation();

  return (
    <section className="container mx-auto max-w-6xl px-4 pb-20">
      <Card className="border-none bg-muted/40 p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
            <RiInformationLine className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-bold text-base">
              {t(
                'Identity2026.affiliation.title',
                'Politechnika Krakowska & Wydział Mechaniczny'
              )}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t(
                'Identity2026.affiliation.description',
                'KNPiMI działa przy Wydziale Mechanicznym Politechniki Krakowskiej. W materiałach partnerskich dopuszcza się współwystępowanie znaku KNPiMI z oficjalnymi znakami uczelni i wydziału zgodnie z ich księgą identyfikacji wizualnej.'
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            className="cursor-pointer gap-1.5 text-xs"
            render={
              <a
                href={PK_WM_IDENTITY_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <RiExternalLinkLine
                  aria-hidden="true"
                  className="h-3.5 w-3.5"
                />
                <span>
                  {t('Identity2026.affiliation.wmLink', 'Identyfikacja WM PK')}
                </span>
                <span className="sr-only">
                  {' '}
                  ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
                </span>
              </a>
            }
          />
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            className="cursor-pointer gap-1.5 text-xs"
            render={
              <a
                href={PK_IDENTITY_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <RiExternalLinkLine
                  aria-hidden="true"
                  className="h-3.5 w-3.5"
                />
                <span>
                  {t('Identity2026.affiliation.pkLink', 'Identyfikacja PK')}
                </span>
                <span className="sr-only">
                  {' '}
                  ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
                </span>
              </a>
            }
          />
        </div>
      </Card>
    </section>
  );
}

function Identity2026() {
  const { t } = useTranslation();
  const showcaseRef = useRef<HTMLElement | null>(null);
  const [copiedState, setCopiedState] = useState<CopiedState | null>(null);
  const [selectedType, setSelectedType] = useState<ShowcaseType>('svg');
  const [selectedLayout, setSelectedLayout] =
    useState<ShowcaseLayout>('horizontal');
  const [selectedColor, setSelectedColor] = useState<ShowcaseColor>('gradient');

  const activeSingleAssetId =
    selectedLayout !== 'all' && selectedColor !== 'all'
      ? (logoAssets.find(
          (asset) =>
            asset.layout === selectedLayout && asset.color === selectedColor
        )?.id ?? null)
      : null;

  const handleSelectSingleAsset = (asset: LogoAsset, shouldScroll = false) => {
    setSelectedLayout(asset.layout);
    setSelectedColor(asset.color);
    setSelectedType((prev) => (prev === 'all' ? 'svg' : prev));
    if (shouldScroll) {
      showcaseRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  const markCopied = (key: string, mode: CopiedMode) => {
    setCopiedState({ key, mode });
    setTimeout(() => {
      setCopiedState((prev) => (prev?.key === key ? null : prev));
    }, 2000);
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      markCopied(key, 'text');
    } catch {
      // Clipboard write unavailable
    }
  };

  const handleCopyAsset = async (asset: LogoAsset, format: LogoFormat) => {
    const assetPath = getAssetPath(asset, format);
    const { mime } = getFormatOption(format);
    const copyKey = `${asset.id}-${format}`;

    if (supportsClipboardForFormat(format)) {
      try {
        const blobPromise = fetch(assetPath).then(async (res) => {
          if (!res.ok) throw new Error(`Failed to fetch ${format}`);
          if (format === 'svg') {
            const svgText = await res.text();
            return new Blob([svgText], { type: mime });
          }
          const blob = await res.blob();
          return blob.type === mime ? blob : new Blob([blob], { type: mime });
        });
        await navigator.clipboard.write([
          new ClipboardItem({ [mime]: blobPromise }),
        ]);
        markCopied(copyKey, 'file');
        return;
      } catch {
        // Fall back to copying the preview URL
      }
    }

    try {
      const previewUrl =
        typeof window !== 'undefined'
          ? new URL(assetPath, window.location.origin).href
          : assetPath;
      await navigator.clipboard.writeText(previewUrl);
      markCopied(copyKey, 'url');
    } catch {
      // Clipboard write unavailable
    }
  };

  return (
    <div className="bg-background min-h-screen">
      <span className="sr-only" aria-live="polite">
        {copiedState
          ? t('Identity2026.copiedAnnouncement', 'Skopiowano do schowka')
          : ''}
      </span>
      <IdentityHeroSection />
      <LogoShowcaseSection
        sectionRef={showcaseRef}
        selectedType={selectedType}
        selectedLayout={selectedLayout}
        selectedColor={selectedColor}
        onChangeType={setSelectedType}
        onChangeLayout={setSelectedLayout}
        onChangeColor={setSelectedColor}
        onSelectSingleAsset={(asset) => handleSelectSingleAsset(asset, false)}
        copiedState={copiedState}
        onCopyAsset={handleCopyAsset}
      />
      <LogoAssetsSection
        activeSingleAssetId={activeSingleAssetId}
        onSelectAsset={(asset) => handleSelectSingleAsset(asset, true)}
      />
      <ColorPaletteSection copiedState={copiedState} onCopy={handleCopy} />
      <TypographySection />
      <AnatomySection />
      <RulesSection />
      <AffiliationSection />
    </div>
  );
}
