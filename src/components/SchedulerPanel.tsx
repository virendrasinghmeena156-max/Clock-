import React, { useState } from "react";
import { ListTodo, CheckSquare, Square, Trash2, Calendar, Sparkles, Zap, Clock, BellRing } from "lucide-react";
import { Reminder, TimeBlock } from "../types";
import { playClick } from "../utils/audio";

interface SchedulerPanelProps {
  reminders: Reminder[];
  onToggleReminder: (id: string) => void;
  onRemoveReminder: (id: string) => void;
  onAddManualReminder: (text: string, delayMin: number) => void;
  aiSuggestedSchedule: TimeBlock[];
  onActivateSchedule: (schedule: TimeBlock[]) => void;
}

export default function SchedulerPanel({
  reminders,
  onToggleReminder,
  onRemoveReminder,
  onAddManualReminder,
  aiSuggestedSchedule,
  onActivateSchedule,
}: SchedulerPanelProps) {
  const [remText, setRemText] = useState("");
  const [remDelay, setRemDelay] = useState(5); // default 5 mins

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remText.trim()) return;

    playClick();
    onAddManualReminder(remText.trim(), remDelay);
    setRemText("");
  };

  const getFormatTimeLeft = (targetMs: number) => {
    const diff = targetMs - Date.now();
    if (diff <= 0) return "Fired ✨";

    const seconds = Math.floor(diff / 1000);
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `fires in ${m}m ${s}s`;
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-3xl backdrop-blur-md flex flex-col h-[460px]">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4 flex items-center justify-between">
        <span className="flex items-center gap-2">
          <ListTodo className="w-4.5 h-4.5 text-emerald-400" />
          Time Manager & Reminders
        </span>
        {reminders.some((r) => !r.completed && r.targetTime > Date.now()) && (
          <span className="text-[10px] bg-amber-500/15 text-amber-300 font-mono px-2 py-0.5 rounded-full border border-amber-500/20 animate-pulse flex items-center gap-1">
            <BellRing className="w-3 h-3 text-amber-400" /> Reminders Active
          </span>
        )}
      </h2>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 min-h-0">
        {/* Left Side: Reminders Checklist */}
        <div className="col-span-1 md:col-span-5 flex flex-col min-h-0">
          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
            Upcoming Reminders Checklist
          </h3>

          {/* Quick Create Form */}
          <form onSubmit={handleCreateReminder} className="bg-slate-950/40 p-3 rounded-2xl border border-slate-850 space-y-2 mb-3">
            <input
              type="text"
              placeholder="What to remind? e.g. Drink Water"
              value={remText}
              onChange={(e) => setRemText(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
              required
            />
            <div className="flex gap-2 items-center">
              <div className="flex-1 text-[10px] text-slate-400 font-mono text-left">
                In:
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={remDelay}
                  onChange={(e) => setRemDelay(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-12 bg-slate-900 border border-slate-800 rounded-md px-1.5 py-0.5 ml-1 text-center font-bold text-emerald-400 font-mono text-xs focus:ring-1 focus:ring-emerald-500"
                />
                mins
              </div>
              <button
                type="submit"
                className="px-3 py-1 bg-slate-800 hover:bg-emerald-500 text-slate-300 hover:text-slate-950 text-[10px] font-bold font-sans rounded-lg transition-all cursor-pointer"
              >
                Add Alert
              </button>
            </div>
          </form>

          {/* Reminders List */}
          <div className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
            {reminders.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-28 text-slate-600 text-center">
                <Calendar className="w-5 h-5 mb-1 text-slate-700" />
                <p className="text-[10px] font-sans">No scheduled reminders</p>
              </div>
            ) : (
              reminders.map((rem) => {
                const isPast = rem.targetTime <= Date.now();
                return (
                  <div
                    key={rem.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                      rem.completed
                        ? "bg-slate-950/20 border-slate-900/60 opacity-50"
                        : "bg-slate-950/40 border-slate-850 hover:border-slate-805"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        onClick={() => {
                          playClick();
                          onToggleReminder(rem.id);
                        }}
                        className="text-slate-400 hover:text-emerald-400 transition-all cursor-pointer"
                      >
                        {rem.completed ? (
                          <CheckSquare className="w-4.5 h-4.5 text-emerald-400" />
                        ) : (
                          <Square className="w-4.5 h-4.5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <span
                          className={`text-slate-200 text-xs font-sans block truncate ${
                            rem.completed ? "line-through text-slate-500" : ""
                          }`}
                        >
                          {rem.text}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono block">
                          {rem.completed ? "Task complete" : getFormatTimeLeft(rem.targetTime)}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        playClick();
                        onRemoveReminder(rem.id);
                      }}
                      className="p-1 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Gemini Timetable suggestions */}
        <div className="col-span-1 md:col-span-7 flex flex-col min-h-0 bg-slate-950/30 p-4 rounded-3xl border border-slate-850">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              AI Timetable suggested plans
            </h3>
            {aiSuggestedSchedule.length > 0 && (
              <button
                onClick={() => {
                  playClick();
                  onActivateSchedule(aiSuggestedSchedule);
                }}
                className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold rounded-lg flex items-center gap-1 cursor-pointer shadow shadow-emerald-500/20 active:translate-y-px transition-all font-sans"
              >
                <Zap className="w-3.5 h-3.5 fill-slate-950" />
                Activate Schedule
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
            {aiSuggestedSchedule.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-slate-600 p-4">
                <Sparkles className="w-7 h-7 text-slate-700 mb-1.5 animate-pulse" />
                <p className="text-xs font-sans text-slate-500 font-medium">No schedule loaded</p>
                <p className="text-[9px] text-slate-600 max-w-[200px] mt-1 font-sans">
                  Ask Gemini: <br />
                  <span className="font-mono text-cyan-400/80 bg-slate-900 px-1 py-0.5 rounded text-[9px] block mt-1">
                    "Suggest study plan for exams"
                  </span>
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[10px] text-slate-400 font-sans italic px-1">
                  💡 Below is your parsed schedule from Gemini. Click "Activate Schedule" above to automatically spawn serial countdown timers!
                </p>
                <div className="relative pl-4 border-l border-slate-800 space-y-2.5 py-1">
                  {aiSuggestedSchedule.map((block, i) => {
                    let indicatorColor = "";
                    let textColor = "";

                    if (block.category === "focus") {
                      indicatorColor = "bg-rose-500";
                      textColor = "text-rose-300";
                    } else if (block.category === "break") {
                      indicatorColor = "bg-cyan-400";
                      textColor = "text-cyan-300";
                    } else {
                      indicatorColor = "bg-emerald-400";
                      textColor = "text-emerald-300";
                    }

                    return (
                      <div key={i} className="relative flex items-start gap-2.5 text-xs text-slate-200">
                        {/* Bullet Marker anchor */}
                        <div className={`absolute -left-[20.5px] top-1 w-2.5 h-2.5 rounded-full ${indicatorColor} ring-4 ring-slate-950`} />

                        <div className="flex-1 bg-slate-900/65 border border-slate-800/80 rounded-xl p-2.5 flex justify-between items-center hover:border-slate-750 transition-all">
                          <div>
                            <span className="font-sans font-semibold text-slate-200 block text-xs">
                              {block.label}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 text-slate-600" />
                              Starts in {block.startRelativeMin}m • Duration: {block.durationMin}m
                            </span>
                          </div>
                          <span className={`text-[10px] uppercase font-bold font-mono px-2 py-0.5 bg-slate-950 rounded-md border border-slate-800 ${textColor}`}>
                            {block.category}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
