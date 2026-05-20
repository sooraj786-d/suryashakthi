import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BrainCircuit, Sparkles, RefreshCw, AlertCircle, Info, ChevronRight, CheckCircle2, Zap } from 'lucide-react';
import { EnergyLog, SolarConfig, WeatherCondition, CoachResponse, CoachTip } from '../types';

interface SolarCoachWidgetProps {
  logs: EnergyLog[];
  config: SolarConfig;
  currentWeather: WeatherCondition;
  currentBattery: number;
}

export default function SolarCoachWidget({
  logs,
  config,
  currentWeather,
  currentBattery,
}: SolarCoachWidgetProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coachData, setCoachData] = useState<CoachResponse | null>(null);

  // Heuristic rule-based offline fallback engine to guarantee instant advice
  const getHeuristicAdvice = (): CoachResponse => {
    let summary = "Local energy engine initialized. You are trending towards great solar self-consumption!";
    let scoreExplanation = "Your score represents solar energy consumed locally compared to overall utility. Raise this by timing water pumps and washing machines during midday peak sun periods.";
    const tips: CoachTip[] = [];

    if (currentWeather === 'sunny') {
      summary = `Peak Sunlight Active! Grid prices stand high at ${config.currencySymbol}${config.gridRate}/kWh. Leverage direct panel outputs today!`;
      tips.push({
        title: "Maximize Power Draw Now",
        suggestion: "Your panels are generating full wattage. Excellent opportunity to run high-load appliances entirely free of cost.",
        urgency: "high-peak",
        applianceAdvice: ["Electric Water Pump", "Heavy Grinder", "EV / E-Bike Charger", "Washing Machine"]
      });
      tips.push({
        title: "Store Free Back-up Energy",
        suggestion: "Let your home battery pack charge up to 100%. This will offset the premium night-time grid tariffs.",
        urgency: "success",
        applianceAdvice: ["Home Storage Battery", "Emergency Chargers"]
      });
    } else if (currentWeather === 'cloudy' || currentWeather === 'overcast') {
      summary = `Muted sunshine today. Panels operating below target kW capacity. Play it smart.`;
      tips.push({
        title: "Stagger Heavy Grid Loads",
        suggestion: "Ensure you don't run heavy motors concurrently. Stagger appliance runtimes to avoid drawing expensive peak units from the grid grid standard load.",
        urgency: "warning",
        applianceAdvice: ["Water Pump (Pause)", "Water Geyser (Stagger)"]
      });
      tips.push({
        title: "Moderate Storage Battery Draw",
        suggestion: `Your current battery stands at ${currentBattery}%. Reserve storage capacity to handle household lighting and communication devices first.`,
        urgency: "info",
        applianceAdvice: ["Reserve Lighting", "Ceiling Fans", "Smartphones"]
      });
    } else { // rainy
      summary = `Monsoon / Rain system active. Solar output is highly limited today. Minimize grid spikes.`;
      tips.push({
        title: "Emergency Low Drawn Mode",
        suggestion: "Power generated is minimal today. Avoid running heavy pumps or inductive heating coils to shield your pocket from high electricity bills.",
        urgency: "warning",
        applianceAdvice: ["Grid Supplement active", "Avoid Water Pump", "Limit Grid Air Conditioning"]
      });
      tips.push({
        title: "Clean Solar Glass",
        suggestion: "Rain helps clear microdust, but once it stops, inspect panels for leafy debris or wet mud layers blocking cell exposure.",
        urgency: "info",
        applianceAdvice: ["Manual inspection list"]
      });
    }

    return { summary, scoreExplanation, tips };
  };

  const consultLiveSolarCoach = async () => {
    if (logs.length === 0) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/solar-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logs,
          config,
          currentWeather,
          currentBattery,
        }),
      });

      if (!response.ok) {
        throw new Error('API server keys not configured or model is throttled.');
      }

      const data = (await response.json()) as CoachResponse;
      if (data && data.tips && Array.isArray(data.tips)) {
        setCoachData(data);
      } else {
        throw new Error('Received unexpected empty data schema from GenAI.');
      }
    } catch (e: any) {
      console.warn("Falling back to expert local heuristic advice:", e.message);
      // Fallback gracefully without crash!
      setCoachData(getHeuristicAdvice());
    } finally {
      setLoading(false);
    }
  };

  // Run on weather, battery, or log updates automatically
  useEffect(() => {
    consultLiveSolarCoach();
  }, [currentWeather, currentBattery, logs.length]);

  const getUrgencyClasses = (urgency: CoachTip['urgency']) => {
    switch (urgency) {
      case 'high-peak':
        return 'border-amber-400 bg-amber-400/10 text-amber-200';
      case 'warning':
        return 'border-rose-500 bg-rose-500/10 text-rose-200';
      case 'success':
        return 'border-green-400 bg-green-400/10 text-green-200';
      case 'info':
      default:
        return 'border-zinc-800 bg-zinc-900/60 text-zinc-300';
    }
  };

  return (
    <div id="solar-coach-widget" className="bg-zinc-950 border-2 border-amber-400 rounded-2xl p-6 shadow-[0_0_15px_rgba(251,191,36,0.15)] flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-center mb-6">
          <div>
            <span className="text-xs font-mono text-amber-400 tracking-wider font-semibold">STAGE 04 — GENAI INTELLIGENCE</span>
            <h2 className="text-2xl font-black text-zinc-100 uppercase tracking-tight flex items-center gap-2">
              <BrainCircuit className="w-6 h-6 text-amber-400" />
              Surya-Shakti AI Coach
            </h2>
          </div>

          <button
            id="reconsult-coach-btn"
            onClick={consultLiveSolarCoach}
            disabled={loading}
            className="flex items-center gap-1.5 border border-zinc-800 hover:border-amber-400 p-2 rounded-xl text-xs font-mono text-amber-400 hover:text-amber-300 disabled:opacity-50 transition duration-300 uppercase"
            title="Force refresh Gemini model insights"
          >
            <RefreshCw className={`w-4.5 h-4.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh advice</span>
          </button>
        </div>

        {/* Coach Summary block */}
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading-coach"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-12 flex flex-col items-center justify-center font-mono text-xs text-zinc-400"
            >
              <div className="w-10 h-10 border-t-2 border-r-2 border-amber-400 rounded-full animate-spin mb-4"></div>
              <span>CONSULTING GEMINI GENERATIVE ENGINE...</span>
              <span className="text-[10px] text-zinc-500 mt-1">Analyzing loads and grid unit rates</span>
            </motion.div>
          ) : coachData ? (
            <motion.div
              key="loaded-coach"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Highlight summary statement */}
              <div className="bg-zinc-900 border-l-4 border-amber-400 p-4 rounded-r-lg font-mono text-xs leading-relaxed text-zinc-300">
                <span className="font-bold text-amber-400 uppercase text-[10px] block mb-1">Live Advisor Summary</span>
                {coachData.summary}
              </div>

              {/* Actionable coach tips list */}
              <div className="space-y-4">
                <h3 className="text-xs font-mono uppercase text-zinc-400 tracking-wider font-bold">Action Plan Tips today:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {coachData.tips.map((tip, idx) => (
                    <div
                      key={idx}
                      className={`border p-4 rounded-xl flex flex-col justify-between ${getUrgencyClasses(tip.urgency)}`}
                    >
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold font-sans uppercase text-sm tracking-tight">{tip.title}</h4>
                          {tip.urgency === 'high-peak' && (
                            <span className="bg-amber-400 text-zinc-950 text-[8px] font-black uppercase px-2 py-0.5 rounded-full shadow-sm animate-pulse flex items-center gap-0.5">
                              <Zap className="w-2.5 h-2.5 fill-current" /> High Sun
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-xs text-zinc-300 leading-normal mb-3">{tip.suggestion}</p>
                      </div>

                      {/* Targeted Appliance run recommendations */}
                      <div className="border-t border-zinc-800/60 pt-3">
                        <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-400 block mb-2">Ideal APPLIANCES to run:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {tip.applianceAdvice.map((app, aIdx) => (
                            <span
                              key={aIdx}
                              className="text-[10px] font-mono px-2 py-1 bg-zinc-950/80 border border-zinc-800 rounded-md text-zinc-300 inline-block uppercase font-bold"
                            >
                              ⚡ {app}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Independence score explanation column */}
              <div className="bg-zinc-900/40 border border-zinc-900 p-4 rounded-xl flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="font-mono text-xs">
                  <span className="font-bold uppercase text-[10px] text-zinc-400 block mb-1">Independence Explanation</span>
                  <p className="text-zinc-400 leading-relaxed text-[11px]">{coachData.scoreExplanation}</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="py-6 text-center font-mono text-xs text-zinc-500">
              No recommendations formulated. Log some values to prompt analysis.
            </div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-6 border-t border-zinc-900 pt-4 flex items-center justify-between font-mono text-[9px] text-zinc-600">
        <span>Surya-Shakti Prosumer Assistant Core API</span>
        <span className="text-right">V1.40 — Models/gemini-3.5-flash</span>
      </div>
    </div>
  );
}
