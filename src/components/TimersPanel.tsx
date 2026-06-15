import React, { useState } from "react";
import { Play, Pause, RotateCcw, Timer as TimerIcon, Plus, Flame, Coffee, Activity } from "lucide-react";
import { Timer } from "../types";
import { playClick } from "../utils/audio";

interface TimersPanelProps {
  timer: Timer;
  onStartTimer: (minutes: number, label: string, type?: "timer" | "pomodoro" | "short_break" | "long_break") => void;
  onPauseTimer: () => void;
  onResumeTimer: () => void;
  onResetTimer: () => void;
}

export default function TimersPanel({
  timer,
  onStartTimer,
  onPauseTimer,
  onResumeTimer,
  onResetTimer,
}: TimersPanelProps) {
  const [mins, setMins] = useState(5);
  const [label, setLabel] = useState("");

  const percentLeft = timer.durationSec ? (timer.remainingSec / timer.durationSec) * 100 : 0;
  
  // SVG Ring values
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentLeft / 100) * circumference;

  const formatSecsToTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const handleStartCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (mins <= 0) return;
    playClick();
    onStartTimer(mins, label.trim() || "Work Timer", "timer");
    setLabel("");
  };

  const handlePresetClick = (minutes: number, labelStr: string, sessionType: "pomodoro" | "short_break" | "long_break") => {
    playClick();
    onStartTimer(minutes, labelStr, sessionType);
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-3xl backdrop-blur-md flex flex-col h-[460px]">
      {/* Title */}
      <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
        <TimerIcon className="w-4.5 h-4.5 text-emerald-400" />
        Timers & Pomodoro
      </h2>

      {/* Grid Content */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Left Side: Circular Progress */}
        <div className="col-span-1 md:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* SVG Progress Circle */}
            <svg className="w-full h-full -rotate-90">
              {/* Background Ring */}
              <circle
                cx="88"
                cy="88"
                r={radius}
                className="stroke-slate-800 fill-none"
                strokeWidth="7"
              />
              {/* Foreground Ring */}
              <circle
                cx="88"
                cy="88"
                r={radius}
                className={`fill-none transition-all duration-300 ${
                  timer.type === "pomodoro"
                    ? "stroke-rose-500"
                    : timer.type.includes("break")
                    ? "stroke-cyan-400"
                    : "stroke-emerald-400"
                }`}
                strokeWidth="7"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>

            {/* In-Ring Digital Display */}
            <div className="absolute text-center">
              <span className="text-3xl font-extrabold font-mono text-white tracking-tighter">
                {formatSecsToTime(timer.remainingSec)}
              </span>
              <p className="text-[9px] font-medium text-slate-400 uppercase tracking-widest mt-1 font-mono max-w-[100px] truncate mx-auto">
                {timer.label || "No Active Timer"}
              </p>
            </div>
          </div>

          {/* Core Timer Action Controls */}
          <div className="flex items-center gap-3 mt-4">
            {timer.isRunning ? (
              <button
                onClick={() => {
                  playClick();
                  onPauseTimer();
                }}
                className="p-3 bg-amber-500 text-slate-950 hover:bg-amber-400 rounded-xl transition-all cursor-pointer shadow-md"
                title="Pause Timer"
              >
                <Pause className="w-5 h-5 fill-slate-950" />
              </button>
            ) : (
              <button
                onClick={() => {
                  playClick();
                  if (timer.remainingSec > 0) {
                    onResumeTimer();
                  }
                }}
                disabled={timer.remainingSec <= 0}
                className="p-3 bg-emerald-500 text-slate-950 hover:bg-emerald-400 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:hover:bg-emerald-500 shadow-md"
                title="Resume Timer"
              >
                <Play className="w-5 h-5 fill-slate-950" />
              </button>
            )}

            <button
              onClick={() => {
                playClick();
                onResetTimer();
              }}
              className="p-3 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 rounded-xl transition-all cursor-pointer border border-slate-700"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right Side: Presets & Custom Form */}
        <div className="col-span-1 md:col-span-7 flex flex-col space-y-4">
          {/* Quick Presets */}
          <div>
            <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 font-mono">
              Pomodoro Quick Cycles
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                onClick={() => handlePresetClick(25, "Pomodoro Focus 🎯", "pomodoro")}
                className="flex items-center justify-center gap-2 p-2.5 bg-rose-950/20 border border-rose-900/30 hover:border-rose-700/60 text-rose-300 text-xs rounded-xl transition-all hover:bg-rose-900/10 cursor-pointer font-sans"
              >
                <Flame className="w-4 h-4 text-rose-400" />
                <div className="text-left">
                  <span className="font-semibold block text-[10px]">Work Focus</span>
                  25 min
                </div>
              </button>

              <button
                onClick={() => handlePresetClick(5, "Short Break ☕", "short_break")}
                className="flex items-center justify-center gap-2 p-2.5 bg-cyan-950/20 border border-cyan-900/30 hover:border-cyan-700/60 text-cyan-300 text-xs rounded-xl transition-all hover:bg-cyan-900/10 cursor-pointer font-sans"
              >
                <Coffee className="w-4 h-4 text-cyan-400" />
                <div className="text-left">
                  <span className="font-semibold block text-[10px]">Short Break</span>
                  5 min
                </div>
              </button>

              <button
                onClick={() => handlePresetClick(15, "Long Break 🏞️", "long_break")}
                className="flex items-center justify-center gap-2 p-2.5 bg-indigo-950/20 border border-indigo-900/30 hover:border-indigo-700/60 text-indigo-300 text-xs rounded-xl transition-all hover:bg-indigo-900/10 cursor-pointer font-sans"
              >
                <Activity className="w-4 h-4 text-indigo-400" />
                <div className="text-left">
                  <span className="font-semibold block text-[10px]">Long Break</span>
                  15 min
                </div>
              </button>
            </div>
          </div>

          <div className="w-full border-t border-slate-800/60" />

          {/* Custom Timer Input */}
          <div>
            <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 font-mono">
              Custom Interval Timer
            </h3>
            <form onSubmit={handleStartCustom} className="space-y-2.5 bg-slate-950/40 p-3.5 rounded-2xl border border-slate-850">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-[9px] text-slate-500 font-medium mb-1 font-mono uppercase">Minutes</label>
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={mins}
                    onChange={(e) => setMins(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div className="flex-[2_2_0%]">
                  <label className="block text-[9px] text-slate-500 font-medium mb-1 font-mono uppercase">Label / Task Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Coding practice"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-slate-800 hover:bg-emerald-500 text-slate-300 hover:text-slate-950 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all border border-slate-700/50 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Start Custom Timer
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
