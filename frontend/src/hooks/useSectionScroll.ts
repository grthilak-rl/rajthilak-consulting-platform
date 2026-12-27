import { useEffect } from 'react';
import '../styles/section-scroll.css';

const ROOT_CLASS = 'section-scroll';
const SECTION_SELECTOR = '.page-transition > *';
// Controls that use the arrow keys themselves.
const ARROW_KEY_CONTROLS =
  'input, textarea, select, audio, video, [contenteditable]:not([contenteditable="false"])';
// Fraction of the screen to move when a section is taller than the viewport.
const PARTIAL_STEP = 0.8;
// Fallback for browsers without the scrollend event.
const SCROLL_TIMEOUT_MS = 1000;

/** Turns on scroll-snap sections and Up/Down arrow navigation while mounted and enabled. */
export default function useSectionScroll(enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const root = document.documentElement;
    root.classList.add(ROOT_CLASS);

    // Destination of the scroll in progress, so quick presses build on it
    // instead of on a position halfway through the animation.
    let pendingY: number | null = null;
    let timer: number | undefined;

    const clearPending = () => {
      pendingY = null;
      window.clearTimeout(timer);
    };

    const scrollBehavior = (): ScrollBehavior =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

    const scrollPageTo = (y: number) => {
      const maxY = root.scrollHeight - window.innerHeight;
      const target = Math.max(0, Math.min(y, maxY));
      clearPending();
      if (Math.abs(target - window.scrollY) < 1) return;
      pendingY = target;
      timer = window.setTimeout(clearPending, SCROLL_TIMEOUT_MS);
      window.scrollTo({ top: target, behavior: scrollBehavior() });
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest(ARROW_KEY_CONTROLS)) return;
      if (document.querySelector('.mobile-menu')) return;

      const sections = Array.from(document.querySelectorAll<HTMLElement>(SECTION_SELECTOR));
      const down = event.key === 'ArrowDown';
      const viewport = window.innerHeight;
      const y = pendingY ?? window.scrollY;
      const tops = sections.map((el) => el.getBoundingClientRect().top + window.scrollY);

      let index = 0;
      tops.forEach((top, i) => {
        if (top <= y + 2) index = i;
      });
      const section = sections[index];
      const top = tops[index];
      if (!section || top === undefined) return;

      event.preventDefault();
      // A held key moves one stop at a time.
      if (event.repeat && pendingY !== null) return;

      const step = viewport * PARTIAL_STEP;

      // Short screens: scroll inside the section before leaving it.
      if (getComputedStyle(section).overflowY === 'auto' && Math.abs(top - y) <= 2) {
        const room = down
          ? section.scrollHeight - section.clientHeight - section.scrollTop
          : section.scrollTop;
        if (room > 1) {
          section.scrollBy({ top: down ? step : -step, behavior: scrollBehavior() });
          return;
        }
      }

      if (down) {
        const hiddenBelow = top + section.offsetHeight - (y + viewport);
        if (hiddenBelow > 2) scrollPageTo(y + Math.min(hiddenBelow, step));
        else scrollPageTo(tops[index + 1] ?? y);
      } else {
        const hiddenAbove = y - top;
        if (hiddenAbove > 2) scrollPageTo(y - Math.min(hiddenAbove, step));
        else scrollPageTo(tops[index - 1] ?? 0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('scrollend', clearPending);
    window.addEventListener('wheel', clearPending, { passive: true });
    window.addEventListener('touchstart', clearPending, { passive: true });

    return () => {
      root.classList.remove(ROOT_CLASS);
      clearPending();
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('scrollend', clearPending);
      window.removeEventListener('wheel', clearPending);
      window.removeEventListener('touchstart', clearPending);
    };
  }, [enabled]);
}
