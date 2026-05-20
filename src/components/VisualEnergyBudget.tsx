import React from 'react';
import { motion } from 'motion/react';
import { Sun, BatteryCharging, Home, Zap, CloudSun, Cloud, CloudRain, Shield, AlertTriangle } from 'lucide-react';
import { EnergyLog, SolarConfig, WeatherCondition } from '../types';

interface VisualEnergyBudgetProps {
  currentLog: Omit<EnergyLog, 'id'>;
  config: SolarConfig;
  onWeatherChange: (weather: WeatherCondition) => void;
  onBatteryChange: (level: number) => void;
}

export default function VisualEnergyBudget({
  currentLog,
  config,
  onWeatherChange,
  onBatteryChange,
}: VisualEnergyBudgetProps) {
  const { generation, consumption, batteryLevel, weather, gridExport, gridImport } = currentLog;

  // Independence score: Solar used divided by total consumption
  // Solar used = consumption - gridImport
  const solarUsedLocally = consumption - gridImport;
  const independenceScore = consumption > 0 
    ? Math.min(100, Math.round((solarUsedLocally / consumption) * 100))
    : 100;

  // High contrast colors
  // Yellow: text-amber-400, bg-amber-400, border-amber-400
  // Deep Night: bg-zinc-950, text-zinc-100, border-zinc-800

  const weatherIcons = {
    sunny: { icon: Sun, label: 'Sunny Day', multiplier: 1.0, color: 'text-amber-400' },
    cloudy: { icon: CloudSun, label: 'Partly Cloudy', multiplier: 0.5, color: 'text-zinc-400' },
    overcast: { icon: Cloud, label: 'Overcast Sky', multiplier: 0.25, color: 'text-zinc-500' },
    rainy: { icon: CloudRain, label: 'Heavy Monsoon', multiplier: 0.1, color: 'text-blue-400' },
  };

  const currentWInfo = weatherIcons[weather];

  // SVG Circular progress configurations
  const radius = 70;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (independenceScore / 100) * circumference;

  return (
    <div id="visual-energy-budget" className="bg-zinc-950 border-2 border-amber-400 rounded-2xl p-6 shadow-[0_0_15px_rgba(251,191,36,0.15)] select-none">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <span className="text-xs font-mono text-amber-400 tracking-wider font-semibold">STAGE 01 — PERFORMANCE ENGINE</span>
          <h2 className="text-2xl font-black text-zinc-100 uppercase tracking-tight">Active Solar Circuit</h2>
        </div>
        <div className="flex bg-zinc-900 border border-zinc-800 p-1 rounded-lg gap-1">
          {(['sunny', 'cloudy', 'overcast', 'rainy'] as WeatherCondition[]).map((w) => {
            const ActiveIcon = weatherIcons[w].icon;
            const isSelected = weather === w;
            return (
              <button
                key={w}
                id={`weather-btn-${w}`}
                onClick={() => onWeatherChange(w)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-bold uppercase transition-all duration-300 ${
                  isSelected
                    ? 'bg-amber-400 text-zinc-950 shadow-md'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
                title={`Set simulated today's solar weather to ${weatherIcons[w].label}`}
              >
                <ActiveIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{w}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left column: Circular Gauge */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center py-4 bg-zinc-900/60 rounded-xl border border-zinc-900 p-4">
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Background ring */}
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="88"
                cy="88"
                r={radius}
                className="stroke-zinc-800 fill-none"
                strokeWidth={strokeWidth}
              />
              {/* Highlight active ring with glow effect */}
              <motion.circle
                cx="88"
                cy="88"
                r={radius}
                className="stroke-amber-400 fill-none"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <motion.span
                id="independence-score-display"
                className="text-4xl lg:text-5xl font-black text-amber-400 block tracking-tight"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                key={independenceScore}
              >
                {independenceScore}%
              </motion.span>
              <span className="text-[10px] font-mono uppercase text-zinc-400 tracking-widest font-black">
                Independence
              </span>
            </div>
          </div>

          <div className="mt-4 text-center">
            {independenceScore >= 80 ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-green-500/10 text-green-400 border border-green-500/30">
                <Shield className="w-3 h-3" /> Fully Clean Off-Grid Power
              </span>
            ) : independenceScore >= 50 ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-amber-400/10 text-amber-400 border border-amber-400/30">
                <Sun className="w-3 h-3" /> Balanced Solar Integration
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/30">
                <AlertTriangle className="w-3 h-3" /> Heavy Grid Reliance
              </span>
            )}
          </div>
        </div>

        {/* Right column: Dynamic Live Interconnect circuit diagram */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800 space-y-4">
            <h3 className="text-xs font-mono text-zinc-400 uppercase tracking-widest font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              Real-Time Power Distribution
            </h3>

            {/* Interlink grid structure */}
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              {/* Solar production */}
              <div className="bg-zinc-950 p-3.5 rounded-lg border-l-4 border-amber-400 flex items-center justify-between">
                <div>
                  <div className="text-zinc-400 text-[10px] uppercase font-bold flex items-center gap-1">
                    <Sun className="w-3 h-3 text-amber-400 animate-spin-slow" /> Solar Output
                  </div>
                  <span className="text-xl font-bold font-sans text-zinc-100">{generation} <span className="text-xs text-zinc-400">kWh</span></span>
                </div>
                <div className="text-[10px] text-zinc-500 text-right">
                  System Active
                </div>
              </div>

              {/* Total demand */}
              <div className="bg-zinc-950 p-3.5 rounded-lg border-l-4 border-zinc-300 flex items-center justify-between">
                <div>
                  <div className="text-zinc-400 text-[10px] uppercase font-bold flex items-center gap-1">
                    <Home className="w-3 h-3 text-zinc-300" /> House Load
                  </div>
                  <span className="text-xl font-bold font-sans text-zinc-100">{consumption} <span className="text-xs text-zinc-400">kWh</span></span>
                </div>
                <div className="text-[10px] text-zinc-500 text-right">
                  Live Load
                </div>
              </div>

              {/* Battery level indicator */}
              <div className="col-span-2 bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <div className="flex justify-between items-center mb-2">
                  <div className="text-zinc-400 text-[10px] uppercase font-bold flex items-center gap-1.5">
                    <BatteryCharging className="w-3.5 h-3.5 text-amber-400" /> Home Battery Level
                  </div>
                  <span className="font-bold text-amber-400">{batteryLevel}%</span>
                </div>
                {/* Custom input slider for interactive simulation */}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={batteryLevel}
                  onChange={(e) => onBatteryChange(Number(e.target.value))}
                  className="w-full accent-amber-400 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                  title="Simulate end-of-day battery charge storage"
                />
                <div className="flex justify-between items-center text-[9px] text-zinc-500 mt-1">
                  <span>0% (Empty)</span>
                  <span>{config.batteryCapacity} kWh Pack Capacity</span>
                  <span>100% (Charged)</span>
                </div>
              </div>
            </div>

            {/* Dynamic Over-generation export check */}
            <div className="mt-2 text-xs font-mono">
              {gridExport > 0 ? (
                <div className="bg-green-500/10 text-green-400 border border-green-500/20 p-3 rounded-lg flex items-center gap-2">
                  <Zap className="w-4 h-4 text-green-400 shrink-0" />
                  <div>
                    <span className="font-bold uppercase block text-[10px]">Over-Generation Active (Export Mode)</span>
                    You are feeding <strong className="text-green-300">{gridExport.toFixed(1)} kWh</strong> back to the main grid, earning <strong>{config.currencySymbol}{(gridExport * config.exportRate).toFixed(2)}</strong>!
                  </div>
                </div>
              ) : gridImport > 0 ? (
                <div className="bg-amber-400/10 text-amber-300 border border-amber-400/20 p-3 rounded-lg flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
                  <div>
                    <span className="font-bold uppercase block text-[10px]">Grid Supplementation Mode</span>
                    Your solar output lacks <strong className="text-amber-400">{gridImport.toFixed(1)} kWh</strong> of your load today. Direct import cost: <strong>{config.currencySymbol}{(gridImport * config.gridRate).toFixed(2)}</strong>.
                  </div>
                </div>
              ) : (
                <div className="bg-zinc-800 text-zinc-300 p-3 rounded-lg flex items-center gap-2">
                  <Zap className="w-4 h-4 text-zinc-400 shrink-0" />
                  <div>
                    <span className="font-bold uppercase block text-[10px]">Perfect Net-Zero Balance</span>
                    Your solar panels produced exactly what the house load demands today. Zero grid reliance!
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
