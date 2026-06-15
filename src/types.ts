export interface Alarm {
  id: string;
  time: string; // "HH:MM" (24-hour style or containing AM/PM)
  label: string;
  enabled: boolean;
  days?: string[]; // Repeats e.g. ["Mon", "Tue"]
}

export interface Timer {
  id: string;
  durationSec: number;
  remainingSec: number;
  label: string;
  isRunning: boolean;
  type: "timer" | "pomodoro" | "short_break" | "long_break";
}

export interface Reminder {
  id: string;
  text: string;
  targetTime: number; // Epoch time when it fires
  completed: boolean;
  delaySec: number;
}

export interface TimezoneClock {
  id: string;
  timezone: string;
  label: string;
}

export interface CommandLine {
  id: string;
  sender: "user" | "ai" | "system";
  text: string;
  timestamp: string;
}

export interface TimeBlock {
  label: string;
  startRelativeMin: number;
  durationMin: number;
  category: "focus" | "break" | "general";
}

export interface ParsedActionResult {
  action: string;
  parameters?: {
    time?: string;
    duration_sec?: number;
    label?: string;
    timezone?: string;
    plan_query?: string;
    index?: number;
  };
  reply_text: string;
  suggested_timetable?: TimeBlock[];
}
