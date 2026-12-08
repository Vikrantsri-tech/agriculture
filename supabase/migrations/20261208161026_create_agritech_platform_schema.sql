/*
# AgriTech & Climate Resilience platform schema

1. Plain-English summary
Creates the core data model for an agriculture and climate resilience platform:
farms and their sensor telemetry, cold storage units, crop disease scans,
decentralized mandi (market) prices, and rural logistics routes. The database
is seeded with realistic starter data so the app is usable immediately.

2. New Tables
- `farms`: each monitored farm plot — name, location, area, crop, soil health
  score, latest NDVI, irrigation mode.
- `farm_sensor_readings`: telemetry rows for a farm (temperature, humidity,
  soil moisture, pH, NDVI, light) with a recorded_at timestamp.
- `cold_storage_units`: cold rooms — capacity, current/target temperature,
  humidity, compressor status, door opens, daily power draw, alert level.
- `crop_scans`: crop disease vision results — crop, observed symptoms,
  predicted diagnosis, confidence, severity, recommended treatment.
- `mandi_prices`: decentralized market price entries — commodity, mandi
  (market) name, region, price per quintal, arrivals, change vs previous day,
  community verification flag.
- `logistics_routes`: rural transport routes — origin, destination, distance,
  load, vehicle, cost per tonne-km, ETA, cold-chain flag, status.

3. Security
- RLS enabled on every table.
- Single-tenant, shared-data platform with no sign-in, so all policies allow
  anon + authenticated access (`USING (true)` / `WITH CHECK (true)`) — the
  data is intentionally shared between all users of the app.
- Separate SELECT / INSERT / UPDATE / DELETE policies per table.
- Explicit GRANTs limited to the verbs the app uses, for anon +
  authenticated, plus service_role for privileged tooling.

4. Seed data
- 4 farms, 12 hourly sensor readings each, 4 cold storage units, 4 example
  crop scans, 18 mandi price rows across 8 commodities, and 5 logistics
  routes. Seed rows reference each other by stable names (no hardcoded
  UUIDs) so a fresh rebuild reproduces them.
*/

-- ---------------------------------------------------------------- farms
CREATE TABLE IF NOT EXISTS farms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  location text NOT NULL,
  area_hectares numeric NOT NULL,
  crop text NOT NULL,
  soil_health_score integer NOT NULL DEFAULT 70,
  ndvi numeric NOT NULL DEFAULT 0.6,
  irrigation_mode text NOT NULL DEFAULT 'drip',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------- farm_sensor_readings
CREATE TABLE IF NOT EXISTS farm_sensor_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  temperature_c numeric NOT NULL,
  humidity_pct numeric NOT NULL,
  soil_moisture_pct numeric NOT NULL,
  ph numeric NOT NULL,
  ndvi numeric NOT NULL,
  light_lux integer NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_farm_time
  ON farm_sensor_readings (farm_id, recorded_at DESC);

-- ---------------------------------------------------- cold_storage_units
CREATE TABLE IF NOT EXISTS cold_storage_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  location text NOT NULL,
  capacity_kg integer NOT NULL,
  temperature_c numeric NOT NULL,
  target_temp_c numeric NOT NULL DEFAULT 4,
  humidity_pct numeric NOT NULL,
  compressor_status text NOT NULL DEFAULT 'normal',
  door_opens_today integer NOT NULL DEFAULT 0,
  power_kwh_today numeric NOT NULL DEFAULT 0,
  produce text NOT NULL DEFAULT 'Mixed vegetables',
  alert_level text NOT NULL DEFAULT 'ok',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------ crop_scans
CREATE TABLE IF NOT EXISTS crop_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_name text NOT NULL,
  crop text NOT NULL,
  symptoms text NOT NULL,
  diagnosis text NOT NULL,
  confidence integer NOT NULL,
  severity text NOT NULL,
  treatment text NOT NULL,
  scanned_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_crop_scans_time ON crop_scans (scanned_at DESC);

-- ----------------------------------------------------------- mandi_prices
CREATE TABLE IF NOT EXISTS mandi_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commodity text NOT NULL,
  mandi text NOT NULL,
  region text NOT NULL,
  price_per_quintal integer NOT NULL,
  arrivals_tonnes numeric NOT NULL,
  change_pct numeric NOT NULL DEFAULT 0,
  is_verified boolean NOT NULL DEFAULT false,
  reported_by text NOT NULL DEFAULT 'community',
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_mandi_commodity_time
  ON mandi_prices (commodity, recorded_at DESC);

-- -------------------------------------------------------- logistics_routes
CREATE TABLE IF NOT EXISTS logistics_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  origin text NOT NULL,
  destination text NOT NULL,
  distance_km integer NOT NULL,
  load_tonnes numeric NOT NULL,
  vehicle text NOT NULL,
  cost_per_ton_km numeric NOT NULL,
  eta_hours numeric NOT NULL,
  cold_chain boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------- RLS
ALTER TABLE farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE farm_sensor_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE cold_storage_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE crop_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE mandi_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE logistics_routes ENABLE ROW LEVEL SECURITY;

-- Farms
DROP POLICY IF EXISTS "farms_select" ON farms;
CREATE POLICY "farms_select" ON farms FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "farms_insert" ON farms;
CREATE POLICY "farms_insert" ON farms FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "farms_update" ON farms;
CREATE POLICY "farms_update" ON farms FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "farms_delete" ON farms;
CREATE POLICY "farms_delete" ON farms FOR DELETE TO anon, authenticated USING (true);

-- Sensor readings
DROP POLICY IF EXISTS "sensor_readings_select" ON farm_sensor_readings;
CREATE POLICY "sensor_readings_select" ON farm_sensor_readings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "sensor_readings_insert" ON farm_sensor_readings;
CREATE POLICY "sensor_readings_insert" ON farm_sensor_readings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "sensor_readings_update" ON farm_sensor_readings;
CREATE POLICY "sensor_readings_update" ON farm_sensor_readings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "sensor_readings_delete" ON farm_sensor_readings;
CREATE POLICY "sensor_readings_delete" ON farm_sensor_readings FOR DELETE TO anon, authenticated USING (true);

-- Cold storage
DROP POLICY IF EXISTS "cold_storage_select" ON cold_storage_units;
CREATE POLICY "cold_storage_select" ON cold_storage_units FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "cold_storage_insert" ON cold_storage_units;
CREATE POLICY "cold_storage_insert" ON cold_storage_units FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "cold_storage_update" ON cold_storage_units;
CREATE POLICY "cold_storage_update" ON cold_storage_units FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "cold_storage_delete" ON cold_storage_units;
CREATE POLICY "cold_storage_delete" ON cold_storage_units FOR DELETE TO anon, authenticated USING (true);

-- Crop scans
DROP POLICY IF EXISTS "crop_scans_select" ON crop_scans;
CREATE POLICY "crop_scans_select" ON crop_scans FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "crop_scans_insert" ON crop_scans;
CREATE POLICY "crop_scans_insert" ON crop_scans FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "crop_scans_update" ON crop_scans;
CREATE POLICY "crop_scans_update" ON crop_scans FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "crop_scans_delete" ON crop_scans;
CREATE POLICY "crop_scans_delete" ON crop_scans FOR DELETE TO anon, authenticated USING (true);

-- Mandi prices
DROP POLICY IF EXISTS "mandi_prices_select" ON mandi_prices;
CREATE POLICY "mandi_prices_select" ON mandi_prices FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "mandi_prices_insert" ON mandi_prices;
CREATE POLICY "mandi_prices_insert" ON mandi_prices FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "mandi_prices_update" ON mandi_prices;
CREATE POLICY "mandi_prices_update" ON mandi_prices FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "mandi_prices_delete" ON mandi_prices;
CREATE POLICY "mandi_prices_delete" ON mandi_prices FOR DELETE TO anon, authenticated USING (true);

-- Logistics routes
DROP POLICY IF EXISTS "logistics_select" ON logistics_routes;
CREATE POLICY "logistics_select" ON logistics_routes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "logistics_insert" ON logistics_routes;
CREATE POLICY "logistics_insert" ON logistics_routes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "logistics_update" ON logistics_routes;
CREATE POLICY "logistics_update" ON logistics_routes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "logistics_delete" ON logistics_routes;
CREATE POLICY "logistics_delete" ON logistics_routes FOR DELETE TO anon, authenticated USING (true);

-- ----------------------------------------------------------------- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON farms, farm_sensor_readings,
  cold_storage_units, crop_scans, mandi_prices, logistics_routes
  TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON farms, farm_sensor_readings,
  cold_storage_units, crop_scans, mandi_prices, logistics_routes
  TO service_role;

-- ------------------------------------------------------------------- Seed
INSERT INTO farms (name, location, area_hectares, crop, soil_health_score, ndvi, irrigation_mode) VALUES
  ('Greenfields Plot A', 'Nashik, Maharashtra', 12.5, 'Grapes', 82, 0.74, 'drip'),
  ('Sunrise Paddy Fields', 'Krishna Delta, Andhra Pradesh', 20.0, 'Paddy', 76, 0.81, 'flood'),
  ('Kaveri Vegetable Farm', 'Hosur, Tamil Nadu', 6.2, 'Tomato', 64, 0.58, 'sprinkler'),
  ('Terrawheat Block 3', 'Indore, Madhya Pradesh', 30.0, 'Wheat', 71, 0.69, 'pivot')
ON CONFLICT (name) DO NOTHING;

-- 12 hourly readings per farm, deterministic on hour index only
INSERT INTO farm_sensor_readings (farm_id, recorded_at, temperature_c, humidity_pct, soil_moisture_pct, ph, ndvi, light_lux)
SELECT f.id,
       now() - (g.i || ' hours')::interval,
       round((24 + sin(g.i / 4.0) * 6 + (abs(hashtext(f.name)) % 3))::numeric, 1),
       round((62 + cos(g.i / 5.0) * 12)::numeric, 0),
       round((48 + sin(g.i / 6.0) * 18 + (f.area_hectares % 7))::numeric, 1),
       round((6.4 + sin(g.i / 9.0) * 0.4)::numeric, 1),
       round((f.ndvi + cos(g.i / 7.0) * 0.05)::numeric, 2),
       (32000 + (g.i * 700) % 18000)::int
FROM farms f
CROSS JOIN generate_series(1, 12) AS g(i)
WHERE NOT EXISTS (SELECT 1 FROM farm_sensor_readings r WHERE r.farm_id = f.id);

INSERT INTO cold_storage_units (name, location, capacity_kg, temperature_c, target_temp_c, humidity_pct, compressor_status, door_opens_today, power_kwh_today, produce, alert_level) VALUES
  ('Nashik Cold Hub 1', 'Nashik, Maharashtra', 50000, 3.8, 4, 88, 'normal', 14, 212.4, 'Grapes, onion', 'ok'),
  ('Hosur Pack-house Store', 'Hosur, Tamil Nadu', 18000, 7.9, 4, 81, 'overworking', 31, 289.7, 'Tomato, leafy greens', 'warning'),
  ('Krishna Delta Rice Store', 'Vijayawada, Andhra Pradesh', 80000, 11.2, 12, 65, 'normal', 6, 154.2, 'Paddy seed', 'ok'),
  ('Indore Grain Vault', 'Indore, Madhya Pradesh', 120000, 13.5, 13, 58, 'nominal', 4, 98.6, 'Wheat', 'ok')
ON CONFLICT (name) DO NOTHING;

INSERT INTO crop_scans (farm_name, crop, symptoms, diagnosis, confidence, severity, treatment, scanned_at) VALUES
  ('Kaveri Vegetable Farm', 'Tomato', 'Yellow rings on leaves, dark spots, leaf curl', 'Early blight (Alternaria solani)', 92, 'moderate', 'Remove affected leaves; apply copper-based fungicide weekly; improve airflow', now() - interval '2 hours'),
  ('Greenfields Plot A', 'Grapes', 'White powdery film on berries and leaves', 'Powdery mildew', 88, 'high', 'Sulphur dust at dusk; thin canopies to reduce humidity; avoid overhead watering', now() - interval '1 day'),
  ('Sunrise Paddy Fields', 'Paddy', 'Brown lesion margins on leaf tips', 'Bacterial leaf blight', 79, 'low', 'Drain field for 48h; apply balanced potassium; avoid excess nitrogen', now() - interval '2 days'),
  ('Terrawheat Block 3', 'Wheat', 'Yellow streaks parallel to veins', 'Stripe rust', 85, 'moderate', 'Scout weekly; apply triazole fungicide if 5% leaf area affected', now() - interval '4 days');

INSERT INTO mandi_prices (commodity, mandi, region, price_per_quintal, arrivals_tonnes, change_pct, is_verified, reported_by, recorded_at) VALUES
  ('Tomato', 'Kolar APMC', 'Karnataka', 1450, 412.5, 6.2, true, 'field-agent', now() - interval '1 hour'),
  ('Tomato', 'Azadpur', 'Delhi', 1720, 289.0, 4.8, true, 'trader-network', now() - interval '2 hours'),
  ('Tomato', 'Hosur Market', 'Tamil Nadu', 1385, 156.0, 5.5, false, 'community', now() - interval '3 hours'),
  ('Onion', 'Lasalgaon APMC', 'Maharashtra', 1180, 620.0, -3.1, true, 'field-agent', now() - interval '1 hour'),
  ('Onion', 'Azadpur', 'Delhi', 1290, 480.0, -1.9, true, 'trader-network', now() - interval '2 hours'),
  ('Potato', 'Agra Mandi', 'Uttar Pradesh', 890, 740.0, 1.4, true, 'field-agent', now() - interval '1 hour'),
  ('Potato', 'Kolar APMC', 'Karnataka', 940, 210.0, 2.2, false, 'community', now() - interval '4 hours'),
  ('Wheat', 'Indore APMC', 'Madhya Pradesh', 2320, 980.0, 0.8, true, 'govt-feed', now() - interval '5 hours'),
  ('Wheat', 'Kanpur Mandi', 'Uttar Pradesh', 2280, 650.0, 0.4, true, 'govt-feed', now() - interval '5 hours'),
  ('Paddy (common)', 'Vijayawada APMC', 'Andhra Pradesh', 2110, 830.0, -0.6, true, 'govt-feed', now() - interval '6 hours'),
  ('Maize', 'Davangere Market', 'Karnataka', 1980, 340.0, 2.9, false, 'community', now() - interval '7 hours'),
  ('Maize', 'Indore APMC', 'Madhya Pradesh', 1955, 275.0, 1.8, true, 'trader-network', now() - interval '7 hours'),
  ('Cotton', 'Guntur APMC', 'Andhra Pradesh', 7050, 190.0, -2.4, true, 'field-agent', now() - interval '8 hours'),
  ('Cotton', 'Rajkot Market', 'Gujarat', 7120, 150.0, -1.7, true, 'trader-network', now() - interval '8 hours'),
  ('Chilli (dry)', 'Guntur APMC', 'Andhra Pradesh', 12800, 85.0, 3.6, true, 'field-agent', now() - interval '9 hours'),
  ('Turmeric', 'Sangli APMC', 'Maharashtra', 9450, 110.0, 1.1, true, 'trader-network', now() - interval '9 hours'),
  ('Banana', 'Jalgaon Market', 'Maharashtra', 1240, 520.0, 0.9, false, 'community', now() - interval '10 hours'),
  ('Banana', 'Kolar APMC', 'Karnataka', 1195, 410.0, 1.6, false, 'community', now() - interval '10 hours');

INSERT INTO logistics_routes (origin, destination, distance_km, load_tonnes, vehicle, cost_per_ton_km, eta_hours, cold_chain, status) VALUES
  ('Nashik Cold Hub 1', 'Mumbai Vashi Market', 210, 9.5, 'Reefer truck 10T', 14.2, 5.5, true, 'in-transit'),
  ('Hosur Pack-house', 'Chennai Koyambedu', 310, 6.0, 'Reefer truck 7T', 16.8, 7.0, true, 'scheduled'),
  ('Indore Grain Vault', 'Delhi Azadpur', 790, 18.0, 'Trailer 20T', 8.4, 16.0, false, 'in-transit'),
  ('Vijayawada Rice Store', 'Hyderabad Market Yard', 275, 14.0, 'Truck 16T', 10.1, 6.5, false, 'delivered'),
  ('Kolar Tomato Cluster', 'Bengaluru Choultry', 95, 5.5, 'Mini truck 6T', 19.5, 3.0, true, 'scheduled');