# ATMOS – Beyond the Forecast

A static, futuristic live weather dashboard built with HTML, CSS, and JavaScript, powered by the free [Open-Meteo](https://open-meteo.com/) Geocoding and Forecast APIs (no API key required).

## Features

- **Live Open-Meteo Telemetry:** Temperature, feels-like temperature, humidity, wind speed/direction/gusts, UV index, visibility, cloud cover, pressure, and sunrise/sunset solar horizon arc.
- **Dynamic Atmospheric Stage:** Sky gradients, celestial sun/moon, starfield, volumetric drifting clouds, fog, Canvas rain/snow particles, and procedural lightning flashes driven by live WMO weather codes.
- **Animated 24-Hour Weather Timeline & Interactive Charts:** Scrubber + Play/Pause timeline animation, 24-hour temperature & precipitation spline chart, and a 7-day High/Low thermal envelope chart with hover tooltips.
- **Global Search & Personalization:** Autocomplete city search, GPS location detection, favourite cities, and instant `°C` / `°F` switching stored in `localStorage`.

## GitHub Pages Deployment

Push the folder contents to any GitHub repository branch and enable **Settings → Pages → Deploy from a branch** (`/` root). No build tools or API keys are required.
