import React, { useState, useEffect } from 'react';
import { Plus, HelpCircle, ThermometerSun, Info, Sparkles } from 'lucide-react';
import { EnergyLog, SolarConfig, WeatherCondition } from '../types';

interface GenerationLogFormProps {
  config: SolarConfig;
  onLogAdd: (log: { date: string; generation: number; consumption: number; batteryLevel: number; weather: WeatherCondition }) => void;
  initialWeather: WeatherCondition;
  initialBattery: number;
}

export default function GenerationLogForm({
  config,
  onLogAdd,
  initialWeather,
  initialBattery,
}: GenerationLogFormProps) {
  const todayStr = new Date().toISOString().split('T')[0];

  const [date, setDate] = useState(todayStr);
  const [generation, setGeneration] = useState(18.5);
  const [consumption, setConsumption] = useState(12.0);
  const [batteryLevel, setBatteryLevel] = useState(initialBattery);
  const [weather, setWeather] = useState<WeatherCondition>(initialWeather);

  // Synchronize state when the simulation changes in outer component
  useEffect(() => {
    setWeather(initialWeather);
  }, [initialWeather]);

  useEffect(() => {
    setBatteryLevel(initialBattery);
  }, [initialBattery]);

  // Performs realistic solar production simulation based on panel capacity & weather
  const runWeatherSimulation = () => {
    let solFactor = 0.9;
    if (weather === 'sunny') solFactor = 0.8 + Math.random() * 0.2; // 80% to 100% capacity output
    else if (weather === 'cloudy') solFactor = 0.4 + Math.random() * 0.3; // 40% to 70% capacity output
    else if (weather === 'overcast') solFactor = 0.15 + Math.random() * 0.2; // 15% to 35% capacity output
    else if (weather === 'rainy') solFactor = 0.05 + Math.random() * 0.15; // 5% to 20% capacity output

    // Max production factor: panel capacity kW * average sun hours (e.g. 5 hours)
    const peakProduction = config.panelCapacity * 5;
    const simGen = Number((peakProduction * solFactor).toFixed(1));

    // Simulate consumption
    const simCons = Number((7 + Math.random() * 9).toFixed(1)); // 7 to 16 kWh consumption
    
    // Simulate battery charge
    let simBatt = 50;
    if (weather === 'sunny' && simGen > simCons) {
      simBatt = Math.floor(80 + Math.random() * 20);
    } else if (weather === 'rainy' || simCons > simGen) {
      simBatt = Math.floor(15 + Math.random() * 30);
    } else {
      simBatt = Math.floor(40 + Math.random() * 40);
    }

    setGeneration(simGen);
    setConsumption(simCons);
    setBatteryLevel(simBatt);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogAdd({
      date,
      generation,
      consumption,
      batteryLevel,
      weather,
    });
  };

  return (
    <div id="generation-log-form" className="bg-zinc-950 border-2 border-amber-400 rounded-2xl p-6 shadow-[0_0_15px_rgba(251,191,36,0.15)] flex flex-col justify-between">
      <div>
        <div className="mb-4">
          <span className="text-xs font-mono text-amber-400 tracking-wider font-semibold">STAGE 02 — SECURE LOG ENTRY</span>
          <h2 className="text-2xl font-black text-zinc-100 uppercase tracking-tight">Manual Tracker & Simulator</h2>
          <p className="text-xs text-zinc-400 font-mono mt-1">Log production numbers to commit to the local energy budget DB.</p>
        </div>

        <form onSubmit={handleManualSubmit} className="space-y-4 font-mono text-zinc-200">
          <div>
            <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Log Record Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              required
              id="log-input-date"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Solar Generated (kWh)</label>
              <div className="flex">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="50"
                  value={generation}
                  onChange={(e) => setGeneration(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                  required
                  id="log-input-generation"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">House Consumption (kWh)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={consumption}
                onChange={(e) => setConsumption(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                required
                id="log-input-consumption"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold flex items-center gap-1">
                Weather Status
              </label>
              <select
                value={weather}
                onChange={(e) => setWeather(e.target.value as WeatherCondition)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                required
                id="log-input-weather"
              >
                <option value="sunny">Sunny (High Sun)</option>
                <option value="cloudy">Cloudy (Partly Sun)</option>
                <option value="overcast">Overcast (Low Output)</option>
                <option value="rainy">Rainy (Min Output)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Battery Pack %</label>
              <input
                type="number"
                min="0"
                max="100"
                value={batteryLevel}
                onChange={(e) => setBatteryLevel(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                required
                id="log-input-battery"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              id="simulate-weather-btn"
              onClick={runWeatherSimulation}
              className="w-full border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-amber-400 text-xs font-bold uppercase tracking-wider py-2.5 rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
              title="Vary panel statistics automatically according to weather parameters"
            >
              <Sparkles className="w-4 h-4" />
              Simulate Weather Values
            </button>

            <button
              type="submit"
              id="submit-log-btn"
              className="w-full bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black uppercase tracking-widest py-3 rounded-lg shadow-[0_4px_10px_rgba(251,191,36,0.3)] transition-all duration-300 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4 text-zinc-950 font-black" />
              Save Record to DB
            </button>
          </div>
        </form>
      </div>

      <div className="mt-4 border-t border-zinc-900 pt-4 text-[10px] text-zinc-500 font-mono">
        <div className="flex items-start gap-1">
          <Info className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
          <span>
            Saving logs uses algorithmic validation to handle <strong>Grid Export (Over-generation)</strong> or grid-drain costs dynamically according to custom per-unit standard rates.
          </span>
        </div>
      </div>
    </div>
  );
}
