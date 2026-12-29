import React, { useEffect, useRef } from 'react';

interface RainCanvasOverlayProps {
  rainfallMm: number;
  enabled: boolean;
  /** Show rising translucent rainwater pooling/floating along the lower area */
  showWaterSheet?: boolean;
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
 * Transparent HTML5 Canvas rain, splash-ripple, and rising rainwater surface overlay.
 * Uses pointer-events-none so 3D map orbit, zoom, and tilt stay 100% responsive.
 */
export const RainCanvasOverlay: React.FC<RainCanvasOverlayProps> = ({
  rainfallMm,
  enabled,
  showWaterSheet = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled || rainfallMm < 8) return;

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

    const intensity = Math.min(1, Math.max(0.08, rainfallMm / 190));
    const dropCount = Math.floor(70 + intensity * 280);

    const makeDrop = (randomY: boolean): Drop => {
      const depth = Math.random();
      return {
        x: Math.random() * (width + 220) - 110,
        y: randomY ? Math.random() * height : -Math.random() * 140,
        len: 12 + depth * 22 + intensity * 14,
        speed: 520 + depth * 560 + intensity * 380,
        alpha: 0.14 + depth * 0.34 + intensity * 0.16,
        width: 0.7 + depth * 1.15,
        depth,
      };
    };

    const drops: Drop[] = Array.from({ length: dropCount }, () => makeDrop(true));
    const ripples: Ripple[] = [];

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const windX = 105 + intensity * 145;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // Subtle storm overcast grading
      if (intensity > 0.22) {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, `rgba(7, 14, 24, ${0.14 + intensity * 0.26})`);
        grad.addColorStop(0.55, `rgba(8, 22, 38, ${0.04 + intensity * 0.08})`);
        grad.addColorStop(1, `rgba(2, 132, 199, ${0.06 + intensity * 0.12})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Rising translucent floating rainwater surface across the lower viewport
      const waterLevelRatio = showWaterSheet ? Math.max(0, (intensity - 0.18) * 0.44) : 0;
      const waterTopY = height * (1 - waterLevelRatio);

      if (waterLevelRatio > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, height);
        const segments = 28;
        for (let i = 0; i <= segments; i++) {
          const x = (i / segments) * width;
          const wave =
            Math.sin(x * 0.012 + elapsed * 2.1) * (2.5 + intensity * 4) +
            Math.sin(x * 0.029 - elapsed * 1.4) * (1.2 + intensity * 2.2);
          ctx.lineTo(x, waterTopY + wave);
        }
        ctx.lineTo(width, height);
        ctx.closePath();

        const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, height);
        waterGrad.addColorStop(0, `rgba(14, 165, 233, ${0.14 + intensity * 0.22})`);
        waterGrad.addColorStop(0.35, `rgba(2, 132, 199, ${0.18 + intensity * 0.24})`);
        waterGrad.addColorStop(1, `rgba(3, 69, 114, ${0.26 + intensity * 0.28})`);
        ctx.fillStyle = waterGrad;
        ctx.fill();

        // Crisp specular waterline crest
        ctx.beginPath();
        for (let i = 0; i <= segments; i++) {
          const x = (i / segments) * width;
          const wave =
            Math.sin(x * 0.012 + elapsed * 2.1) * (2.5 + intensity * 4) +
            Math.sin(x * 0.029 - elapsed * 1.4) * (1.2 + intensity * 2.2);
          if (i === 0) ctx.moveTo(x, waterTopY + wave);
          else ctx.lineTo(x, waterTopY + wave);
        }
        ctx.strokeStyle = `rgba(186, 230, 253, ${0.28 + intensity * 0.34})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Subtle horizontal water caustics shimmer lines
        ctx.strokeStyle = `rgba(186, 230, 253, ${0.08 + intensity * 0.1})`;
        ctx.lineWidth = 1;
        for (let s = 0; s < 5; s++) {
          const y = waterTopY + 14 + s * (height * waterLevelRatio * 0.18);
          const offset = Math.sin(elapsed * 0.9 + s * 1.7) * 35;
          ctx.beginPath();
          ctx.moveTo(offset + width * 0.08, y);
          ctx.lineTo(offset + width * 0.36, y);
          ctx.moveTo(width * 0.56 - offset, y + 6);
          ctx.lineTo(width * 0.88 - offset, y + 6);
          ctx.stroke();
        }
        ctx.restore();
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

        const splashFloor = waterLevelRatio > 0.01 ? waterTopY : height * 0.62;
        if (d.y > height + 30) {
          if (intensity > 0.25 && Math.random() < 0.22 && ripples.length < 34) {
            ripples.push({
              x: Math.random() * width,
              y: splashFloor + Math.random() * Math.max(40, height - splashFloor - 12),
              r: 2,
              maxR: 11 + Math.random() * 16,
              alpha: 0.38,
            });
          }
          drops[i] = makeDrop(false);
        }
      }

      // Draw floating rainwater surface ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 34 * dt;
        rp.alpha -= 0.72 * dt;
        if (rp.alpha <= 0 || rp.r >= rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(186, 230, 253, ${rp.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [rainfallMm, enabled, showWaterSheet]);

  if (!enabled || rainfallMm < 8) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
};
