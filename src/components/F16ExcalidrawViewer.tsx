import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  RiArrowLeftLine,
  RiArrowRightUpLine,
  RiCloseLine,
  RiDashboardLine,
  RiFocus3Line,
  RiFullscreenExitLine,
  RiFullscreenLine,
  RiGithubFill,
  RiGridFill,
  RiLoader4Line,
  RiSearchLine,
} from '@remixicon/react';

import { useTheme } from '@/components/theme-provider.tsx';
import type { F16ExcalidrawScene } from '@/components/F16ExcalidrawCanvas.tsx';

const LazyExcalidrawCanvas = lazy(() => import('./F16ExcalidrawCanvas.tsx'));

interface DiagramManifestEntry {
  slug: string;
  title: string;
  category: 'overview' | 'module';
  sourcePath: string;
  githubUrl: string;
  file: string;
  elementCount: number;
  linkedSlugs: string[];
}

interface DiagramManifest {
  generatedAt: string;
  repo: string;
  branch: string;
  overviewSlug: string;
  diagrams: DiagramManifestEntry[];
}

const GITHUB_EXCALIDRAW_URL =
  'https://github.com/grupadotnet/f16c-sim-docs/tree/main/Excalidraw';

function getBaseAssetUrl() {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}f16-excalidraw`;
}

function getInitialDiagramParam(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('diagram');
}

export function F16ExcalidrawViewer() {
  const { t, i18n } = useTranslation();
  const { actualTheme } = useTheme();

  const [manifest, setManifest] = useState<DiagramManifest | null>(null);
  const [manifestError, setManifestError] = useState(false);

  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [scene, setScene] = useState<F16ExcalidrawScene | null>(null);
  const [sceneLoading, setSceneLoading] = useState(false);
  const [sceneError, setSceneError] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showModuleIndex, setShowModuleIndex] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [fitTrigger, setFitTrigger] = useState(0);

  const sceneCacheRef = useRef<Map<string, F16ExcalidrawScene>>(new Map());
  const assetBase = useMemo(() => getBaseAssetUrl(), []);

  // Load synced manifest.json produced by the CI bridge (scripts/sync-f16-excalidraw.mjs)
  useEffect(() => {
    let cancelled = false;

    async function loadManifest() {
      try {
        const res = await fetch(`${assetBase}/manifest.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as DiagramManifest;
        if (cancelled) return;

        setManifest(data);
        const requested = getInitialDiagramParam();
        const validRequested =
          requested && data.diagrams.some((d) => d.slug === requested)
            ? requested
            : data.overviewSlug;
        setActiveSlug(validRequested);
      } catch {
        if (!cancelled) {
          setManifestError(true);
        }
      }
    }

    void loadManifest();
    return () => {
      cancelled = true;
    };
  }, [assetBase]);

  const activeEntry = useMemo(() => {
    if (!manifest || !activeSlug) return null;
    return manifest.diagrams.find((d) => d.slug === activeSlug) ?? null;
  }, [manifest, activeSlug]);

  // Fetch the active diagram's Excalidraw JSON (with in-memory caching)
  useEffect(() => {
    if (!activeEntry) return;
    let cancelled = false;
    const entry = activeEntry;

    async function loadScene() {
      const cached = sceneCacheRef.current.get(entry.slug);
      if (cached) {
        if (!cancelled) {
          setScene(cached);
          setSceneError(false);
          setSceneLoading(false);
        }
        return;
      }

      setSceneLoading(true);
      setSceneError(false);

      try {
        const res = await fetch(`${assetBase}/${entry.file}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as F16ExcalidrawScene;
        if (cancelled) return;
        sceneCacheRef.current.set(entry.slug, data);
        setScene(data);
        setSceneLoading(false);
      } catch {
        if (!cancelled) {
          setSceneError(true);
          setSceneLoading(false);
        }
      }
    }

    void loadScene();
    return () => {
      cancelled = true;
    };
  }, [activeEntry, assetBase]);

  // Escape exits fullscreen overlay + lock body scroll while expanded
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const navigateToDiagram = useCallback(
    (targetSlug: string, pushHistory = true) => {
      if (!manifest) return;
      const exists = manifest.diagrams.some((d) => d.slug === targetSlug);
      if (!exists || targetSlug === activeSlug) return;

      if (pushHistory && activeSlug) {
        setHistory((prev) => [...prev.slice(-19), activeSlug]);
      }
      setActiveSlug(targetSlug);
      setShowModuleIndex(false);
    },
    [manifest, activeSlug]
  );

  const handleBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const previousSlug = next.pop()!;
      setActiveSlug(previousSlug);
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
    // Refit Excalidraw canvas after layout transition settles
    window.setTimeout(() => {
      setFitTrigger((c) => c + 1);
    }, 120);
  }, []);

  const overviewDiagrams = useMemo(
    () => manifest?.diagrams.filter((d) => d.category === 'overview') ?? [],
    [manifest]
  );

  const moduleDiagrams = useMemo(
    () => manifest?.diagrams.filter((d) => d.category === 'module') ?? [],
    [manifest]
  );

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return moduleDiagrams;
    return moduleDiagrams.filter(
      (d) =>
        d.title.toLowerCase().includes(q) || d.slug.toLowerCase().includes(q)
    );
  }, [moduleDiagrams, searchQuery]);

  const excalidrawLangCode = i18n.language?.toLowerCase().startsWith('pl')
    ? 'pl-PL'
    : 'en';

  if (manifestError) {
    return (
      <div className="rounded-md border border-dashed border-zinc-400/70 bg-zinc-100/70 p-6 text-center dark:border-zinc-700 dark:bg-zinc-900/60">
        <p className="font-mono text-xs font-bold tracking-wider text-amber-700 uppercase dark:text-amber-300">
          {t(
            'F16CSimulator.excalidraw.syncMissingBadge',
            'CI BRIDGE // EXCALIDRAW'
          )}
        </p>
        <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
          {t(
            'F16CSimulator.excalidraw.syncMissingDesc',
            'Lokalna kopia schematów Excalidraw nie została jeszcze zsynchronizowana. Uruchom komendę sync lub otwórz oryginalne pliki bezpośrednio na GitHubie.'
          )}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <code className="rounded-xs border border-zinc-300 bg-white px-2.5 py-1 font-mono text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-emerald-400">
            npm run sync:f16
          </code>
          <a
            href={GITHUB_EXCALIDRAW_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-sm bg-zinc-900 px-3.5 py-1.5 font-mono text-xs font-bold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
          >
            <RiGithubFill aria-hidden="true" className="h-4 w-4" />
            <span>
              {t(
                'F16CSimulator.excalidraw.openRepoDiagrams',
                'Otwórz schematy na GitHub'
              )}
            </span>
            <RiArrowRightUpLine aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="sr-only">
              {' '}
              ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
            </span>
          </a>
        </div>
      </div>
    );
  }

  const isOverview = manifest && activeSlug === manifest.overviewSlug;

  const viewerShell = (
    <div
      className={
        isFullscreen
          ? 'fixed inset-3 z-50 flex flex-col overflow-hidden rounded-md border border-zinc-700 bg-zinc-950 shadow-2xl sm:inset-6'
          : 'flex flex-col overflow-hidden rounded-md border border-zinc-400/70 bg-white shadow-sm dark:border-zinc-800 dark:bg-[#0c1118]'
      }
    >
      {/* AVIONICS HUD TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-[#0b1016] px-3 py-2.5 text-zinc-100 sm:px-4">
        {/* Left Controls: Overview, Back, Selector, Module Index */}
        <div className="flex flex-wrap items-center gap-2">
          {manifest && (
            <button
              type="button"
              onClick={() => navigateToDiagram(manifest.overviewSlug)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xs border px-2.5 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase transition-colors ${
                isOverview
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 hover:text-white'
              }`}
            >
              <RiDashboardLine aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                {t('F16CSimulator.excalidraw.overviewBtn', 'Kokpit główny')}
              </span>
            </button>
          )}

          {history.length > 0 && (
            <button
              type="button"
              onClick={handleBack}
              aria-label={t(
                'F16CSimulator.excalidraw.backBtn',
                'Wróć do poprzedniego schematu'
              )}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xs border border-zinc-700 bg-zinc-900 px-2 py-1.5 font-mono text-[11px] font-bold text-zinc-200 uppercase transition-colors hover:border-zinc-500 hover:text-white"
            >
              <RiArrowLeftLine aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {t('F16CSimulator.excalidraw.backShort', 'Wstecz')}
              </span>
            </button>
          )}

          {manifest && (
            <label className="relative flex items-center">
              <span className="sr-only">
                {t(
                  'F16CSimulator.excalidraw.selectDiagramLabel',
                  'Wybierz schemat Excalidraw'
                )}
              </span>
              <select
                value={activeSlug ?? manifest.overviewSlug}
                onChange={(e) => navigateToDiagram(e.target.value)}
                className="max-w-[210px] cursor-pointer truncate rounded-xs border border-zinc-700 bg-zinc-900 py-1.5 pr-7 pl-2.5 font-mono text-xs font-semibold text-zinc-100 transition-colors hover:border-emerald-400/60 focus:border-emerald-400 focus:outline-none sm:max-w-[280px]"
              >
                <optgroup
                  label={t(
                    'F16CSimulator.excalidraw.groupOverview',
                    'Schemat główny'
                  )}
                >
                  {overviewDiagrams.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.title}
                    </option>
                  ))}
                </optgroup>
                <optgroup
                  label={t(
                    'F16CSimulator.excalidraw.groupModules',
                    'Moduły kokpitu ({{count}})',
                    { count: moduleDiagrams.length }
                  )}
                >
                  {moduleDiagrams.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          )}

          {manifest && (
            <button
              type="button"
              onClick={() => setShowModuleIndex((prev) => !prev)}
              aria-expanded={showModuleIndex}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xs border px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors ${
                showModuleIndex
                  ? 'border-[#facc15] bg-[#facc15]/15 text-[#facc15]'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:text-white'
              }`}
            >
              <RiGridFill aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                {t(
                  'F16CSimulator.excalidraw.modulesBtn',
                  'Moduły ({{count}})',
                  { count: moduleDiagrams.length }
                )}
              </span>
            </button>
          )}
        </div>

        {/* Right Controls: Fit, Fullscreen, GitHub */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFitTrigger((c) => c + 1)}
            title={t('F16CSimulator.excalidraw.fitView', 'Dopasuj do ekranu')}
            aria-label={t(
              'F16CSimulator.excalidraw.fitView',
              'Dopasuj do ekranu'
            )}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xs border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] font-bold text-zinc-200 uppercase transition-colors hover:border-emerald-400/70 hover:text-emerald-300"
          >
            <RiFocus3Line aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="hidden md:inline">
              {t('F16CSimulator.excalidraw.fitShort', 'Dopasuj')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={
              isFullscreen
                ? t(
                    'F16CSimulator.excalidraw.exitFullscreen',
                    'Zamknij pełny ekran'
                  )
                : t(
                    'F16CSimulator.excalidraw.enterFullscreen',
                    'Powiększ na pełny ekran'
                  )
            }
            aria-label={
              isFullscreen
                ? t(
                    'F16CSimulator.excalidraw.exitFullscreen',
                    'Zamknij pełny ekran'
                  )
                : t(
                    'F16CSimulator.excalidraw.enterFullscreen',
                    'Powiększ na pełny ekran'
                  )
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded-xs border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] font-bold text-zinc-200 uppercase transition-colors hover:border-emerald-400/70 hover:text-emerald-300"
          >
            {isFullscreen ? (
              <RiFullscreenExitLine
                aria-hidden="true"
                className="h-3.5 w-3.5"
              />
            ) : (
              <RiFullscreenLine aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span className="hidden lg:inline">
              {isFullscreen
                ? t('F16CSimulator.excalidraw.collapseShort', 'Zwiń')
                : t('F16CSimulator.excalidraw.expandShort', 'Pełny ekran')}
            </span>
          </button>

          {activeEntry && (
            <a
              href={activeEntry.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xs border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-[11px] font-bold text-zinc-200 uppercase transition-colors hover:border-[#facc15] hover:text-[#facc15]"
            >
              <RiGithubFill aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub</span>
              <RiArrowRightUpLine aria-hidden="true" className="h-3 w-3" />
              <span className="sr-only">
                {' '}
                ({t('Common.opensInNewTab', 'otwiera się w nowej karcie')})
              </span>
            </a>
          )}
        </div>
      </div>

      {/* EXPANDABLE SEARCHABLE MODULE INDEX DRAWER */}
      {showModuleIndex && manifest && (
        <div className="border-b border-zinc-300 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/95">
          <div className="mb-2.5 flex items-center gap-2">
            <div className="relative flex-1">
              <RiSearchLine
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'F16CSimulator.excalidraw.searchPlaceholder',
                  'Szukaj modułu (np. HUD, ICP, TQS, MFD, UHF, ACES II)...'
                )}
                className="w-full rounded-xs border border-zinc-300 bg-white py-1.5 pr-3 pl-8 font-mono text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowModuleIndex(false)}
              aria-label={t(
                'F16CSimulator.excalidraw.closeIndex',
                'Zamknij listę modułów'
              )}
              className="inline-flex cursor-pointer items-center justify-center rounded-xs border border-zinc-300 bg-white p-1.5 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RiCloseLine aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
            {filteredModules.map((mod) => {
              const isCurrent = mod.slug === activeSlug;
              return (
                <button
                  key={mod.slug}
                  type="button"
                  onClick={() => navigateToDiagram(mod.slug)}
                  className={`cursor-pointer truncate rounded-xs border px-2 py-1.5 text-left font-mono text-[11px] font-semibold transition-colors ${
                    isCurrent
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                      : 'border-zinc-300/80 bg-white text-zinc-800 hover:border-emerald-500/60 hover:bg-emerald-500/5 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-400/60'
                  }`}
                  title={mod.title}
                >
                  {mod.title}
                </button>
              );
            })}
            {filteredModules.length === 0 && (
              <p className="col-span-full py-3 text-center font-mono text-xs text-zinc-500">
                {t(
                  'F16CSimulator.excalidraw.noModulesFound',
                  'Brak modułów pasujących do wyszukiwania.'
                )}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE DIAGRAM STATUS / INTERACTION HINT BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-300/80 bg-zinc-100/90 px-3 py-1.5 font-mono text-[11px] text-zinc-700 sm:px-4 dark:border-zinc-800/90 dark:bg-zinc-900/90 dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-xs px-1.5 py-0.5 text-[10px] font-black tracking-wider uppercase ${
              isOverview
                ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                : 'bg-[#facc15]/25 text-amber-900 dark:text-[#facc15]'
            }`}
          >
            {isOverview
              ? t('F16CSimulator.excalidraw.tagOverview', 'OVERVIEW')
              : t('F16CSimulator.excalidraw.tagModule', 'MODULE')}
          </span>
          <span className="font-bold text-zinc-900 dark:text-zinc-100">
            {activeEntry?.title ?? '...'}
          </span>
          {activeEntry && (
            <span className="hidden text-zinc-500 sm:inline">
              •{' '}
              {t(
                'F16CSimulator.excalidraw.elementCount',
                '{{count}} elementów',
                { count: activeEntry.elementCount }
              )}
            </span>
          )}
        </div>
        <span className="text-[10px] text-zinc-600 dark:text-zinc-400">
          {t(
            'F16CSimulator.excalidraw.hint',
            'Kliknij podlinkowany blok, aby przejść do modułu lub zdjęcia • Przewijaj i przybliżaj natywnie'
          )}
        </span>
      </div>

      {/* NATIVE EXCALIDRAW VIEWPORT */}
      <div
        className={`relative w-full ${
          isFullscreen ? 'min-h-0 flex-1' : 'h-[580px] sm:h-[660px]'
        }`}
      >
        {sceneError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="font-mono text-xs text-red-600 dark:text-red-400">
              {t(
                'F16CSimulator.excalidraw.sceneLoadError',
                'Nie udało się wczytać pliku schematu.'
              )}
            </p>
            {activeEntry && (
              <a
                href={activeEntry.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xs border border-zinc-400 px-3 py-1.5 font-mono text-xs font-bold hover:border-emerald-500"
              >
                <RiGithubFill aria-hidden="true" className="h-4 w-4" />
                <span>
                  {t(
                    'F16CSimulator.excalidraw.openOnGithub',
                    'Otwórz plik na GitHub'
                  )}
                </span>
              </a>
            )}
          </div>
        ) : scene && activeSlug ? (
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center gap-2 font-mono text-xs text-zinc-500">
                <RiLoader4Line
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin text-emerald-500"
                />
                <span>
                  {t(
                    'F16CSimulator.excalidraw.loadingCanvas',
                    'Ładowanie natywnego silnika Excalidraw...'
                  )}
                </span>
              </div>
            }
          >
            <LazyExcalidrawCanvas
              scene={scene}
              theme={actualTheme}
              langCode={excalidrawLangCode}
              fitTrigger={fitTrigger}
              onNavigateDiagram={navigateToDiagram}
            />
          </Suspense>
        ) : (
          <div className="flex h-full items-center justify-center gap-2 font-mono text-xs text-zinc-500">
            <RiLoader4Line
              aria-hidden="true"
              className="h-4 w-4 animate-spin text-emerald-500"
            />
            <span>
              {t(
                'F16CSimulator.excalidraw.loadingScene',
                'Wczytywanie schematu z CI Bridge...'
              )}
            </span>
          </div>
        )}

        {/* Subtle overlay spinner when switching to an uncached module */}
        {sceneLoading && scene && (
          <div className="pointer-events-none absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-xs border border-zinc-700 bg-zinc-950/85 px-2.5 py-1 font-mono text-[11px] text-emerald-400 backdrop-blur-sm">
            <RiLoader4Line
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin"
            />
            <span>
              {t('F16CSimulator.excalidraw.switching', 'Wczytywanie...')}
            </span>
          </div>
        )}
      </div>

      {/* CI BRIDGE SOURCE FOOTER */}
      {manifest && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-300/80 bg-zinc-100/80 px-3 py-1.5 font-mono text-[10px] text-zinc-600 sm:px-4 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-400">
          <span>
            {t(
              'F16CSimulator.excalidraw.syncedFrom',
              'ŹRÓDŁO CI BRIDGE: {{repo}} ({{count}} schematów Excalidraw)',
              { repo: manifest.repo, count: manifest.diagrams.length }
            )}
          </span>
          <span className="truncate">{activeEntry?.sourcePath}</span>
        </div>
      )}
    </div>
  );

  return (
    <>
      {isFullscreen && (
        <div
          aria-hidden="true"
          onClick={handleToggleFullscreen}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm"
        />
      )}
      {viewerShell}
    </>
  );
}
