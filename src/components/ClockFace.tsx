import React, { useState, useEffect } from "react";
import { Globe, Trash2, Clock, Calendar } from "lucide-react";
import { TimezoneClock } from "../types";
import { playClick } from "../utils/audio";

interface ClockFaceProps {
  timezones: TimezoneClock[];
  onRemoveTimezone: (id: string) => void;
}

export default function ClockFace({ timezones, onRemoveTimezone }: ClockFaceProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const hours = time.getHours();
  const minutes = time.getMinutes();
  const seconds = time.getSeconds();

  // Hand rotation calculations for analog clock
  const secondsAngle = seconds * 6;
  const minutesAngle = minutes * 6 + seconds * 0.1;
  const hoursAngle = (hours % 12) * 30 + minutes * 0.5;

  // Render timezone time string
  const getTimeInZone = (timezone: string) => {
    try {
      return time.toLocaleTimeString("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });
    } catch (e) {
      return "Error time";
    }
  };

  const getDateInZone = (timezone: string) => {
    try {
      return time.toLocaleDateString("en-US", {
        timeZone: timezone,
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    } catch (e) {
      return "";
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-900/50 backdrop-blur-md p-6 rounded-3xl border border-slate-800/80 shadow-2xl">
      {/* Primary Local Clock Display */}
      <div className="flex flex-col items-center justify-center p-4 border-r-0 md:border-r border-slate-800/60 pb-8 md:pb-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-4 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          Primary Clock (Local Time)
        </h2>

        {/* CSS Analog Clock */}
        <div className="relative w-44 h-44 rounded-full border-4 border-slate-700 bg-slate-950 flex items-center justify-center shadow-inner-lg shadow-black/80 mb-6 group hover:border-slate-600 transition-colors duration-300">
          {/* Dial Markers */}
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-3 bg-slate-700"
              style={{
                transform: `rotate(${i * 30}deg) translateY(-80px)`,
                height: i % 3 === 0 ? "10px" : "6px",
                width: i % 3 === 0 ? "3px" : "1.5px",
                backgroundColor: i % 3 === 0 ? "#10b981" : "#64748b",
              }}
            />
          ))}

          {/* Hour numbers for 12, 3, 6, 9 */}
          <span className="absolute text-[10px] font-bold text-slate-500 top-3 font-mono">12</span>
          <span className="absolute text-[10px] font-bold text-slate-500 right-3.5 font-mono">3</span>
          <span className="absolute text-[10px] font-bold text-slate-500 bottom-3 font-mono">6</span>
          <span className="absolute text-[10px] font-bold text-slate-500 left-3.5 font-mono">9</span>

          {/* Clock Hands */}
          {/* Hour Hand */}
          <div
            className="absolute rounded-full origin-bottom"
            style={{
              width: "5px",
              height: "45px",
              backgroundColor: "#f8fafc",
              bottom: "50%",
              transform: `rotate(${hoursAngle}deg)`,
              borderRadius: "4px",
            }}
          />

          {/* Minute Hand */}
          <div
            className="absolute rounded-full origin-bottom"
            style={{
              width: "3px",
              height: "60px",
              backgroundColor: "#cbd5e1",
              bottom: "50%",
              transform: `rotate(${minutesAngle}deg)`,
              borderRadius: "4px",
            }}
          />

          {/* Second Hand */}
          <div
            className="absolute rounded-full origin-bottom"
            style={{
              width: "1.5px",
              height: "68px",
              backgroundColor: "#10b981",
              bottom: "50%",
              transform: `rotate(${secondsAngle}deg)`,
            }}
          />

          {/* Center Pin */}
          <div className="absolute w-3 h-3 rounded-full bg-slate-950 border border-emerald-400 z-10" />
        </div>

        {/* Digital display */}
        <div className="text-center">
          <div className="text-4xl sm:text-5xl font-mono font-bold tracking-tight text-white select-all">
            {time.toLocaleTimeString([], { hour12: true, hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </div>
          <div className="text-sm font-sans font-medium text-slate-400 mt-1 flex items-center justify-center gap-1.5">
            <Calendar className="w-4.5 h-4.5 mr-0.5 text-slate-500" />
            {time.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </div>
        </div>
      </div>

      {/* Secondary Timezones Section */}
      <div className="flex flex-col p-2 justify-start h-full max-h-72 overflow-y-auto custom-scrollbar">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-1.5 px-2">
          <Globe className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: "14s" }} />
          World Clocks (Added Timezones)
        </h2>

        {timezones.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-800 rounded-2xl bg-slate-950/20">
            <span className="text-3xl mb-1.5">🗺️</span>
            <p className="text-xs text-slate-500 max-w-[240px]">
              No extra timezone clocks. Tell AI: <br />
              <span className="font-mono text-emerald-400/80 bg-slate-900 px-1 py-0.5 rounded text-[10px]">
                "Show London time"
              </span>
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {timezones.map((tz) => (
              <div
                key={tz.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-950/40 border border-slate-800/40 hover:border-slate-700/60 transition-all duration-200 group/item"
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-1 flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-bold font-mono">
                    {tz.label.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-slate-200 font-sans">{tz.label}</h3>
                    <p className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-600" />
                      {tz.timezone.split("/")[1]?.replace("_", " ") || tz.timezone} • {getDateInZone(tz.timezone)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-base font-semibold font-mono text-emerald-400 tracking-tight">
                      {getTimeInZone(tz.timezone)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      playClick();
                      onRemoveTimezone(tz.id);
                    }}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                    title="Remove timezone clock"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
