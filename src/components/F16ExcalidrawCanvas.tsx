import { useCallback, useEffect, useRef, useState } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import type {
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
} from '@excalidraw/excalidraw/types';
import type { NonDeletedExcalidrawElement } from '@excalidraw/excalidraw/element/types';

export interface F16ExcalidrawScene {
  type?: string;
  version?: number;
  source?: string;
  elements: NonDeletedExcalidrawElement[];
  appState?: Record<string, unknown>;
  files?: BinaryFiles;
}

interface F16ExcalidrawCanvasProps {
  scene: F16ExcalidrawScene;
  theme: 'dark' | 'light';
  langCode: string;
  fitTrigger: number;
  onNavigateDiagram: (slug: string) => void;
}

const UI_OPTIONS = {
  canvasActions: {
    changeViewBackgroundColor: false,
    clearCanvas: false,
    export: false,
    loadScene: false,
    saveToActiveFile: false,
    toggleTheme: false,
    saveAsImage: true,
  },
} as const;

function extractDiagramSlug(link: string): string | null {
  try {
    const parsed = new URL(link, window.location.origin);
    const slug = parsed.searchParams.get('diagram');
    if (slug) return slug;
  } catch {
    // Fallback regex for relative links
  }
  const match = link.match(/[?&]diagram=([^&#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function getSceneBgColor(scene: F16ExcalidrawScene): string {
  return typeof scene.appState?.viewBackgroundColor === 'string'
    ? scene.appState.viewBackgroundColor
    : '#ffffff';
}

export default function F16ExcalidrawCanvas({
  scene,
  theme,
  langCode,
  fitTrigger,
  onNavigateDiagram,
}: F16ExcalidrawCanvasProps) {
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const latestSceneRef = useRef<F16ExcalidrawScene>(scene);
  const lastAppliedSceneRef = useRef<F16ExcalidrawScene | null>(null);

  // Freeze initialData to the first mounted scene so Excalidraw never re-initializes on updates
  const [initialData] = useState<ExcalidrawInitialDataState>(() => ({
    elements: scene.elements,
    appState: {
      viewBackgroundColor: getSceneBgColor(scene),
    },
    files: scene.files,
    scrollToContent: true,
  }));

  const fitCanvasToElements = useCallback(
    (elements?: readonly NonDeletedExcalidrawElement[], animate = false) => {
      const api = apiRef.current;
      if (!api) return;
      requestAnimationFrame(() => {
        api.refresh();
        api.scrollToContent(elements, {
          fitToViewport: true,
          viewportZoomFactor: 0.92,
          animate,
        });
      });
    },
    []
  );

  const applySceneToApi = useCallback(
    (api: ExcalidrawImperativeAPI, nextScene: F16ExcalidrawScene) => {
      lastAppliedSceneRef.current = nextScene;
      if (nextScene.files && Object.keys(nextScene.files).length > 0) {
        api.addFiles(Object.values(nextScene.files));
      }
      api.updateScene({
        elements: nextScene.elements,
        appState: {
          viewBackgroundColor: getSceneBgColor(nextScene),
          selectedElementIds: {},
          showHyperlinkPopup: false,
        },
      });
      fitCanvasToElements(nextScene.elements, false);
    },
    [fitCanvasToElements]
  );

  // Keep latestSceneRef synced & push any new scene immediately once API is ready
  useEffect(() => {
    latestSceneRef.current = scene;
    const api = apiRef.current;
    if (!api) return;
    if (lastAppliedSceneRef.current === scene) return;
    applySceneToApi(api, scene);
  }, [scene, applySceneToApi]);

  const handleApiReady = useCallback(
    (api: ExcalidrawImperativeAPI) => {
      apiRef.current = api;
      const currentScene = latestSceneRef.current;
      // If the scene changed while Excalidraw was still mounting, apply it now; otherwise just fit.
      if (lastAppliedSceneRef.current === null) {
        lastAppliedSceneRef.current = currentScene;
        if (currentScene.elements !== initialData.elements) {
          applySceneToApi(api, currentScene);
        } else {
          fitCanvasToElements(currentScene.elements, false);
        }
      }
    },
    [applySceneToApi, fitCanvasToElements, initialData.elements]
  );

  // Refit viewport when user clicks "Fit to view" or toggles fullscreen
  useEffect(() => {
    if (fitTrigger === 0) return;
    fitCanvasToElements(latestSceneRef.current.elements, true);
  }, [fitTrigger, fitCanvasToElements]);

  const handleLinkOpen = useCallback(
    (
      element: NonDeletedExcalidrawElement,
      event: CustomEvent<{
        nativeEvent: MouseEvent | React.PointerEvent<HTMLCanvasElement>;
      }>
    ) => {
      const link = element.link;
      if (!link) return;
      const targetSlug = extractDiagramSlug(link);
      if (targetSlug) {
        event.preventDefault();
        onNavigateDiagram(targetSlug);
      }
    },
    [onNavigateDiagram]
  );

  return (
    <div className="h-full w-full">
      <Excalidraw
        excalidrawAPI={handleApiReady}
        initialData={initialData}
        viewModeEnabled
        autoFocus={false}
        theme={theme}
        langCode={langCode}
        handleKeyboardGlobally={false}
        UIOptions={UI_OPTIONS}
        onLinkOpen={handleLinkOpen}
      />
    </div>
  );
}
