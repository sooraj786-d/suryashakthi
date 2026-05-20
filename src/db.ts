import { EnergyLog, SolarConfig, WeatherCondition } from './types';

export const DEFAULT_CONFIG: SolarConfig = {
  gridRate: 8.50, // Standard unit rate in Rupees/Dollars per kWh
  exportRate: 4.50, // Feed-in tariff rate per kWh
  panelCapacity: 5.0, // installed kW
  batteryCapacity: 10.0, // kWh battery block
  currencySymbol: '₹', // Standard Indian currency symbol (user profile from email/India region)
};

const STORAGE_KEYS = {
  CONFIG: 'surya_shakti_config',
  LOGS: 'surya_shakti_logs_v1',
};

// Calculates imports, exports, and financial savings objectively
export function calculateLogMetrics(
  raw: { date: string; generation: number; consumption: number; batteryLevel: number; weather: WeatherCondition },
  config: SolarConfig
): EnergyLog {
  const generation = Math.max(0, raw.generation);
  const consumption = Math.max(0, raw.consumption);
  
  let gridImport = 0;
  let gridExport = 0;
  let netSavings = 0;

  if (generation > consumption) {
    // Over-generation scenario
    gridExport = generation - consumption;
    gridImport = 0;
    // We saved standard cost of total consumption + earned feed-in tariff on export units
    netSavings = (consumption * config.gridRate) + (gridExport * config.exportRate);
  } else {
    // Under-generation / Standard scenario
    gridImport = consumption - generation;
    gridExport = 0;
    // We saved standard cost of generated units that we didn't have to buy from grid
    netSavings = generation * config.gridRate;
  }

  return {
    id: raw.date + '_' + Math.random().toString(36).substr(2, 5),
    date: raw.date,
    generation,
    consumption,
    batteryLevel: Math.min(100, Math.max(0, raw.batteryLevel)),
    weather: raw.weather,
    gridImport,
    gridExport,
    netSavings: Number(netSavings.toFixed(2)),
  };
}

export function getSolarConfig(): SolarConfig {
  const saved = localStorage.getItem(STORAGE_KEYS.CONFIG);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      // safe fallback
    }
  }
  return DEFAULT_CONFIG;
}

export function saveSolarConfig(config: SolarConfig): void {
  localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
}

export function getEnergyLogs(): EnergyLog[] {
  const saved = localStorage.getItem(STORAGE_KEYS.LOGS);
  if (saved) {
    try {
      const parsed = JSON.parse(saved) as EnergyLog[];
      // Return sorted by date ascending
      return parsed.sort((a, b) => a.date.localeCompare(b.date));
    } catch (e) {
      // safe fallback
    }
  }

  // Pre-populate with 30 days of realistic, diverse, and representative logs
  const logs: EnergyLog[] = [];
  const config = getSolarConfig();
  const today = new Date();
  
  const weatherSequence: WeatherCondition[] = [
    'sunny', 'sunny', 'cloudy', 'rainy', 'overcast', 'sunny', 'sunny',
    'sunny', 'cloudy', 'sunny', 'sunny', 'rainy', 'overcast', 'sunny',
    'sunny', 'sunny', 'sunny', 'cloudy', 'cloudy', 'overcast', 'sunny',
    'sunny', 'sunny', 'rainy', 'sunny', 'sunny', 'sunny', 'cloudy', 'sunny', 'sunny'
  ];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    const weather = weatherSequence[i % weatherSequence.length];

    // High solar factor on sunny days, lower on overcast days
    let generation = 0;
    if (weather === 'sunny') {
      generation = Number((15 + Math.random() * 10).toFixed(1)); // 15 to 25 kWh
    } else if (weather === 'cloudy') {
      generation = Number((8 + Math.random() * 6).toFixed(1));  // 8 to 14 kWh
    } else if (weather === 'overcast') {
      generation = Number((4 + Math.random() * 4).toFixed(1));  // 4 to 8 kWh
    } else { // rainy
      generation = Number((2 + Math.random() * 3).toFixed(1));  // 2 to 5 kWh
    }

    // Typical consumption range 10-18 kWh
    const consumption = Number((9 + Math.random() * 9).toFixed(1));

    // End of day battery estimation (sunny weather usually charges it higher)
    let batteryLevel = 30;
    if (weather === 'sunny') {
      batteryLevel = Math.floor(75 + Math.random() * 25);
    } else if (weather === 'cloudy') {
      batteryLevel = Math.floor(40 + Math.random() * 40);
    } else {
      batteryLevel = Math.floor(15 + Math.random() * 30);
    }

    const calculated = calculateLogMetrics({
      date: dateStr,
      generation,
      consumption,
      batteryLevel,
      weather
    }, config);

    logs.push(calculated);
  }

  saveEnergyLogs(logs);
  return logs;
}

export function saveEnergyLogs(logs: EnergyLog[]): void {
  localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
}

export function addEnergyLog(raw: { date: string; generation: number; consumption: number; batteryLevel: number; weather: WeatherCondition }): EnergyLog {
  const config = getSolarConfig();
  const calculated = calculateLogMetrics(raw, config);
  const logs = getEnergyLogs();
  
  // Check if log for this date already exists, if so overwrite/replace
  const existingIndex = logs.findIndex(l => l.date === raw.date);
  if (existingIndex !== -1) {
    logs[existingIndex] = calculated;
  } else {
    logs.push(calculated);
  }

  saveEnergyLogs(logs);
  return calculated;
}

export function deleteEnergyLog(id: string): void {
  const logs = getEnergyLogs();
  const filtered = logs.filter(l => l.id !== id);
  saveEnergyLogs(filtered);
}

export function resetDatabase(): void {
  localStorage.removeItem(STORAGE_KEYS.CONFIG);
  localStorage.removeItem(STORAGE_KEYS.LOGS);
}
