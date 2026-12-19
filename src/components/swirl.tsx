import { useEffect, useRef } from 'react';

type RgbBytes = [number, number, number];

const PIXEL_SIZE = 4;
const MAX_CANVAS_DIM = 640;
const MIN_CANVAS_DIM = 96;
const TILE_SIZE = 10;
const BAND_COUNT = 4;
const BAYER_SIZE = 4;
const BAYER_MASK = BAYER_SIZE - 1;
const DITHER_SPREAD = 0.55;
const HALF_SPREAD = DITHER_SPREAD * 0.5;
const FRAME_INTERVAL_MS = 30; // Locks cleanly to 30 FPS on 60/120 Hz displays
const LOOP_PERIOD_SEC = 360; // lcm(24, 18, 30)
const TWO_PI = Math.PI * 2;
const INV_TWO_ORB_SIGMA_SQ = 1 / (2 * 0.125 * 0.125);

const DEFAULT_COLOR_FROM = '#9f64a6';
const DEFAULT_COLOR_TO = '#2e64ae';
const DEFAULT_RGB_FROM: RgbBytes = [159, 100, 166];
const DEFAULT_RGB_TO: RgbBytes = [46, 100, 174];

const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BAYER_OFFSETS = Float32Array.from(
  BAYER_4X4,
  (v) => ((v + 0.5) / 16 - 0.5) * DITHER_SPREAD
);

const IS_LITTLE_ENDIAN =
  new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;

function packRgb(r: number, g: number, b: number): number {
  if (IS_LITTLE_ENDIAN) {
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }
  return ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
}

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

function buildPalette(fromCss: string, toCss: string): Uint32Array {
  const fromRgb = parseCssColorToRgb(fromCss, DEFAULT_RGB_FROM);
  const toRgb = parseCssColorToRgb(toCss, DEFAULT_RGB_TO);
  const u32 = new Uint32Array(BAND_COUNT);

  for (let i = 0; i < BAND_COUNT; i++) {
    const t = i / (BAND_COUNT - 1);
    const rv = toRgb[0] + (fromRgb[0] - toRgb[0]) * t;
    const gv = toRgb[1] + (fromRgb[1] - toRgb[1]) * t;
    const bv = toRgb[2] + (fromRgb[2] - toRgb[2]) * t;
    u32[i] = packRgb(Math.round(rv), Math.round(gv), Math.round(bv));
  }

  return u32;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = x <= e0 ? 0 : x >= e1 ? 1 : (x - e0) / (e1 - e0);
  return t * t * (3 - 2 * t);
}

function conicPhase(px: number, py: number, fromTurns: number): number {
  const u = Math.atan2(px, -py) / TWO_PI - fromTurns;
  return u - Math.floor(u);
}

export default function BackgroundSwirl() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reducedMotionMql = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );
    const finePointerMql = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    );

    let colors = readThemeColors();
    let palette = buildPalette(colors.from, colors.to);

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let outImg: ImageData | null = null;
    let out32: Uint32Array | null = null;
    let grid: Float32Array | null = null;

    let rafId: number | null = null;
    let elapsed = 0;
    let lastDrawTime: number | null = null;

    let hasPointer = false;
    let targetMouseX = 0.5;
    let targetMouseY = 0.5;
    let currentMouseX = 0.5;
    let currentMouseY = 0.5;
    let targetMouseAlpha = 0;
    let currentMouseAlpha = 0;

    const drawFrame = () => {
      if (!outImg || !out32 || !grid) return;

      const vmax = Math.max(width, height);
      const ax = width / vmax;
      const ay = height / vmax;

      const a1 = elapsed * (TWO_PI / 24);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);

      const a2 = -elapsed * (TWO_PI / 18);
      const c2 = Math.cos(a2);
      const s2 = Math.sin(a2);

      const a3 = elapsed * (TWO_PI / 30);
      const c3 = Math.cos(a3);
      const s3 = Math.sin(a3);

      const mpx = (currentMouseX - 0.5) * ax;
      const mpy = (currentMouseY - 0.5) * ay;
      const mouseStrength = 0.65 * currentMouseAlpha;

      // Pass 1: evaluate continuous floating-point swirl field on coarse grid
      for (let gy = 0; gy < rows; gy++) {
        const py = (Math.min(gy * TILE_SIZE, height) / height - 0.5) * ay;
        const rowOff = gy * cols;

        for (let gx = 0; gx < cols; gx++) {
          const px = (Math.min(gx * TILE_SIZE, width) / width - 0.5) * ax;

          // Layer 1 (24s CW)
          const p1x = px * c1 + py * s1;
          const p1y = -px * s1 + py * c1;
          const r1 = Math.sqrt(p1x * p1x + p1y * p1y);
          const u1 = conicPhase(p1x, p1y, 0);
          let g1 = smoothstep(0, 0.4, u1) * (1 - smoothstep(0.6, 1, u1));
          g1 = 0.6 + (g1 - 0.6) * smoothstep(0, 0.24, r1);
          const l1 = g1 * (1 - smoothstep(0.62, 0.86, r1)) * 0.62;

          // Layer 2 (18s CCW, off-center)
          const p2x = px * c2 + py * s2;
          const p2y = -px * s2 + py * c2;
          const c2x = p2x + 0.13;
          const c2y = p2y - 0.13;
          const u2 = conicPhase(c2x, c2y, 0.25);
          let g2 = smoothstep(0, 0.3, u2) * (1 - smoothstep(0.3, 0.6, u2));
          g2 =
            0.3 +
            (g2 - 0.3) * smoothstep(0, 0.24, Math.sqrt(c2x * c2x + c2y * c2y));
          const l2 =
            g2 *
            (1 - smoothstep(0.52, 0.76, Math.sqrt(p2x * p2x + p2y * p2y))) *
            0.52;

          // Layer 3 (30s CW, off-center)
          const p3x = px * c3 + py * s3;
          const p3y = -px * s3 + py * c3;
          const c3x = p3x - 0.11;
          const c3y = p3y + 0.11;
          const u3 = conicPhase(c3x, c3y, 0.5);
          let g3 =
            smoothstep(0, 0.2, u3) * (1 - smoothstep(0.2, 0.4, u3)) +
            smoothstep(0.4, 0.6, u3) * (1 - smoothstep(0.6, 0.8, u3));
          g3 =
            0.4 +
            (g3 - 0.4) * smoothstep(0, 0.24, Math.sqrt(c3x * c3x + c3y * c3y));
          const l3 =
            g3 *
            (1 - smoothstep(0.42, 0.66, Math.sqrt(p3x * p3x + p3y * p3y))) *
            0.48;

          // Layer 4 (cursor orb)
          let l4 = 0;
          if (mouseStrength > 0.002) {
            const dmx = px - mpx;
            const dmy = py - mpy;
            l4 =
              Math.exp(-(dmx * dmx + dmy * dmy) * INV_TWO_ORB_SIGMA_SQ) *
              mouseStrength;
          }

          const raw = 1 - (1 - l1) * (1 - l2) * (1 - l3) * (1 - l4);
          const norm = raw <= 0.12 ? 0 : raw >= 0.88 ? 1 : (raw - 0.12) / 0.76;
          grid[rowOff + gx] = norm * (BAND_COUNT - 1) + 0.5;
        }
      }

      // Pass 2: rasterize with flat-tile fast path and ordered 4x4 Bayer dithering
      const maxBand = BAND_COUNT - 1;

      for (let gy = 0; gy < rows - 1; gy++) {
        const y0 = gy * TILE_SIZE;
        const y1 = Math.min(y0 + TILE_SIZE, height);
        const th = y1 - y0;
        const invH = 1 / th;
        const r0 = gy * cols;
        const r1 = r0 + cols;

        for (let gx = 0; gx < cols - 1; gx++) {
          const x0 = gx * TILE_SIZE;
          const x1 = Math.min(x0 + TILE_SIZE, width);
          const tw = x1 - x0;
          const invW = 1 / tw;

          const v00 = grid[r0 + gx];
          const v10 = grid[r0 + gx + 1];
          const v01 = grid[r1 + gx];
          const v11 = grid[r1 + gx + 1];

          const minV = Math.min(v00, v10, v01, v11);
          const maxV = Math.max(v00, v10, v01, v11);
          const bMin = Math.min(
            maxBand,
            Math.max(0, Math.floor(minV - HALF_SPREAD))
          );
          const bMax = Math.min(
            maxBand,
            Math.max(0, Math.floor(maxV + HALF_SPREAD))
          );

          if (bMin === bMax) {
            const col = palette[bMin];
            for (let y = y0; y < y1; y++) {
              const rowStart = y * width + x0;
              out32.fill(col, rowStart, rowStart + tw);
            }
            continue;
          }

          for (let dy = 0; dy < th; dy++) {
            const y = y0 + dy;
            const bRow = (y & BAYER_MASK) * BAYER_SIZE;
            const fy = (dy + 0.5) * invH;
            const vl = v00 + (v01 - v00) * fy;
            const vr = v10 + (v11 - v10) * fy;
            const dv = (vr - vl) * invW;
            let v = vl + dv * 0.5;
            let idx = y * width + x0;

            for (let x = x0; x < x1; x++, idx++, v += dv) {
              const d = Math.floor(v + BAYER_OFFSETS[bRow + (x & BAYER_MASK)]);
              out32[idx] = palette[d < 0 ? 0 : d > maxBand ? maxBand : d];
            }
          }
        }
      }

      ctx.putImageData(outImg, 0, 0);
    };

    const resize = () => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const baseScale = 1 / PIXEL_SIZE;
      const scale = Math.min(baseScale, MAX_CANVAS_DIM / Math.max(w, h));
      const nextW = Math.max(MIN_CANVAS_DIM, Math.round(w * scale));
      const nextH = Math.max(MIN_CANVAS_DIM, Math.round(h * scale));

      if (nextW !== width || nextH !== height) {
        canvas.width = nextW;
        canvas.height = nextH;
        width = nextW;
        height = nextH;
        cols = Math.ceil(width / TILE_SIZE) + 1;
        rows = Math.ceil(height / TILE_SIZE) + 1;
        outImg = ctx.createImageData(width, height);
        out32 = new Uint32Array(outImg.data.buffer);
        grid = new Float32Array(cols * rows);
      }

      if (rafId === null) {
        drawFrame();
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastDrawTime = null;
    };

    const tick = (now: number) => {
      rafId = null;
      if (document.hidden || reducedMotionMql.matches) {
        lastDrawTime = null;
        return;
      }

      if (lastDrawTime === null || now - lastDrawTime >= FRAME_INTERVAL_MS) {
        const dt =
          lastDrawTime === null
            ? 0
            : Math.min((now - lastDrawTime) / 1000, 0.1);
        lastDrawTime = now;
        elapsed = (elapsed + dt) % LOOP_PERIOD_SEC;

        const posFactor = 1 - Math.exp(-dt * 14);
        const alphaFactor = 1 - Math.exp(-dt * 10);
        currentMouseX += (targetMouseX - currentMouseX) * posFactor;
        currentMouseY += (targetMouseY - currentMouseY) * posFactor;
        currentMouseAlpha +=
          (targetMouseAlpha - currentMouseAlpha) * alphaFactor;

        drawFrame();
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null || document.hidden || reducedMotionMql.matches) {
        return;
      }
      lastDrawTime = null;
      rafId = requestAnimationFrame(tick);
    };

    const syncMotionPreference = () => {
      if (reducedMotionMql.matches) {
        stopLoop();
        hasPointer = false;
        currentMouseAlpha = 0;
        targetMouseAlpha = 0;
        drawFrame();
      } else {
        startLoop();
      }
    };

    const handleMouseMove = (ev: MouseEvent) => {
      if (reducedMotionMql.matches || !finePointerMql.matches) return;

      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = ev.clientX / w;
      const ny = ev.clientY / h;

      targetMouseX = nx;
      targetMouseY = ny;
      targetMouseAlpha = 1;

      if (!hasPointer) {
        hasPointer = true;
        currentMouseX = nx;
        currentMouseY = ny;
      }
    };

    const handleMouseLeave = () => {
      targetMouseAlpha = 0;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const themeObserver = new MutationObserver(() => {
      const next = readThemeColors();
      if (next.from === colors.from && next.to === colors.to) return;

      colors = next;
      palette = buildPalette(colors.from, colors.to);
      if (rafId === null) {
        drawFrame();
      }
    });

    resize();
    drawFrame();
    startLoop();

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotionMql.addEventListener('change', syncMotionPreference);

    return () => {
      stopLoop();
      themeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionMql.removeEventListener('change', syncMotionPreference);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 block h-full w-full pointer-events-none bg-(--primary-to) contain-strict"
      style={{
        imageRendering: 'pixelated',
        backgroundImage:
          'radial-gradient(ellipse 65% 50% at 30% 40%, color-mix(in srgb, var(--primary-from) 65%, transparent), transparent 70%), radial-gradient(ellipse 55% 60% at 70% 60%, color-mix(in srgb, var(--primary-from) 55%, transparent), transparent 70%)',
      }}
    />
  );
}
