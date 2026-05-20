import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, TrendingUp, HelpCircle, ArrowUpRight, DollarSign, Calendar, Eye, Download } from 'lucide-react';
import { EnergyLog, SolarConfig } from '../types';

interface SavingsTrackerProps {
  logs: EnergyLog[];
  config: SolarConfig;
  onLogDelete: (id: string) => void;
  onLogSelect: (log: EnergyLog) => void;
}

export default function SavingsTracker({
  logs,
  config,
  onLogDelete,
  onLogSelect,
}: SavingsTrackerProps) {
  const [activeTab, setActiveTab] = useState<'savings' | 'energy'>('savings');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Math stats for dashboard
  const totalSaved = logs.reduce((sum, log) => sum + log.netSavings, 0);
  const totalGeneration = logs.reduce((sum, log) => sum + log.generation, 0);
  const totalConsumption = logs.reduce((sum, log) => sum + log.consumption, 0);
  const totalExport = logs.reduce((sum, log) => sum + log.gridExport, 0);

  // 30 days window estimation or use all logs
  const displayLogs = logs.slice(-30);
  
  // Custom SVG chart values
  const chartHeight = 160;
  const chartWidth = 540;
  const paddingX = 40;
  const paddingY = 20;

  // Render SVG Cumulative Line Chart for Savings
  const renderSavingsChart = () => {
    if (displayLogs.length === 0) return null;

    let cumulativeSavings = 0;
    const dataPoints = displayLogs.map((log) => {
      cumulativeSavings += log.netSavings;
      return { date: log.date.split('-')[2] + '/' + log.date.split('-')[1], value: cumulativeSavings, daily: log.netSavings };
    });

    const maxValue = Math.max(...dataPoints.map((p) => p.value), 10);
    const scaleX = (chartWidth - paddingX * 2) / (dataPoints.length - 1 || 1);
    const scaleY = (chartHeight - paddingY * 2) / maxValue;

    const points = dataPoints.map((p, idx) => {
      const x = paddingX + idx * scaleX;
      const y = chartHeight - paddingY - (p.value * scaleY);
      return { x, y, date: p.date, val: p.value, daily: p.daily };
    });

    const pathData = points.reduce(
      (path, pt, idx) => (idx === 0 ? `M ${pt.x} ${pt.y}` : `${path} L ${pt.x} ${pt.y}`),
      ''
    );

    const areaPathData = points.length > 0 
      ? `${pathData} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
      : '';

    return (
      <div className="relative">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible select-none">
          {/* Y Axis Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const val = Math.round(maxValue * ratio);
            const y = chartHeight - paddingY - (val * scaleY);
            return (
              <g key={ratio} className="opacity-25 font-mono">
                <line
                  x1={paddingX}
                  y1={y}
                  x2={chartWidth - paddingX}
                  y2={y}
                  stroke="#71717a"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text x="5" y={y + 3} className="fill-zinc-400 text-[10px] font-bold">
                  {config.currencySymbol}{val}
                </text>
              </g>
            );
          })}

          {/* Area under line graph */}
          <path d={areaPathData} fill="url(#amber-glow-gradient)" className="opacity-10" />

          {/* Line path */}
          <motion.path
            d={pathData}
            fill="none"
            stroke="#facc15"
            strokeWidth="3.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />

          {/* Data Points / Interactive Dots */}
          {points.map((pt, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <g key={idx}>
                {idx % Math.ceil(points.length / 5) === 0 && (
                  <text
                    x={pt.x}
                    y={chartHeight - 4}
                    textAnchor="middle"
                    className="fill-zinc-500 font-mono text-[9px] font-semibold"
                  >
                    {pt.date}
                  </text>
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 3.5}
                  className="fill-amber-400 stroke-zinc-950 transition-all duration-150 cursor-pointer"
                  strokeWidth="2"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => onLogSelect(displayLogs[idx])}
                />
              </g>
            );
          })}

          <defs>
            <linearGradient id="amber-glow-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#f6e05e" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        {/* Hover info tooltip */}
        <div className="h-10 mt-2 flex items-center justify-center font-mono">
          <AnimatePresence mode="wait">
            {hoveredIndex !== null ? (
              <motion.div
                key="active-tooltip"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="bg-zinc-900 border border-amber-400 px-3 py-1 rounded-md text-xs flex gap-4 text-zinc-100"
              >
                <span>📅 Date: <strong className="text-zinc-200">{displayLogs[hoveredIndex].date}</strong></span>
                <span>📈 Cumulative: <strong className="text-amber-400">{config.currencySymbol}{Math.round(points[hoveredIndex].val)}</strong></span>
                <span>⚡ Daily Saved: <strong className="text-green-400">+{config.currencySymbol}{displayLogs[hoveredIndex].netSavings}</strong></span>
              </motion.div>
            ) : (
              <motion.span
                key="default-tooltip"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-zinc-500"
              >
                💡 Hover over chart points to inspect daily saved cost progress & cumulative balance.
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  };

  // Render SVG Energy Bar comparison (Generation vs Consumption)
  const renderEnergyChart = () => {
    if (displayLogs.length === 0) return null;

    const maxEnergyVal = Math.max(
      ...displayLogs.map((l) => Math.max(l.generation, l.consumption)),
      5
    );
    const scaleX = (chartWidth - paddingX * 2) / displayLogs.length;
    const scaleY = (chartHeight - paddingY * 2) / maxEnergyVal;

    return (
      <div className="relative">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible select-none">
          {/* Y Axis Grid lines */}
          {[0, 0.5, 1].map((ratio) => {
            const val = Math.round(maxEnergyVal * ratio);
            const y = chartHeight - paddingY - (val * scaleY);
            return (
              <g key={ratio} className="opacity-25 font-mono">
                <line
                  x1={paddingX}
                  y1={y}
                  x2={chartWidth - paddingX}
                  y2={y}
                  stroke="#71717a"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text x="5" y={y + 3} className="fill-zinc-400 text-[10px] font-bold">
                  {val} kWh
                </text>
              </g>
            );
          })}

          {displayLogs.map((log, idx) => {
            const x = paddingX + idx * scaleX + (scaleX - 8) / 2;
            const barWidth = Math.max(3, scaleX / 3);
            const genY = chartHeight - paddingY - (log.generation * scaleY);
            const consY = chartHeight - paddingY - (log.consumption * scaleY);

            const isHovered = hoveredIndex === idx;

            return (
              <g key={idx} className="cursor-pointer" onClick={() => onLogSelect(log)} onMouseEnter={() => setHoveredIndex(idx)} onMouseLeave={() => setHoveredIndex(null)}>
                {/* Gen Bar */}
                <rect
                  x={x}
                  y={genY}
                  width={barWidth}
                  height={chartHeight - paddingY - genY}
                  className={`fill-amber-400 transition-all ${isHovered ? 'brightness-125' : ''}`}
                  rx="1"
                />

                {/* Cons Bar */}
                <rect
                  x={x + barWidth + 1}
                  y={consY}
                  width={barWidth}
                  height={chartHeight - paddingY - consY}
                  className={`fill-zinc-600 transition-all ${isHovered ? 'brightness-125' : ''}`}
                  rx="1"
                />

                {/* Bottom X axis date label for every 5th element */}
                {idx % Math.ceil(displayLogs.length / 5) === 0 && (
                  <text
                    x={x}
                    y={chartHeight - 4}
                    textAnchor="middle"
                    className="fill-zinc-500 font-mono text-[9px]"
                  >
                    {log.date.split('-')[2]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Hover info tooltip */}
        <div className="h-10 mt-2 flex items-center justify-center font-mono">
          <AnimatePresence mode="wait">
            {hoveredIndex !== null ? (
              <motion.div
                key="active-energy-tooltip"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="bg-zinc-900 border border-zinc-700 px-3 py-1 rounded-md text-xs flex gap-4 text-zinc-100"
              >
                <span>📅 Date: <strong className="text-zinc-200">{displayLogs[hoveredIndex].date}</strong></span>
                <span>☀️ Output: <strong className="text-amber-400">{displayLogs[hoveredIndex].generation} kWh</strong></span>
                <span>🏠 Home Load: <strong className="text-zinc-400">{displayLogs[hoveredIndex].consumption} kWh</strong></span>
              </motion.div>
            ) : (
              <motion.span
                key="default-energy-tooltip"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-zinc-500 font-mono"
              >
                💡 Comparing daily generation (☀️ Amber) versus household load (🏠 Charcoal). Click any bar to inspect.
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  };

  return (
    <div id="savings-tracker" className="bg-zinc-950 border-2 border-amber-400 rounded-2xl p-6 shadow-[0_0_15px_rgba(251,191,36,0.15)] col-span-1 lg:col-span-2">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <span className="text-xs font-mono text-amber-400 tracking-wider font-semibold">STAGE 03 — METRIC OVERVIEW</span>
          <h2 className="text-2xl font-black text-zinc-100 uppercase tracking-tight">Financial Savings & Logs</h2>
        </div>

        {/* Switch layout tabs */}
        <div className="flex bg-zinc-900 border border-zinc-800 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('savings')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold uppercase transition ${
              activeTab === 'savings' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Bill Savings
          </button>
          <button
            onClick={() => setActiveTab('energy')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold uppercase transition ${
              activeTab === 'energy' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Energy Ratio
          </button>
        </div>
      </div>

      {/* Main Graph Card */}
      <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 border-b border-zinc-800 pb-4">
          <div className="font-mono text-center sm:text-left">
            <span className="text-[10px] uppercase text-zinc-500 font-bold block">30D Cumulative Savings</span>
            <span className="text-2xl font-black text-amber-400">{config.currencySymbol}{Math.round(totalSaved)}</span>
          </div>
          <div className="font-mono text-center sm:text-left">
            <span className="text-[10px] uppercase text-zinc-500 font-bold block">Panel Generation</span>
            <span className="text-xl font-bold text-zinc-100">{totalGeneration.toFixed(1)} <span className="text-[10px]">kWh</span></span>
          </div>
          <div className="font-mono text-center sm:text-left">
            <span className="text-[10px] uppercase text-zinc-500 font-bold block">Grid Export Earnings</span>
            <span className="text-xl font-bold text-zinc-100">{config.currencySymbol}{Math.round(totalExport * config.exportRate)}</span>
          </div>
          <div className="font-mono text-center sm:text-left">
            <span className="text-[10px] uppercase text-zinc-500 font-bold block">Avg. Daily Sol-Util</span>
            <span className="text-xl font-bold text-green-400">
              {logs.length > 0 ? Math.min(100, Math.round(((totalGeneration - totalExport) / totalConsumption) * 100)) : 0}%
            </span>
          </div>
        </div>

        {/* Charts viewport */}
        {activeTab === 'savings' ? renderSavingsChart() : renderEnergyChart()}
      </div>

      {/* Raw Historical DB Logs Segment */}
      <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
        <div className="bg-zinc-900 border-b border-zinc-800 p-4 flex justify-between items-center text-xs font-mono font-bold text-zinc-400">
          <span>ROOM DB PERSISTENCE LOG RECORDS ({logs.length})</span>
          <span className="text-[10px] text-zinc-500 uppercase">Interactive Storage Table</span>
        </div>

        <div className="overflow-x-auto max-h-60 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
                <th className="p-3">Record Date</th>
                <th className="p-3 text-right">Produced (kWh)</th>
                <th className="p-3 text-right">Consumed (kWh)</th>
                <th className="p-3 text-right">Grid Import</th>
                <th className="p-3 text-right">Gain / Credit</th>
                <th className="p-3 text-right text-amber-400">Net Saved</th>
                <th className="p-3 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-zinc-500">
                    No energy logs found. Submit a daily record in Stage 02!
                  </td>
                </tr>
              ) : (
                logs.slice().reverse().map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-zinc-900/60 transition cursor-pointer text-zinc-300"
                    onClick={() => onLogSelect(log)}
                  >
                    <td className="p-3 font-semibold text-zinc-200 flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500 inline shrink-0" />
                      {log.date}
                      {log.gridExport > 0 && (
                        <span className="bg-green-500/10 text-green-500 text-[8px] font-black uppercase px-1 py-0.2 rounded border border-green-500/20">
                          Export
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right font-medium">{log.generation.toFixed(1)}</td>
                    <td className="p-3 text-right">{log.consumption.toFixed(1)}</td>
                    <td className="p-3 text-right text-zinc-400">
                      {log.gridImport > 0 ? `${log.gridImport.toFixed(1)} kWh` : '0 kWh'}
                    </td>
                    <td className="p-3 text-right text-green-400">
                      {log.gridExport > 0 ? `+${config.currencySymbol}${(log.gridExport * config.exportRate).toFixed(1)}` : '-'}
                    </td>
                    <td className="p-3 text-right font-bold text-amber-400">
                      {config.currencySymbol}{log.netSavings}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        id={`delete-log-${log.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onLogDelete(log.id);
                        }}
                        className="p-1 px-2 text-red-500 hover:text-red-400 hover:bg-zinc-800 rounded-md transition"
                        title="Delete record from local Room Storage"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
