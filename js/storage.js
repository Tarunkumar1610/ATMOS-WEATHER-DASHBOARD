/**
 * ATMOS – LocalStorage Persistence
 */
(function (global) {
  "use strict";

  const KEYS = {
    UNIT: "atmos_unit_v1",
    FAVORITES: "atmos_favorites_v1",
    LAST_LOC: "atmos_last_location_v1"
  };

  const memory = new Map();

  function read(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_) {
      return memory.has(key) ? memory.get(key) : null;
    }
  }

  function write(key, val) {
    try {
      global.localStorage.setItem(key, val);
    } catch (_) {
      memory.set(key, val);
    }
  }

  function getUnit() {
    const u = read(KEYS.UNIT);
    return u === "F" ? "F" : "C";
  }

  function saveUnit(unit) {
    write(KEYS.UNIT, unit === "F" ? "F" : "C");
  }

  function getFavorites() {
    const raw = read(KEYS.FAVORITES);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveFavorites(list) {
    write(KEYS.FAVORITES, JSON.stringify(list));
  }

  function getLastLocation() {
    const raw = read(KEYS.LAST_LOC);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed.lat === "number" && typeof parsed.lon === "number" ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveLastLocation(loc) {
    if (!loc) return;
    write(KEYS.LAST_LOC, JSON.stringify(loc));
  }

  global.AtmosStorage = {
    getUnit,
    saveUnit,
    getFavorites,
    saveFavorites,
    getLastLocation,
    saveLastLocation
  };
})(window);
