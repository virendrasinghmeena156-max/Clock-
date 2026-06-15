import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Flag, Trophy, Timer } from "lucide-react";
import { playClick } from "../utils/audio";

interface StopwatchPanelProps {
  lastExternalAction: { type: string; timestamp: number } | null;
  onConfirmExternalAction: () => void;
}

export default function StopwatchPanel({
  lastExternalAction,
  onConfirmExternalAction,
}: StopwatchPanelProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [time, setTime] = useState(0); // in centiseconds (10ms steps)
  const [laps, setLaps] = useState<number[]>([]);
  
  const timerRef = useRef<any>(null);
  const lastTimeRef = useRef<number>(Date.now());

  // Watch for external voice/text commands from the parent NLU engine
  useEffect(() => {
    if (!lastExternalAction) return;

    const { type } = lastExternalAction;
    if (type === "START_STOPWATCH") {
      startStopwatch();
      onConfirmExternalAction();
    } else if (type === "STOP_STOPWATCH" || type === "PAUSE_STOPWATCH") {
      pauseStopwatch();
      onConfirmExternalAction();
    } else if (type === "LAP_STOPWATCH") {
      lapStopwatch();
      onConfirmExternalAction();
    } else if (type === "RESET_STOPWATCH") {
      resetStopwatch();
      onConfirmExternalAction();
    }
  }, [lastExternalAction]);

  useEffect(() => {
    if (isRunning) {
      lastTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        const now = Date.now();
        const delta = Math.floor((now - lastTimeRef.current) / 10); // centiseconds
        if (delta > 0) {
          setTime((prev) => prev + delta);
          lastTimeRef.current = now;
        }
      }, 10);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  const startStopwatch = () => {
    playClick();
    setIsRunning(true);
  };

  const pauseStopwatch = () => {
    playClick();
    setIsRunning(false);
  };

  const lapStopwatch = () => {
    playClick();
    if (!isRunning) return;
    setLaps((prev) => [time, ...prev]);
  };

  const resetStopwatch = () => {
    playClick();
    setIsRunning(false);
    setTime(0);
    setLaps([]);
  };

  const formatTime = (timeCentiseconds: number) => {
    const mins = Math.floor(timeCentiseconds / 6000);
    const secs = Math.floor((timeCentiseconds % 6000) / 100);
    const cs = timeCentiseconds % 100;

    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}.${cs.toString().padStart(2, "0")}`;
  };

  // Compute Delta splits for laps
  const getLapSplits = () => {
    const splits: { lapId: number; total: number; duration: number }[] = [];
    let cumulative = 0;

    // laps array is reverse-ordered (newest lap first).
    // Let's reverse it back to compute chronological deltas.
    const chronoLaps = [...laps].reverse();

    chronoLaps.forEach((val, index) => {
      const duration = val - cumulative;
      splits.push({
        lapId: index + 1,
        total: val,
        duration: duration,
      });
      cumulative = val;
    });

    return splits.reverse(); // Display newest split at the top
  };

  const lapSplits = getLapSplits();

  // Pick Fastest and Slowest Lap
  let minLapIdx = -1;
  let maxLapIdx = -1;
  if (lapSplits.length > 1) {
    let minVal = Infinity;
    let maxVal = -Infinity;

    lapSplits.forEach((split, idx) => {
      if (split.duration < minVal) {
        minVal = split.duration;
        minLapIdx = idx;
      }
      if (split.duration > maxVal) {
        maxVal = split.duration;
        maxLapIdx = idx;
      }
    });
  }

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-3xl backdrop-blur-md flex flex-col h-[460px]">
      {/* Title */}
      <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
        <Timer className="w-4.5 h-4.5 text-emerald-400" />
        High-Precision Stopwatch
      </h2>

      {/* Grid Layout */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Left Side: Stopwatch Display */}
        <div className="col-span-1 md:col-span-5 flex flex-col items-center justify-center">
          {/* Big display */}
          <div className="text-5xl sm:text-6xl font-mono font-black text-white tracking-tight select-all mb-6 tabular-nums">
            {formatTime(time)}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {isRunning ? (
              <button
                onClick={pauseStopwatch}
                className="p-3 bg-amber-500 text-slate-950 hover:bg-amber-400 rounded-xl transition-all cursor-pointer shadow-md"
                title="Pause Stopwatch"
              >
                <Pause className="w-5 h-5 fill-slate-950" />
              </button>
            ) : (
              <button
                onClick={startStopwatch}
                className="p-3 bg-emerald-500 text-slate-950 hover:bg-emerald-400 rounded-xl transition-all cursor-pointer shadow-md"
                title="Start Stopwatch"
              >
                <Play className="w-5 h-5 fill-slate-950" />
              </button>
            )}

            <button
              onClick={lapStopwatch}
              disabled={!isRunning}
              className="p-3 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-40 rounded-xl transition-all cursor-pointer border border-slate-700"
              title="Record Lap"
            >
              <Flag className="w-5 h-5" />
            </button>

            <button
              onClick={resetStopwatch}
              className="p-3 bg-slate-850 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-all cursor-pointer border border-slate-800"
              title="Reset Stopwatch"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right Side: Lap records and Analytics */}
        <div className="col-span-1 md:col-span-7 flex flex-col h-full max-h-[300px] md:max-h-[340px] justify-between">
          {/* Lap headers/list */}
          <div className="flex-1 flex flex-col min-h-0 bg-slate-950/40 p-4 rounded-2xl border border-slate-850">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Lap</span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono text-right">Split Time</span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono text-right">Total Time</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar pr-1 select-none">
              {lapSplits.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center h-full text-slate-600">
                  <Flag className="w-6 h-6 mb-1 text-slate-700" />
                  <p className="text-[10px] font-sans">No lap splinters recorded.</p>
                  <p className="text-[9px] text-slate-700 mt-0.5">Click flag icon while stopwatch is running</p>
                </div>
              ) : (
                lapSplits.map((split, idx) => {
                  let badgeStyle = "text-slate-300";
                  let bgMarker = "";
                  if (idx === minLapIdx) {
                    badgeStyle = "text-emerald-400 font-semibold";
                    bgMarker = "bg-emerald-500/5 border border-emerald-500/10";
                  } else if (idx === maxLapIdx) {
                    badgeStyle = "text-rose-400/90 font-medium";
                    bgMarker = "bg-rose-500/5 border border-rose-500/10";
                  }

                  return (
                    <div
                      key={split.lapId}
                      className={`flex items-center justify-between py-1.5 px-2.5 rounded-lg text-xs font-mono transition-colors ${bgMarker}`}
                    >
                      <span className="text-slate-400 font-bold">#{split.lapId}</span>
                      <span className={`text-right ${badgeStyle}`}>
                        +{formatTime(split.duration)}
                      </span>
                      <span className="text-slate-400 text-right">
                        {formatTime(split.total)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Core Lap Analysis */}
          {laps.length > 1 && (
            <div className="mt-3 bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-xl flex items-center justify-between text-[11px] font-mono text-slate-300">
              <span className="flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                Stopwatch Delta Stats:
              </span>
              <div className="flex gap-4">
                <span className="text-emerald-400">
                  Fastest Lap: <strong className="font-bold">+{formatTime(lapSplits[minLapIdx]?.duration || 0)}</strong>
                </span>
                <span className="text-slate-500">|</span>
                <span className="text-rose-400">
                  Slowest: <strong>+{formatTime(lapSplits[maxLapIdx]?.duration || 0)}</strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
