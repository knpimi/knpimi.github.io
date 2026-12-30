import { useRef, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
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
  LOGO_BRANDS,
  SECTION_BRANDS,
  buildZipEntriesPlan,
  filterLogoAssets,
  getAssetFilename,
  getAssetPath,
  getBrandDefinition,
  getFormatOption,
  getGalleryAssets,
  getHorizontalRatioHint,
  getLogoImageSizing,
  getZipFilename,
} from '@/lib/identityLogos.ts';
import type {
  LogoAsset,
  LogoBrand,
  LogoColor,
  LogoFormat,
  LogoLanguage,
  LogoLayout,
  ShowcaseBrand,
  ShowcaseColor,
  ShowcaseLanguage,
  ShowcaseLayout,
  ShowcaseType,
} from '@/lib/identityLogos.ts';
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

const primaryBrandColors: ColorDef[] = [
  {
    name: 'KNPiMI Blue',
    role: 'Główny kolor marki & Sekcja WebDev',
    hex: '#2E64AE',
    rgb: 'rgb(46, 100, 174)',
    cmyk: 'C80 M50 Y0 K0',
    description:
      'Podstawowy błękit marki oraz kolor przewodni sekcji WebDev, symbolizujący inżynierię, technologię i tradycję akademicką Politechniki Krakowskiej.',
    badgeBg: 'bg-[#2E64AE]',
    textColor: 'text-white',
  },
  {
    name: 'KNPiMI Violet',
    role: 'Akcent gradientu & Sekcja Data&AI',
    hex: '#9F64A6',
    rgb: 'rgb(159, 100, 166)',
    cmyk: 'C35 M65 Y0 K0',
    description:
      'Kreatywny fiolet zamykający gradient znaku oraz kolor przewodni sekcji Data&AI. Reprezentuje innowacyjność, analizę danych i pasję członków koła.',
    badgeBg: 'bg-[#9F64A6]',
    textColor: 'text-white',
  },
  {
    name: 'CyberSec Green',
    role: 'Kolor Sekcji CyberSec',
    hex: '#2E8555',
    rgb: 'rgb(46, 133, 85)',
    cmyk: 'C65 M0 Y36 K48',
    description:
      'Dedykowana zieleń sekcji CyberSec, nawiązująca do terminali bezpieczeństwa, audytów systemowych i ochrony infrastruktury.',
    badgeBg: 'bg-[#2E8555]',
    textColor: 'text-white',
  },
];

const neutralBrandColors: ColorDef[] = [
  {
    name: 'Dark Graphite',
    role: 'Typografia & Wersja mono',
    hex: '#1D1D1B',
    rgb: 'rgb(29, 29, 27)',
    cmyk: 'C0 M0 Y0 K90',
    description:
      'Kolor typografii logotypów oraz jednobarwnych wariantów znaków na jasnych tłach.',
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
            'Oficjalny przewodnik po identyfikacji wizualnej Koła Naukowego Programistów i Miłośników Informatyki oraz jego sekcji (WebDev, Data&AI, CyberSec) przy Wydziale Mechanicznym Politechniki Krakowskiej. Poznaj zasady kompozycji, oficjalne kolory i pobierz aktualne pliki logo (PL i EN) w formatach SVG, PNG i WebP.'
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

function BrandSwatchDot({ brand }: { brand: ShowcaseBrand }) {
  if (brand === 'all') {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-2.5 shrink-0 rounded-full bg-[conic-gradient(#2E64AE_0deg_120deg,#9F64A6_120deg_240deg,#2E8555_240deg_360deg)] ring-1 ring-black/20 dark:ring-white/30"
      />
    );
  }
  const def = getBrandDefinition(brand);
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2.5 shrink-0 rounded-full ${def.swatchClassName} ring-1 ring-black/15 dark:ring-white/25`}
    />
  );
}

function ColorSwatchDot({
  color,
  brand = 'knpimi',
}: {
  color: ShowcaseColor;
  brand?: ShowcaseBrand;
}) {
  if (color === 'brand') {
    if (brand === 'all') {
      return (
        <span
          aria-hidden="true"
          className="inline-block size-3 shrink-0 rounded-full bg-[conic-gradient(#2E64AE_0deg_120deg,#9F64A6_120deg_240deg,#2E8555_240deg_360deg)] ring-1 ring-black/20 dark:ring-white/30"
        />
      );
    }
    const def = getBrandDefinition(brand);
    return (
      <span
        aria-hidden="true"
        className={`inline-block size-3 shrink-0 rounded-full ${def.swatchClassName} ring-1 ring-black/15 dark:ring-white/25`}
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
      className="inline-block size-3 shrink-0 rounded-full bg-[conic-gradient(#2E64AE_0deg_90deg,#9F64A6_90deg_180deg,#2E8555_180deg_250deg,#ffffff_250deg_305deg,#1D1D1B_305deg_360deg)] ring-1 ring-black/20 dark:ring-white/30"
    />
  );
}

interface LogoShowcaseProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  selectedBrand: ShowcaseBrand;
  selectedLanguage: ShowcaseLanguage;
  selectedType: ShowcaseType;
  selectedLayout: ShowcaseLayout;
  selectedColor: ShowcaseColor;
  onChangeBrand: (value: ShowcaseBrand) => void;
  onChangeLanguage: (value: ShowcaseLanguage) => void;
  onChangeType: (value: ShowcaseType) => void;
  onChangeLayout: (value: ShowcaseLayout) => void;
  onChangeColor: (value: ShowcaseColor) => void;
  onSelectSingleAsset: (asset: LogoAsset) => void;
  copiedState: CopiedState | null;
  onCopyAsset: (asset: LogoAsset, format: LogoFormat) => void;
}

function getShowcaseCanvasTheme(matchedAssets: LogoAsset[]) {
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

  return { hasMixedContrast, isCanvasSurfaceDark, canvasClassName };
}

function getShowcaseFormatBadgeText(
  selectedType: ShowcaseType,
  matchedAssets: LogoAsset[],
  singleType: LogoFormat
): string {
  if (selectedType === 'all') {
    return 'SVG • WebP • PNG';
  }
  const formatOption = getFormatOption(singleType);
  if (matchedAssets.length !== 1) {
    return formatOption.label;
  }
  return singleType === 'svg'
    ? formatOption.badgeText
    : `${formatOption.label} • ${matchedAssets[0].rasterDimensions}`;
}

function getBrandColorShortLabel(
  selectedBrand: ShowcaseBrand,
  t: TFunction
): string {
  if (selectedBrand === 'knpimi') {
    return t('Identity2026.showcase.colorGradient', 'Gradient');
  }
  if (selectedBrand === 'all') {
    return t('Identity2026.showcase.colorBrandAll', 'Kolor / Gradient');
  }
  return t('Identity2026.showcase.colorBrandSection', 'Kolor');
}

function getBrandDropdownOptionLabel(
  selectedBrand: ShowcaseBrand,
  brandColorShortLabel: string
): string {
  if (selectedBrand === 'knpimi' || selectedBrand === 'all') {
    return brandColorShortLabel;
  }
  const def = getBrandDefinition(selectedBrand);
  return `${def.colorNamePl} (${def.label})`;
}

function getBundleTileLabel(
  asset: LogoAsset,
  selectedBrand: ShowcaseBrand,
  selectedLanguage: ShowcaseLanguage,
  layoutItems: Record<ShowcaseLayout, string>,
  colorItems: Record<ShowcaseColor, string>,
  t: TFunction
): string {
  const tileColorLabel =
    asset.color === 'brand'
      ? asset.brand === 'knpimi'
        ? t('Identity2026.showcase.colorGradient', 'Gradient')
        : t('Identity2026.showcase.colorBrandSection', 'Kolor')
      : colorItems[asset.color];
  const brandPrefix =
    selectedBrand === 'all'
      ? `${getBrandDefinition(asset.brand).label} • `
      : '';
  const langSuffix =
    selectedLanguage === 'all' && asset.lang !== 'universal'
      ? ` • ${asset.lang.toUpperCase()}`
      : '';

  return `${brandPrefix}${layoutItems[asset.layout]} • ${tileColorLabel}${langSuffix}`;
}

function isShowcaseType(value: string | null): value is ShowcaseType {
  return (
    value === 'svg' || value === 'webp' || value === 'png' || value === 'all'
  );
}

function isShowcaseLayout(value: string | null): value is ShowcaseLayout {
  return (
    value === 'horizontal' ||
    value === 'symmetric' ||
    value === 'sygnet' ||
    value === 'all'
  );
}

function isShowcaseColor(value: string | null): value is ShowcaseColor {
  return (
    value === 'brand' ||
    value === 'light' ||
    value === 'dark' ||
    value === 'all'
  );
}

function useZipBundleDownload({
  matchedAssets,
  matchedTypes,
  zipFilename,
}: {
  matchedAssets: LogoAsset[];
  matchedTypes: LogoFormat[];
  zipFilename: string;
}) {
  const [isPackingZip, setIsPackingZip] = useState(false);
  const [zipJustDownloaded, setZipJustDownloaded] = useState(false);

  const handleDownloadZip = async () => {
    if (isPackingZip) return;
    setIsPackingZip(true);
    try {
      const filesToFetch = buildZipEntriesPlan(matchedAssets, matchedTypes);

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

  return { isPackingZip, zipJustDownloaded, handleDownloadZip };
}

function ShowcaseFilterPills({
  selectedBrand,
  selectedLanguage,
  onChangeBrand,
  onChangeLanguage,
}: {
  selectedBrand: ShowcaseBrand;
  selectedLanguage: ShowcaseLanguage;
  onChangeBrand: (value: ShowcaseBrand) => void;
  onChangeLanguage: (value: ShowcaseLanguage) => void;
}) {
  const { t } = useTranslation();

  const brandOptions: { id: ShowcaseBrand; label: string }[] = [
    ...LOGO_BRANDS.map((brand) => ({ id: brand.id, label: brand.label })),
    {
      id: 'all',
      label: t('Identity2026.showcase.allOption', 'Wszystkie'),
    },
  ];

  const languageOptions: { id: ShowcaseLanguage; label: string }[] = [
    { id: 'pl', label: 'PL' },
    { id: 'en', label: 'EN' },
    {
      id: 'all',
      label: t('Identity2026.showcase.allOption', 'Wszystkie'),
    },
  ];

  return (
    <div className="flex w-full max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="group"
        aria-label={t(
          'Identity2026.showcase.brandLabel',
          'Wybierz markę lub sekcję'
        )}
        className="flex flex-wrap items-center gap-1.5"
      >
        {brandOptions.map((option) => {
          const isActive = selectedBrand === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChangeBrand(option.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isActive
                  ? 'bg-foreground text-background shadow-xs'
                  : 'border border-border/60 bg-background/70 text-foreground/80 hover:bg-background hover:text-foreground'
              }`}
            >
              <BrandSwatchDot brand={option.id} />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      <div
        role="group"
        aria-label={t(
          'Identity2026.showcase.languageLabel',
          'Wybierz język logotypu'
        )}
        className="inline-flex w-fit items-center rounded-full border border-border/60 bg-background/70 p-0.5"
      >
        {languageOptions.map((option) => {
          const isActive = selectedLanguage === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChangeLanguage(option.id)}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isActive
                  ? 'bg-foreground text-background shadow-xs'
                  : 'text-foreground/75 hover:text-foreground'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ShowcaseBundleStrip({
  matchedAssets,
  selectedBrand,
  selectedLanguage,
  isCanvasSurfaceDark,
  layoutItems,
  colorItems,
  onSelectSingleAsset,
}: {
  matchedAssets: LogoAsset[];
  selectedBrand: ShowcaseBrand;
  selectedLanguage: ShowcaseLanguage;
  isCanvasSurfaceDark: boolean;
  layoutItems: Record<ShowcaseLayout, string>;
  colorItems: Record<ShowcaseColor, string>;
  onSelectSingleAsset: (asset: LogoAsset) => void;
}) {
  const { t } = useTranslation();

  return (
    <ScrollArea className="relative z-10 w-full rounded-xl">
      <div className="mx-auto flex w-max items-center gap-6 px-2 pt-2 pb-5">
        {matchedAssets.map((asset) => {
          const label = getBundleTileLabel(
            asset,
            selectedBrand,
            selectedLanguage,
            layoutItems,
            colorItems,
            t
          );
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
                width={asset.intrinsicWidth}
                height={asset.intrinsicHeight}
                loading="lazy"
                decoding="async"
                className={`object-contain drop-shadow-xs transition-transform duration-200 group-hover/tile:scale-[1.03] ${getLogoImageSizing(asset, 'showcase-strip')}`}
              />
              <span
                className={`text-xs font-mono transition-colors ${
                  isCanvasSurfaceDark
                    ? 'text-white/75 group-hover/tile:text-white'
                    : 'text-neutral-600 group-hover/tile:text-neutral-950'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}

function ShowcasePreviewCanvas({
  matchedAssets,
  selectedBrand,
  selectedLanguage,
  selectedType,
  singleType,
  layoutItems,
  colorItems,
  onSelectSingleAsset,
}: {
  matchedAssets: LogoAsset[];
  selectedBrand: ShowcaseBrand;
  selectedLanguage: ShowcaseLanguage;
  selectedType: ShowcaseType;
  singleType: LogoFormat;
  layoutItems: Record<ShowcaseLayout, string>;
  colorItems: Record<ShowcaseColor, string>;
  onSelectSingleAsset: (asset: LogoAsset) => void;
}) {
  const { t } = useTranslation();
  const { hasMixedContrast, isCanvasSurfaceDark, canvasClassName } =
    getShowcaseCanvasTheme(matchedAssets);
  const singleAsset = matchedAssets[0];
  const isSinglePreview = matchedAssets.length === 1;
  const pillSurfaceClass = isCanvasSurfaceDark
    ? 'bg-black/30 text-white/90 border border-white/10'
    : 'bg-neutral-100/90 text-neutral-700 border border-neutral-200/80 dark:bg-neutral-800/90 dark:text-neutral-200 dark:border-neutral-700/80';
  const formatBadgeText = getShowcaseFormatBadgeText(
    selectedType,
    matchedAssets,
    singleType
  );
  const previewTitle = isSinglePreview
    ? singleAsset.name
    : t(
        'Identity2026.showcase.bundlePreview',
        'Podgląd wariantów w paczce ({{count}})',
        { count: matchedAssets.length }
      );

  return (
    <div className="w-full max-w-3xl">
      <div
        className={`relative z-0 flex min-h-[260px] sm:min-h-[300px] w-full flex-col items-center justify-center rounded-2xl px-4 pt-12 pb-6 sm:px-8 sm:pt-14 sm:pb-8 transition-colors duration-300 ${canvasClassName}`}
      >
        {!hasMixedContrast && (
          <div className="absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-[0.06] text-foreground pointer-events-none" />
        )}

        <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`text-[11px] font-medium px-2.5 py-1 rounded-full backdrop-blur-sm ${pillSurfaceClass}`}
          >
            {previewTitle}
          </span>

          <span
            className={`text-[10px] font-mono px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm ${pillSurfaceClass}`}
          >
            {formatBadgeText}
          </span>
        </div>

        {isSinglePreview ? (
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
              width={singleAsset.intrinsicWidth}
              height={singleAsset.intrinsicHeight}
              decoding="async"
              className={`relative z-10 object-contain drop-shadow-xs transition-transform duration-300 ${getLogoImageSizing(singleAsset, 'showcase-single')}`}
            />
          </div>
        ) : (
          <ShowcaseBundleStrip
            matchedAssets={matchedAssets}
            selectedBrand={selectedBrand}
            selectedLanguage={selectedLanguage}
            isCanvasSurfaceDark={isCanvasSurfaceDark}
            layoutItems={layoutItems}
            colorItems={colorItems}
            onSelectSingleAsset={onSelectSingleAsset}
          />
        )}
      </div>
    </div>
  );
}

function ShowcaseDownloadAction({
  isZipBundle,
  totalFiles,
  isPackingZip,
  zipJustDownloaded,
  onDownloadZip,
  singleAsset,
  singleType,
}: {
  isZipBundle: boolean;
  totalFiles: number;
  isPackingZip: boolean;
  zipJustDownloaded: boolean;
  onDownloadZip: () => void;
  singleAsset: LogoAsset;
  singleType: LogoFormat;
}) {
  const { t } = useTranslation();

  if (!isZipBundle) {
    return (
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
    );
  }

  let icon = <RiFolderZipLine aria-hidden="true" className="h-4 w-4" />;
  let label = t(
    'Identity2026.showcase.downloadZip',
    'Pobierz ZIP ({{count}})',
    { count: totalFiles }
  );

  if (isPackingZip) {
    icon = (
      <RiLoader4Line aria-hidden="true" className="h-4 w-4 animate-spin" />
    );
    label = t('Identity2026.showcase.packingZip', 'Pakowanie...');
  } else if (zipJustDownloaded) {
    icon = (
      <RiCheckLine
        aria-hidden="true"
        className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
      />
    );
    label = t('Identity2026.showcase.downloadedZip', 'Pobrano ZIP!');
  }

  return (
    <Button
      size="default"
      type="button"
      disabled={isPackingZip}
      onClick={onDownloadZip}
      className="cursor-pointer gap-1.5 px-3 text-xs sm:px-4 sm:text-sm"
    >
      {icon}
      <span>{label}</span>
    </Button>
  );
}

const SHOWCASE_TRIGGER_CLASS =
  'border-y-0 border-r-0 border-l! border-foreground/15 bg-foreground/10 px-2.5 text-xs font-medium text-foreground hover:bg-foreground/15 sm:px-3 sm:text-sm dark:border-primary-foreground/20 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90';

function ShowcaseControlsBar({
  isZipBundle,
  totalFiles,
  isPackingZip,
  zipJustDownloaded,
  onDownloadZip,
  singleAsset,
  singleType,
  selectedBrand,
  selectedType,
  selectedLayout,
  selectedColor,
  typeItems,
  layoutItems,
  colorItems,
  horizontalRatioHint,
  brandDropdownOptionLabel,
  onChangeType,
  onChangeLayout,
  onChangeColor,
}: {
  isZipBundle: boolean;
  totalFiles: number;
  isPackingZip: boolean;
  zipJustDownloaded: boolean;
  onDownloadZip: () => void;
  singleAsset: LogoAsset;
  singleType: LogoFormat;
  selectedBrand: ShowcaseBrand;
  selectedType: ShowcaseType;
  selectedLayout: ShowcaseLayout;
  selectedColor: ShowcaseColor;
  typeItems: Record<ShowcaseType, string>;
  layoutItems: Record<ShowcaseLayout, string>;
  colorItems: Record<ShowcaseColor, string>;
  horizontalRatioHint: string;
  brandDropdownOptionLabel: string;
  onChangeType: (value: ShowcaseType) => void;
  onChangeLayout: (value: ShowcaseLayout) => void;
  onChangeColor: (value: ShowcaseColor) => void;
}) {
  const { t } = useTranslation();

  return (
    <ButtonGroup className="max-w-full shadow-xs rounded-4xl">
      <ShowcaseDownloadAction
        isZipBundle={isZipBundle}
        totalFiles={totalFiles}
        isPackingZip={isPackingZip}
        zipJustDownloaded={zipJustDownloaded}
        onDownloadZip={onDownloadZip}
        singleAsset={singleAsset}
        singleType={singleType}
      />

      <Select
        items={typeItems}
        value={selectedType}
        onValueChange={(value) => {
          if (isShowcaseType(value)) onChangeType(value);
        }}
      >
        <SelectTrigger
          aria-label={t('Identity2026.showcase.typeLabel', 'Wybierz typ pliku')}
          className={SHOWCASE_TRIGGER_CLASS}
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
              <span className="ml-auto text-[11px] opacity-65">Wektor</span>
            </SelectItem>
            <SelectItem value="webp" className="text-xs">
              <span className="font-mono font-semibold">WebP</span>
              <span className="ml-auto text-[11px] opacity-65">Web</span>
            </SelectItem>
            <SelectItem value="png" className="text-xs">
              <span className="font-mono font-semibold">PNG</span>
              <span className="ml-auto text-[11px] opacity-65">Raster</span>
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
          if (isShowcaseLayout(value)) onChangeLayout(value);
        }}
      >
        <SelectTrigger
          aria-label={t(
            'Identity2026.showcase.formatLabel',
            'Wybierz format logotypu'
          )}
          className={SHOWCASE_TRIGGER_CLASS}
        >
          <span className="hidden opacity-70 sm:inline">
            {t('Identity2026.showcase.formatPrefix', 'Format:')}
          </span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>
              {t('Identity2026.showcase.formatGroupLabel', 'Format logotypu')}
            </SelectLabel>
            <SelectItem value="horizontal" className="text-xs">
              <span>{layoutItems.horizontal}</span>
              <span className="ml-auto font-mono text-[11px] opacity-65">
                {horizontalRatioHint}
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
              {t('Identity2026.showcase.allFormats', 'Wszystkie układy')}
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        items={colorItems}
        value={selectedColor}
        onValueChange={(value) => {
          if (isShowcaseColor(value)) onChangeColor(value);
        }}
      >
        <SelectTrigger
          aria-label={t(
            'Identity2026.showcase.colorLabel',
            'Wybierz kolorystykę logotypu'
          )}
          className={SHOWCASE_TRIGGER_CLASS}
        >
          <ColorSwatchDot color={selectedColor} brand={selectedBrand} />
          <span className="hidden opacity-70 sm:inline">
            {t('Identity2026.showcase.colorPrefix', 'Kolor:')}
          </span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>
              {t('Identity2026.showcase.colorGroupLabel', 'Kolorystyka')}
            </SelectLabel>
            <SelectItem value="brand" className="text-xs">
              <ColorSwatchDot color="brand" brand={selectedBrand} />
              <span>{brandDropdownOptionLabel}</span>
            </SelectItem>
            <SelectItem value="light" className="text-xs">
              <ColorSwatchDot color="light" />
              <span>
                {t('Identity2026.showcase.colorLightDesc', 'Jasny (Biały)')}
              </span>
            </SelectItem>
            <SelectItem value="dark" className="text-xs">
              <ColorSwatchDot color="dark" />
              <span>
                {t('Identity2026.showcase.colorDarkDesc', 'Ciemny (Grafit)')}
              </span>
            </SelectItem>
            <SelectItem value="all" className="text-xs font-medium">
              <ColorSwatchDot color="all" />
              <span>
                {t('Identity2026.showcase.allColors', 'Wszystkie kolory')}
              </span>
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </ButtonGroup>
  );
}

function ShowcaseFooterSummary({
  isZipBundle,
  zipFilename,
  matchedTypes,
  matchedAssets,
  singleAsset,
  singleType,
  singleCopiedMode,
  onCopyAsset,
}: {
  isZipBundle: boolean;
  zipFilename: string;
  matchedTypes: LogoFormat[];
  matchedAssets: LogoAsset[];
  singleAsset: LogoAsset;
  singleType: LogoFormat;
  singleCopiedMode: CopiedMode | null;
  onCopyAsset: (asset: LogoAsset, format: LogoFormat) => void;
}) {
  const { t } = useTranslation();

  if (isZipBundle) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
        <span className="font-mono">{zipFilename}</span>
        <span aria-hidden="true">•</span>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {matchedTypes.map((type) => (
            <span
              key={type}
              className="rounded-full bg-background/80 px-2 py-0.5 font-mono text-[11px] border border-border/60"
            >
              {matchedTypes.length > 1 ? `${type}/` : type.toUpperCase()} (
              {matchedAssets.length})
            </span>
          ))}
        </div>
      </div>
    );
  }

  const canCopySingleFile = supportsClipboardForFormat(singleType);
  const sizeLabel =
    singleType === 'svg'
      ? getFormatOption('svg').badgeText
      : singleAsset.rasterDimensions;
  const copyLabel = canCopySingleFile
    ? t('Identity2026.copyFile', 'Kopiuj plik')
    : t('Identity2026.copyUrl', 'Kopiuj URL');
  const copiedLabel =
    singleCopiedMode === 'file'
      ? t('Identity2026.copiedFile', 'Skopiowano plik!')
      : t('Identity2026.copiedUrl', 'Skopiowano URL!');

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
      <span className="font-mono">
        {getAssetFilename(singleAsset, singleType)} • {sizeLabel}
      </span>
      {singleAsset.lang === 'universal' && (
        <span className="rounded-full bg-background/80 px-2 py-0.5 font-mono text-[11px] border border-border/60">
          {t('Identity2026.showcase.universalLang', 'PL / EN')}
        </span>
      )}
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
              <RiExternalLinkLine aria-hidden="true" className="size-3.5" />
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
                {copiedLabel}
              </span>
            </>
          ) : (
            <>
              <RiFileCopyLine aria-hidden="true" className="size-3.5" />
              <span>{copyLabel}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function LogoShowcaseSection({
  sectionRef,
  selectedBrand,
  selectedLanguage,
  selectedType,
  selectedLayout,
  selectedColor,
  onChangeBrand,
  onChangeLanguage,
  onChangeType,
  onChangeLayout,
  onChangeColor,
  onSelectSingleAsset,
  copiedState,
  onCopyAsset,
}: LogoShowcaseProps) {
  const { t } = useTranslation();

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

  const brandColorShortLabel = getBrandColorShortLabel(selectedBrand, t);

  const colorItems: Record<ShowcaseColor, string> = {
    brand: brandColorShortLabel,
    light: t('Identity2026.showcase.colorLight', 'Jasny'),
    dark: t('Identity2026.showcase.colorDark', 'Ciemny'),
    all: t('Identity2026.showcase.allOption', 'Wszystkie'),
  };

  const matchedAssets = filterLogoAssets({
    brand: selectedBrand,
    layout: selectedLayout,
    color: selectedColor,
    language: selectedLanguage,
  });

  const matchedTypes: LogoFormat[] =
    selectedType === 'all' ? ['svg', 'webp', 'png'] : [selectedType];

  const totalFiles = matchedAssets.length * matchedTypes.length;
  const isZipBundle = totalFiles > 1;
  const singleAsset = matchedAssets[0];
  const singleType = matchedTypes[0];
  const singleCopyKey = `${singleAsset.id}-${singleType}`;
  const singleCopiedMode =
    copiedState?.key === singleCopyKey ? copiedState.mode : null;

  const zipFilename = getZipFilename({
    brand: selectedBrand,
    layout: selectedLayout,
    color: selectedColor,
    language: selectedLanguage,
    type: selectedType,
  });

  const { isPackingZip, zipJustDownloaded, handleDownloadZip } =
    useZipBundleDownload({
      matchedAssets,
      matchedTypes,
      zipFilename,
    });

  const ambientGlowClass =
    selectedBrand === 'all'
      ? 'bg-(image:--primary-gradient)'
      : getBrandDefinition(selectedBrand).glowClassName;

  const horizontalRatioHint = getHorizontalRatioHint(
    selectedBrand,
    selectedLanguage
  );

  const brandDropdownOptionLabel = getBrandDropdownOptionLabel(
    selectedBrand,
    brandColorShortLabel
  );

  return (
    <section
      ref={sectionRef}
      id="konfigurator-logo"
      className="container mx-auto max-w-6xl px-4 pb-8 md:pb-12 scroll-mt-24"
    >
      <Card className="relative overflow-hidden border border-border/60 bg-muted/40 shadow-sm rounded-3xl p-5 sm:p-8 md:p-10">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 left-1/2 h-56 w-[36rem] -translate-x-1/2 rounded-full opacity-[0.09] blur-3xl transition-colors duration-300 ${ambientGlowClass}`}
        />

        <div className="relative flex flex-col items-center gap-6">
          <ShowcaseFilterPills
            selectedBrand={selectedBrand}
            selectedLanguage={selectedLanguage}
            onChangeBrand={onChangeBrand}
            onChangeLanguage={onChangeLanguage}
          />

          <ShowcasePreviewCanvas
            matchedAssets={matchedAssets}
            selectedBrand={selectedBrand}
            selectedLanguage={selectedLanguage}
            selectedType={selectedType}
            singleType={singleType}
            layoutItems={layoutItems}
            colorItems={colorItems}
            onSelectSingleAsset={onSelectSingleAsset}
          />

          <div className="flex flex-col items-center gap-3 w-full">
            <ShowcaseControlsBar
              isZipBundle={isZipBundle}
              totalFiles={totalFiles}
              isPackingZip={isPackingZip}
              zipJustDownloaded={zipJustDownloaded}
              onDownloadZip={handleDownloadZip}
              singleAsset={singleAsset}
              singleType={singleType}
              selectedBrand={selectedBrand}
              selectedType={selectedType}
              selectedLayout={selectedLayout}
              selectedColor={selectedColor}
              typeItems={typeItems}
              layoutItems={layoutItems}
              colorItems={colorItems}
              horizontalRatioHint={horizontalRatioHint}
              brandDropdownOptionLabel={brandDropdownOptionLabel}
              onChangeType={onChangeType}
              onChangeLayout={onChangeLayout}
              onChangeColor={onChangeColor}
            />

            <ShowcaseFooterSummary
              isZipBundle={isZipBundle}
              zipFilename={zipFilename}
              matchedTypes={matchedTypes}
              matchedAssets={matchedAssets}
              singleAsset={singleAsset}
              singleType={singleType}
              singleCopiedMode={singleCopiedMode}
              onCopyAsset={onCopyAsset}
            />
          </div>
        </div>
      </Card>
    </section>
  );
}

function LogoAssetsSection({
  galleryBrand,
  galleryLanguage,
  activeSingleAssetId,
  onChangeBrand,
  onChangeLanguage,
  onSelectAsset,
}: {
  galleryBrand: LogoBrand;
  galleryLanguage: LogoLanguage;
  activeSingleAssetId: string | null;
  onChangeBrand: (brand: LogoBrand) => void;
  onChangeLanguage: (language: LogoLanguage) => void;
  onSelectAsset: (asset: LogoAsset) => void;
}) {
  const { t } = useTranslation();

  const layoutLabels: Record<LogoLayout, string> = {
    horizontal: t('Identity2026.showcase.layoutHorizontal', 'Horyzontalny'),
    symmetric: t('Identity2026.showcase.layoutSymmetric', 'Symetryczny'),
    sygnet: t('Identity2026.showcase.layoutSygnet', 'Sygnet'),
  };

  const colorLabels: Record<LogoColor, string> = {
    brand:
      galleryBrand === 'knpimi'
        ? t('Identity2026.showcase.colorGradient', 'Gradient')
        : t('Identity2026.showcase.colorBrandSection', 'Kolor'),
    light: t('Identity2026.showcase.colorLight', 'Jasny'),
    dark: t('Identity2026.showcase.colorDark', 'Ciemny'),
  };

  const galleryItems = getGalleryAssets(galleryBrand, galleryLanguage);

  return (
    <section
      id="pliki-logo"
      className="container mx-auto max-w-6xl px-4 py-12 md:py-16 scroll-mt-20"
    >
      <div className="flex flex-col space-y-8">
        <div className="flex flex-col items-center text-center space-y-3">
          <Badge variant="secondary" className="px-3 py-1 text-sm font-medium">
            <RiArtboardLine aria-hidden="true" className="mr-2 h-4 w-4" />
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
              'Przegląd wszystkich 9 wariantów znaku dla koła KNPiMI oraz sekcji WebDev, Data&AI i CyberSec (PL i EN). Kliknij wybrany element, aby otworzyć go w konfiguratorze, sprawdzić tło i pobrać w formacie SVG, PNG lub WebP.'
            )}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <div
              role="group"
              aria-label={t(
                'Identity2026.gallery.brandLabel',
                'Wybierz markę lub sekcję w galerii'
              )}
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              {LOGO_BRANDS.map((brand) => {
                const isActive = galleryBrand === brand.id;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onChangeBrand(brand.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive
                        ? 'bg-foreground text-background shadow-xs'
                        : 'border border-border/60 bg-muted/60 text-foreground/80 hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <BrandSwatchDot brand={brand.id} />
                    <span>{brand.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label={t(
                'Identity2026.gallery.languageLabel',
                'Wybierz język w galerii'
              )}
              className="inline-flex items-center rounded-full border border-border/60 bg-muted/60 p-0.5"
            >
              {(['pl', 'en'] as const).map((lang) => {
                const isActive = galleryLanguage === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onChangeLanguage(lang)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive
                        ? 'bg-foreground text-background shadow-xs'
                        : 'text-foreground/75 hover:text-foreground'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
          {galleryItems.map(({ asset, heightClass }) => {
            const isDark = asset.previewBg === 'dark';
            const isActive = activeSingleAssetId === asset.id;
            const langLabel =
              asset.lang === 'universal' ? 'PL/EN' : asset.lang.toUpperCase();

            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectAsset(asset)}
                className={`group relative z-0 flex w-full break-inside-avoid cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-5 text-left transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${heightClass} ${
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
                    <ColorSwatchDot color={asset.color} brand={asset.brand} />
                    <span>{layoutLabels[asset.layout]}</span>
                    <span className="opacity-60">•</span>
                    <span className="font-mono text-[10px]">{langLabel}</span>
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
                    width={asset.intrinsicWidth}
                    height={asset.intrinsicHeight}
                    loading="lazy"
                    decoding="async"
                    className={`object-contain drop-shadow-xs transition-transform duration-300 group-hover:scale-[1.04] ${getLogoImageSizing(asset, 'masonry')}`}
                  />
                </div>

                <div className="relative z-10 flex items-end justify-between gap-2 pt-1">
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-semibold ${
                        isDark ? 'text-white' : 'text-neutral-900'
                      }`}
                    >
                      {asset.shortName}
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
              'Barwy identyfikacji wizualnej oparte są o charakterystyczny gradient koła (błękit i fiolet) oraz dedykowane kolory sekcji: WebDev (#2E64AE), Data&AI (#9F64A6) i CyberSec (#2E8555).'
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

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {primaryBrandColors.map((color) => (
            <ColorSwatchCard
              key={color.name}
              color={color}
              isCopied={copiedState?.key === `hex-${color.hex}`}
              onCopy={onCopy}
            />
          ))}
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {neutralBrandColors.map((color) => (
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

          <div className="border-t border-border/50 pt-8 space-y-5">
            <div className="space-y-1">
              <h3 className="text-xl font-bold tracking-tight">
                {t(
                  'Identity2026.anatomy.sectionEmblemsTitle',
                  'Emblematy Sekcji'
                )}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t(
                  'Identity2026.anatomy.sectionEmblemsSubtitle',
                  'Każda sekcja koła wykorzystuje własny kolor przewodni oraz dedykowany emblemat w miejscu ekranu monitora.'
                )}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {SECTION_BRANDS.map((brand) => (
                <div
                  key={brand.id}
                  className="flex flex-col gap-3 rounded-xl bg-background/60 p-5 border border-border/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <img
                      src={`/svg/${brand.folder}/Logo_${brand.folder}.svg`}
                      alt={brand.emblemTitlePl}
                      width={425}
                      height={425}
                      loading="lazy"
                      decoding="async"
                      className="size-14 shrink-0 object-contain"
                    />
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-2.5 py-1 font-mono text-[11px] font-medium">
                      <BrandSwatchDot brand={brand.id} />
                      <span>{brand.accentHex}</span>
                    </span>
                  </div>
                  <h4 className="font-bold text-base">{brand.emblemTitlePl}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {brand.emblemDescriptionPl}
                  </p>
                </div>
              ))}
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
                  Nie zmieniaj kolorów sekcji ani składowych i kąta nachylenia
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
  const [selectedBrand, setSelectedBrand] = useState<ShowcaseBrand>('knpimi');
  const [galleryBrand, setGalleryBrand] = useState<LogoBrand>('knpimi');
  const [selectedLanguage, setSelectedLanguage] =
    useState<ShowcaseLanguage>('pl');
  const [galleryLanguage, setGalleryLanguage] = useState<LogoLanguage>('pl');
  const [selectedType, setSelectedType] = useState<ShowcaseType>('svg');
  const [selectedLayout, setSelectedLayout] =
    useState<ShowcaseLayout>('horizontal');
  const [selectedColor, setSelectedColor] = useState<ShowcaseColor>('brand');

  const matchedInConfigurator = filterLogoAssets({
    brand: selectedBrand,
    layout: selectedLayout,
    color: selectedColor,
    language: selectedLanguage,
  });

  const activeSingleAssetId =
    matchedInConfigurator.length === 1 ? matchedInConfigurator[0].id : null;

  const handleChangeConfiguratorBrand = (brand: ShowcaseBrand) => {
    setSelectedBrand(brand);
    if (brand !== 'all') {
      setGalleryBrand(brand);
    }
  };

  const handleChangeConfiguratorLanguage = (language: ShowcaseLanguage) => {
    setSelectedLanguage(language);
    if (language !== 'all') {
      setGalleryLanguage(language);
    }
  };

  const handleChangeGalleryBrand = (brand: LogoBrand) => {
    setGalleryBrand(brand);
    setSelectedBrand(brand);
  };

  const handleChangeGalleryLanguage = (language: LogoLanguage) => {
    setGalleryLanguage(language);
    setSelectedLanguage(language);
  };

  const handleSelectSingleAsset = (asset: LogoAsset, shouldScroll = false) => {
    setSelectedBrand(asset.brand);
    setGalleryBrand(asset.brand);
    setSelectedLayout(asset.layout);
    setSelectedColor(asset.color);
    if (asset.lang !== 'universal') {
      setSelectedLanguage(asset.lang);
      setGalleryLanguage(asset.lang);
    }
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
        selectedBrand={selectedBrand}
        selectedLanguage={selectedLanguage}
        selectedType={selectedType}
        selectedLayout={selectedLayout}
        selectedColor={selectedColor}
        onChangeBrand={handleChangeConfiguratorBrand}
        onChangeLanguage={handleChangeConfiguratorLanguage}
        onChangeType={setSelectedType}
        onChangeLayout={setSelectedLayout}
        onChangeColor={setSelectedColor}
        onSelectSingleAsset={(asset) => handleSelectSingleAsset(asset, false)}
        copiedState={copiedState}
        onCopyAsset={handleCopyAsset}
      />
      <LogoAssetsSection
        galleryBrand={galleryBrand}
        galleryLanguage={galleryLanguage}
        activeSingleAssetId={activeSingleAssetId}
        onChangeBrand={handleChangeGalleryBrand}
        onChangeLanguage={handleChangeGalleryLanguage}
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
