/**
 * ATMOS – Beyond the Forecast
 * Main Application Controller
 */
(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const storage = global.AtmosStorage;
    const api = global.AtmosApi;
    const codes = global.AtmosWeatherCodes;
    const charts = global.AtmosCharts;
    const atmosphere = global.createAtmosphereController();

    const FALLBACK_CITY = {
      name: "London",
      region: "England",
      country: "United Kingdom",
      lat: 51.5074,
      lon: -0.1278
    };

    const state = {
      unit: storage.getUnit(),
      location: null,
      weather: null,
      favorites: storage.getFavorites(),
      hourly24: [],
      daily7: [],
      activeHourIndex: 0,
      selectedDayIndex: 0,
      timelineTimer: null,
      clockTimer: null,
      searchDebounce: null,
      searchResults: [],
      searchHighlight: -1
    };

    const el = {
      searchCluster: document.getElementById("searchCluster"),
      citySearchInput: document.getElementById("citySearchInput"),
      searchSpinner: document.getElementById("searchSpinner"),
      searchDropdown: document.getElementById("searchDropdown"),
      detectLocationBtn: document.getElementById("detectLocationBtn"),
      refreshBtn: document.getElementById("refreshBtn"),
      btnUnitC: document.getElementById("btnUnitC"),
      btnUnitF: document.getElementById("btnUnitF"),
      favoritesList: document.getElementById("favoritesList"),
      loadingBanner: document.getElementById("loadingBanner"),
      loadingText: document.getElementById("loadingText"),
      errorBanner: document.getElementById("errorBanner"),
      errorMessage: document.getElementById("errorMessage"),
      retryBtn: document.getElementById("retryBtn"),
      dashboardMain: document.getElementById("dashboardMain"),

      cityName: document.getElementById("cityName"),
      toggleFavoriteBtn: document.getElementById("toggleFavoriteBtn"),
      locationRegion: document.getElementById("locationRegion"),
      localClock: document.getElementById("localClock"),
      timezoneLabel: document.getElementById("timezoneLabel"),
      heroWeatherIcon: document.getElementById("heroWeatherIcon"),
      currentTemp: document.getElementById("currentTemp"),
      conditionLabel: document.getElementById("conditionLabel"),
      todayHiLo: document.getElementById("todayHiLo"),
      feelsLikeVal: document.getElementById("feelsLikeVal"),
      cloudCoverVal: document.getElementById("cloudCoverVal"),
      pressureVal: document.getElementById("pressureVal"),

      humidityStatus: document.getElementById("humidityStatus"),
      humidityVal: document.getElementById("humidityVal"),
      humidityBar: document.getElementById("humidityBar"),
      precipNowText: document.getElementById("precipNowText"),

      windDirLabel: document.getElementById("windDirLabel"),
      windSpeedVal: document.getElementById("windSpeedVal"),
      windGustVal: document.getElementById("windGustVal"),
      windNeedle: document.getElementById("windNeedle"),

      uvLevelBadge: document.getElementById("uvLevelBadge"),
      uvIndexVal: document.getElementById("uvIndexVal"),
      uvMarker: document.getElementById("uvMarker"),
      uvAdviceText: document.getElementById("uvAdviceText"),

      visibilityBadge: document.getElementById("visibilityBadge"),
      visibilityVal: document.getElementById("visibilityVal"),
      visibilityBar: document.getElementById("visibilityBar"),

      daylightDuration: document.getElementById("daylightDuration"),
      solarProgressPath: document.getElementById("solarProgressPath"),
      solarSunDot: document.getElementById("solarSunDot"),
      sunriseVal: document.getElementById("sunriseVal"),
      sunsetVal: document.getElementById("sunsetVal"),

      timelineFocusTime: document.getElementById("timelineFocusTime"),
      timelineFocusTemp: document.getElementById("timelineFocusTemp"),
      timelineFocusCond: document.getElementById("timelineFocusCond"),
      timelinePlayBtn: document.getElementById("timelinePlayBtn"),
      playIcon: document.getElementById("playIcon"),
      playBtnLabel: document.getElementById("playBtnLabel"),
      timelineScrubber: document.getElementById("timelineScrubber"),
      hourlyStrip: document.getElementById("hourlyStrip"),
      hourlyChartSvg: document.getElementById("hourlyChartSvg"),
      hourlyTooltip: document.getElementById("hourlyTooltip"),

      dailyList: document.getElementById("dailyList"),
      dailyChartSvg: document.getElementById("dailyChartSvg"),
      dailyTooltip: document.getElementById("dailyTooltip"),
      selectedDayTitle: document.getElementById("selectedDayTitle"),
      selectedDayCond: document.getElementById("selectedDayCond"),
      sdPrecip: document.getElementById("sdPrecip"),
      sdWind: document.getElementById("sdWind"),
      sdUv: document.getElementById("sdUv"),
      sdSun: document.getElementById("sdSun"),

      toastContainer: document.getElementById("toastContainer")
    };

    /* ---------------- Helpers & Unit Conversions ---------------- */
    function convertTemp(c) {
      return state.unit === "F" ? (c * 9) / 5 + 32 : c;
    }

    function formatTemp(c) {
      if (c === null || c === undefined || Number.isNaN(c)) return "--°";
      return `${Math.round(convertTemp(c))}°`;
    }

    function formatSpeed(kmh) {
      if (kmh === null || kmh === undefined || Number.isNaN(kmh)) return "--";
      if (state.unit === "F") {
        return `${Math.round(kmh * 0.621371)} mph`;
      }
      return `${Math.round(kmh)} km/h`;
    }

    function formatVisibility(meters) {
      if (meters === null || meters === undefined || Number.isNaN(meters)) return "--";
      if (state.unit === "F") {
        const miles = meters / 1609.344;
        return `${miles >= 10 ? Math.round(miles) : miles.toFixed(1)} mi`;
      }
      const km = meters / 1000;
      return `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`;
    }

    function compassCardinal(deg) {
      const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
      return dirs[Math.round(((deg % 360) / 22.5)) % 16];
    }

    function uvCategory(uv) {
      if (uv < 3) return { label: "Low", advice: "Minimal sun protection needed" };
      if (uv < 6) return { label: "Moderate", advice: "Sunglasses & SPF 30+ advised" };
      if (uv < 8) return { label: "High", advice: "Seek shade near midday" };
      if (uv < 11) return { label: "Very High", advice: "Extra protection essential" };
      return { label: "Extreme", advice: "Avoid direct solar exposure" };
    }

    function formatIsoClock(isoStr) {
      if (!isoStr || !isoStr.includes("T")) return "--:--";
      return isoStr.split("T")[1].slice(0, 5);
    }

    function locationKey(loc) {
      return `${loc.lat.toFixed(2)},${loc.lon.toFixed(2)}`;
    }

    function showToast(msg) {
      if (!el.toastContainer) return;
      const div = document.createElement("div");
      div.className = "toast";
      div.textContent = msg;
      el.toastContainer.appendChild(div);
      global.setTimeout(() => div.remove(), 2600);
    }

    function setLoading(active, msg) {
      el.loadingBanner.classList.toggle("is-hidden", !active);
      if (msg) el.loadingText.textContent = msg;
    }

    function setError(message) {
      if (!message) {
        el.errorBanner.classList.add("is-hidden");
        return;
      }
      el.errorMessage.textContent = message;
      el.errorBanner.classList.remove("is-hidden");
    }

    /* ---------------- Live City Clock ---------------- */
    function updateCityClock() {
      if (!state.weather) return;
      const offsetSec = state.weather.utc_offset_seconds || 0;
      const cityNow = new Date(Date.now() + offsetSec * 1000);
      const hh = String(cityNow.getUTCHours()).padStart(2, "0");
      const mm = String(cityNow.getUTCMinutes()).padStart(2, "0");
      el.localClock.textContent = `${hh}:${mm}`;
    }

    function startClock() {
      if (state.clockTimer) global.clearInterval(state.clockTimer);
      updateCityClock();
      state.clockTimer = global.setInterval(updateCityClock, 15000);
    }

    /* ---------------- Data Normalization ---------------- */
    function buildHourly24(data) {
      const times = data.hourly.time || [];
      const curPrefix = (data.current.time || "").slice(0, 13);
      let startIdx = times.findIndex((t) => t.startsWith(curPrefix));
      if (startIdx < 0) startIdx = 0;

      const slice = [];
      for (let i = startIdx; i < Math.min(times.length, startIdx + 24); i++) {
        slice.push({
          timeIso: times[i],
          label: i === startIdx ? "Now" : formatIsoClock(times[i]),
          tempC: data.hourly.temperature_2m[i],
          feelsC: data.hourly.apparent_temperature[i],
          pop: data.hourly.precipitation_probability ? (data.hourly.precipitation_probability[i] ?? 0) : 0,
          code: data.hourly.weather_code[i],
          isDay: data.hourly.is_day ? data.hourly.is_day[i] : 1,
          windKmh: data.hourly.wind_speed_10m[i],
          uv: data.hourly.uv_index ? (data.hourly.uv_index[i] ?? 0) : 0,
          visM: data.hourly.visibility ? data.hourly.visibility[i] : null
        });
      }
      return slice;
    }

    function buildDaily7(data) {
      const days = data.daily.time || [];
      return days.map((dateStr, i) => {
        const d = new Date(`${dateStr}T12:00:00`);
        const shortDay = i === 0 ? "Today" : d.toLocaleDateString(undefined, { weekday: "short" });
        const fullDay = i === 0 ? "Today" : d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
        return {
          dateStr,
          shortDay,
          fullDay,
          code: data.daily.weather_code[i],
          maxC: data.daily.temperature_2m_max[i],
          minC: data.daily.temperature_2m_min[i],
          sunrise: data.daily.sunrise[i],
          sunset: data.daily.sunset[i],
          uvMax: data.daily.uv_index_max[i],
          precipSum: data.daily.precipitation_sum[i],
          popMax: data.daily.precipitation_probability_max[i] ?? 0,
          windMaxKmh: data.daily.wind_speed_10m_max[i]
        };
      });
    }

    /* ---------------- Rendering ---------------- */
    function renderHeroAndMetrics() {
      const data = state.weather;
      const loc = state.location;
      if (!data || !loc) return;

      const cur = data.current;
      const meta = codes.describeWeatherCode(cur.weather_code, cur.is_day);
      atmosphere.setTheme(meta.theme);

      el.cityName.textContent = loc.name;
      const regionParts = [loc.region, loc.country].filter(Boolean);
      el.locationRegion.textContent = regionParts.length ? regionParts.join(" · ") : `${loc.lat.toFixed(2)}°, ${loc.lon.toFixed(2)}°`;
      el.timezoneLabel.textContent = data.timezone_abbreviation || "LOCAL";

      el.heroWeatherIcon.innerHTML = codes.getWeatherIconSvg(meta.icon);
      el.currentTemp.textContent = formatTemp(cur.temperature_2m);
      el.conditionLabel.textContent = meta.label;

      const today = state.daily7[0];
      if (today) {
        el.todayHiLo.textContent = `H: ${formatTemp(today.maxC)} · L: ${formatTemp(today.minC)}`;
      }
      el.feelsLikeVal.textContent = formatTemp(cur.apparent_temperature);
      el.cloudCoverVal.textContent = `${Math.round(cur.cloud_cover ?? 0)}%`;
      el.pressureVal.textContent = `${Math.round(cur.pressure_msl ?? 0)} hPa`;

      // Humidity
      const hum = Math.round(cur.relative_humidity_2m ?? 0);
      el.humidityVal.textContent = `${hum}%`;
      el.humidityBar.style.width = `${Math.min(100, Math.max(0, hum))}%`;
      el.humidityStatus.textContent = hum < 35 ? "Dry" : hum <= 65 ? "Optimal" : "Humid";
      el.precipNowText.textContent = `Precipitation: ${(cur.precipitation ?? 0).toFixed(1)} mm`;

      // Wind
      const windDeg = cur.wind_direction_10m ?? 0;
      el.windSpeedVal.textContent = formatSpeed(cur.wind_speed_10m);
      el.windGustVal.textContent = `Gusts: ${formatSpeed(cur.wind_gusts_10m)}`;
      el.windDirLabel.textContent = `${compassCardinal(windDeg)} · ${Math.round(windDeg)}°`;
      el.windNeedle.style.transform = `rotate(${windDeg}deg)`;

      // UV Index (fallback to current hour if null)
      const uv = cur.uv_index ?? (state.hourly24[0] ? state.hourly24[0].uv : 0);
      const uvMeta = uvCategory(uv);
      el.uvIndexVal.textContent = uv.toFixed(1);
      el.uvLevelBadge.textContent = uvMeta.label;
      el.uvAdviceText.textContent = uvMeta.advice;
      el.uvMarker.style.left = `${Math.min(100, (uv / 11) * 100)}%`;

      // Visibility
      const visMeters = cur.visibility ?? (state.hourly24[0] ? state.hourly24[0].visM : 10000);
      el.visibilityVal.textContent = formatVisibility(visMeters);
      const visKm = (visMeters || 0) / 1000;
      el.visibilityBar.style.width = `${Math.min(100, (visKm / 25) * 100)}%`;
      el.visibilityBadge.textContent = visKm >= 15 ? "Crystal" : visKm >= 8 ? "Clear" : visKm >= 3 ? "Moderate" : "Low";

      // Solar Horizon Arc
      renderSolarArc(today, data.utc_offset_seconds || 0);
      updateFavoriteButton();
      startClock();
    }

    function renderSolarArc(today, utcOffsetSeconds) {
      if (!today || !today.sunrise || !today.sunset) return;
      el.sunriseVal.textContent = formatIsoClock(today.sunrise);
      el.sunsetVal.textContent = formatIsoClock(today.sunset);

      const parseLocalMinutes = (iso) => {
        const timePart = iso.split("T")[1] || "06:00";
        const [h, m] = timePart.split(":").map(Number);
        return h * 60 + m;
      };

      const riseMin = parseLocalMinutes(today.sunrise);
      const setMin = parseLocalMinutes(today.sunset);
      const spanMin = Math.max(1, setMin - riseMin);
      const durH = Math.floor(spanMin / 60);
      const durM = spanMin % 60;
      el.daylightDuration.textContent = `${durH}h ${durM}m daylight`;

      const cityNow = new Date(Date.now() + utcOffsetSeconds * 1000);
      const nowMin = cityNow.getUTCHours() * 60 + cityNow.getUTCMinutes();
      const progress = Math.max(0, Math.min(1, (nowMin - riseMin) / spanMin));

      if (el.solarProgressPath && el.solarSunDot) {
        try {
          const len = el.solarProgressPath.getTotalLength();
          el.solarProgressPath.style.strokeDasharray = String(len);
          el.solarProgressPath.style.strokeDashoffset = String(len * (1 - progress));
          const pt = el.solarProgressPath.getPointAtLength(len * progress);
          el.solarSunDot.setAttribute("cx", pt.x.toFixed(1));
          el.solarSunDot.setAttribute("cy", pt.y.toFixed(1));
        } catch (_) {}
      }
    }

    function renderHourlyTimeline() {
      if (!state.hourly24.length) return;
      el.timelineScrubber.max = String(state.hourly24.length - 1);
      el.timelineScrubber.value = String(state.activeHourIndex);
      el.hourlyStrip.innerHTML = "";

      state.hourly24.forEach((h, idx) => {
        const meta = codes.describeWeatherCode(h.code, h.isDay);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hour-card" + (idx === state.activeHourIndex ? " is-active" : "");
        btn.setAttribute("role", "listitem");

        const timeEl = document.createElement("span");
        timeEl.className = "hour-time";
        timeEl.textContent = h.label;

        const iconEl = document.createElement("div");
        iconEl.className = "hour-icon";
        iconEl.innerHTML = codes.getWeatherIconSvg(meta.icon);

        const tempEl = document.createElement("span");
        tempEl.className = "hour-temp";
        tempEl.textContent = formatTemp(h.tempC);

        const popEl = document.createElement("span");
        popEl.className = "hour-pop";
        popEl.textContent = h.pop > 0 ? `${h.pop}%` : "0%";

        btn.append(timeEl, iconEl, tempEl, popEl);
        btn.addEventListener("click", () => setActiveHour(idx, true));
        el.hourlyStrip.appendChild(btn);
      });

      updateTimelineReadout();

      charts.renderHourlyChart({
        svg: el.hourlyChartSvg,
        tooltip: el.hourlyTooltip,
        hours: state.hourly24,
        activeIndex: state.activeHourIndex,
        convertTemp,
        unitLabel: state.unit,
        onSelectHour: (idx) => setActiveHour(idx, true)
      });
    }

    function updateTimelineReadout() {
      const h = state.hourly24[state.activeHourIndex];
      if (!h) return;
      const meta = codes.describeWeatherCode(h.code, h.isDay);
      el.timelineFocusTime.textContent = h.label;
      el.timelineFocusTemp.textContent = formatTemp(h.tempC);
      el.timelineFocusCond.textContent = `${meta.label} · ${h.pop}% precip`;
    }

    function setActiveHour(idx, pauseAnimation) {
      if (pauseAnimation) stopTimelineAnimation();
      state.activeHourIndex = Math.max(0, Math.min(state.hourly24.length - 1, idx));
      el.timelineScrubber.value = String(state.activeHourIndex);

      const cards = el.hourlyStrip.querySelectorAll(".hour-card");
      cards.forEach((c, i) => {
        const active = i === state.activeHourIndex;
        c.classList.toggle("is-active", active);
        if (active) {
          c.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });

      updateTimelineReadout();
      charts.renderHourlyChart({
        svg: el.hourlyChartSvg,
        tooltip: el.hourlyTooltip,
        hours: state.hourly24,
        activeIndex: state.activeHourIndex,
        convertTemp,
        unitLabel: state.unit,
        onSelectHour: (i) => setActiveHour(i, true)
      });
    }

    function stopTimelineAnimation() {
      if (state.timelineTimer) {
        global.clearInterval(state.timelineTimer);
        state.timelineTimer = null;
      }
      el.timelinePlayBtn.classList.remove("is-playing");
      el.timelinePlayBtn.setAttribute("aria-pressed", "false");
      el.playBtnLabel.textContent = "Animate";
      el.playIcon.innerHTML = `<path d="M8 5v14l11-7z"/>`;
    }

    function toggleTimelineAnimation() {
      if (state.timelineTimer) {
        stopTimelineAnimation();
        return;
      }
      el.timelinePlayBtn.classList.add("is-playing");
      el.timelinePlayBtn.setAttribute("aria-pressed", "true");
      el.playBtnLabel.textContent = "Pause";
      el.playIcon.innerHTML = `<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>`;

      state.timelineTimer = global.setInterval(() => {
        const next = (state.activeHourIndex + 1) % state.hourly24.length;
        setActiveHour(next, false);
      }, 900);
    }

    function renderDailyForecast() {
      if (!state.daily7.length) return;

      const globalMin = Math.min(...state.daily7.map((d) => d.minC));
      const globalMax = Math.max(...state.daily7.map((d) => d.maxC));
      const globalSpan = Math.max(1, globalMax - globalMin);

      el.dailyList.innerHTML = "";

      state.daily7.forEach((d, idx) => {
        const meta = codes.describeWeatherCode(d.code, 1);
        const row = document.createElement("button");
        row.type = "button";
        row.className = "daily-row" + (idx === state.selectedDayIndex ? " is-selected" : "");
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(idx === state.selectedDayIndex));

        const dayEl = document.createElement("span");
        dayEl.className = "daily-day";
        dayEl.textContent = d.shortDay;

        const iconEl = document.createElement("div");
        iconEl.className = "daily-icon";
        iconEl.innerHTML = codes.getWeatherIconSvg(meta.icon);

        const condCol = document.createElement("div");
        condCol.className = "daily-cond-col";
        const condName = document.createElement("span");
        condName.className = "daily-cond-name";
        condName.textContent = meta.label;
        const popSpan = document.createElement("span");
        popSpan.className = "daily-pop";
        popSpan.textContent = d.popMax > 0 ? `Rain ${d.popMax}%` : "Dry";
        condCol.append(condName, popSpan);

        const rangeCol = document.createElement("div");
        rangeCol.className = "daily-range-col";

        const minLbl = document.createElement("span");
        minLbl.className = "daily-temp-min";
        minLbl.textContent = formatTemp(d.minC);

        const track = document.createElement("div");
        track.className = "range-track";
        const bar = document.createElement("div");
        bar.className = "range-bar";
        const leftPct = ((d.minC - globalMin) / globalSpan) * 100;
        const widthPct = Math.max(8, ((d.maxC - d.minC) / globalSpan) * 100);
        bar.style.left = `${leftPct}%`;
        bar.style.width = `${widthPct}%`;
        track.appendChild(bar);

        const maxLbl = document.createElement("span");
        maxLbl.className = "daily-temp-max";
        maxLbl.textContent = formatTemp(d.maxC);

        rangeCol.append(minLbl, track, maxLbl);
        row.append(dayEl, iconEl, condCol, rangeCol);

        row.addEventListener("click", () => selectDay(idx));
        el.dailyList.appendChild(row);
      });

      renderSelectedDayDetails();
      charts.renderDailyChart({
        svg: el.dailyChartSvg,
        tooltip: el.dailyTooltip,
        days: state.daily7,
        selectedIndex: state.selectedDayIndex,
        convertTemp,
        unitLabel: state.unit,
        onSelectDay: (i) => selectDay(i)
      });
    }

    function renderSelectedDayDetails() {
      const d = state.daily7[state.selectedDayIndex];
      if (!d) return;
      const meta = codes.describeWeatherCode(d.code, 1);
      el.selectedDayTitle.textContent = d.fullDay;
      el.selectedDayCond.textContent = `${meta.label} · ${formatTemp(d.minC)} to ${formatTemp(d.maxC)}`;
      el.sdPrecip.textContent = `${(d.precipSum ?? 0).toFixed(1)} mm (${d.popMax}%)`;
      el.sdWind.textContent = formatSpeed(d.windMaxKmh);
      el.sdUv.textContent = `${(d.uvMax ?? 0).toFixed(1)} (${uvCategory(d.uvMax ?? 0).label})`;
      el.sdSun.textContent = `${formatIsoClock(d.sunrise)} – ${formatIsoClock(d.sunset)}`;
    }

    function selectDay(idx) {
      state.selectedDayIndex = Math.max(0, Math.min(state.daily7.length - 1, idx));
      renderDailyForecast();
    }

    function renderAll() {
      renderHeroAndMetrics();
      renderHourlyTimeline();
      renderDailyForecast();
      renderFavorites();
    }

    /* ---------------- Favorites ---------------- */
    function isCurrentFavorite() {
      if (!state.location) return false;
      const key = locationKey(state.location);
      return state.favorites.some((f) => locationKey(f) === key);
    }

    function updateFavoriteButton() {
      const saved = isCurrentFavorite();
      el.toggleFavoriteBtn.classList.toggle("is-saved", saved);
      el.toggleFavoriteBtn.setAttribute("aria-label", saved ? "Remove from favourites" : "Save to favourites");
    }

    function toggleFavorite() {
      if (!state.location) return;
      const key = locationKey(state.location);
      if (isCurrentFavorite()) {
        state.favorites = state.favorites.filter((f) => locationKey(f) !== key);
        showToast(`Removed ${state.location.name} from favourites.`);
      } else {
        state.favorites.unshift({
          name: state.location.name,
          region: state.location.region,
          country: state.location.country,
          lat: state.location.lat,
          lon: state.location.lon,
          lastTempC: state.weather ? state.weather.current.temperature_2m : null
        });
        showToast(`Saved ${state.location.name} to favourites.`);
      }
      storage.saveFavorites(state.favorites);
      updateFavoriteButton();
      renderFavorites();
    }

    function renderFavorites() {
      el.favoritesList.innerHTML = "";
      if (!state.favorites.length) {
        const empty = document.createElement("span");
        empty.className = "fav-empty";
        empty.textContent = "Star any city to pin it here for one-click access.";
        el.favoritesList.appendChild(empty);
        return;
      }

      const activeKey = state.location ? locationKey(state.location) : "";

      state.favorites.forEach((fav) => {
        const chip = document.createElement("div");
        chip.className = "fav-chip" + (locationKey(fav) === activeKey ? " is-active" : "");

        const labelBtn = document.createElement("span");
        labelBtn.textContent = fav.lastTempC !== null && fav.lastTempC !== undefined
          ? `${fav.name} · ${formatTemp(fav.lastTempC)}`
          : fav.name;
        chip.addEventListener("click", () => loadLocation(fav));

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "fav-chip-remove";
        removeBtn.setAttribute("aria-label", `Remove ${fav.name}`);
        removeBtn.textContent = "×";
        removeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.favorites = state.favorites.filter((x) => locationKey(x) !== locationKey(fav));
          storage.saveFavorites(state.favorites);
          updateFavoriteButton();
          renderFavorites();
        });

        chip.append(labelBtn, removeBtn);
        el.favoritesList.appendChild(chip);
      });
    }

    /* ---------------- Weather Loading ---------------- */
    async function loadLocation(loc) {
      stopTimelineAnimation();
      setError("");
      setLoading(true, `Fetching live Open-Meteo telemetry for ${loc.name}...`);
      state.location = loc;
      storage.saveLastLocation(loc);

      try {
        const data = await api.fetchForecast(loc.lat, loc.lon);
        state.weather = data;
        state.hourly24 = buildHourly24(data);
        state.daily7 = buildDaily7(data);
        state.activeHourIndex = 0;
        state.selectedDayIndex = 0;

        // Update cached temp in favourites if present
        const key = locationKey(loc);
        const favMatch = state.favorites.find((f) => locationKey(f) === key);
        if (favMatch) {
          favMatch.lastTempC = data.current.temperature_2m;
          storage.saveFavorites(state.favorites);
        }

        renderAll();
        setLoading(false);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        setLoading(false);
        setError(err && err.message ? err.message : "Unable to load live forecast data.");
      }
    }

    function detectCurrentLocation(silentFallback) {
      if (!global.navigator.geolocation) {
        if (!silentFallback) showToast("Geolocation is not supported by your browser.");
        loadLocation(storage.getLastLocation() || FALLBACK_CITY);
        return;
      }

      setLoading(true, "Detecting your atmospheric coordinates...");
      global.navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          const resolved = await api.reverseGeocode(latitude, longitude);
          loadLocation(resolved);
        },
        () => {
          if (!silentFallback) {
            showToast("Location permission denied — showing saved/default city.");
          }
          loadLocation(storage.getLastLocation() || FALLBACK_CITY);
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
      );
    }

    /* ---------------- Autocomplete Search ---------------- */
    function closeDropdown() {
      el.searchDropdown.classList.add("is-hidden");
      el.citySearchInput.setAttribute("aria-expanded", "false");
      state.searchHighlight = -1;
    }

    function renderSearchResults(results) {
      state.searchResults = results;
      state.searchHighlight = -1;
      el.searchDropdown.innerHTML = "";

      if (!results.length) {
        const empty = document.createElement("li");
        empty.className = "search-empty";
        empty.textContent = "No matching cities found.";
        el.searchDropdown.appendChild(empty);
      } else {
        results.forEach((city, idx) => {
          const li = document.createElement("li");
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "search-option";
          btn.setAttribute("role", "option");

          const main = document.createElement("div");
          main.className = "search-opt-main";
          const nameEl = document.createElement("span");
          nameEl.className = "search-opt-city";
          nameEl.textContent = city.name;
          const metaEl = document.createElement("span");
          metaEl.className = "search-opt-meta";
          metaEl.textContent = [city.region, city.country].filter(Boolean).join(", ");
          main.append(nameEl, metaEl);

          const coordsEl = document.createElement("span");
          coordsEl.className = "search-opt-coords";
          coordsEl.textContent = `${city.lat.toFixed(2)}, ${city.lon.toFixed(2)}`;

          btn.append(main, coordsEl);
          btn.addEventListener("click", () => {
            el.citySearchInput.value = city.name;
            closeDropdown();
            loadLocation(city);
          });

          li.appendChild(btn);
          el.searchDropdown.appendChild(li);
        });
      }

      el.searchDropdown.classList.remove("is-hidden");
      el.citySearchInput.setAttribute("aria-expanded", "true");
    }

    function updateSearchHighlight() {
      const options = el.searchDropdown.querySelectorAll(".search-option");
      options.forEach((opt, i) => {
        opt.classList.toggle("is-highlighted", i === state.searchHighlight);
      });
    }

    el.citySearchInput.addEventListener("input", () => {
      const query = el.citySearchInput.value.trim();
      if (state.searchDebounce) global.clearTimeout(state.searchDebounce);

      if (query.length < 2) {
        closeDropdown();
        el.searchSpinner.classList.add("is-hidden");
        return;
      }

      state.searchDebounce = global.setTimeout(async () => {
        el.searchSpinner.classList.remove("is-hidden");
        try {
          const results = await api.searchCities(query);
          renderSearchResults(results);
        } catch (err) {
          if (err && err.name !== "AbortError") {
            closeDropdown();
          }
        } finally {
          el.searchSpinner.classList.add("is-hidden");
        }
      }, 260);
    });

    el.citySearchInput.addEventListener("keydown", (e) => {
      if (el.searchDropdown.classList.contains("is-hidden") || !state.searchResults.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        state.searchHighlight = (state.searchHighlight + 1) % state.searchResults.length;
        updateSearchHighlight();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        state.searchHighlight = (state.searchHighlight - 1 + state.searchResults.length) % state.searchResults.length;
        updateSearchHighlight();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const chosen = state.searchHighlight >= 0 ? state.searchResults[state.searchHighlight] : state.searchResults[0];
        if (chosen) {
          el.citySearchInput.value = chosen.name;
          closeDropdown();
          loadLocation(chosen);
        }
      } else if (e.key === "Escape") {
        closeDropdown();
      }
    });

    document.addEventListener("click", (e) => {
      if (el.searchCluster && !el.searchCluster.contains(e.target)) {
        closeDropdown();
      }
    });

    /* ---------------- Unit Switch & Controls ---------------- */
    function setUnit(nextUnit) {
      if (state.unit === nextUnit) return;
      state.unit = nextUnit;
      storage.saveUnit(nextUnit);
      applyUnitButtons();
      renderAll();
    }

    function applyUnitButtons() {
      const isC = state.unit === "C";
      el.btnUnitC.classList.toggle("is-active", isC);
      el.btnUnitC.setAttribute("aria-pressed", String(isC));
      el.btnUnitF.classList.toggle("is-active", !isC);
      el.btnUnitF.setAttribute("aria-pressed", String(!isC));
    }

    el.btnUnitC.addEventListener("click", () => setUnit("C"));
    el.btnUnitF.addEventListener("click", () => setUnit("F"));
    el.toggleFavoriteBtn.addEventListener("click", toggleFavorite);
    el.detectLocationBtn.addEventListener("click", () => detectCurrentLocation(false));
    el.refreshBtn.addEventListener("click", () => {
      if (state.location) loadLocation(state.location);
    });
    el.retryBtn.addEventListener("click", () => {
      if (state.location) loadLocation(state.location);
    });
    el.timelineScrubber.addEventListener("input", () => {
      setActiveHour(Number(el.timelineScrubber.value), true);
    });
    el.timelinePlayBtn.addEventListener("click", toggleTimelineAnimation);

    /* ---------------- Boot ---------------- */
    applyUnitButtons();
    renderFavorites();

    const savedLoc = storage.getLastLocation();
    if (savedLoc) {
      loadLocation(savedLoc);
    } else {
      detectCurrentLocation(true);
    }
  });
})(window);
