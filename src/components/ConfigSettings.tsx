import React, { useState } from 'react';
import { Settings, Save, AlertCircle, RefreshCw } from 'lucide-react';
import { SolarConfig } from '../types';

interface ConfigSettingsProps {
  currentConfig: SolarConfig;
  onConfigSave: (config: SolarConfig) => void;
  onResetDB: () => void;
}

export default function ConfigSettings({
  currentConfig,
  onConfigSave,
  onResetDB,
}: ConfigSettingsProps) {
  const [gridRate, setGridRate] = useState(currentConfig.gridRate);
  const [exportRate, setExportRate] = useState(currentConfig.exportRate);
  const [panelCapacity, setPanelCapacity] = useState(currentConfig.panelCapacity);
  const [batteryCapacity, setBatteryCapacity] = useState(currentConfig.batteryCapacity);
  const [currencySymbol, setCurrencySymbol] = useState(currentConfig.currencySymbol);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfigSave({
      gridRate,
      exportRate,
      panelCapacity,
      batteryCapacity,
      currencySymbol,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div id="config-settings" className="bg-zinc-950 border-2 border-amber-400 rounded-2xl p-6 shadow-[0_0_15px_rgba(251,191,36,0.15)] h-full flex flex-col justify-between">
      <div>
        <div className="mb-4">
          <span className="text-xs font-mono text-amber-400 tracking-wider font-semibold">STAGE 05 — LOCAL INTERFACE PARAMS</span>
          <h2 className="text-2xl font-black text-zinc-100 uppercase tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-amber-400" />
            System Configuration
          </h2>
          <p className="text-xs text-zinc-400 font-mono mt-1">Configure grid feed tariffs and panel ratings to refine budget maths.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs text-zinc-300">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Currency Unit</label>
              <select
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 focus:outline-none focus:border-amber-400"
                id="config-currency"
              >
                <option value="₹">₹ (Rupees)</option>
                <option value="$">$ (US Dollar)</option>
                <option value="€">€ (Euro)</option>
                <option value="£">£ (Pound)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Import rate per unit</label>
              <input
                type="number"
                step="0.05"
                min="0.1"
                value={gridRate}
                onChange={(e) => setGridRate(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 focus:outline-none focus:border-amber-400"
                required
                id="config-grid-rate"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Export Feed rate</label>
              <input
                type="number"
                step="0.05"
                min="0.1"
                value={exportRate}
                onChange={(e) => setExportRate(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 focus:outline-none focus:border-amber-400"
                required
                id="config-export-rate"
              />
            </div>

            <div>
              <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Solar Panels (kW)</label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                value={panelCapacity}
                onChange={(e) => setPanelCapacity(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 focus:outline-none focus:border-amber-400"
                required
                id="config-panel"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] text-zinc-400 block mb-1 uppercase font-bold">Battery Pack block (kWh)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={batteryCapacity}
              onChange={(e) => setBatteryCapacity(Number(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 focus:outline-none focus:border-amber-400"
              required
              id="config-battery"
            />
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="submit"
              id="save-config-btn"
              className="w-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black uppercase tracking-wider py-2.5 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 text-xs cursor-pointer shadow-[0_2px_8px_rgba(251,191,36,0.2)]"
            >
              <Save className="w-4 h-4 text-zinc-950" />
              Commit Systems Configuration
            </button>

            {saveSuccess && (
              <span className="text-[11px] font-bold text-green-400 block text-center animate-bounce mt-1">
                ✓ Parameters saved safely! Recalculating dashboards ...
              </span>
            )}
          </div>
        </form>
      </div>

      <div className="mt-6 border-t border-zinc-900 pt-4 space-y-4">
        <div className="text-[10px] text-zinc-500 font-mono leading-relaxed flex items-start gap-1.5Packed">
          <AlertCircle className="w-4 h-4 text-zinc-600 shrink-0 mt-0.5" />
          <span>
            Tariffs differ by power board utilities. Standard Indian domestic limits: <strong>₹6.50 - ₹10.00 / unit import</strong>, and <strong>₹3.50 - ₹5.00 net metering export</strong>.
          </span>
        </div>

        <button
          onClick={() => {
            if (confirm("Are you sure you want to reset everything? This will wipe the mock logs and restore standard default settings values.")) {
              onResetDB();
            }
          }}
          className="w-full border border-red-500/30 hover:bg-red-500/10 text-red-400 font-bold uppercase tracking-wider py-2 rounded-lg text-[10px] font-mono transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer"
          id="wipe-db-btn"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Full System Reset & Wipe Database
        </button>
      </div>
    </div>
  );
}
