import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Farm {
  id: string;
  name: string;
  location: string;
  area_hectares: number;
  crop: string;
  soil_health_score: number;
  ndvi: number;
  irrigation_mode: string;
}

export interface SensorReading {
  id: string;
  farm_id: string;
  recorded_at: string;
  temperature_c: number;
  humidity_pct: number;
  soil_moisture_pct: number;
  ph: number;
  ndvi: number;
  light_lux: number;
}

export interface ColdStorageUnit {
  id: string;
  name: string;
  location: string;
  capacity_kg: number;
  temperature_c: number;
  target_temp_c: number;
  humidity_pct: number;
  compressor_status: string;
  door_opens_today: number;
  power_kwh_today: number;
  produce: string;
  alert_level: string;
  updated_at: string;
}

export interface CropScan {
  id: string;
  farm_name: string;
  crop: string;
  symptoms: string;
  diagnosis: string;
  confidence: number;
  severity: string;
  treatment: string;
  scanned_at: string;
}

export interface MandiPrice {
  id: string;
  commodity: string;
  mandi: string;
  region: string;
  price_per_quintal: number;
  arrivals_tonnes: number;
  change_pct: number;
  is_verified: boolean;
  reported_by: string;
  recorded_at: string;
}

export interface LogisticsRoute {
  id: string;
  origin: string;
  destination: string;
  distance_km: number;
  load_tonnes: number;
  vehicle: string;
  cost_per_ton_km: number;
  eta_hours: number;
  cold_chain: boolean;
  status: string;
  created_at: string;
}
