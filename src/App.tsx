import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Battery, Zap, Info, ShieldAlert, CheckCircle, RefreshCw, Layers, Sparkles, BookOpen } from 'lucide-react';
import { EnergyLog, SolarConfig, WeatherCondition } from './types';
import { getEnergyLogs, getSolarConfig, saveSolarConfig, addEnergyLog, deleteEnergyLog, resetDatabase, calculateLogMetrics } from './db';
import VisualEnergyBudget from './components/VisualEnergyBudget';
import GenerationLogForm from './components/GenerationLogForm';
import SavingsTracker from './components/SavingsTracker';
import SolarCoachWidget from './components/SolarCoachWidget';
import ConfigSettings from './components/ConfigSettings';

export default function App() {
  const [logs, setLogs] = useState<EnergyLog[]>([]);
  const [config, setConfig] = useState<SolarConfig>(getSolarConfig());
  const [selectedLog, setSelectedLog] = useState<EnergyLog | null>(null);

  // States representing simulated "today" metrics linked into the Visual Energy Budget
  const [todayWeather, setTodayWeather] = useState<WeatherCondition>('sunny');
  const [todayBattery, setTodayBattery] = useState<number>(85);
  const [todayGeneration, setTodayGeneration] = useState<number>(21.5);
  const [todayConsumption, setTodayConsumption] = useState<number>(14.0);

  // Initialize logs on load
  const loadDatabaseState = () => {
    const fetchedLogs = getEnergyLogs();
    setLogs(fetchedLogs);
    setConfig(getSolarConfig());

    // Pull yesterday's or today's latest log to populate "Today's" mock preview
    if (fetchedLogs.length > 0) {
      const mostRecent = fetchedLogs[fetchedLogs.length - 1];
      setTodayWeather(mostRecent.weather);
      setTodayBattery(mostRecent.batteryLevel);
      setTodayGeneration(mostRecent.generation);
      setTodayConsumption(mostRecent.consumption);
      setSelectedLog(mostRecent);
    }
  };

  useEffect(() => {
    loadDatabaseState();
  }, []);

  // Recalculates other stats immediately if the weather simulation changes
  const handleCurrentWeatherSimulation = (weather: WeatherCondition) => {
    setTodayWeather(weather);
    let estimatedGen = 18.0;
    let estimatedBattery = 80;

    if (weather === 'sunny') {
      estimatedGen = Number((16 + Math.random() * 9).toFixed(1)); // 16 to 25 kWh
      estimatedBattery = Math.floor(75 + Math.random() * 25);
    } else if (weather === 'cloudy') {
      estimatedGen = Number((9 + Math.random() * 6).toFixed(1)); // 9 to 15 kWh
      estimatedBattery = Math.floor(45 + Math.random() * 35);
    } else if (weather === 'overcast') {
      estimatedGen = Number((4 + Math.random() * 5).toFixed(1)); // 4 to 9 kWh
      estimatedBattery = Math.floor(25 + Math.random() * 30);
    } else { // rainy
      estimatedGen = Number((1.5 + Math.random() * 3).toFixed(1)); // 1.5 to 4.5 kWh
      estimatedBattery = Math.floor(10 + Math.random() * 20);
    }

    setTodayGeneration(estimatedGen);
    setTodayBattery(estimatedBattery);
  };

  const handleBatterySliderChange = (level: number) => {
    setTodayBattery(level);
  };

  // Callback to add a new manual or simulated record
  const handleAddLogRecord = (newLog: {
    date: string;
    generation: number;
    consumption: number;
    batteryLevel: number;
    weather: WeatherCondition;
  }) => {
    const saved = addEnergyLog(newLog);
    // Reload logs
    const updated = getEnergyLogs();
    setLogs(updated);
    setSelectedLog(saved);

    // Sync active simulation values
    setTodayWeather(newLog.weather);
    setTodayBattery(newLog.batteryLevel);
    setTodayGeneration(newLog.generation);
    setTodayConsumption(newLog.consumption);
  };

  const handleDeleteLogRecord = (id: string) => {
    deleteEnergyLog(id);
    const updated = getEnergyLogs();
    setLogs(updated);
    
    if (selectedLog?.id === id) {
      setSelectedLog(updated.length > 0 ? updated[updated.length - 1] : null);
    }
  };

  const handleSaveSystemConfig = (updatedConfig: SolarConfig) => {
    saveSolarConfig(updatedConfig);
    setConfig(updatedConfig);

    // Recompute savings across all logs to reflect new standard pricing
    const savedLogs = getEnergyLogs();
    const updatedLogs = savedLogs.map(log => {
      return calculateLogMetrics({
        date: log.date,
        generation: log.generation,
        consumption: log.consumption,
        batteryLevel: log.batteryLevel,
        weather: log.weather,
      }, updatedConfig);
    });
    
    localStorage.setItem('surya_shakti_logs_v1', JSON.stringify(updatedLogs));
    setLogs(updatedLogs);
    
    if (selectedLog) {
      const match = updatedLogs.find(l => l.date === selectedLog.date);
      if (match) setSelectedLog(match);
    }
  };

  const handleFullReset = () => {
    resetDatabase();
    loadDatabaseState();
  };

  // Compile today's calculations on-the-fly for the circular display
  const todayCalculatedLog: Omit<EnergyLog, 'id'> = {
    date: 'Today (Simulated)',
    generation: todayGeneration,
    consumption: todayConsumption,
    batteryLevel: todayBattery,
    weather: todayWeather,
    gridImport: todayConsumption > todayGeneration ? Number((todayConsumption - todayGeneration).toFixed(1)) : 0,
    gridExport: todayGeneration > todayConsumption ? Number((todayGeneration - todayConsumption).toFixed(1)) : 0,
    netSavings: todayGeneration > todayConsumption 
      ? Number(((todayConsumption * config.gridRate) + ((todayGeneration - todayConsumption) * config.exportRate)).toFixed(2))
      : Number((todayGeneration * config.gridRate).toFixed(2)),
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100 selection:bg-amber-400 selection:text-black">
      {/* Visual background noise elements */}
      <div className="absolute top-0 left-0 w-full h-[600px] bg-radial-gradient from-amber-500/5 via-transparent to-transparent pointer-events-none"></div>

      {/* Primary Container Frame */}
      <div className="max-w-7xl mx-auto px-4 py-8 relative space-y-8">
        
        {/* Core Header Area */}
        <header className="border-b-2 border-amber-400 pb-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-400 animate-ping shrink-0"></span>
              <span className="text-[10px] font-mono tracking-widest text-amber-400 uppercase font-bold">
                PROSUMER GRID INTERCONNECT ADVISOR
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-amber-500 flex items-center gap-2">
              <span>Surya-Shakti</span>
              <Sun className="w-10 h-10 text-amber-400 shrink-0" />
            </h1>
            <p className="text-zinc-400 max-w-2xl font-mono text-xs leading-relaxed">
              Transition from a passive energy consumer to an active energy <strong className="text-amber-400 uppercase">Prosumer</strong>. 
              Track panel generation vs house usage, monitor peak feed tariffs, and leverage GenAI heuristics to slashed utility bills.
            </p>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-xl font-mono text-xs flex items-center gap-3 shadow-inner">
            <Layers className="w-5 h-5 text-amber-400" />
            <div>
              <span className="text-[10px] text-zinc-500 uppercase block font-bold leading-none">Database Status</span>
              <span className="text-zinc-200 text-xs font-bold font-sans">
                {logs.length} Daily Records Compiled
              </span>
            </div>
          </div>
        </header>

        {/* SECTION 1: Dynamic Top Controls & Today's Simulated Gauge Ring */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Realtime CircularProgress visual energy budget summary */}
            <VisualEnergyBudget
              currentLog={todayCalculatedLog}
              config={config}
              onWeatherChange={handleCurrentWeatherSimulation}
              onBatteryChange={handleBatterySliderChange}
            />
          </div>

          {/* Quick System Welcome & Mission Summary panel */}
          <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between shadow-lg">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-amber-400">
                <BookOpen className="w-5 h-5" />
                <h3 className="text-sm font-mono font-bold uppercase tracking-wider">Concept & Mission</h3>
              </div>
              <p className="font-mono text-xs text-zinc-400 leading-relaxed">
                Rooftop solar remains a mystery to many families in semi-urban & rural villages. 
                <strong> Surya-Shakti Solar Monitor</strong> provides a high-contrast visual dashboard to help home-owners 
                instantly see if they are wasting clean panel outputs. 
              </p>
              <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg text-xs font-mono text-zinc-300">
                <strong className="text-amber-400">💡 Prosumer golden rule:</strong> Run high-load motors (water pumping, grinding, iron box) between <strong className="text-amber-300">11:00 AM and 2:00 PM</strong> when sunshine produces excess direct power.
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-900 space-y-2">
              <span className="text-[9px] uppercase text-zinc-500 tracking-widest font-bold block">App Action Status</span>
              <div className="flex justify-between items-center text-xs font-mono text-zinc-400">
                <span>Active Region:</span>
                <strong className="text-zinc-200">India Regional Grid</strong>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Logging forms (Middle Row) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Generation Logs Intake form */}
          <GenerationLogForm
            config={config}
            onLogAdd={handleAddLogRecord}
            initialWeather={todayWeather}
            initialBattery={todayBattery}
          />

          {/* AI Coach recommendation board (The GenAI aspect) */}
          <SolarCoachWidget
            logs={logs}
            config={config}
            currentWeather={todayWeather}
            currentBattery={todayBattery}
          />
        </section>

        {/* SECTION 3: Savings charts, reports & table logs */}
        <section className="grid grid-cols-1 gap-6">
          <SavingsTracker
            logs={logs}
            config={config}
            onLogDelete={handleDeleteLogRecord}
            onLogSelect={(log) => setSelectedLog(log)}
          />
        </section>

        {/* SECTION 4: System Configurations & Settings */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Settings panel to change rates */}
          <div className="lg:col-span-1">
            <ConfigSettings
              currentConfig={config}
              onConfigSave={handleSaveSystemConfig}
              onResetDB={handleFullReset}
            />
          </div>

          {/* Selected day deep analysis detail box */}
          <div className="lg:col-span-2 bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-md flex flex-col justify-between">
            <div>
              <div className="mb-4">
                <span className="text-xs font-mono text-amber-400 tracking-wider font-semibold">STAGE 06 — HISTORICAL RESOLUTION</span>
                <h3 className="text-2xl font-black text-zinc-100 uppercase tracking-tight">Inspect Selected Log Record</h3>
                <p className="text-xs text-zinc-400 font-mono mt-1">Select any row in the DB log table to inspect detailed daily solar values.</p>
              </div>

              {selectedLog ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
                  {/* Energy details */}
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-center sm:text-left">
                    <span className="text-[10px] uppercase text-zinc-500 block font-bold">Record Date</span>
                    <strong className="text-zinc-100 text-lg">{selectedLog.date}</strong>
                    
                    <span className="text-[10px] uppercase text-zinc-500 block font-bold mt-3">Daily Weather</span>
                    <strong className="text-amber-400 text-sm uppercase">{selectedLog.weather}</strong>
                  </div>

                  {/* Generation stats */}
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-center sm:text-left space-y-2">
                    <div>
                      <span className="text-[10px] uppercase text-zinc-500 block font-bold">Daily Generation</span>
                      <strong className="text-amber-400 font-sans text-xl">{selectedLog.generation} <span className="text-xs">kWh</span></strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-zinc-500 block font-bold">Home Consumption</span>
                      <strong className="text-zinc-100 font-sans text-xl">{selectedLog.consumption} <span className="text-xs">kWh</span></strong>
                    </div>
                  </div>

                  {/* Grid interconnect stats */}
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-center sm:text-left space-y-2">
                    <div>
                      <span className="text-[10px] uppercase text-zinc-500 block font-bold">Net Financial Saved</span>
                      <strong className="text-green-400 font-sans text-xl">+{config.currencySymbol}{selectedLog.netSavings}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-zinc-500 block font-bold">Grid Interaction</span>
                      {selectedLog.gridExport > 0 ? (
                        <span className="bg-green-500/10 text-green-400 text-xs font-bold block py-1 px-2 rounded mt-1 border border-green-500/30 text-center uppercase">
                          FEED-IN (Export {selectedLog.gridExport.toFixed(1)} kWh)
                        </span>
                      ) : selectedLog.gridImport > 0 ? (
                        <span className="bg-amber-400/10 text-amber-400 text-xs font-bold block py-1 px-2 rounded mt-1 border border-amber-400/30 text-center uppercase">
                          DRAIN-IN (Import {selectedLog.gridImport.toFixed(1)} kWh)
                        </span>
                      ) : (
                        <span className="bg-zinc-800 text-zinc-400 text-xs font-bold block py-1 px-2 rounded mt-1 text-center uppercase">
                          Net Meter zero
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-zinc-500 font-mono text-xs">
                  No log has been chosen. Tap on any historical row in the logs module.
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-zinc-900 pt-4 text-[10px] text-zinc-500 font-mono">
              ⚡ All arithmetic validations are backed by <strong>localStorage Room-compatible</strong> structure parameters. Overwrite actions automatically refresh statistics.
            </div>
          </div>
        </section>

      </div>

      {/* Futuristic footer display */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-10 mt-20 select-none">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-mono text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            <span>Surya-Shakti Solar Monitor — Carbon Mitigation Advisor</span>
          </div>
          <div>
            <span>Empowering Citizens to become Prosumers • UI Clean Sunlight Standard</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
