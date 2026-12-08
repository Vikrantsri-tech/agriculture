import { Sprout, Snowflake, Leaf, Store, Truck, LayoutDashboard, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, description: 'Command center' },
  { id: 'precision', label: 'Precision Ag', icon: Sprout, description: 'Farms & telemetry' },
  { id: 'coldchain', label: 'Cold Storage', icon: Snowflake, description: 'Telemetry & alerts' },
  { id: 'vision', label: 'Crop Vision', icon: Leaf, description: 'Disease detection' },
  { id: 'mandi', label: 'Mandi Prices', icon: Store, description: 'Market pricing' },
  { id: 'logistics', label: 'Logistics', icon: Truck, description: 'Route optimization' },
];

export const WEATHER_SUN = Sun;
