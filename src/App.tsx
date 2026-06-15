import React, { useState, useEffect } from "react";
import { Clock, Bell, Timer as TimerIcon, ListTodo, HelpCircle, Terminal, Moon, Sun, Volume2 } from "lucide-react";
import { Alarm, Timer, Reminder, TimezoneClock, CommandLine, TimeBlock, ParsedActionResult } from "./types";
import { playClick, playReminderChime, playTimerBeep, startAlarmSiren, stopAlarmSiren } from "./utils/audio";
import ClockFace from "./components/ClockFace";
import CommandCenter from "./components/CommandCenter";
import AlarmsPanel from "./components/AlarmsPanel";
import TimersPanel from "./components/TimersPanel";
import StopwatchPanel from "./components/StopwatchPanel";
import SchedulerPanel from "./components/SchedulerPanel";

export default function App() {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<"command" | "alarm" | "stopwatch" | "scheduler">("command");

  // Alarms State
  const [alarms, setAlarms] = useState<Alarm[]>(() => {
    const saved = localStorage.getItem("cl_alarms");
    return saved ? JSON.parse(saved) : [
      { id: "1", time: "06:00 AM", label: "Subah ke wake-up alarm", enabled: true },
      { id: "2", time: "08:30 AM", label: "Study Revision", enabled: false },
    ];
  });
  const [ringAlarm, setRingAlarm] = useState<Alarm | null>(null);

  // Countdown timer State
  const [timer, setTimer] = useState<Timer>({
    id: "timer-main",
    durationSec: 1500, // 25 min default
    remainingSec: 1500,
    label: "Focus Session",
    isRunning: false,
    type: "pomodoro",
  });

  // Stopwatch interaction state trigger
  const [lastStopwatchAction, setLastStopwatchAction] = useState<{ type: string; timestamp: number } | null>(null);

  // Reminders Checklist State
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem("cl_reminders");
    return saved ? JSON.parse(saved) : [
      { id: "1", text: "Pani Peene ka break 💧", targetTime: Date.now() + 600000, completed: false, delaySec: 600 },
      { id: "2", text: "Walk around for 2 minutes 🚶", targetTime: Date.now() + 1800000, completed: false, delaySec: 1800 },
    ];
  });

  // Timezones State
  const [timezones, setTimezones] = useState<TimezoneClock[]>(() => {
    const saved = localStorage.getItem("cl_timezones");
    return saved ? JSON.parse(saved) : [
      { id: "tz-london", timezone: "Europe/London", label: "London 🇬🇧" },
      { id: "tz-tokyo", timezone: "Asia/Tokyo", label: "Tokyo 🇯🇵" },
    ];
  });

  // Chat window dialog logs state
  const [chatLog, setChatLog] = useState<CommandLine[]>(() => {
    const saved = localStorage.getItem("cl_chat_log");
    return saved ? JSON.parse(saved) : [
      {
        id: "1",
        sender: "ai",
        text: "Namaste! Main aapka AI Command Clock hoon. 😊\nAap mujhe alarms, timers set karne, schedule plan karne, ya different timezone clocks add karne ka command de sakte hain!\n\n💡 Try saying: 'सुबह 6:00 baje ka alarm lagao' ya 'Start a 10 min break timber'.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ];
  });
  const [isProcessingCommand, setIsProcessingCommand] = useState(false);

  // Gemini suggested timeline block state
  const [aiSuggestedSchedule, setAiSuggestedSchedule] = useState<TimeBlock[]>(() => {
    const saved = localStorage.getItem("cl_ai_schedule");
    return saved ? JSON.parse(saved) : [];
  });

  // Track if audio permission is accepted
  const [audioPermissionPrompt, setAudioPermissionPrompt] = useState(true);

  // Save state to Local Storage
  useEffect(() => {
    localStorage.setItem("cl_alarms", JSON.stringify(alarms));
  }, [alarms]);

  useEffect(() => {
    localStorage.setItem("cl_reminders", JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    localStorage.setItem("cl_timezones", JSON.stringify(timezones));
  }, [timezones]);

  useEffect(() => {
    localStorage.setItem("cl_chat_log", JSON.stringify(chatLog));
  }, [chatLog]);

  useEffect(() => {
    localStorage.setItem("cl_ai_schedule", JSON.stringify(aiSuggestedSchedule));
  }, [aiSuggestedSchedule]);

  // CORE TIMER interval clock loop and Alarm checker
  useEffect(() => {
    let lastCheckedMinStr = "";
    
    const interval = setInterval(() => {
      const now = new Date();
      const currentSecs = now.getSeconds();
      const currentMinStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });

      // 1. Tick Countdown Timer if Running
      setTimer((prev) => {
        if (prev.isRunning && prev.remainingSec > 0) {
          const nextRemaining = prev.remainingSec - 1;
          if (nextRemaining === 0) {
            // Timer expired!
            playTimerBeep();
            setChatLog((prevLog) => [
              ...prevLog,
              {
                id: Date.now().toString(),
                sender: "system",
                text: `🔔 Done! The countdown timer "${prev.label}" is complete!`,
                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              },
            ]);
            return { ...prev, remainingSec: 0, isRunning: false };
          }
          return { ...prev, remainingSec: nextRemaining };
        }
        return prev;
      });

      // 2. Check Alarms sequentially once per minute transition
      if (currentSecs === 0 || lastCheckedMinStr !== currentMinStr) {
        lastCheckedMinStr = currentMinStr;
        
        // Match both standard formats (e.g., "06:00 AM", "6:00 am")
        alarms.forEach((al) => {
          if (!al.enabled) return;

          const normAlarmTime = al.time.toLowerCase().trim().replace(/^0/, "");
          const normCurrentTime = currentMinStr.toLowerCase().trim().replace(/^0/, "");

          if (normAlarmTime === normCurrentTime) {
            // Alarm matched! Activate Siren and show ring banner
            setRingAlarm(al);
            startAlarmSiren();
          }
        });
      }

      // 3. Check Reminders triggers
      reminders.forEach((rem) => {
        if (!rem.completed && Date.now() >= rem.targetTime) {
          playReminderChime();
          // mark it completed immediately so we do not chime again
          setReminders((prev) => prev.map((r) => (r.id === rem.id ? { ...r, completed: true } : r)));
          
          setChatLog((prevLog) => [
            ...prevLog,
            {
              id: Date.now().toString(),
              sender: "system",
              text: `⏰ Reminder Fired: "${rem.text}" has ended! Check it off!`,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            },
          ]);
        }
      });

    }, 1000);

    return () => clearInterval(interval);
  }, [alarms, reminders]);

  // Core callback to parse and execute AI commands via natural language query
  const handleProcessActionCommand = async (command: string): Promise<string> => {
    setIsProcessingCommand(true);
    try {
      const referenceTime = new Date().toISOString();
      const response = await fetch("/api/parse-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command, referenceTime }),
      });

      if (!response.ok) {
        throw new Error("Failure calling parsing service.");
      }

      const data = await response.json();
      const payload: ParsedActionResult = data.result;

      // 1. Post immediate AI reply bubble in chat log
      setChatLog((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "ai",
          text: payload.reply_text,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);

      // 2. Map parsed structured Action results to clock hardware states!
      const action = payload.action?.toUpperCase();
      const params = payload.parameters;

      switch (action) {
        case "SET_ALARM":
          if (params?.time) {
            const labelStr = params.label || "AI Alarm";
            const newAl: Alarm = {
              id: Date.now().toString(),
              time: params.time, // already structured as "HH:MM AM/PM" or similar
              label: labelStr,
              enabled: true,
            };
            setAlarms((prev) => [newAl, ...prev]);
            playReminderChime();
            setActiveTab("alarm"); // auto redirect for visual confirmation!
          }
          break;

        case "DELETE_ALARM":
          if (params?.index !== undefined) {
            // Delete by index
            const idx = params.index;
            setAlarms((prev) => prev.filter((_, i) => i !== idx));
          } else if (params?.label) {
            const queryLabel = params.label.toLowerCase();
            setAlarms((prev) => prev.filter((a) => !a.label.toLowerCase().includes(queryLabel)));
          }
          break;

        case "START_TIMER":
          if (params?.duration_sec) {
            setTimer({
              id: "timer-main",
              durationSec: params.duration_sec,
              remainingSec: params.duration_sec,
              label: params.label || "Count Timer",
              isRunning: true,
              type: (params as any).type || "timer",
            });
            playReminderChime();
            setActiveTab("alarm");
          }
          break;

        case "PAUSE_TIMER":
          setTimer((prev) => ({ ...prev, isRunning: false }));
          break;

        case "RESUME_TIMER":
          setTimer((prev) => ({ ...prev, isRunning: true }));
          break;

        case "STOP_TIMER":
          setTimer((prev) => ({ ...prev, isRunning: false, remainingSec: prev.durationSec }));
          break;

        case "START_STOPWATCH":
        case "STOP_STOPWATCH":
        case "LAP_STOPWATCH":
        case "RESET_STOPWATCH":
          // pass as trigger signal to stopwatch component
          setLastStopwatchAction({ type: action, timestamp: Date.now() });
          setActiveTab("stopwatch");
          break;

        case "ADD_REMINDER":
          if (params?.label || params?.duration_sec) {
            const alertText = params.label || "AI Reminder Notification";
            const delay = params.duration_sec || 300; // default 5 min
            const target = Date.now() + delay * 1000;

            const newRem: Reminder = {
              id: Date.now().toString(),
              text: alertText,
              targetTime: target,
              completed: false,
              delaySec: delay,
            };
            setReminders((prev) => [newRem, ...prev]);
            playReminderChime();
            setActiveTab("scheduler");
          }
          break;

        case "SET_TIMEZONE":
          if (params?.timezone) {
            const matches = params.timezone.split("/");
            const labelStr = params.label || matches[matches.length - 1]?.replace("_", " ") || "World Clock";

            // Prevent duplicating same timezone
            setTimezones((prev) => {
              if (prev.some((t) => t.timezone === params.timezone)) return prev;
              return [
                ...prev,
                {
                  id: "tz-" + Date.now().toString(),
                  timezone: params.timezone!,
                  label: labelStr,
                },
              ];
            });
            playReminderChime();
          }
          break;

        case "SUGGEST_PLAN":
          if (payload.suggested_timetable && payload.suggested_timetable.length > 0) {
            setAiSuggestedSchedule(payload.suggested_timetable);
            setActiveTab("scheduler");
          }
          break;

        case "TALK":
        default:
          // Just conversational reply, nothing extra to alter!
          break;
      }

      return payload.reply_text;
    } catch (e: any) {
      console.error(e);
      // Fail gracefully and insert diagnostic chat bubble
      setChatLog((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "system",
          text: `Aapka direct request process nahi ho paya. Local parser active hai! (Reason: ${e.message})`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      return "Command parsing failed.";
    } finally {
      setIsProcessingCommand(false);
    }
  };

  // Helper callbacks to control Alarm State from AlarmsPanel page manually
  const handleAddNewManualAlarm = (timeStr: string, alarmLabel: string) => {
    // Convert time selected in <input type="time"> (HH:MM 24h) to "HH:MM AM/PM" style
    const [h, m] = timeStr.split(":");
    let hoursNum = parseInt(h);
    const suffix = hoursNum >= 12 ? "PM" : "AM";
    if (hoursNum > 12) hoursNum -= 12;
    if (hoursNum === 0) hoursNum = 12;
    const formattedAMPM = `${hoursNum.toString().padStart(2, "0")}:${m} ${suffix}`;

    const newAl: Alarm = {
      id: Date.now().toString(),
      time: formattedAMPM,
      label: alarmLabel,
      enabled: true,
    };
    setAlarms((prev) => [newAl, ...prev]);
  };

  const handleToggleAlarmState = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const handleDeleteAlarmState = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  const handleDismissActiveSiren = () => {
    stopAlarmSiren();
    if (ringAlarm) {
      // disable this alarm so it doesn't immediately ring again
      setAlarms((prev) =>
        prev.map((a) => (a.id === ringAlarm.id ? { ...a, enabled: false } : a))
      );
    }
    setRingAlarm(null);
  };

  // Helper callbacks to control Timers from TimersPanel page manually
  const handleStartManualTimer = (
    minutes: number,
    timerLabel: string,
    typeVal: "timer" | "pomodoro" | "short_break" | "long_break" = "timer"
  ) => {
    const sec = minutes * 60;
    setTimer({
      id: "timer-main",
      durationSec: sec,
      remainingSec: sec,
      label: timerLabel,
      isRunning: true,
      type: typeVal,
    });
  };

  const handlePauseActiveTimer = () => {
    setTimer((prev) => ({ ...prev, isRunning: false }));
  };

  const handleResumeActiveTimer = () => {
    setTimer((prev) => ({ ...prev, isRunning: true }));
  };

  const handleResetActiveTimer = () => {
    setTimer((prev) => ({ ...prev, isRunning: false, remainingSec: prev.durationSec }));
  };

  // Helper callbacks to control Reminders from SchedulerPanel page manually
  const handleToggleReminderState = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const handleRemoveReminderState = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAddManualReminder = (labelText: string, delayMin: number) => {
    const delaySec = delayMin * 60;
    const target = Date.now() + delaySec * 1000;
    const newRem: Reminder = {
      id: Date.now().toString(),
      text: labelText,
      targetTime: target,
      completed: false,
      delaySec: delaySec,
    };
    setReminders((prev) => [newRem, ...prev]);
  };

  // Core callback: Activate a full multi-block timetable Suggested by Gemini AI!
  // It schedules reminders and automatically programs the countdown timer for the first session!
  const handleActivateMultiBlockSchedule = (schedule: TimeBlock[]) => {
    if (schedule.length === 0) return;

    // 1. Program First session directly into the active timer ring!
    const firstBlock = schedule[0];
    setTimer({
      id: "timer-main",
      durationSec: firstBlock.durationMin * 60,
      remainingSec: firstBlock.durationMin * 60,
      label: firstBlock.label,
      isRunning: true,
      type: firstBlock.category === "focus" ? "pomodoro" : "short_break",
    });

    // 2. Convert remaining schedule blocks into future alerts (Reminders Checklist) so that
    // when each interval ends, the browser chimes and prompts the user!
    const futureReminders: Reminder[] = [];
    schedule.forEach((block, index) => {
      // Create relative delay alerts for the checklist
      const offsetMs = block.startRelativeMin * 60 * 1000;
      const targetTime = Date.now() + offsetMs;

      // Skip drafting first block as a reminder because it's already active on the stopwatch timer!
      if (index === 0) return;

      futureReminders.push({
        id: "ai-sched-" + index + "-" + Date.now().toString(),
        text: `Schedule Block: "${block.label}" begins now! 🎯`,
        targetTime: targetTime,
        completed: false,
        delaySec: block.startRelativeMin * 60,
      });
    });

    setReminders((prev) => [...futureReminders, ...prev]);
    playReminderChime();

    // System notification chat entry
    setChatLog((prevLog) => [
      ...prevLog,
      {
        id: Date.now().toString(),
        sender: "system",
        text: `📅 Success! Activated "${schedule.length}" time-management blocks. Timer set for "${firstBlock.label}" (${firstBlock.durationMin}m). Future alerts queued!`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  const handleRemoveSecondaryClockTimezone = (id: string) => {
    setTimezones((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div id="deck_root" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans transition-colors duration-300 antialiased selection:bg-emerald-500 selection:text-slate-950 pb-12 custom-scrollbar">
      
      {/* Visual Header Grid & Banner */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 flex items-center justify-center border border-emerald-500/20 text-emerald-400">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-1.5 uppercase font-mono">
                AI Command Clock
              </h1>
              <span className="text-[10px] text-emerald-400 font-mono tracking-widest font-semibold block uppercase">
                Hinglish / Urdu / English Interactive Time Manager
              </span>
            </div>
          </div>

          {/* Quick Sound Consent Prompt to allow Audio Context on Chrome */}
          {audioPermissionPrompt && (
            <div className="flex items-center gap-2 bg-emerald-500/5 px-3 py-1.5 rounded-xl border border-emerald-500/10 text-[11px] text-slate-400">
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Enable audio chime test:</span>
              <button
                onClick={() => {
                  playClick();
                  setAudioPermissionPrompt(false);
                }}
                className="px-2 py-0.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 hover:text-slate-100 font-bold rounded text-[10px] transition-colors cursor-pointer"
              >
                Accept Tone
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Primary Dashboard Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        
        {/* Row 1: Interactive Time & Timezones Display */}
        <ClockFace
          timezones={timezones}
          onRemoveTimezone={handleRemoveSecondaryClockTimezone}
        />

        {/* Navigation Tabs bar */}
        <div id="dashboard_tabs" className="bg-slate-900/30 p-1.5 rounded-2xl border border-slate-900/50 flex gap-1 items-center max-w-lg mx-auto sm:mx-0">
          <button
            onClick={() => { playClick(); setActiveTab("command"); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === "command"
                ? "bg-slate-800 text-emerald-400 shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Terminal className="w-4 h-4" />
            Command Deck
          </button>
          
          <button
            onClick={() => { playClick(); setActiveTab("alarm"); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === "alarm"
                ? "bg-slate-800 text-emerald-400 shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Bell className="w-4 h-4" />
            Alarms & Timers
          </button>

          <button
            onClick={() => { playClick(); setActiveTab("stopwatch"); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === "stopwatch"
                ? "bg-slate-800 text-emerald-400 shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Clock className="w-4 h-4" />
            Stopwatch
          </button>

          <button
            onClick={() => { playClick(); setActiveTab("scheduler"); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === "scheduler"
                ? "bg-slate-800 text-emerald-400 shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ListTodo className="w-4 h-4" />
            Time Manager
          </button>
        </div>

        {/* Tab contents renders */}
        <div id="dashboard_stage" className="transition-all duration-300">
          
          {activeTab === "command" && (
            <CommandCenter
              onProcessCommand={handleProcessActionCommand}
              chatLog={chatLog}
              setChatLog={setChatLog}
              isProcessing={isProcessingCommand}
            />
          )}

          {activeTab === "alarm" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <AlarmsPanel
                alarms={alarms}
                onAddAlarm={handleAddNewManualAlarm}
                onToggleAlarm={handleToggleAlarmState}
                onDeleteAlarm={handleDeleteAlarmState}
                ringAlarm={ringAlarm}
                onDismissAlarm={handleDismissActiveSiren}
              />
              <TimersPanel
                timer={timer}
                onStartTimer={handleStartManualTimer}
                onPauseTimer={handlePauseActiveTimer}
                onResumeTimer={handleResumeActiveTimer}
                onResetTimer={handleResetActiveTimer}
              />
            </div>
          )}

          {activeTab === "stopwatch" && (
            <StopwatchPanel
              lastExternalAction={lastStopwatchAction}
              onConfirmExternalAction={() => setLastStopwatchAction(null)}
            />
          )}

          {activeTab === "scheduler" && (
            <SchedulerPanel
              reminders={reminders}
              onToggleReminder={handleToggleReminderState}
              onRemoveReminder={handleRemoveReminderState}
              onAddManualReminder={handleAddManualReminder}
              aiSuggestedSchedule={aiSuggestedSchedule}
              onActivateSchedule={handleActivateMultiBlockSchedule}
            />
          )}

        </div>

      </main>
    </div>
  );
}
