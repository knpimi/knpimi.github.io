export type LogoBrand = 'knpimi' | 'webdev' | 'data&ai' | 'cybersec';
export type LogoFormat = 'svg' | 'png' | 'webp';
export type LogoLayout = 'horizontal' | 'symmetric' | 'sygnet';
export type LogoColor = 'brand' | 'light' | 'dark';
export type LogoLanguage = 'pl' | 'en';
export type AssetLanguage = LogoLanguage | 'universal';

export type ShowcaseBrand = LogoBrand | 'all';
export type ShowcaseType = LogoFormat | 'all';
export type ShowcaseLayout = LogoLayout | 'all';
export type ShowcaseColor = LogoColor | 'all';
export type ShowcaseLanguage = LogoLanguage | 'all';

export interface LogoFormatOption {
  id: LogoFormat;
  label: string;
  mime: string;
  badgeText: string;
}

export interface BrandDefinition {
  id: LogoBrand;
  label: string;
  folder: string;
  zipSlug: string;
  colorKind: 'gradient' | 'solid';
  accentHex: string;
  colorNamePl: string;
  glowClassName: string;
  swatchClassName: string;
  emblemTitlePl: string;
  emblemDescriptionPl: string;
  emblemBadgeClassName: string;
}

export interface LogoAsset {
  id: string;
  brand: LogoBrand;
  name: string;
  shortName: string;
  baseName: string;
  folder: string;
  subFolder?: 'eng';
  layout: LogoLayout;
  color: LogoColor;
  lang: AssetLanguage;
  previewBg: 'light' | 'dark';
  aspectRatio: string;
  aspectClass: string;
  intrinsicWidth: number;
  intrinsicHeight: number;
  rasterDimensions: string;
}

export interface LogoFilterCriteria {
  brand: ShowcaseBrand;
  layout: ShowcaseLayout;
  color: ShowcaseColor;
  language: ShowcaseLanguage;
}

export interface ZipEntryPlan {
  url: string;
  entryName: string;
}

export const LOGO_FORMAT_OPTIONS: LogoFormatOption[] = [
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

export const LOGO_BRANDS: BrandDefinition[] = [
  {
    id: 'knpimi',
    label: 'KNPiMI',
    folder: 'KNPIMI',
    zipSlug: 'KNPiMI',
    colorKind: 'gradient',
    accentHex: '#2E64AE',
    colorNamePl: 'Gradient',
    glowClassName: 'bg-(image:--primary-gradient)',
    swatchClassName: 'bg-(image:--primary-gradient)',
    emblemTitlePl: 'KNPiMI',
    emblemDescriptionPl:
      'Główny znak koła z terminalem i gradientem marki (#2E64AE – #9F64A6).',
    emblemBadgeClassName:
      'border-blue-500/25 bg-blue-500/12 text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300',
  },
  {
    id: 'webdev',
    label: 'WebDev',
    folder: 'WEBDEV',
    zipSlug: 'WebDev',
    colorKind: 'solid',
    accentHex: '#2E64AE',
    colorNamePl: 'Niebieski',
    glowClassName: 'bg-[#2E64AE]',
    swatchClassName: 'bg-[#2E64AE]',
    emblemTitlePl: 'Sekcja WebDev',
    emblemDescriptionPl:
      'Znak składni </> na ekranie monitora w kolorze KNPiMI Blue (#2E64AE), podkreślający tworzenie aplikacji i standardów webowych.',
    emblemBadgeClassName:
      'border-blue-500/25 bg-blue-500/12 text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300',
  },
  {
    id: 'data&ai',
    label: 'Data&AI',
    folder: 'DATA&AI',
    zipSlug: 'DataAI',
    colorKind: 'solid',
    accentHex: '#9F64A6',
    colorNamePl: 'Fioletowy',
    glowClassName: 'bg-[#9F64A6]',
    swatchClassName: 'bg-[#9F64A6]',
    emblemTitlePl: 'Sekcja Data&AI',
    emblemDescriptionPl:
      'Emblemat mózgu i sieci neuronowej w kolorze KNPiMI Violet (#9F64A6), symbolizujący uczenie maszynowe, analizę danych i AI.',
    emblemBadgeClassName:
      'border-violet-500/25 bg-violet-500/12 text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-300',
  },
  {
    id: 'cybersec',
    label: 'CyberSec',
    folder: 'CYBERSEC',
    zipSlug: 'CyberSec',
    colorKind: 'solid',
    accentHex: '#2E8555',
    colorNamePl: 'Zielony',
    glowClassName: 'bg-[#2E8555]',
    swatchClassName: 'bg-[#2E8555]',
    emblemTitlePl: 'Sekcja CyberSec',
    emblemDescriptionPl:
      'Tarcza z kłódką i ścieżkami obwodów w kolorze CyberSec Green (#2E8555), symbolizująca bezpieczeństwo systemów i audyty.',
    emblemBadgeClassName:
      'border-green-500/25 bg-green-500/12 text-green-800 dark:border-green-400/30 dark:bg-green-500/15 dark:text-green-300',
  },
];

export const SECTION_BRANDS: BrandDefinition[] = LOGO_BRANDS.filter(
  (brand) => brand.id !== 'knpimi'
);

interface AssetDimensionsMeta {
  aspectRatio: string;
  aspectClass: string;
  intrinsicWidth: number;
  intrinsicHeight: number;
  rasterDimensions: string;
}

function getDimensionsMeta(
  brand: LogoBrand,
  layout: LogoLayout,
  lang: AssetLanguage
): AssetDimensionsMeta {
  if (layout === 'sygnet') {
    return {
      aspectRatio: '1:1 (Kwadrat)',
      aspectClass: 'aspect-square',
      intrinsicWidth: 425,
      intrinsicHeight: 425,
      rasterDimensions: '2048×2048 px',
    };
  }

  if (layout === 'symmetric') {
    return {
      aspectRatio: '1.4:1 (Wertykalny)',
      aspectClass: 'aspect-[925/650]',
      intrinsicWidth: 925,
      intrinsicHeight: 650,
      rasterDimensions: '1850×1300 px',
    };
  }

  // Horizontal dimensions vary by brand and language
  if (brand === 'knpimi') {
    if (lang === 'en') {
      return {
        aspectRatio: '3.3:1 (Horyzontalny)',
        aspectClass: 'aspect-[1390/425]',
        intrinsicWidth: 1390,
        intrinsicHeight: 425,
        rasterDimensions: '2400×735 px',
      };
    }
    return {
      aspectRatio: '3.7:1 (Horyzontalny)',
      aspectClass: 'aspect-[1575/425]',
      intrinsicWidth: 1575,
      intrinsicHeight: 425,
      rasterDimensions: '2400×649 px',
    };
  }

  if (lang === 'en') {
    return {
      aspectRatio: '3.7:1 (Horyzontalny)',
      aspectClass: 'aspect-[1575/425]',
      intrinsicWidth: 1575,
      intrinsicHeight: 425,
      rasterDimensions: '2400×649 px',
    };
  }

  return {
    aspectRatio: '3.3:1 (Horyzontalny)',
    aspectClass: 'aspect-[1404/425]',
    intrinsicWidth: 1404,
    intrinsicHeight: 425,
    rasterDimensions: '2400×727 px',
  };
}

function getColorSuffix(color: LogoColor): string {
  if (color === 'dark') return '_black';
  if (color === 'light') return '_white';
  return '';
}

function getColorDisplayLabel(
  brand: BrandDefinition,
  color: LogoColor
): string {
  if (color === 'brand') {
    return brand.colorKind === 'gradient'
      ? 'Gradient'
      : `Kolor (${brand.colorNamePl})`;
  }
  if (color === 'dark') {
    return 'Monochromatyczny';
  }
  return 'Wersja biała';
}

function getLayoutDisplayLabel(layout: LogoLayout): string {
  if (layout === 'sygnet') return 'Sygnet';
  if (layout === 'horizontal') return 'Logotyp Horyzontalny';
  return 'Logotyp Wertykalny';
}

function buildBrandAssets(brand: BrandDefinition): LogoAsset[] {
  const colors: LogoColor[] = ['brand', 'dark', 'light'];
  const assets: LogoAsset[] = [];

  for (const color of colors) {
    const colorSuffix = getColorSuffix(color);
    const previewBg: 'light' | 'dark' = color === 'light' ? 'dark' : 'light';
    const colorDesc = getColorDisplayLabel(brand, color);

    // 1. Universal sygnet
    const sygnetDims = getDimensionsMeta(brand.id, 'sygnet', 'universal');
    assets.push({
      id: `${brand.id}-sygnet-${color}-universal`,
      brand: brand.id,
      name: `${brand.label} — ${getLayoutDisplayLabel('sygnet')} (${colorDesc})`,
      shortName: `${getLayoutDisplayLabel('sygnet')} (${color === 'brand' ? brand.colorNamePl : color === 'dark' ? 'Ciemny' : 'Biały'})`,
      baseName: `Logo_${brand.folder}${colorSuffix}`,
      folder: brand.folder,
      layout: 'sygnet',
      color,
      lang: 'universal',
      previewBg,
      ...sygnetDims,
    });

    // 2. Language-specific horizontal and vertical variants (PL & EN)
    const textLayouts: LogoLayout[] = ['horizontal', 'symmetric'];
    const langs: LogoLanguage[] = ['pl', 'en'];

    for (const layout of textLayouts) {
      const layoutSuffix =
        layout === 'horizontal' ? '_with_text' : '_with_text_vertical';

      for (const lang of langs) {
        const isEn = lang === 'en';
        const dims = getDimensionsMeta(brand.id, layout, lang);
        const langTag = isEn ? 'EN' : 'PL';
        assets.push({
          id: `${brand.id}-${layout}-${color}-${lang}`,
          brand: brand.id,
          name: `${brand.label} — ${getLayoutDisplayLabel(layout)} (${colorDesc}, ${langTag})`,
          shortName: `${getLayoutDisplayLabel(layout)} (${color === 'brand' ? brand.colorNamePl : color === 'dark' ? 'Ciemny' : 'Biały'})`,
          baseName: `Logo_${brand.folder}${colorSuffix}${layoutSuffix}${isEn ? '_en' : ''}`,
          folder: brand.folder,
          subFolder: isEn ? 'eng' : undefined,
          layout,
          color,
          lang,
          previewBg,
          ...dims,
        });
      }
    }
  }

  return assets;
}

export const LOGO_ASSETS: LogoAsset[] = LOGO_BRANDS.flatMap(buildBrandAssets);

export const MASONRY_SLOTS: {
  layout: LogoLayout;
  color: LogoColor;
  heightClass: string;
}[] = [
  // Column 1 (staggered: short light -> tall dark -> medium light)
  { layout: 'horizontal', color: 'brand', heightClass: 'min-h-[172px]' },
  { layout: 'sygnet', color: 'light', heightClass: 'min-h-[280px]' },
  { layout: 'symmetric', color: 'dark', heightClass: 'min-h-[224px]' },
  // Column 2 (staggered: medium light -> short dark -> tall light)
  { layout: 'symmetric', color: 'brand', heightClass: 'min-h-[246px]' },
  { layout: 'horizontal', color: 'light', heightClass: 'min-h-[164px]' },
  { layout: 'sygnet', color: 'brand', heightClass: 'min-h-[266px]' },
  // Column 3 (staggered: tall light -> medium dark -> short light)
  { layout: 'sygnet', color: 'dark', heightClass: 'min-h-[264px]' },
  { layout: 'symmetric', color: 'light', heightClass: 'min-h-[236px]' },
  { layout: 'horizontal', color: 'dark', heightClass: 'min-h-[176px]' },
];

export function getBrandDefinition(brand: LogoBrand): BrandDefinition {
  return LOGO_BRANDS.find((item) => item.id === brand) ?? LOGO_BRANDS[0];
}

export function getFormatOption(format: LogoFormat): LogoFormatOption {
  return (
    LOGO_FORMAT_OPTIONS.find((option) => option.id === format) ??
    LOGO_FORMAT_OPTIONS[0]
  );
}

export function getAssetPath(asset: LogoAsset, format: LogoFormat): string {
  if (asset.subFolder) {
    return `/${format}/${asset.folder}/${asset.subFolder}/${asset.baseName}.${format}`;
  }
  return `/${format}/${asset.folder}/${asset.baseName}.${format}`;
}

export function getAssetFilename(asset: LogoAsset, format: LogoFormat): string {
  return `${asset.baseName}.${format}`;
}

export function filterLogoAssets(filters: LogoFilterCriteria): LogoAsset[] {
  return LOGO_ASSETS.filter(
    (asset) =>
      (filters.brand === 'all' || asset.brand === filters.brand) &&
      (filters.layout === 'all' || asset.layout === filters.layout) &&
      (filters.color === 'all' || asset.color === filters.color) &&
      (filters.language === 'all' ||
        asset.lang === 'universal' ||
        asset.lang === filters.language)
  );
}

export function getGalleryAssets(
  brand: LogoBrand,
  language: LogoLanguage
): { asset: LogoAsset; heightClass: string }[] {
  return MASONRY_SLOTS.flatMap((slot) => {
    const match = LOGO_ASSETS.find(
      (asset) =>
        asset.brand === brand &&
        asset.layout === slot.layout &&
        asset.color === slot.color &&
        (asset.lang === 'universal' || asset.lang === language)
    );
    return match ? [{ asset: match, heightClass: slot.heightClass }] : [];
  });
}

export function getHorizontalRatioHint(
  brand: ShowcaseBrand,
  language: ShowcaseLanguage
): string {
  if (brand === 'all' || language === 'all') {
    return '3.3–3.7:1';
  }
  if (brand === 'knpimi') {
    return language === 'en' ? '3.3:1' : '3.7:1';
  }
  return language === 'en' ? '3.7:1' : '3.3:1';
}

export function getLogoImageSizing(
  asset: LogoAsset,
  context: 'showcase-single' | 'showcase-strip' | 'masonry'
): string {
  if (asset.layout === 'horizontal') {
    if (context === 'showcase-single') {
      return `w-full max-w-[520px] ${asset.aspectClass} h-auto`;
    }
    if (context === 'showcase-strip') {
      return `w-[300px] sm:w-[420px] ${asset.aspectClass} h-auto`;
    }
    return `w-full max-w-[300px] ${asset.aspectClass} h-auto`;
  }

  if (asset.layout === 'symmetric') {
    if (context === 'showcase-single') {
      return `h-36 sm:h-44 w-auto max-w-full ${asset.aspectClass}`;
    }
    if (context === 'showcase-strip') {
      return `h-32 sm:h-40 w-auto ${asset.aspectClass}`;
    }
    return `h-32 w-auto max-w-full ${asset.aspectClass}`;
  }

  // sygnet (1:1)
  if (context === 'showcase-single') {
    return `h-36 sm:h-44 w-auto max-w-full ${asset.aspectClass}`;
  }
  if (context === 'showcase-strip') {
    return `h-32 sm:h-40 w-auto ${asset.aspectClass}`;
  }
  return `h-36 w-auto max-w-full ${asset.aspectClass}`;
}

export function getZipFilename(
  filters: LogoFilterCriteria & { type: ShowcaseType }
): string {
  const parts = ['KNPiMI'];
  if (filters.brand !== 'all') {
    const def = getBrandDefinition(filters.brand);
    if (def.id !== 'knpimi') {
      parts.push(def.zipSlug);
    }
  } else {
    parts.push('all_brands');
  }
  parts.push('logo');
  if (filters.language !== 'all') parts.push(filters.language);
  if (filters.layout !== 'all') parts.push(filters.layout);
  if (filters.color !== 'all') parts.push(filters.color);
  if (filters.type !== 'all') parts.push(filters.type);
  if (
    filters.brand === 'all' &&
    filters.language === 'all' &&
    filters.layout === 'all' &&
    filters.color === 'all' &&
    filters.type === 'all'
  ) {
    return 'KNPiMI_all_logos.zip';
  }
  return `${parts.join('_')}.zip`;
}

export function buildZipEntriesPlan(
  assets: LogoAsset[],
  types: LogoFormat[]
): ZipEntryPlan[] {
  const includeBrandDir = new Set(assets.map((asset) => asset.brand)).size > 1;
  const includeTypeDir = types.length > 1;
  const hasEng = assets.some((asset) => asset.subFolder === 'eng');
  const hasRoot = assets.some((asset) => !asset.subFolder);
  const includeEngDir = hasEng && hasRoot;

  return assets.flatMap((asset) =>
    types.map((type) => {
      const segments = [
        includeBrandDir ? asset.folder : null,
        includeTypeDir ? type : null,
        includeEngDir && asset.subFolder ? asset.subFolder : null,
        getAssetFilename(asset, type),
      ].filter((segment): segment is string => Boolean(segment));

      return {
        url: getAssetPath(asset, type),
        entryName: segments.join('/'),
      };
    })
  );
}
