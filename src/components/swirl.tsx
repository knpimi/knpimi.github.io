import { useEffect, useRef } from 'react';
import {
  computeCanvasDimensions,
  createSwirlRenderer,
  DEFAULT_COLOR_FROM,
  DEFAULT_COLOR_TO,
  DEFAULT_RGB_FROM,
  DEFAULT_RGB_TO,
  FRAME_INTERVAL_MS,
  type RgbBytes,
} from './swirlRenderer.ts';
import type { SwirlWorkerMessage } from './swirl.worker.ts';

type NavigatorWithConnection = Navigator & {
  connection?: {
    saveData?: boolean;
  };
};

let colorParserCtx: CanvasRenderingContext2D | null | undefined;

function parseCssColorToRgb(cssColor: string, fallback: RgbBytes): RgbBytes {
  const trimmed = cssColor.trim();
  if (!trimmed) return fallback;

  if (colorParserCtx === undefined) {
    const parserCanvas = document.createElement('canvas');
    parserCanvas.width = 1;
    parserCanvas.height = 1;
    colorParserCtx = parserCanvas.getContext('2d', {
      willReadFrequently: true,
    });
  }

  if (!colorParserCtx) return fallback;

  colorParserCtx.clearRect(0, 0, 1, 1);
  colorParserCtx.fillStyle = 'rgba(0, 0, 0, 0)';
  colorParserCtx.fillStyle = trimmed;
  colorParserCtx.fillRect(0, 0, 1, 1);

  const [r, g, b, a] = colorParserCtx.getImageData(0, 0, 1, 1).data;
  if (a === 0) return fallback;

  return [r, g, b];
}

function readThemeColors(): { from: string; to: string } {
  const styles = getComputedStyle(document.documentElement);
  return {
    from:
      styles.getPropertyValue('--primary-from').trim() || DEFAULT_COLOR_FROM,
    to: styles.getPropertyValue('--primary-to').trim() || DEFAULT_COLOR_TO,
  };
}

function createSwirlCanvas(container: HTMLDivElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = 'block h-full w-full';
  canvas.style.imageRendering = 'pixelated';
  container.appendChild(canvas);
  return canvas;
}

interface SwirlBackend {
  resize: (width: number, height: number) => void;
  setPalette: (fromRgb: RgbBytes, toRgb: RgbBytes) => void;
  setPointer: (x: number, y: number) => void;
  clearPointer: () => void;
  setPaused: (paused: boolean, resetPointer?: boolean) => void;
  dispose: () => void;
}

function initWorkerBackend(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  fromRgb: RgbBytes,
  toRgb: RgbBytes,
  initialPaused: boolean
): SwirlBackend {
  const offscreen = canvas.transferControlToOffscreen();
  const worker = new Worker(new URL('./swirl.worker.ts', import.meta.url), {
    type: 'module',
  });

  const post = (msg: SwirlWorkerMessage) => worker.postMessage(msg);

  worker.postMessage(
    {
      type: 'init',
      canvas: offscreen,
      width,
      height,
      fromRgb,
      toRgb,
      paused: initialPaused,
    } satisfies SwirlWorkerMessage,
    [offscreen]
  );

  // Throttle high-frequency pointer updates so 250 Hz mice don't flood the worker.
  let lastPointerSent = 0;
  let pendingPointer: { x: number; y: number } | null = null;
  let pointerTimerId: ReturnType<typeof setTimeout> | null = null;

  const flushPendingPointer = () => {
    pointerTimerId = null;
    if (!pendingPointer) return;
    lastPointerSent = performance.now();
    const { x, y } = pendingPointer;
    pendingPointer = null;
    post({ type: 'pointer', x, y });
  };

  const clearPendingPointer = () => {
    pendingPointer = null;
    if (pointerTimerId !== null) {
      clearTimeout(pointerTimerId);
      pointerTimerId = null;
    }
  };

  return {
    resize: (nextW, nextH) =>
      post({ type: 'resize', width: nextW, height: nextH }),
    setPalette: (nextFrom, nextTo) =>
      post({ type: 'palette', fromRgb: nextFrom, toRgb: nextTo }),
    setPointer: (x, y) => {
      const now = performance.now();
      const remaining = FRAME_INTERVAL_MS - (now - lastPointerSent);
      if (remaining <= 0) {
        clearPendingPointer();
        lastPointerSent = now;
        post({ type: 'pointer', x, y });
      } else {
        pendingPointer = { x, y };
        if (pointerTimerId === null) {
          pointerTimerId = setTimeout(flushPendingPointer, remaining);
        }
      }
    },
    clearPointer: () => {
      clearPendingPointer();
      post({ type: 'pointerLeave' });
    },
    setPaused: (paused, resetPointer) => {
      if (resetPointer) clearPendingPointer();
      post({ type: 'pause', paused, resetPointer });
    },
    dispose: () => {
      clearPendingPointer();
      worker.terminate();
    },
  };
}

function initMainThreadBackend(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  fromRgb: RgbBytes,
  toRgb: RgbBytes,
  initialPaused: boolean
): SwirlBackend | null {
  const renderer = createSwirlRenderer(canvas);
  if (!renderer) return null;

  let paused = initialPaused;
  let rafId: number | null = null;
  let lastDrawTime: number | null = null;

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastDrawTime = null;
  };

  const tick = (now: number) => {
    rafId = null;
    if (paused) {
      lastDrawTime = null;
      return;
    }

    if (lastDrawTime === null || now - lastDrawTime >= FRAME_INTERVAL_MS) {
      const dt = lastDrawTime === null ? 0 : (now - lastDrawTime) / 1000;
      lastDrawTime = now;
      renderer.step(dt);
      renderer.drawFrame();
    }

    rafId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (paused || rafId !== null) return;
    lastDrawTime = null;
    rafId = requestAnimationFrame(tick);
  };

  renderer.setPalette(fromRgb, toRgb);
  renderer.resize(width, height);
  renderer.drawFrame();
  if (!paused) startLoop();

  return {
    resize: (nextW, nextH) => {
      renderer.resize(nextW, nextH);
      if (paused) renderer.drawFrame();
    },
    setPalette: (nextFrom, nextTo) => {
      renderer.setPalette(nextFrom, nextTo);
      if (paused) renderer.drawFrame();
    },
    setPointer: (x, y) => renderer.setPointer(x, y),
    clearPointer: () => renderer.clearPointer(),
    setPaused: (nextPaused, resetPointer) => {
      paused = nextPaused;
      if (paused) {
        stopLoop();
        if (resetPointer) {
          renderer.resetPointer();
          renderer.drawFrame();
        }
      } else {
        startLoop();
      }
    },
    dispose: stopLoop,
  };
}

export default function BackgroundSwirl() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotionMql = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );
    const finePointerMql = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    );
    const saveData = Boolean(
      (navigator as NavigatorWithConnection).connection?.saveData
    );

    const isPaused = () =>
      document.hidden || reducedMotionMql.matches || saveData;

    let colors = readThemeColors();
    const initialFromRgb = parseCssColorToRgb(colors.from, DEFAULT_RGB_FROM);
    const initialToRgb = parseCssColorToRgb(colors.to, DEFAULT_RGB_TO);

    let { width, height } = computeCanvasDimensions(
      window.innerWidth,
      window.innerHeight
    );

    // Create the canvas imperatively so React StrictMode's double effect mount
    // never calls transferControlToOffscreen() twice on the same DOM node.
    let canvas = createSwirlCanvas(container);
    let backend: SwirlBackend | null = null;

    if (
      typeof Worker !== 'undefined' &&
      typeof canvas.transferControlToOffscreen === 'function'
    ) {
      try {
        backend = initWorkerBackend(
          canvas,
          width,
          height,
          initialFromRgb,
          initialToRgb,
          isPaused()
        );
      } catch {
        canvas.remove();
        canvas = createSwirlCanvas(container);
      }
    }

    if (!backend) {
      backend = initMainThreadBackend(
        canvas,
        width,
        height,
        initialFromRgb,
        initialToRgb,
        isPaused()
      );
    }

    if (!backend) {
      canvas.remove();
      return;
    }

    const activeBackend = backend;

    const handleResize = () => {
      const next = computeCanvasDimensions(
        window.innerWidth,
        window.innerHeight
      );
      if (next.width === width && next.height === height) return;
      width = next.width;
      height = next.height;
      activeBackend.resize(width, height);
    };

    const handleMouseMove = (ev: MouseEvent) => {
      if (reducedMotionMql.matches || saveData || !finePointerMql.matches) {
        return;
      }
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      activeBackend.setPointer(ev.clientX / w, ev.clientY / h);
    };

    const handleMouseLeave = () => {
      activeBackend.clearPointer();
    };

    const syncPause = (resetPointer = false) => {
      activeBackend.setPaused(isPaused(), resetPointer);
    };

    const handleVisibilityChange = () => syncPause(false);
    const handleMotionChange = () => syncPause(reducedMotionMql.matches);

    const themeObserver = new MutationObserver(() => {
      const next = readThemeColors();
      if (next.from === colors.from && next.to === colors.to) return;

      colors = next;
      activeBackend.setPalette(
        parseCssColorToRgb(colors.from, DEFAULT_RGB_FROM),
        parseCssColorToRgb(colors.to, DEFAULT_RGB_TO)
      );
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotionMql.addEventListener('change', handleMotionChange);

    return () => {
      themeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionMql.removeEventListener('change', handleMotionChange);
      activeBackend.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 block h-full w-full pointer-events-none bg-(--primary-to) contain-strict"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 50% at 30% 40%, color-mix(in srgb, var(--primary-from) 65%, transparent), transparent 70%), radial-gradient(ellipse 55% 60% at 70% 60%, color-mix(in srgb, var(--primary-from) 55%, transparent), transparent 70%)',
      }}
    />
  );
}
