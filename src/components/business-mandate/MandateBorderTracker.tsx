"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function MandateBorderTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let boxes: HTMLElement[] = [];

    let frame = 0;
    let lastTime = 0;
    let cursorX = -9999;
    let cursorY = -9999;
    let prevX: number | null = null;
    let prevMoveTime = 0;
    let cursorAlpha = 0;

    let waveX = -9999;
    let waveVx = 0;
    let waveAlpha = 0;
    let lastDir = 1;

    function refreshBoxes() {
      boxes = Array.from(
        document.querySelectorAll<HTMLElement>("[data-mandate-box]"),
      );
    }

    function paint() {
      const positions = boxes
        .filter((box) => box.isConnected)
        .map((box) => ({
          box,
          rect: box.getBoundingClientRect(),
        }));
      for (const { box, rect } of positions) {
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          box.style.removeProperty("--cursor-alpha");
          box.style.removeProperty("--wave-alpha");
          continue;
        }
        box.style.setProperty(
          "--cursor-x",
          `${(cursorX - rect.left).toFixed(1)}px`,
        );
        box.style.setProperty(
          "--cursor-y",
          `${(cursorY - rect.top).toFixed(1)}px`,
        );
        box.style.setProperty("--cursor-alpha", cursorAlpha.toFixed(3));
        box.style.setProperty(
          "--wave-x",
          `${(waveX - rect.left).toFixed(1)}px`,
        );
        box.style.setProperty("--wave-alpha", waveAlpha.toFixed(3));
      }
    }

    function tick(time: number) {
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = time;

      cursorAlpha = Math.max(0, cursorAlpha - dt * 0.9);

      if (!preference.matches && waveAlpha > 0) {
        waveX += waveVx * dt;
        waveVx *= Math.exp(-1.5 * dt);
        waveAlpha = Math.max(0, waveAlpha - dt * 0.68);
      } else if (preference.matches) {
        waveAlpha = 0;
      }

      paint();

      if (cursorAlpha > 0.005 || waveAlpha > 0.005) {
        frame = requestAnimationFrame(tick);
      } else {
        cursorAlpha = 0;
        waveAlpha = 0;
        paint();
        frame = 0;
        lastTime = 0;
      }
    }

    function schedule() {
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    }

    function handleMove(event: PointerEvent) {
      if (
        document.hidden ||
        preference.matches ||
        (event.pointerType !== "mouse" && event.pointerType !== "pen")
      )
        return;
      if (boxes.length === 0 || !boxes[0]?.isConnected) refreshBoxes();

      const now = performance.now();
      const nextX = event.clientX;
      const nextY = event.clientY;
      cursorX = nextX;
      cursorY = nextY;
      cursorAlpha = 1;

      if (!preference.matches) {
        const dx = prevX === null ? 0 : nextX - prevX;
        const dt = prevMoveTime
          ? Math.max((now - prevMoveTime) / 1000, 0.008)
          : 0.016;
        if (Math.abs(dx) >= 0.5) {
          lastDir = Math.sign(dx);
          const speed = Math.min(720, Math.max(210, Math.abs(dx / dt) * 0.42));
          waveVx = lastDir * speed;
        } else if (waveAlpha < 0.15) {
          waveVx = lastDir * 210;
        }
        waveX = nextX;
        waveAlpha = 1;
      }

      prevX = nextX;
      prevMoveTime = now;
      schedule();
    }

    function handleLeave() {
      prevX = null;
    }

    refreshBoxes();
    window.addEventListener("pointermove", handleMove, { passive: true });
    document.addEventListener("pointerleave", handleLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerleave", handleLeave);
    };
  }, [pathname]);

  return null;
}
