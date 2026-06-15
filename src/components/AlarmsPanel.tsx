import React, { useState, useEffect } from "react";
import { Plus, Bell, Trash2, ToggleLeft, ToggleRight, Check, Sparkles } from "lucide-react";
import { Alarm } from "../types";
import { playClick } from "../utils/audio";

interface AlarmsPanelProps {
  alarms: Alarm[];
  onAddAlarm: (time: string, label: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  ringAlarm: Alarm | null;
  onDismissAlarm: () => void;
}

export default function AlarmsPanel({
  alarms,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  ringAlarm,
  onDismissAlarm,
}: AlarmsPanelProps) {
  const [newTime, setNewTime] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [countdownText, setCountdownText] = useState("");

  // Periodically compute the countdown until the next active alarm
  useEffect(() => {
    const calculateCountdown = () => {
      const activeAlarms = alarms.filter((a) => a.enabled);
      if (activeAlarms.length === 0) {
        setCountdownText("No active alarms");
        return;
      }

      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      let minDeltas: { alarm: Alarm; diffMin: number }[] = [];

      activeAlarms.forEach((al) => {
        // Parse "HH:MM" 24h style, or with AM/PM
        let matches = al.time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (!matches) return;

        let hours = parseInt(matches[1]);
        let minutes = parseInt(matches[2]);
        const ampm = matches[3];

        if (ampm) {
          if (ampm.toUpperCase() === "PM" && hours < 12) hours += 12;
          if (ampm.toUpperCase() === "AM" && hours === 12) hours = 0;
        }

        const alarmMinutes = hours * 60 + minutes;
        let diff = alarmMinutes - currentMinutes;

        // If time has passed today, schedule it for tomorrow
        if (diff <= 0) {
          diff += 24 * 60; // 1440 minutes in a day
        }

        minDeltas.push({ alarm: al, diffMin: diff });
      });

      if (minDeltas.length === 0) {
        setCountdownText("No active alarms");
        return;
      }

      minDeltas.sort((a, b) => a.diffMin - b.diffMin);
      const next = minDeltas[0];

      const hrs = Math.floor(next.diffMin / 60);
      const mins = next.diffMin % 60;
      
      let text = `Next due: ${next.alarm.time}`;
      if (next.alarm.label) {
        text += ` ("${next.alarm.label}")`;
      }
      text += ` in `;
      if (hrs > 0) text += `${hrs} hr `;
      text += `${mins} m`;
      setCountdownText(text);
    };

    calculateCountdown();
    const interval = setInterval(calculateCountdown, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, [alarms]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTime) return;

    playClick();
    onAddAlarm(newTime, newLabel.trim() || "Manual Alarm");
    setNewTime("");
    setNewLabel("");
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-3xl backdrop-blur-md flex flex-col h-[460px]">
      {/* Title */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <Bell className="w-4 h-4 text-emerald-400" />
          Alarms Management
        </h2>
        {countdownText && (
          <span className="text-[10px] text-slate-400 font-mono bg-slate-950 px-2.5 py-1 rounded-full border border-slate-800/60 max-w-[200px] truncate">
            ⏳ {countdownText}
          </span>
        )}
      </div>

      {/* Alarm Ringing Banner */}
      {ringAlarm && (
        <div className="mb-4 p-4 bg-rose-500 text-slate-950 rounded-2xl animate-pulse flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-rose-500/20">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl animate-bounce">⏰🔥</span>
            <div>
              <h3 className="text-sm font-extrabold font-sans uppercase tracking-wider">Alarm Ringing!</h3>
              <p className="text-xs font-semibold">{ringAlarm.time} - {ringAlarm.label}</p>
            </div>
          </div>
          <button
            onClick={() => {
              playClick();
              onDismissAlarm();
            }}
            className="px-4 py-2 bg-slate-950 text-white rounded-xl text-xs font-bold hover:bg-slate-900 shadow transition-all cursor-pointer"
          >
            Snooze / Dismiss
          </button>
        </div>
      )}

      {/* Quick Add Alarm Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-5 gap-2 bg-slate-950/50 p-3.5 rounded-2xl border border-slate-850 mb-4 items-end">
        <div className="col-span-2">
          <label className="block text-[10px] text-slate-500 font-medium mb-1 font-mono uppercase">Time</label>
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono focus:outline-none focus:border-emerald-500 cursor-pointer"
            required
          />
        </div>
        <div className="col-span-2">
          <label className="block text-[10px] text-slate-500 font-medium mb-1 font-mono uppercase">Label</label>
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="e.g. Wake up, Gym..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div className="col-span-1">
          <button
            type="submit"
            className="w-full h-[32px] bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 rounded-lg flex items-center justify-center transition-all cursor-pointer border border-slate-700/50"
            title="Add Alarm"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </form>

      {/* Alarms list */}
      <div className="flex-1 overflow-y-auto space-y-2.5 custom-scrollbar pr-1">
        {alarms.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 text-slate-500">
            <span className="text-3xl mb-1 text-slate-600">💤</span>
            <p className="text-xs font-sans">No alarms configured yet.</p>
            <p className="text-[10px] text-slate-600 mt-1">Type "Set alarm for 7:30 AM Wake up" in the NLU box!</p>
          </div>
        ) : (
          alarms.map((al) => (
            <div
              key={al.id}
              className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all duration-300 ${
                al.enabled
                  ? "bg-slate-950/60 border-slate-800/80 hover:border-slate-700"
                  : "bg-slate-950/20 border-slate-900/50 opacity-60 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-xl border ${
                    al.enabled
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                      : "bg-slate-900 border-slate-800 text-slate-500"
                  }`}
                >
                  <Bell className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-bold font-mono text-slate-100 tracking-tight">{al.time}</span>
                  </div>
                  <div className="text-[10px] font-sans text-slate-400 font-medium">
                    {al.label || "Alarm"}
                  </div>
                </div>
              </div>

              {/* Toggle Enable and Delete buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    playClick();
                    onToggleAlarm(al.id);
                  }}
                  className="text-slate-400 hover:text-white transition-colors"
                  title={al.enabled ? "Disable alarm" : "Enable alarm"}
                >
                  {al.enabled ? (
                    <ToggleRight className="w-9 h-9 text-emerald-400 cursor-pointer" />
                  ) : (
                    <ToggleLeft className="w-9 h-9 text-slate-600 cursor-pointer" />
                  )}
                </button>
                <button
                  onClick={() => {
                    playClick();
                    onDeleteAlarm(al.id);
                  }}
                  className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                  title="Delete alarm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
