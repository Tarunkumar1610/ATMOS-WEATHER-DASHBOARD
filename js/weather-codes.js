/**
 * ATMOS – WMO Weather Code Mapping & Crisp SVG Icon Factory
 */
(function (global) {
  "use strict";

  function describeWeatherCode(code, isDay) {
    const day = isDay !== 0;

    if (code === 0) {
      return {
        label: day ? "Clear Sky" : "Clear Night",
        theme: day ? "clear-day" : "clear-night",
        icon: day ? "sun" : "moon"
      };
    }
    if (code === 1 || code === 2) {
      return {
        label: code === 1 ? "Mainly Clear" : "Partly Cloudy",
        theme: day ? "cloudy" : "clear-night",
        icon: day ? "partly-day" : "partly-night"
      };
    }
    if (code === 3) {
      return { label: "Overcast", theme: "overcast", icon: "cloud" };
    }
    if (code === 45 || code === 48) {
      return { label: code === 48 ? "Rime Fog" : "Dense Fog", theme: "fog", icon: "fog" };
    }
    if (code >= 51 && code <= 57) {
      return { label: code >= 56 ? "Freezing Drizzle" : "Light Drizzle", theme: "rain", icon: "drizzle" };
    }
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
      const heavy = code === 65 || code === 82;
      return { label: heavy ? "Heavy Rain" : "Rain Showers", theme: "rain", icon: "rain" };
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return { label: code === 75 || code === 86 ? "Heavy Snow" : "Snowfall", theme: "snow", icon: "snow" };
    }
    if (code >= 95 && code <= 99) {
      return { label: code >= 96 ? "Severe Storm" : "Thunderstorm", theme: "storm", icon: "storm" };
    }
    return { label: "Atmospheric", theme: day ? "cloudy" : "clear-night", icon: "cloud" };
  }

  function getWeatherIconSvg(iconType) {
    switch (iconType) {
      case "sun":
        return `<svg viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="13" fill="#fbbf24"/>
          <g stroke="#fde047" stroke-width="3" stroke-linecap="round">
            <path d="M32 7v7M32 50v7M7 32h7M50 32h7M14.3 14.3l5 5M44.7 44.7l5 5M49.7 14.3l-5 5M19.3 44.7l-5 5"/>
          </g>
        </svg>`;
      case "moon":
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M41.5 41.2A18 18 0 0 1 22.8 14a18.5 18.5 0 1 0 26.2 26.2 17.8 17.8 0 0 1-7.5 1Z" fill="#e2e8f0"/>
          <circle cx="46" cy="18" r="2" fill="#c7d2fe"/>
          <circle cx="51" cy="27" r="1.4" fill="#c7d2fe"/>
        </svg>`;
      case "partly-day":
        return `<svg viewBox="0 0 64 64" fill="none">
          <circle cx="40" cy="22" r="10" fill="#fbbf24"/>
          <path d="M40 7v4M55 22h-4M50.6 11.4l-2.8 2.8M29.4 11.4l2.8 2.8" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M18 47h26a9 9 0 0 0 1-17.9A13 13 0 0 0 20 31a8 8 0 0 0-2 16Z" fill="#e2e8f0"/>
        </svg>`;
      case "partly-night":
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M43 29a11 11 0 0 1-11.5-15 11.2 11.2 0 1 0 15.5 15.5c-1.3-.3-2.6-.5-4-.5Z" fill="#cbd5e1"/>
          <path d="M17 48h25a8.5 8.5 0 0 0 .9-16.9A12 12 0 0 0 19.5 33a7.5 7.5 0 0 0-2.5 15Z" fill="#94a3b8"/>
        </svg>`;
      case "fog":
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M16 36h31a8 8 0 0 0 .9-15.9A11.5 11.5 0 0 0 25 22a7 7 0 0 0-9 14Z" fill="#cbd5e1"/>
          <path d="M14 43h36M18 49h28" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
        </svg>`;
      case "drizzle":
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M17 38h28a8.5 8.5 0 0 0 .9-16.9A12 12 0 0 0 22.5 23a7.5 7.5 0 0 0-5.5 15Z" fill="#cbd5e1"/>
          <path d="M23 44l-2 6M33 44l-2 6M43 44l-2 6" stroke="#7dd3fc" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`;
      case "rain":
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M16 37h30a9 9 0 0 0 1-17.9A12.5 12.5 0 0 0 22 21.5 8 8 0 0 0 16 37Z" fill="#94a3b8"/>
          <path d="M22 43l-3 9M32 43l-3 9M42 43l-3 9" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
        </svg>`;
      case "snow":
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M16 36h30a9 9 0 0 0 1-17.9A12.5 12.5 0 0 0 22 20.5 8 8 0 0 0 16 36Z" fill="#cbd5e1"/>
          <circle cx="22" cy="45" r="2.5" fill="#e0f2fe"/>
          <circle cx="32" cy="50" r="2.5" fill="#e0f2fe"/>
          <circle cx="42" cy="45" r="2.5" fill="#e0f2fe"/>
        </svg>`;
      case "storm":
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M16 35h30a9 9 0 0 0 1-17.9A12.5 12.5 0 0 0 22 19.5 8 8 0 0 0 16 35Z" fill="#64748b"/>
          <path d="M34 36l-7 11h7l-4 10 12-13h-7l4-8Z" fill="#fde047"/>
        </svg>`;
      default:
        return `<svg viewBox="0 0 64 64" fill="none">
          <path d="M16 44h30a9.5 9.5 0 0 0 1-18.9A13 13 0 0 0 21 27.5 8.5 8.5 0 0 0 16 44Z" fill="#cbd5e1"/>
        </svg>`;
    }
  }

  global.AtmosWeatherCodes = {
    describeWeatherCode,
    getWeatherIconSvg
  };
})(window);
