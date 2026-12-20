import { useEffect, useRef } from 'react';
import {
  CURSOR_BOOST_HOLD_MS,
  createCpuBudgetGovernor,
  fpsToFrameIntervalMs,
  resolveSwirlFpsProfile,
  type BatteryManagerLike,
  type BatteryState,
  type CpuPressureState,
  type NavigatorWithCapabilities,
  type PressureObserverConstructorLike,
  type PressureObserverLike,
  type SwirlFpsProfile,
  type SwirlFpsTier,
} from './swirlFps.ts';
import {
  computeCanvasDimensions,
  createSwirlRenderer,
  DEFAULT_COLOR_FROM,
  DEFAULT_COLOR_TO,
  DEFAULT_RGB_FROM,
  DEFAULT_RGB_TO,
  type RgbBytes,
} from './swirlRenderer.ts';
import type { SwirlWorkerMessage } from './swirl.worker.ts';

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
  setTargetFps: (fps: SwirlFpsTier) => void;
  setPaused: (paused: boolean, resetPointer?: boolean) => void;
  dispose: () => void;
}

function initWorkerBackend(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  fromRgb: RgbBytes,
  toRgb: RgbBytes,
  initialPaused: boolean,
  initialTargetFps: SwirlFpsTier
): SwirlBackend {
  const offscreen = canvas.transferControlToOffscreen();
  const worker = new Worker(new URL('./swirl.worker.ts', import.meta.url), {
    type: 'module',
  });

  const post = (msg: SwirlWorkerMessage) => worker.postMessage(msg);

  let currentFps: SwirlFpsTier = initialTargetFps;
  let currentIntervalMs = fpsToFrameIntervalMs(initialTargetFps);

  worker.postMessage(
    {
      type: 'init',
      canvas: offscreen,
      width,
      height,
      fromRgb,
      toRgb,
      paused: initialPaused,
      targetFps: initialTargetFps,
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
      const remaining = currentIntervalMs - (now - lastPointerSent);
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
    setTargetFps: (nextFps) => {
      if (nextFps === currentFps) return;
      currentFps = nextFps;
      currentIntervalMs = fpsToFrameIntervalMs(nextFps);
      post({ type: 'fps', targetFps: nextFps });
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
  initialPaused: boolean,
  initialTargetFps: SwirlFpsTier
): SwirlBackend | null {
  const renderer = createSwirlRenderer(canvas);
  if (!renderer) return null;

  const governor = createCpuBudgetGovernor();
  let policyTargetFps: SwirlFpsTier = initialTargetFps;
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

    const activeIntervalMs = fpsToFrameIntervalMs(
      governor.getEffectiveFps(policyTargetFps)
    );
    if (lastDrawTime === null || now - lastDrawTime >= activeIntervalMs) {
      const dt = lastDrawTime === null ? 0 : (now - lastDrawTime) / 1000;
      lastDrawTime = now;
      const renderStart = performance.now();
      renderer.step(dt);
      renderer.drawFrame();
      governor.recordFrame(
        performance.now() - renderStart,
        policyTargetFps,
        now
      );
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
      governor.onResize();
      if (paused) renderer.drawFrame();
    },
    setPalette: (nextFrom, nextTo) => {
      renderer.setPalette(nextFrom, nextTo);
      if (paused) renderer.drawFrame();
    },
    setPointer: (x, y) => renderer.setPointer(x, y),
    clearPointer: () => renderer.clearPointer(),
    setTargetFps: (nextFps) => {
      policyTargetFps = nextFps;
    },
    setPaused: (nextPaused, resetPointer) => {
      paused = nextPaused;
      if (paused) {
        stopLoop();
        if (resetPointer) {
          renderer.resetPointer();
          renderer.drawFrame();
        }
      } else {
        governor.onResume();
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
    const nav = navigator as NavigatorWithCapabilities;
    const connection = nav.connection;
    const isSaveData = () => Boolean(connection?.saveData);

    const isPaused = () =>
      document.hidden || reducedMotionMql.matches || isSaveData();

    let disposed = false;
    let batteryState: BatteryState | null = null;
    let pressureState: CpuPressureState | null = null;
    let isMainThreadFallback = false;
    let cursorBoostActive = false;
    let cursorBoostTimerId: ReturnType<typeof setTimeout> | null = null;
    const hardwareConcurrency = navigator.hardwareConcurrency;
    const deviceMemory = nav.deviceMemory;

    const computeProfile = (): SwirlFpsProfile =>
      resolveSwirlFpsProfile({
        finePointer: finePointerMql.matches,
        hardwareConcurrency,
        deviceMemory,
        battery: batteryState,
        cpuPressure: pressureState,
        isMainThreadFallback,
      });

    let currentProfile = computeProfile();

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
          isPaused(),
          currentProfile.ambientFps
        );
      } catch {
        canvas.remove();
        canvas = createSwirlCanvas(container);
      }
    }

    if (!backend) {
      isMainThreadFallback = true;
      currentProfile = computeProfile();
      backend = initMainThreadBackend(
        canvas,
        width,
        height,
        initialFromRgb,
        initialToRgb,
        isPaused(),
        currentProfile.ambientFps
      );
    }

    if (!backend) {
      canvas.remove();
      return;
    }

    const activeBackend = backend;

    const clearCursorBoost = () => {
      cursorBoostActive = false;
      if (cursorBoostTimerId !== null) {
        clearTimeout(cursorBoostTimerId);
        cursorBoostTimerId = null;
      }
    };

    const syncFps = () => {
      currentProfile = computeProfile();
      if (currentProfile.boostFps <= currentProfile.ambientFps) {
        clearCursorBoost();
      }
      const nextFps = cursorBoostActive
        ? currentProfile.boostFps
        : currentProfile.ambientFps;
      activeBackend.setTargetFps(nextFps);
    };

    const activateCursorBoost = () => {
      if (currentProfile.boostFps <= currentProfile.ambientFps) return;
      if (!cursorBoostActive) {
        cursorBoostActive = true;
        activeBackend.setTargetFps(currentProfile.boostFps);
      }
      if (cursorBoostTimerId !== null) {
        clearTimeout(cursorBoostTimerId);
      }
      cursorBoostTimerId = setTimeout(() => {
        cursorBoostTimerId = null;
        cursorBoostActive = false;
        activeBackend.setTargetFps(currentProfile.ambientFps);
      }, CURSOR_BOOST_HOLD_MS);
    };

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
      if (isPaused() || !finePointerMql.matches) {
        return;
      }
      activateCursorBoost();
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      activeBackend.setPointer(ev.clientX / w, ev.clientY / h);
    };

    const handleMouseLeave = () => {
      activeBackend.clearPointer();
    };

    const syncPause = (resetPointer = false) => {
      const paused = isPaused();
      if (paused) {
        clearCursorBoost();
        activeBackend.setTargetFps(currentProfile.ambientFps);
      }
      activeBackend.setPaused(paused, resetPointer);
    };

    const handleVisibilityChange = () => syncPause(false);
    const handleMotionChange = () => syncPause(reducedMotionMql.matches);
    const handleConnectionChange = () => syncPause(isSaveData());
    const handlePointerMediaChange = () => {
      syncFps();
      if (!finePointerMql.matches) {
        activeBackend.clearPointer();
      }
    };

    let batteryManager: BatteryManagerLike | null = null;
    const handleBatteryChange = () => {
      if (!batteryManager) return;
      batteryState = {
        charging: batteryManager.charging,
        level: batteryManager.level,
      };
      syncFps();
    };
    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((battery) => {
          if (disposed) return;
          batteryManager = battery;
          handleBatteryChange();
          battery.addEventListener('chargingchange', handleBatteryChange);
          battery.addEventListener('levelchange', handleBatteryChange);
        })
        .catch(() => {});
    }

    let pressureObserver: PressureObserverLike | null = null;
    const PressureObserverCtor = (
      globalThis as { PressureObserver?: PressureObserverConstructorLike }
    ).PressureObserver;
    if (typeof PressureObserverCtor === 'function') {
      try {
        pressureObserver = new PressureObserverCtor((records) => {
          const latest = records[records.length - 1];
          if (!latest || latest.state === pressureState) return;
          pressureState = latest.state;
          syncFps();
        });
        pressureObserver
          .observe('cpu', { sampleInterval: 1000 })
          .catch(() => {});
      } catch {
        pressureObserver = null;
      }
    }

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
    finePointerMql.addEventListener('change', handlePointerMediaChange);
    connection?.addEventListener?.('change', handleConnectionChange);

    return () => {
      disposed = true;
      clearCursorBoost();
      themeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionMql.removeEventListener('change', handleMotionChange);
      finePointerMql.removeEventListener('change', handlePointerMediaChange);
      connection?.removeEventListener?.('change', handleConnectionChange);
      if (batteryManager) {
        batteryManager.removeEventListener(
          'chargingchange',
          handleBatteryChange
        );
        batteryManager.removeEventListener('levelchange', handleBatteryChange);
      }
      try {
        pressureObserver?.disconnect();
      } catch {
        // Ignore disconnect errors from partial implementations
      }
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
