import { useState, useEffect, type RefObject } from 'react';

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

    let intersectionObserver: IntersectionObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let observedTarget: Element | null = null;
    let lastHeaderHeight = -1;

    const readHeaderHeight = () => {
      const header = headerRef.current;
      return header ? Math.ceil(header.getBoundingClientRect().height) : 0;
    };

    const setupIntersectionObserver = (
      target: Element,
      headerHeight: number
    ) => {
      if (typeof IntersectionObserver === 'undefined') return;

      intersectionObserver?.disconnect();
      lastHeaderHeight = headerHeight;

      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry) return;
          const rootTop = entry.rootBounds
            ? entry.rootBounds.top
            : headerHeight;
          const nextScrolled = entry.boundingClientRect.top <= rootTop;
          setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
        },
        {
          rootMargin: `-${headerHeight}px 0px 0px 0px`,
          threshold: [0, 1],
        }
      );

      intersectionObserver.observe(target);
    };

    const observeTarget = (target: Element) => {
      observedTarget = target;
      setupIntersectionObserver(target, readHeaderHeight());

      const header = headerRef.current;
      if (header && typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver((entries) => {
          if (!observedTarget) return;
          const blockSize = entries[0]?.borderBoxSize?.[0]?.blockSize;
          const nextHeight =
            typeof blockSize === 'number'
              ? Math.ceil(blockSize)
              : readHeaderHeight();
          if (nextHeight !== lastHeaderHeight) {
            setupIntersectionObserver(observedTarget, nextHeight);
          }
        });
        resizeObserver.observe(header);
      }
    };

    const initialTarget = document.getElementById(targetId);
    if (initialTarget) {
      observeTarget(initialTarget);
    } else if (typeof MutationObserver !== 'undefined') {
      // Wait for lazily split route content to mount before observing.
      const root = document.getElementById('main-content') ?? document.body;
      mutationObserver = new MutationObserver(() => {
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
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [headerRef, targetId]);

  return {
    isMobile,
    isScrolled: Boolean(targetId) && scrolled,
  };
}
