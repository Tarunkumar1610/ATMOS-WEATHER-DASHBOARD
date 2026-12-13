/**
 * ATMOS – Open-Meteo API Service
 * Fetches live geocoding results, reverse location labels, and meteorological forecasts.
 */
(function (global) {
  "use strict";

  const GEO_ENDPOINT = "https://geocoding-api.open-meteo.com/v1/search";
  const FORECAST_ENDPOINT = "https://api.open-meteo.com/v1/forecast";
  const REVERSE_GEO_ENDPOINT = "https://api.bigdatacloud.net/data/reverse-geocode-client";

  let searchAbortController = null;
  let forecastAbortController = null;

  async function searchCities(query) {
    if (searchAbortController) {
      searchAbortController.abort();
    }
    searchAbortController = new AbortController();

    const url = new URL(GEO_ENDPOINT);
    url.searchParams.set("name", query.trim());
    url.searchParams.set("count", "6");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const res = await fetch(url.toString(), { signal: searchAbortController.signal });
    if (!res.ok) {
      throw new Error(`Geocoding error (${res.status})`);
    }
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];

    return results.map((item) => ({
      name: item.name,
      region: item.admin1 || "",
      country: item.country || item.country_code || "",
      lat: item.latitude,
      lon: item.longitude
    }));
  }

  async function reverseGeocode(lat, lon) {
    try {
      const url = new URL(REVERSE_GEO_ENDPOINT);
      url.searchParams.set("latitude", String(lat));
      url.searchParams.set("longitude", String(lon));
      url.searchParams.set("localityLanguage", "en");

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Reverse geocode failed");
      const data = await res.json();

      const city = data.city || data.locality || data.principalSubdivision || "Current Location";
      const region = data.principalSubdivision && data.principalSubdivision !== city
        ? data.principalSubdivision
        : "";
      const country = data.countryName || "";

      return { name: city, region, country, lat, lon };
    } catch (_) {
      return {
        name: "Current Location",
        region: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
        country: "GPS Coordinates",
        lat,
        lon
      };
    }
  }

  async function fetchForecast(lat, lon) {
    if (forecastAbortController) {
      forecastAbortController.abort();
    }
    forecastAbortController = new AbortController();

    const url = new URL(FORECAST_ENDPOINT);
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("forecast_days", "7");
    url.searchParams.set(
      "current",
      [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "is_day",
        "precipitation",
        "weather_code",
        "cloud_cover",
        "pressure_msl",
        "wind_speed_10m",
        "wind_direction_10m",
        "wind_gusts_10m",
        "visibility",
        "uv_index"
      ].join(",")
    );
    url.searchParams.set(
      "hourly",
      [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "precipitation_probability",
        "precipitation",
        "weather_code",
        "visibility",
        "uv_index",
        "wind_speed_10m",
        "is_day"
      ].join(",")
    );
    url.searchParams.set(
      "daily",
      [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "sunrise",
        "sunset",
        "uv_index_max",
        "precipitation_sum",
        "precipitation_probability_max",
        "wind_speed_10m_max"
      ].join(",")
    );

    const res = await fetch(url.toString(), { signal: forecastAbortController.signal });
    if (!res.ok) {
      throw new Error(`Open-Meteo forecast error (${res.status})`);
    }
    const data = await res.json();
    if (!data || !data.current || !data.hourly || !data.daily) {
      throw new Error("Incomplete weather payload received.");
    }
    return data;
  }

  global.AtmosApi = {
    searchCities,
    reverseGeocode,
    fetchForecast
  };
})(window);
