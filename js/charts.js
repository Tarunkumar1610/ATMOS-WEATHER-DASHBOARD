/**
 * ATMOS – Interactive SVG Forecast Charts
 * Renders responsive 24-hour temperature/precipitation curves and 7-day thermal envelope charts.
 */
(function (global) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => node.setAttribute(k, String(attrs[k])));
    }
    return node;
  }

  function buildSmoothPath(points) {
    if (!points.length) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? i : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function renderHourlyChart(opts) {
    const { svg, tooltip, hours, activeIndex, convertTemp, unitLabel, onSelectHour } = opts;
    if (!svg || !hours.length) return;

    const W = 860;
    const H = 220;
    const pad = { top: 26, right: 20, bottom: 34, left: 42 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    svg.innerHTML = "";

    const temps = hours.map((h) => convertTemp(h.tempC));
    const minT = Math.min(...temps);
    const maxT = Math.max(...temps);
    const spanT = Math.max(maxT - minT, 4);
    const yMin = minT - spanT * 0.2;
    const yMax = maxT + spanT * 0.22;

    const xFor = (i) => pad.left + (i / Math.max(1, hours.length - 1)) * plotW;
    const yFor = (val) => pad.top + ((yMax - val) / (yMax - yMin)) * plotH;

    // Defs
    const defs = svgEl("defs");
    const areaGrad = svgEl("linearGradient", { id: "hourlyAreaGrad", x1: "0", y1: "0", x2: "0", y2: "1" });
    areaGrad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#38bdf8", "stop-opacity": "0.35" }));
    areaGrad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#38bdf8", "stop-opacity": "0.0" }));
    defs.appendChild(areaGrad);
    svg.appendChild(defs);

    // Horizontal grid & Y labels
    for (let g = 0; g <= 3; g++) {
      const frac = g / 3;
      const y = pad.top + frac * plotH;
      const tempVal = yMax - frac * (yMax - yMin);
      svg.appendChild(svgEl("line", {
        x1: pad.left,
        y1: y,
        x2: W - pad.right,
        y2: y,
        stroke: "rgba(255,255,255,0.08)",
        "stroke-dasharray": "4 4"
      }));
      const lbl = svgEl("text", {
        x: pad.left - 8,
        y: y + 4,
        "text-anchor": "end",
        fill: "#7c8da8",
        "font-size": "11",
        "font-family": "JetBrains Mono, monospace"
      });
      lbl.textContent = `${Math.round(tempVal)}°`;
      svg.appendChild(lbl);
    }

    // Precipitation probability bars
    const barW = Math.max(6, (plotW / hours.length) * 0.45);
    hours.forEach((h, i) => {
      const pop = Math.max(0, Math.min(100, h.pop || 0));
      if (pop > 0) {
        const barH = (pop / 100) * (plotH * 0.55);
        svg.appendChild(svgEl("rect", {
          x: xFor(i) - barW / 2,
          y: pad.top + plotH - barH,
          width: barW,
          height: barH,
          rx: 3,
          fill: "rgba(96, 165, 250, 0.34)"
        }));
      }
    });

    // Temperature spline + area
    const pts = hours.map((h, i) => ({ x: xFor(i), y: yFor(convertTemp(h.tempC)) }));
    const linePath = buildSmoothPath(pts);
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${pad.top + plotH} L ${pts[0].x.toFixed(1)} ${pad.top + plotH} Z`;

    svg.appendChild(svgEl("path", { d: areaPath, fill: "url(#hourlyAreaGrad)" }));
    svg.appendChild(svgEl("path", {
      d: linePath,
      fill: "none",
      stroke: "#38bdf8",
      "stroke-width": "2.8",
      "stroke-linecap": "round"
    }));

    // Active timeline indicator
    const safeIdx = Math.max(0, Math.min(hours.length - 1, activeIndex));
    const activePt = pts[safeIdx];
    svg.appendChild(svgEl("line", {
      x1: activePt.x,
      y1: pad.top,
      x2: activePt.x,
      y2: pad.top + plotH,
      stroke: "rgba(255,255,255,0.28)",
      "stroke-dasharray": "3 3"
    }));
    svg.appendChild(svgEl("circle", {
      cx: activePt.x,
      cy: activePt.y,
      r: 6,
      fill: "#ffffff",
      stroke: "#38bdf8",
      "stroke-width": "3"
    }));

    // X-axis time labels every 3 hours
    hours.forEach((h, i) => {
      if (i % 3 === 0 || i === hours.length - 1) {
        const tx = svgEl("text", {
          x: xFor(i),
          y: H - 10,
          "text-anchor": "middle",
          fill: i === safeIdx ? "#f5f8ff" : "#7c8da8",
          "font-size": "11",
          "font-family": "JetBrains Mono, monospace"
        });
        tx.textContent = h.label;
        svg.appendChild(tx);
      }
    });

    // Hover overlay & crosshair
    const hoverLine = svgEl("line", {
      x1: 0, y1: pad.top, x2: 0, y2: pad.top + plotH,
      stroke: "rgba(255,255,255,0.35)",
      "stroke-width": "1",
      visibility: "hidden"
    });
    svg.appendChild(hoverLine);

    const hitRect = svgEl("rect", {
      x: pad.left,
      y: pad.top,
      width: plotW,
      height: plotH,
      fill: "transparent",
      cursor: "crosshair"
    });

    function showAtClientX(clientX) {
      const rect = svg.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      const ratio = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
      const idx = Math.round(ratio * (hours.length - 1));
      const h = hours[idx];
      const pt = pts[idx];

      hoverLine.setAttribute("x1", pt.x);
      hoverLine.setAttribute("x2", pt.x);
      hoverLine.setAttribute("visibility", "visible");

      if (tooltip) {
        const pctLeft = Math.max(12, Math.min(88, (pt.x / W) * 100));
        tooltip.style.left = `${pctLeft}%`;
        tooltip.innerHTML = `<strong>${h.label}</strong> · ${Math.round(convertTemp(h.tempC))}°${unitLabel} · Rain ${h.pop}%`;
        tooltip.classList.remove("is-hidden");
      }
      return idx;
    }

    hitRect.addEventListener("mousemove", (e) => showAtClientX(e.clientX));
    hitRect.addEventListener("click", (e) => {
      const idx = showAtClientX(e.clientX);
      if (typeof onSelectHour === "function") onSelectHour(idx);
    });
    hitRect.addEventListener("mouseleave", () => {
      hoverLine.setAttribute("visibility", "hidden");
      if (tooltip) tooltip.classList.add("is-hidden");
    });

    svg.appendChild(hitRect);
  }

  function renderDailyChart(opts) {
    const { svg, tooltip, days, selectedIndex, convertTemp, unitLabel, onSelectDay } = opts;
    if (!svg || !days.length) return;

    const W = 640;
    const H = 230;
    const pad = { top: 28, right: 24, bottom: 34, left: 40 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    svg.innerHTML = "";

    const highs = days.map((d) => convertTemp(d.maxC));
    const lows = days.map((d) => convertTemp(d.minC));
    const minT = Math.min(...lows);
    const maxT = Math.max(...highs);
    const span = Math.max(maxT - minT, 6);
    const yMin = minT - span * 0.2;
    const yMax = maxT + span * 0.2;

    const xFor = (i) => pad.left + (i / Math.max(1, days.length - 1)) * plotW;
    const yFor = (val) => pad.top + ((yMax - val) / (yMax - yMin)) * plotH;

    // Gridlines
    for (let g = 0; g <= 3; g++) {
      const frac = g / 3;
      const y = pad.top + frac * plotH;
      const val = yMax - frac * (yMax - yMin);
      svg.appendChild(svgEl("line", {
        x1: pad.left, y1: y, x2: W - pad.right, y2: y,
        stroke: "rgba(255,255,255,0.08)",
        "stroke-dasharray": "4 4"
      }));
      const lbl = svgEl("text", {
        x: pad.left - 8, y: y + 4, "text-anchor": "end",
        fill: "#7c8da8", "font-size": "11", "font-family": "JetBrains Mono, monospace"
      });
      lbl.textContent = `${Math.round(val)}°`;
      svg.appendChild(lbl);
    }

    const highPts = days.map((d, i) => ({ x: xFor(i), y: yFor(convertTemp(d.maxC)) }));
    const lowPts = days.map((d, i) => ({ x: xFor(i), y: yFor(convertTemp(d.minC)) }));

    const highPath = buildSmoothPath(highPts);
    const lowPath = buildSmoothPath(lowPts);

    // Thermal band polygon between high & low
    const bandPoints = [
      ...highPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`),
      ...lowPts.slice().reverse().map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    ].join(" ");
    svg.appendChild(svgEl("polygon", {
      points: bandPoints,
      fill: "rgba(251, 191, 36, 0.1)"
    }));

    svg.appendChild(svgEl("path", {
      d: highPath, fill: "none", stroke: "#fbbf24", "stroke-width": "2.8", "stroke-linecap": "round"
    }));
    svg.appendChild(svgEl("path", {
      d: lowPath, fill: "none", stroke: "#38bdf8", "stroke-width": "2.8", "stroke-linecap": "round"
    }));

    days.forEach((d, i) => {
      const isSel = i === selectedIndex;
      const x = xFor(i);

      if (isSel) {
        svg.appendChild(svgEl("line", {
          x1: x, y1: pad.top, x2: x, y2: pad.top + plotH,
          stroke: "rgba(255,255,255,0.28)", "stroke-dasharray": "3 3"
        }));
      }

      svg.appendChild(svgEl("circle", {
        cx: highPts[i].x, cy: highPts[i].y, r: isSel ? 6 : 4.2,
        fill: "#fbbf24", stroke: "#060b16", "stroke-width": "2"
      }));
      svg.appendChild(svgEl("circle", {
        cx: lowPts[i].x, cy: lowPts[i].y, r: isSel ? 6 : 4.2,
        fill: "#38bdf8", stroke: "#060b16", "stroke-width": "2"
      }));

      const dayLbl = svgEl("text", {
        x, y: H - 10, "text-anchor": "middle",
        fill: isSel ? "#f5f8ff" : "#7c8da8",
        "font-size": "11",
        "font-family": "JetBrains Mono, monospace"
      });
      dayLbl.textContent = d.shortDay;
      svg.appendChild(dayLbl);

      // Interactive hit column
      const colW = plotW / Math.max(1, days.length - 1);
      const col = svgEl("rect", {
        x: x - colW / 2,
        y: pad.top,
        width: colW,
        height: plotH,
        fill: "transparent",
        cursor: "pointer"
      });

      col.addEventListener("mouseenter", () => {
        if (tooltip) {
          const pctLeft = Math.max(15, Math.min(85, (x / W) * 100));
          tooltip.style.left = `${pctLeft}%`;
          tooltip.innerHTML = `<strong>${d.shortDay}</strong> · H ${Math.round(convertTemp(d.maxC))}° / L ${Math.round(convertTemp(d.minC))}°${unitLabel}`;
          tooltip.classList.remove("is-hidden");
        }
      });
      col.addEventListener("mouseleave", () => {
        if (tooltip) tooltip.classList.add("is-hidden");
      });
      col.addEventListener("click", () => {
        if (typeof onSelectDay === "function") onSelectDay(i);
      });
      svg.appendChild(col);
    });
  }

  global.AtmosCharts = {
    renderHourlyChart,
    renderDailyChart
  };
})(window);
