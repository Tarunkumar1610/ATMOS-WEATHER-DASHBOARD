/**
 * ATMOS – Dynamic Atmospheric Canvas Engine
 * Renders animated rain streaks, drifting snow, and procedural lightning bolts
 * synchronized with the current weather theme.
 */
(function (global) {
  "use strict";

  function createAtmosphereController() {
    const canvas = document.getElementById("weatherCanvas");
    const flashEl = document.getElementById("lightningFlash");
    const ctx = canvas ? canvas.getContext("2d") : null;
    const reduceMotion = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let mode = "none"; // "none" | "rain" | "storm" | "snow"
    let particles = [];
    let animId = null;
    let nextLightningAt = 0;
    let activeBolt = null;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      width = global.innerWidth;
      height = global.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      seedParticles();
    }

    function seedParticles() {
      particles = [];
      if (mode === "none" || reduceMotion) return;

      const count = mode === "snow"
        ? Math.min(90, Math.floor(width / 14))
        : mode === "storm"
          ? Math.min(160, Math.floor(width / 8))
          : Math.min(115, Math.floor(width / 11));

      for (let i = 0; i < count; i++) {
        if (mode === "snow") {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 1.4 + Math.random() * 2.6,
            vx: (Math.random() - 0.5) * 0.7,
            vy: 0.9 + Math.random() * 1.4,
            alpha: 0.35 + Math.random() * 0.55
          });
        } else {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            len: 14 + Math.random() * 20,
            vx: -1.8 - Math.random() * 1.2,
            vy: 12 + Math.random() * 9,
            alpha: 0.18 + Math.random() * 0.32
          });
        }
      }
    }

    function triggerLightning(now) {
      if (!width || !height) return;
      const startX = width * (0.2 + Math.random() * 0.6);
      const segments = [{ x: startX, y: 0 }];
      let curX = startX;
      let curY = 0;
      const targetY = height * (0.45 + Math.random() * 0.3);

      while (curY < targetY) {
        curY += 22 + Math.random() * 34;
        curX += (Math.random() - 0.5) * 44;
        segments.push({ x: curX, y: curY });
      }

      activeBolt = {
        segments,
        expiresAt: now + 190
      };

      if (flashEl) {
        flashEl.classList.add("is-flashing");
        global.setTimeout(() => flashEl.classList.remove("is-flashing"), 110);
      }

      nextLightningAt = now + 2600 + Math.random() * 4800;
    }

    function drawFrame(now) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      if (mode === "snow") {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx + Math.sin(now * 0.001 + i) * 0.25;
          p.y += p.vy;

          if (p.y > height + 10) {
            p.y = -10;
            p.x = Math.random() * width;
          }
          if (p.x > width + 10) p.x = -10;
          if (p.x < -10) p.x = width + 10;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(224, 242, 254, ${p.alpha})`;
          ctx.fill();
        }
      } else if (mode === "rain" || mode === "storm") {
        ctx.lineWidth = 1.25;
        ctx.lineCap = "round";

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;

          if (p.y > height + p.len) {
            p.y = -p.len;
            p.x = Math.random() * (width + 120);
          }
          if (p.x < -40) {
            p.x = width + 20;
          }

          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.4, p.y + p.len);
          ctx.strokeStyle = `rgba(147, 197, 253, ${p.alpha})`;
          ctx.stroke();
        }

        if (mode === "storm") {
          if (now >= nextLightningAt) {
            triggerLightning(now);
          }
          if (activeBolt && now < activeBolt.expiresAt) {
            ctx.save();
            ctx.beginPath();
            activeBolt.segments.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.strokeStyle = "rgba(238, 242, 255, 0.92)";
            ctx.lineWidth = 2.4;
            ctx.shadowColor = "#a78bfa";
            ctx.shadowBlur = 18;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      if (mode !== "none" && !reduceMotion) {
        animId = global.requestAnimationFrame(drawFrame);
      } else {
        animId = null;
      }
    }

    function setTheme(themeKey) {
      document.documentElement.setAttribute("data-theme", themeKey);

      if (themeKey === "storm") mode = "storm";
      else if (themeKey === "rain") mode = "rain";
      else if (themeKey === "snow") mode = "snow";
      else mode = "none";

      if (animId) {
        global.cancelAnimationFrame(animId);
        animId = null;
      }

      if (ctx) {
        ctx.clearRect(0, 0, width, height);
      }

      seedParticles();
      if (mode !== "none" && !reduceMotion) {
        nextLightningAt = global.performance.now() + 1400;
        animId = global.requestAnimationFrame(drawFrame);
      }
    }

    global.addEventListener("resize", resize);
    resize();

    return { setTheme };
  }

  global.createAtmosphereController = createAtmosphereController;
})(window);
