"use client";

import { useEffect, useRef } from "react";

type Ember = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  phase: number;
  tone: "crimson" | "gold" | "cyan";
  depth: number;
};

export function HeroEnergyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let inView = true;
    let isDark = document.documentElement.classList.contains("dark");

    const embers: Ember[] = [];
    let lastTime = performance.now();

    const getCenter = () => {
      const parent = canvas.parentElement;
      const canvasRect = canvas.getBoundingClientRect();
      const ironEl = parent?.querySelector<HTMLElement>("[data-hero-ironman]");

      if (ironEl && canvasRect.width > 0) {
        const ir = ironEl.getBoundingClientRect();
        return {
          cx: ir.left - canvasRect.left + ir.width * 0.5,
          cy: ir.top - canvasRect.top + ir.height * 0.36,
        };
      }
      return { cx: width * 0.5, cy: height * 0.42 };
    };

    const spawnEmber = (initialSpread = false): Ember => {
      const { cx, cy } = getCenter();
      const angleSpawn = Math.random() * Math.PI * 2;
      const dist = 44 + Math.random() * Math.min(360, width * 0.34);
      const x = cx + Math.cos(angleSpawn) * dist;
      const y = cy + Math.sin(angleSpawn) * dist * 0.72;

      const depth = 0.45 + Math.random() * 0.9;
      const speed = (14 + Math.random() * 34) * depth;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.55;
      const roll = Math.random();
      const tone: Ember["tone"] =
        roll < 0.54 ? "cyan" : roll < 0.8 ? "gold" : "crimson";
      const maxLife = 2.6 + Math.random() * 3.2;

      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: (1.05 + Math.random() * 1.9) * depth,
        life: initialSpread ? Math.random() * maxLife : 0,
        maxLife,
        phase: Math.random() * Math.PI * 2,
        tone,
        depth,
      };
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const emberCount = width < 640 ? 14 : 26;
      embers.length = 0;
      for (let i = 0; i < emberCount; i += 1) {
        embers.push(spawnEmber(true));
      }
    };

    const getToneColor = (tone: Ember["tone"], alpha: number) => {
      if (isDark) {
        if (tone === "crimson") return `rgba(244, 63, 94, ${alpha})`;
        if (tone === "gold") return `rgba(251, 191, 36, ${alpha})`;
        return `rgba(56, 189, 248, ${alpha})`;
      }
      if (tone === "crimson") return `rgba(225, 29, 56, ${alpha})`;
      if (tone === "gold") return `rgba(217, 119, 6, ${alpha})`;
      return `rgba(2, 132, 199, ${alpha})`;
    };

    const renderFrame = (dt: number, nowSec: number) => {
      ctx.clearRect(0, 0, width, height);

      ctx.save();
      if (isDark) ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i];
        if (!reducedMotion) {
          e.life += dt;
          const wobble = Math.sin(nowSec * 2.1 + e.phase) * 9 * dt;
          e.vx *= 0.992;
          e.vy = e.vy * 0.992 - 2.2 * dt;
          e.x += (e.vx + wobble) * dt;
          e.y += e.vy * dt;

          if (e.life >= e.maxLife || e.y < -20 || e.x < -30 || e.x > width + 30) {
            embers[i] = spawnEmber(false);
            continue;
          }
        }

        const lifeRatio = e.life / e.maxLife;
        const envelope =
          lifeRatio < 0.18
            ? lifeRatio / 0.18
            : lifeRatio > 0.72
              ? Math.max(0, (1 - lifeRatio) / 0.28)
              : 1;
        const baseAlpha = isDark ? 0.8 : 0.58;
        const alpha = envelope * baseAlpha * Math.min(1, e.depth);
        if (alpha <= 0.02) continue;

        const tailLen = Math.min(16, Math.hypot(e.vx, e.vy) * 0.2);
        const speed = Math.hypot(e.vx, e.vy) || 1;
        const tx = e.x - (e.vx / speed) * tailLen;
        const ty = e.y - (e.vy / speed) * tailLen;

        const grad = ctx.createLinearGradient(e.x, e.y, tx, ty);
        grad.addColorStop(0, getToneColor(e.tone, alpha));
        grad.addColorStop(1, getToneColor(e.tone, 0));

        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(tx, ty);
        ctx.strokeStyle = grad;
        ctx.lineWidth = e.size;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(240, 249, 255, ${alpha * 0.88})`
          : getToneColor(e.tone, Math.min(1, alpha * 1.12));
        ctx.fill();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (!inView || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt, now / 1000);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (reducedMotion) {
        renderFrame(0, 0);
        return;
      }
      if (!rafId && inView && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    resize();
    start();

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) start();
        else stop();
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
      if (reducedMotion) renderFrame(0, 0);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion) renderFrame(0, 0);
    });
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

    return () => {
      stop();
      observer.disconnect();
      themeObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full z-[5]"
    />
  );
}
