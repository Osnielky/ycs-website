"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  children: ReactNode;
  prevLabel: string;
  nextLabel: string;
};

/** Horizontal, swipeable row: ~1 card on phones, 2 on tablets, 3 on desktop. */
export default function VideoCarousel({ children, prevLabel, nextLabel }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update]);

  const scrollByCard = (direction: 1 | -1) => {
    const el = trackRef.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: "smooth" });
  };

  const arrowClass =
    "w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-white/60 transition-all hover:border-gold hover:text-gold disabled:opacity-25 disabled:hover:border-white/20 disabled:hover:text-white/60";

  return (
    <div className="max-w-5xl mx-auto">
      <div
        ref={trackRef}
        className="flex gap-6 md:gap-8 overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {Children.map(children, (child) => (
          <div className="snap-start shrink-0 basis-[78%] sm:basis-[calc((100%-1.5rem)/2)] md:basis-[calc((100%-4rem)/3)]">
            {child}
          </div>
        ))}
      </div>

      {(canPrev || canNext) && (
        <div className="mt-10 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            disabled={!canPrev}
            className={arrowClass}
            aria-label={prevLabel}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            disabled={!canNext}
            className={arrowClass}
            aria-label={nextLabel}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
