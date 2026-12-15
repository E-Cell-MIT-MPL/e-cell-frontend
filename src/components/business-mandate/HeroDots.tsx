"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number };
type Dot = Point & {
  radius: number;
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
};

const wakeRadius = 85;
const spring = 90;
const damping = 9;

export default function HeroDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let previous: Point | null = null;
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastTime = 0;
    let visible = true;
    let dots: Dot[] = [];

    function draw() {
      ctx!.clearRect(0, 0, width, height);
      for (const dot of dots) {
        ctx!.fillStyle = `rgba(255,255,255,${0.22 + Math.min(0.14, Math.hypot(dot.offsetX, dot.offsetY) / 140)})`;
        ctx!.beginPath();
        ctx!.arc(
          dot.x + dot.offsetX,
          dot.y + dot.offsetY,
          dot.radius,
          0,
          Math.PI * 2,
        );
        ctx!.fill();
      }
    }

    function animate(time: number) {
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.025) : 1 / 60;
      lastTime = time;
      let moving = false;
      for (const dot of dots) {
        dot.vx += (-spring * dot.offsetX - damping * dot.vx) * dt;
        dot.vy += (-spring * dot.offsetY - damping * dot.vy) * dt;
        dot.offsetX += dot.vx * dt;
        dot.offsetY += dot.vy * dt;
        if (
          Math.hypot(dot.offsetX, dot.offsetY) < 0.1 &&
          Math.hypot(dot.vx, dot.vy) < 0.8
        ) {
          dot.offsetX = dot.offsetY = dot.vx = dot.vy = 0;
        } else {
          moving = true;
        }
      }
      draw();
      frame = moving ? requestAnimationFrame(animate) : 0;
      if (!moving) lastTime = 0;
    }

    function reset() {
      cancelAnimationFrame(frame);
      frame = lastTime = 0;
      previous = null;
      for (const dot of dots) dot.offsetX = dot.offsetY = dot.vx = dot.vy = 0;
      draw();
    }

    function resize() {
      const bounds = canvas!.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      for (let x = 10; x < width; x += 31) {
        for (let y = 10; y < height; y += 31) {
          dots.push({
            x: x + Math.random() * 18,
            y: y + Math.random() * 18,
            radius: 0.7 + Math.random() * 0.75,
            offsetX: 0,
            offsetY: 0,
            vx: 0,
            vy: 0,
          });
        }
      }
      reset();
    }

    function move(event: PointerEvent) {
      if (
        preference.matches ||
        !visible ||
        document.hidden ||
        (event.pointerType !== "mouse" && event.pointerType !== "pen")
      )
        return;
      const bounds = canvas!.getBoundingClientRect();
      const next = {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      };
      const start = previous;
      previous = next;
      if (!start) return;

      const dx = next.x - start.x;
      const dy = next.y - start.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.5) return;

      const alongX = dx / distance;
      const alongY = dy / distance;
      const strength = Math.min(10, distance) * 6.5;
      let disturbed = false;

      // Push away from the whole pointer path so fast swipes still leave a continuous wake.
      for (const dot of dots) {
        const x = dot.x + dot.offsetX - start.x;
        const y = dot.y + dot.offsetY - start.y;
        const projection = Math.max(
          0,
          Math.min(distance, x * alongX + y * alongY),
        );
        const awayX = x - projection * alongX;
        const awayY = y - projection * alongY;
        const gap = Math.hypot(awayX, awayY);
        if (gap >= wakeRadius) continue;
        const impulse = strength * (1 - gap / wakeRadius) ** 2;
        const sideX = gap > 0.001 ? awayX / gap : -alongY;
        const sideY = gap > 0.001 ? awayY / gap : alongX;
        dot.vx += impulse * (sideX + alongX * 0.18);
        dot.vy += impulse * (sideY + alongY * 0.18);
        const speed = Math.hypot(dot.vx, dot.vy);
        if (speed > 150) {
          dot.vx *= 150 / speed;
          dot.vy *= 150 / speed;
        }
        disturbed = true;
      }
      if (disturbed && !frame) frame = requestAnimationFrame(animate);
    }

    function leave() {
      previous = null;
    }

    const size = new ResizeObserver(resize);
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) reset();
    });
    size.observe(canvas);
    viewport.observe(canvas);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    preference.addEventListener("change", reset);
    document.addEventListener("visibilitychange", reset);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      viewport.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      preference.removeEventListener("change", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);

  return (
    <canvas
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      ref={canvasRef}
    />
  );
}
