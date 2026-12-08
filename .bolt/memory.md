# Project memory

## Product intent & audience

- **AgriSense** — AgriTech & Climate Resilience platform covering five domains: precision agriculture, cold storage telemetry, crop disease vision diagnostics, decentralized mandi (market) pricing, and rural logistics optimization.
- Audience: farmers/agronomists and agri-supply-chain operators in rural Indian markets (mandi context implies India).
- All data persisted in the project database; seeded with 4 farms, 48 sensor readings, 4 cold stores, sample disease scans, 18 market prices, 5 logistics routes. Data persists across reloads.

## Brand personality & voice

- Practical, field-oriented, trustworthy — a "command center" feel for agricultural operations.
- Product name: **AgriSense**.

## Visual design & UX direction

- Dashboard layout: green/earth-toned palette, sidebar navigation on desktop, mobile menu on smaller screens.
- Five sections: Overview (cross-linked command center with farm totals, canopy health, cold-chain alerts, market movers, recent scans), Precision Ag, Cold Storage, Crop Vision, Mandi Prices, Logistics.
- Patterns in use: telemetry cards with trend sparklines (temp, humidity, soil moisture, pH, NDVI, light); "Simulate ping" to record sensor readings; drift-from-target displays with auto re-graded alert levels; symptom-text disease matching with confidence score, severity, and treatment advice plus scan history; commodity filterable price board with average/best/lowest summaries, community price reporting, one-click verification; shipment planner with recommended vehicle, freight cost, delivery time estimate, and status progression (scheduled → in-transit → delivered).
- Full production-quality, non-cookie-cutter UI per `.bolt/prompt`.

## Decisions, constraints & rationale

- Framework: Vite + React (JSX, Tailwind, lucide-react icons, `@/` alias) per `.bolt/prompt`; no extra UI/icon packages unless requested.
- Disease diagnosis currently uses symptom-description matching (text-based model) rather than image upload.
- Cold storage temperature is user-adjustable and alert levels re-compute automatically from drift.
- Logistics uses a recommendation engine for vehicle type + estimated cost/time; status advanced manually.
- Build passes cleanly; earlier missing-icon and logistics page errors were fixed.

## Open questions & assumptions

- Mandi prices are community-reported/verified — no authoritative feed integration yet.
- Crop Vision operates on text symptom descriptions; no actual image-based model inference confirmed.
- Sensor data is simulated (ping-driven); no real IoT ingestion pipeline.
- Logistics optimization is heuristic (vehicle recommendation), not full route optimization.
- Currency, language localization, and offline/low-connectivity support for rural users not yet addressed.