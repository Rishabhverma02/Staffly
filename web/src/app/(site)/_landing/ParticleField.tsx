"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "styled-components";
import { ParticleCanvas } from "./ParticleField.styled";

// The drifting field of small coloured dashes behind the hero. Dashes sit in a wide ring around the
// headline, drift slowly and move aside from the pointer. Draws one still frame when the visitor
// prefers reduced motion, and pauses while the hero is off screen.

type Dash = { x: number; y: number; angle: number; len: number; color: string; phase: number; speed: number; alpha: number };

function makeDashes(width: number, height: number, colors: readonly string[]): Dash[] {
  const count = Math.round(Math.min(220, (width * height) / 5200));
  const cx = width / 2;
  const cy = height * 0.46;
  const dashes: Dash[] = [];
  for (let i = 0; i < count; i++) {
    // Spread across a wide ellipse, thinning out near the centre so the headline stays clear.
    const a = Math.random() * Math.PI * 2;
    const r = 0.32 + Math.sqrt(Math.random()) * 0.78;
    const x = cx + Math.cos(a) * r * width * 0.55;
    const y = cy + Math.sin(a) * r * height * 0.62;
    dashes.push({
      x,
      y,
      angle: a + Math.PI / 2 + (Math.random() - 0.5) * 0.6,
      len: 3 + Math.random() * 5,
      color: colors[i % colors.length],
      phase: Math.random() * Math.PI * 2,
      speed: 0.25 + Math.random() * 0.5,
      alpha: 0.35 + Math.random() * 0.55,
    });
  }
  return dashes;
}

export function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);
  const colors = useTheme().particles;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || typeof window.matchMedia !== "function") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dashes: Dash[] = [];
    let frame = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dashes = makeDashes(width, height, colors);
      if (still) draw(0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      ctx.lineWidth = 2;
      for (const d of dashes) {
        const drift = still ? 0 : t * 0.001 * d.speed + d.phase;
        let x = d.x + Math.sin(drift) * 6;
        let y = d.y + Math.cos(drift * 0.8) * 6;
        // Move aside from the pointer.
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140) {
          const push = (1 - dist / 140) * 28;
          x += (dx / (dist || 1)) * push;
          y += (dy / (dist || 1)) * push;
        }
        const ux = Math.cos(d.angle) * d.len;
        const uy = Math.sin(d.angle) * d.len;
        ctx.globalAlpha = d.alpha;
        ctx.strokeStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(x - ux / 2, y - uy / 2);
        ctx.lineTo(x + ux / 2, y + uy / 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (t: number) => {
      if (visible && !document.hidden) draw(t);
      frame = requestAnimationFrame(loop);
    };

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    resize();
    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    const watcher = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    watcher.observe(canvas);

    if (!still) {
      frame = requestAnimationFrame(loop);
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [colors]);

  return <ParticleCanvas ref={ref} aria-hidden />;
}
