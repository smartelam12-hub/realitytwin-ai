import React, { useEffect, useRef } from 'react';

interface RainCanvasOverlayProps {
  rainfallMm: number;
  enabled: boolean;
}

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
  depth: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

/**
 * Lightweight transparent HTML5 Canvas rain & storm vignette overlay.
 * Uses pointer-events-none so 3D map orbit, zoom, and tilt stay 100% responsive.
 */
export const RainCanvasOverlay: React.FC<RainCanvasOverlayProps> = ({
  rainfallMm,
  enabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled || rainfallMm < 10) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth || 800;
    let height = canvas.clientHeight || 540;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.clientWidth || 800;
      height = canvas.clientHeight || 540;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const intensity = Math.min(1, Math.max(0.1, rainfallMm / 190));
    const dropCount = Math.floor(65 + intensity * 260);

    const makeDrop = (randomY: boolean): Drop => {
      const depth = Math.random(); // 0 = far, 1 = near
      return {
        x: Math.random() * (width + 200) - 100,
        y: randomY ? Math.random() * height : -Math.random() * 140,
        len: 10 + depth * 22 + intensity * 12,
        speed: 480 + depth * 560 + intensity * 380,
        alpha: 0.14 + depth * 0.34 + intensity * 0.16,
        width: 0.7 + depth * 1.15,
        depth,
      };
    };

    const drops: Drop[] = Array.from({ length: dropCount }, () => makeDrop(true));
    const ripples: Ripple[] = [];

    let rafId = 0;
    let lastTime = performance.now();

    const windX = 110 + intensity * 150;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric storm tint proportional to rainfall
      if (intensity > 0.25) {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, `rgba(7, 16, 30, ${0.12 + intensity * 0.24})`);
        grad.addColorStop(0.55, `rgba(8, 25, 44, ${0.04 + intensity * 0.1})`);
        grad.addColorStop(1, `rgba(2, 132, 199, ${0.05 + intensity * 0.14})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw angled rain streaks
      ctx.lineCap = 'round';
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.x += windX * (0.45 + d.depth * 0.55) * dt;
        d.y += d.speed * dt;

        const dx = (windX / d.speed) * d.len;
        ctx.strokeStyle = `rgba(186, 230, 253, ${Math.min(0.72, d.alpha)})`;
        ctx.lineWidth = d.width;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + dx, d.y + d.len);
        ctx.stroke();

        if (d.y > height + 30) {
          // Spawn subtle splash ripple on lower ground area
          if (intensity > 0.35 && Math.random() < 0.18 && ripples.length < 28) {
            ripples.push({
              x: Math.random() * width,
              y: height * (0.58 + Math.random() * 0.38),
              r: 2,
              maxR: 10 + Math.random() * 14,
              alpha: 0.32,
            });
          }
          drops[i] = makeDrop(false);
        }
      }

      // Draw ground splash ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 34 * dt;
        rp.alpha -= 0.72 * dt;
        if (rp.alpha <= 0 || rp.r >= rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(125, 211, 252, ${rp.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [rainfallMm, enabled]);

  if (!enabled || rainfallMm < 10) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
};
