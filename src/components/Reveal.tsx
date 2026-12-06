import { useEffect, useRef, ReactNode } from 'react';
import { gsap } from 'gsap';

/**
 * Fade-in on scroll. Uses IntersectionObserver (not fixed scroll positions), so it still works when
 * content above it loads later and changes the page height. A safety timer guarantees content is never left hidden.
 */
export default function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.set(el, { opacity: 0, y: 32 });
    const show = () => gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', overwrite: true });
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { show(); io.disconnect(); } }, { rootMargin: '0px 0px -5% 0px' });
    io.observe(el);
    const safety = setTimeout(show, 3500);
    return () => { io.disconnect(); clearTimeout(safety); gsap.set(el, { clearProps: 'all' }); };
  }, []);
  return <div ref={ref}>{children}</div>;
}
