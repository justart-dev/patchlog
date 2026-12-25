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

type PulseRing = {
  radius: number;
  maxRadius: number;
  alpha: number;
  tone: "crimson" | "cyan";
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
    const pulses: PulseRing[] = [];
    let lastTime = performance.now();
    let pulseCooldown = 0.7;

    const spawnEmber = (initialSpread = false): Ember => {
      const cx = width * 0.5;
      const cy = height * 0.44;
      // 풀블리드 히어로 전역(사선 빔 + 중앙 아크 리액터 주변)에서 스파크 생성
      const fromSlash = Math.random() < 0.58;
      let x: number;
      let y: number;

      if (fromSlash) {
        const t = initialSpread ? Math.random() : 0.35 + Math.random() * 0.65;
        const slashX = cx + (0.5 - t) * (width * 0.14);
        x = slashX + (Math.random() - 0.5) * Math.min(460, width * 0.48);
        y = height * (0.08 + t * 0.88);
      } else {
        const angle = Math.random() * Math.PI * 2;
        const dist = 36 + Math.random() * Math.min(340, width * 0.32);
        x = cx + Math.cos(angle) * dist;
        y = cy + Math.sin(angle) * dist * 0.8;
      }

      const depth = 0.45 + Math.random() * 0.9;
      const speed = (18 + Math.random() * 44) * depth;
      // PATCHLOG 슬래시(-12deg) 방향을 따라 우상단으로 상승
      const angle = -Math.PI / 2 + 0.24 + (Math.random() - 0.5) * 0.38;
      const roll = Math.random();
      const tone: Ember["tone"] =
        roll < 0.48 ? "crimson" : roll < 0.84 ? "gold" : "cyan";
      const maxLife = 2.6 + Math.random() * 3.4;

      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: (1.1 + Math.random() * 2.1) * depth,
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

      const targetCount = width < 640 ? 32 : 68;
      embers.length = 0;
      for (let i = 0; i < targetCount; i += 1) {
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

      const cx = width * 0.5;
      const cy = height * 0.43;

      // 1. 아크 리액터 중심 동심원 에너지 파동
      if (!reducedMotion) {
        pulseCooldown -= dt;
        if (pulseCooldown <= 0) {
          pulses.push({
            radius: 52,
            maxRadius: Math.min(width, height) * 0.72,
            alpha: isDark ? 0.42 : 0.28,
            tone: pulses.length % 3 === 1 ? "cyan" : "crimson",
          });
          pulseCooldown = 3.8;
        }
      }

      ctx.save();
      if (isDark) ctx.globalCompositeOperation = "lighter";

      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        const p = pulses[i];
        p.radius += dt * 115;
        const progress = p.radius / p.maxRadius;
        if (progress >= 1) {
          pulses.splice(i, 1);
          continue;
        }
        const fade = (1 - progress) * (1 - progress) * p.alpha;
        ctx.beginPath();
        ctx.arc(cx, cy, p.radius, 0, Math.PI * 2);
        ctx.strokeStyle =
          p.tone === "cyan"
            ? getToneColor("cyan", fade)
            : getToneColor("crimson", fade);
        ctx.lineWidth = 1.4 - progress * 0.7;
        ctx.stroke();
      }

      // 2. 물리 기반 크림슨·골드·시안 에너지 스파크 및 궤적
      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i];
        if (!reducedMotion) {
          e.life += dt;
          const wobble = Math.sin(nowSec * 2.1 + e.phase) * 10 * dt;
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
        const baseAlpha = isDark ? 0.82 : 0.62;
        const alpha = envelope * baseAlpha * Math.min(1, e.depth);
        if (alpha <= 0.02) continue;

        const tailLen = Math.min(18, Math.hypot(e.vx, e.vy) * 0.22);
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
        ctx.arc(e.x, e.y, e.size * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(255, 250, 240, ${alpha * 0.85})`
          : getToneColor(e.tone, Math.min(1, alpha * 1.15));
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

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion) renderFrame(0, 0);
    });
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) start();
        else stop();
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(canvas);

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

    return () => {
      stop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
}
