import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

const HUD_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-';

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useInViewOnce<T extends HTMLElement>(
  ref: RefObject<T | null>,
  rootMargin = '0px 0px -8% 0px'
): boolean {
  const [inView, setInView] = useState(() => getPrefersReducedMotion());

  useEffect(() => {
    if (inView) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      const raf = requestAnimationFrame(() => setInView(true));
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, ref, rootMargin]);

  return inView;
}

export function ScrambleText({
  text,
  className = '',
  durationMs = 700,
  replayOnHover = false,
}: {
  text: string;
  className?: string;
  durationMs?: number;
  replayOnHover?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(ref, '0px');
  const [runId, setRunId] = useState(0);
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!inView || getPrefersReducedMotion()) {
      const raf = requestAnimationFrame(() => setDisplay(text));
      return () => cancelAnimationFrame(raf);
    }

    let frameId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      const lockedCount = Math.floor(progress * text.length);

      let out = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (i < lockedCount || ch === ' ' || ch === '\n') {
          out += ch;
        } else {
          const idx = Math.floor(
            (i * 17 + now * 0.045 + runId * 7) % HUD_GLYPHS.length
          );
          out += HUD_GLYPHS[idx];
        }
      }

      setDisplay(out);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [inView, text, durationMs, runId]);

  return (
    <span
      ref={ref}
      className={className}
      onMouseEnter={replayOnHover ? () => setRunId((n) => n + 1) : undefined}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{display}</span>
    </span>
  );
}

export function AnimatedCounter({
  value,
  suffix = '',
  durationMs = 950,
  className = '',
}: {
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(ref, '0px');
  const [current, setCurrent] = useState(() =>
    getPrefersReducedMotion() ? value : 0
  );

  useEffect(() => {
    if (!inView) return;
    if (getPrefersReducedMotion()) {
      const raf = requestAnimationFrame(() => setCurrent(value));
      return () => cancelAnimationFrame(raf);
    }

    let frameId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setCurrent(Math.round(eased * value));
      if (t < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [inView, value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {current}
      {suffix}
    </span>
  );
}

export function RevealBlock({
  children,
  className = '',
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewOnce(ref);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform motion-reduce:transition-none ${
        inView
          ? 'translate-y-0 opacity-100 blur-0'
          : 'translate-y-6 opacity-0 blur-[2px] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:blur-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function RotatingTelemetryLine({
  items,
  intervalMs = 3400,
  className = '',
}: {
  items: string[];
  intervalMs?: number;
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1 || getPrefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [items.length, intervalMs]);

  const activeText = items[index % items.length] ?? '';

  return (
    <span
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 overflow-hidden ${className}`}
    >
      <span key={`${index}-${activeText}`} className="f16-ticker-item">
        {activeText}
      </span>
      <span
        aria-hidden="true"
        className="f16-hud-caret inline-block h-3.5 w-1.5 bg-emerald-400"
      />
    </span>
  );
}

export function TelemetryMarquee({ items }: { items: string[] }) {
  const duplicated = [...items, ...items];

  return (
    <div
      aria-hidden="true"
      className="f16-marquee relative overflow-hidden border-y border-zinc-800/90 bg-zinc-950/90 py-3 text-zinc-300 backdrop-blur-md"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-linear-to-r from-zinc-950 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-linear-to-l from-zinc-950 to-transparent" />
      <div className="f16-marquee-track flex w-max items-center gap-8 font-mono text-[11px] font-semibold tracking-[0.22em] uppercase">
        {duplicated.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="inline-flex items-center gap-8 whitespace-nowrap"
          >
            <span>{item}</span>
            <span className="h-1 w-1 rounded-full bg-emerald-400/70" />
          </span>
        ))}
      </div>
    </div>
  );
}
