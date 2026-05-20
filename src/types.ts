export type WeatherCondition = 'sunny' | 'cloudy' | 'overcast' | 'rainy';

export interface EnergyLog {
  id: string;
  date: string; // YYYY-MM-DD
  generation: number; // kWh produced today
  consumption: number; // kWh consumed today
  batteryLevel: number; // End of day charging level (0 to 100%)
  weather: WeatherCondition;
  gridImport: number; // consumption - generation (if > 0)
  gridExport: number; // generation - consumption (if > 0)
  netSavings: number; // calculated cash savings
}

export interface SolarConfig {
  gridRate: number; // rate per unit imported from grid (e.g. ₹8.00 / kWh)
  exportRate: number; // rate per unit exported to grid (e.g. ₹4.00 / kWh)
  panelCapacity: number; // in kW (e.g. 5kW system)
  batteryCapacity: number; // in kWh (e.g. 10kWh battery pack)
  currencySymbol: string; // e.g. ₹ or $
}

export interface CoachTip {
  title: string;
  suggestion: string;
  urgency: 'info' | 'success' | 'warning' | 'high-peak';
  applianceAdvice: string[];
}

export interface CoachResponse {
  tips: CoachTip[];
  summary: string;
  scoreExplanation: string;
}
