import { useState, useEffect, type RefObject } from 'react';

function subscribeScrollPastTarget(
  headerRef: RefObject<HTMLElement | null>,
  targetId: string,
  onScrolledChange: (scrolled: boolean) => void
): () => void {
  let disposed = false;
  let intersectionObserver: IntersectionObserver | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let observedTarget: Element | null = null;
  let lastHeaderHeight = -1;
  let lastViewportHeight = -1;

  const readHeaderHeight = () => {
    const header = headerRef.current;
    return header ? Math.ceil(header.getBoundingClientRect().height) : 0;
  };

  const setupIntersectionObserver = (
    target: Element,
    headerHeight: number,
    viewportHeight: number
  ) => {
    if (disposed || typeof IntersectionObserver === 'undefined') return;

    intersectionObserver?.disconnect();
    intersectionObserver = null;
    lastHeaderHeight = headerHeight;
    lastViewportHeight = viewportHeight;

    // Shrink the root to the header strip [0, headerHeight] so crossing the
    // sticky header bottom flips intersection regardless of target height.
    const effectiveBand = Math.max(1, headerHeight);
    const bottomMargin = Math.max(0, viewportHeight - effectiveBand);

    intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (disposed) return;
        const entry = entries[entries.length - 1];
        if (!entry) return;
        onScrolledChange(entry.boundingClientRect.top <= headerHeight);
      },
      {
        rootMargin: `0px 0px -${bottomMargin}px 0px`,
        threshold: 0,
      }
    );

    intersectionObserver.observe(target);
  };

  const handleViewportResize = () => {
    if (disposed || !observedTarget) return;
    const nextViewportHeight = window.innerHeight;
    if (nextViewportHeight !== lastViewportHeight) {
      setupIntersectionObserver(
        observedTarget,
        lastHeaderHeight,
        nextViewportHeight
      );
    }
  };

  const observeTarget = (target: Element) => {
    if (disposed || observedTarget === target) return;

    observedTarget = target;
    const header = headerRef.current;
    setupIntersectionObserver(target, readHeaderHeight(), window.innerHeight);

    resizeObserver?.disconnect();
    resizeObserver = null;
    if (header && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        if (disposed || !observedTarget) return;
        const blockSize = entries[0]?.borderBoxSize?.[0]?.blockSize;
        const nextHeaderHeight =
          typeof blockSize === 'number'
            ? Math.ceil(blockSize)
            : readHeaderHeight();
        if (nextHeaderHeight !== lastHeaderHeight) {
          setupIntersectionObserver(
            observedTarget,
            nextHeaderHeight,
            window.innerHeight
          );
        }
      });
      resizeObserver.observe(header);
    }
  };

  window.addEventListener('resize', handleViewportResize, {
    passive: true,
  });

  const initialTarget = document.getElementById(targetId);
  if (initialTarget) {
    observeTarget(initialTarget);
  } else if (typeof MutationObserver !== 'undefined') {
    // Wait for lazily split route content to mount before observing.
    const root = document.getElementById('main-content') ?? document.body;
    mutationObserver = new MutationObserver(() => {
      if (disposed) return;
      const target = document.getElementById(targetId);
      if (target) {
        mutationObserver?.disconnect();
        mutationObserver = null;
        observeTarget(target);
      }
    });
    mutationObserver.observe(root, { childList: true, subtree: true });
  }

  return () => {
    disposed = true;
    observedTarget = null;
    window.removeEventListener('resize', handleViewportResize);
    intersectionObserver?.disconnect();
    intersectionObserver = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    mutationObserver?.disconnect();
    mutationObserver = null;
  };
}

export function useScrollAndWidth(
  headerRef: RefObject<HTMLElement | null>,
  targetId?: string,
  mobileBreakpoint = 1024
) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined'
      ? !window.matchMedia(`(min-width: ${mobileBreakpoint}px)`).matches
      : false
  );
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mql = window.matchMedia(`(min-width: ${mobileBreakpoint}px)`);
    const updateMobile = () => {
      setIsMobile(!mql.matches);
    };

    updateMobile();
    mql.addEventListener('change', updateMobile);
    return () => mql.removeEventListener('change', updateMobile);
  }, [mobileBreakpoint]);

  useEffect(() => {
    if (!targetId || typeof window === 'undefined') return;

    return subscribeScrollPastTarget(headerRef, targetId, (nextScrolled) => {
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
    });
  }, [headerRef, targetId]);

  return {
    isMobile,
    isScrolled: Boolean(targetId) && scrolled,
  };
}
