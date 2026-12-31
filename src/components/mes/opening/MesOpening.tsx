"use client";

import { useEffect, useRef, useState } from "react";
import {
  createMesOpeningFilm,
  type MesOpeningEdition,
  type MesOpeningFilm,
} from "./mesOpeningFilm";

interface MesOpeningProps {
  /** One entry per edition, 01 … 09 and finally X (see src/data/mesOpening.ts). */
  editions: MesOpeningEdition[];
  /** Line shown under the star once the film has played. */
  tagline?: string;
}

/**
 * Full-screen opening film for the MES page: "MES 01 → X". MES stays still
 * while the edition number rolls from 01 to X, with event photos inside the
 * letters. Then everything implodes into a pulsing star. It plays once on
 * load and again from "Replay the legacy". Scrolling on skips to the star,
 * and visitors who prefer reduced motion see the resting star only.
 */
export default function MesOpening({
  editions,
  tagline = "Everything that exists was once imagined.",
}: MesOpeningProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filmRef = useRef<MesOpeningFilm | null>(null);
  const [awake, setAwake] = useState(false);
  const [canReplay, setCanReplay] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current,
      section = sectionRef.current;
    if (!canvas || !section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      setAwake(true);
      return;
    }
    const film = createMesOpeningFilm(canvas, {
      editions,
      xMotif: "/mes/opening/x-motif.webp",
      fontUrl: "/mes/opening/archivo.woff2",
      onAwake: () => setAwake(true),
      onDone: () => setCanReplay(true),
    });
    filmRef.current = film;
    film.play();

    // draw only while the section is on screen
    const io = new IntersectionObserver(([entry]) =>
      film.setVisible(entry.isIntersecting),
    );
    io.observe(section);
    // scrolling on during the film skips straight to the star
    const onScroll = () => {
      if (
        film.isPlaying() &&
        section.getBoundingClientRect().top < -window.innerHeight * 0.1
      )
        film.skip();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      film.destroy();
      filmRef.current = null;
    };
  }, [editions]);

  const replay = () => {
    const film = filmRef.current;
    if (!film) return;
    setAwake(false);
    setCanReplay(false);
    if (window.scrollY > 0) window.scrollTo({ top: 0 });
    film.play();
  };

  return (
    <section
      ref={sectionRef}
      className="relative h-[100svh] min-h-[480px] w-full overflow-hidden"
      style={{
        background:
          "linear-gradient(to bottom, #160000 0%, #160000 72%, rgba(22,0,0,0) 100%)",
      }}
      aria-label="MES 01 to X: ten editions of the Manipal Entrepreneurship Summit"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{
          // fade out with the section background, so the film has no bottom edge
          maskImage: "linear-gradient(to bottom, #000 72%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, #000 72%, transparent 100%)",
        }}
        aria-hidden="true"
      />

      {still && (
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fffaf0]"
          style={{
            boxShadow:
              "0 0 18px 8px rgba(255,214,150,.55), 0 0 120px 60px rgba(224,170,120,.14)",
          }}
        />
      )}

      <p
        className={`pointer-events-none absolute bottom-[14svh] left-1/2 w-[min(90vw,40rem)] -translate-x-1/2 text-center font-serif text-lg italic font-light tracking-[.01em] text-[rgba(245,240,225,.66)] transition-opacity duration-[2400ms] ease-out sm:text-2xl ${
          awake ? "opacity-100" : "opacity-0"
        }`}
      >
        {tagline}
      </p>

      {!still && (
        <button
          type="button"
          onClick={replay}
          className={`absolute right-4 top-20 z-10 inline-flex items-center gap-2 py-2 text-[10px] font-semibold uppercase tracking-[.2em] text-[rgba(224,201,138,.62)] transition-[opacity,color] duration-700 hover:text-[#FFE6B0] focus-visible:text-[#FFE6B0] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[rgba(224,201,138,.6)] sm:right-8 sm:top-24 ${
            canReplay
              ? "opacity-100"
              : "pointer-events-none invisible opacity-0"
          }`}
        >
          <svg
            viewBox="0 0 20 20"
            aria-hidden="true"
            className="h-3.5 w-3.5 fill-none stroke-current"
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4.2 7.4A6.4 6.4 0 1 1 3.6 12" />
            <path d="M3.4 3.6v4.2h4.2" />
          </svg>
          Replay the legacy
        </button>
      )}
    </section>
  );
}
