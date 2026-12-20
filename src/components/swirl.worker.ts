import {
  createCpuBudgetGovernor,
  fpsToFrameIntervalMs,
  type SwirlFpsTier,
} from './swirlFps.ts';
import {
  createSwirlRenderer,
  type RgbBytes,
  type SwirlRenderer,
} from './swirlRenderer.ts';

export type SwirlWorkerMessage =
  | {
      type: 'init';
      canvas: OffscreenCanvas;
      width: number;
      height: number;
      fromRgb: RgbBytes;
      toRgb: RgbBytes;
      paused: boolean;
      targetFps: SwirlFpsTier;
    }
  | { type: 'resize'; width: number; height: number }
  | { type: 'palette'; fromRgb: RgbBytes; toRgb: RgbBytes }
  | { type: 'pointer'; x: number; y: number }
  | { type: 'pointerLeave' }
  | { type: 'fps'; targetFps: SwirlFpsTier }
  | { type: 'pause'; paused: boolean; resetPointer?: boolean };

const hasRaf = typeof requestAnimationFrame === 'function';

let renderer: SwirlRenderer | null = null;
let governor = createCpuBudgetGovernor();
let policyTargetFps: SwirlFpsTier = 30;
let paused = false;
let lastDrawTime: number | null = null;
let rafId: number | null = null;
let timeoutId: ReturnType<typeof setTimeout> | null = null;

const getActiveIntervalMs = () =>
  fpsToFrameIntervalMs(governor.getEffectiveFps(policyTargetFps));

const cancelScheduled = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (timeoutId !== null) {
    clearTimeout(timeoutId);
    timeoutId = null;
  }
  lastDrawTime = null;
};

const scheduleNext = () => {
  if (paused || !renderer) return;
  if (hasRaf) {
    rafId = requestAnimationFrame(tick);
  } else {
    timeoutId = setTimeout(
      () => tick(performance.now()),
      getActiveIntervalMs()
    );
  }
};

const tick = (now: number) => {
  rafId = null;
  timeoutId = null;
  if (paused || !renderer) {
    lastDrawTime = null;
    return;
  }

  if (lastDrawTime === null || now - lastDrawTime >= getActiveIntervalMs()) {
    const dt = lastDrawTime === null ? 0 : (now - lastDrawTime) / 1000;
    lastDrawTime = now;
    const renderStart = performance.now();
    renderer.step(dt);
    renderer.drawFrame();
    governor.recordFrame(performance.now() - renderStart, policyTargetFps, now);
  }

  scheduleNext();
};

const startLoop = () => {
  if (paused || !renderer || rafId !== null || timeoutId !== null) return;
  lastDrawTime = null;
  scheduleNext();
};

self.addEventListener('message', (ev: MessageEvent<SwirlWorkerMessage>) => {
  const msg = ev.data;

  switch (msg.type) {
    case 'init': {
      cancelScheduled();
      governor = createCpuBudgetGovernor();
      policyTargetFps = msg.targetFps;
      renderer = createSwirlRenderer(msg.canvas);
      if (!renderer) return;
      renderer.setPalette(msg.fromRgb, msg.toRgb);
      renderer.resize(msg.width, msg.height);
      renderer.drawFrame();
      paused = msg.paused;
      if (!paused) startLoop();
      return;
    }
    case 'resize': {
      if (!renderer) return;
      renderer.resize(msg.width, msg.height);
      governor.onResize();
      if (paused) renderer.drawFrame();
      return;
    }
    case 'palette': {
      if (!renderer) return;
      renderer.setPalette(msg.fromRgb, msg.toRgb);
      if (paused) renderer.drawFrame();
      return;
    }
    case 'pointer': {
      renderer?.setPointer(msg.x, msg.y);
      return;
    }
    case 'pointerLeave': {
      renderer?.clearPointer();
      return;
    }
    case 'fps': {
      policyTargetFps = msg.targetFps;
      return;
    }
    case 'pause': {
      paused = msg.paused;
      if (paused) {
        cancelScheduled();
        if (msg.resetPointer && renderer) {
          renderer.resetPointer();
          renderer.drawFrame();
        }
      } else {
        governor.onResume();
        startLoop();
      }
      return;
    }
  }
});
