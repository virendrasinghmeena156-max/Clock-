import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Gemini client lazily
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY is not defined in environment variables. Falling back to rule-based parser.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API: Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // API: Command Parser
  app.post("/api/parse-command", async (req, res) => {
    const { command, referenceTime } = req.body;

    if (!command || typeof command !== "string") {
      return res.status(400).json({ error: "Command string is required." });
    }

    const apiKeyExists = !!process.env.GEMINI_API_KEY;

    if (!apiKeyExists) {
      // Rule-based fallback parser if no API Key is set to avoid crashing the app.
      console.log("No GEMINI_API_KEY present, running rule-based fallback...");
      const fallbackResult = parseWithRules(command, referenceTime);
      return res.json({ result: fallbackResult, fallback: true });
    }

    try {
      const ai = getGeminiClient();
      
      const systemInstruction = `You are the NLU (Natural Language Understanding) command engine of a voice/text controlled Smart Clock called "AI Command Clock".
The user is speaking or typing a command. Your job is to parse their command into a structured action JSON.
The user's locale/input may be in English, Hindi/Urdu, or Romanized Hindustani (e.g., Hinglish sentences like "10 minutes baad reminder do", "subah 6 baje ka alarm set karo", "timer start karo index 5", "lap click karo").

Reference Time of the user is: ${referenceTime}.
Compute relative offsets absolutely correctly based on this time!

Supported ACTIONS and schemas to interpret:
1. SET_ALARM: User wants to set/enable an alarm (e.g., "Alarm set alarm for 7:30 AM", "raat 9 baje alarm", "subah 6 baje alarm"). Parameters: time ("HH:MM" 24h format or with AM/PM e.g. "06:00 AM"), label (optional, e.g. "subah ka alarm" or "wake up").
2. DELETE_ALARM: User wants to delete/disable/cancel an alarm. Parameters: label (string, optional), index (integer, optional).
3. START_TIMER: User wants to start a countdown timer. Parameters: duration_sec (integer, e.g. 300 for 5 minutes), label (optional, e.g. "tea", "study"), type ("timer" | "pomodoro" | "short_break" | "long_break"). Default type to "timer".
4. PAUSE_TIMER: User wants to pause the timer. No parameters.
5. RESUME_TIMER: User wants to resume/start the paused timer. No parameters.
6. STOP_TIMER: User wants to clear/reset/stop the timer. No parameters.
7. START_STOPWATCH: User wants to start or start again the stopwatch.
8. LAP_STOPWATCH: User wants to log a stopwatch lap.
9. STOP_STOPWATCH: User wants to pause/stop the stopwatch.
10. RESET_STOPWATCH: User wants to reset the stopwatch to 0.
11. ADD_REMINDER: User wants a notification/reminder (e.g. "remind me to stand up in 10 minutes", "pani peene ka reminder lagao"). Parameters: label/text (string), duration_sec (integer, delay from now to spark the notification).
12. SET_TIMEZONE: User wants to look up or add a clock for another timezone (e.g. "show London time", "Tokyo ka time dikhao"). Parameters: timezone (string, e.g., "Europe/London", "Asia/Tokyo", "America/New_York", "Asia/Kolkata").
13. SUGGEST_PLAN: User is asking for time-management tips, or wants to schedule a timetable/study plan (e.g., "study plan for 3 hours", "Suggest daily schedule", "pomodoro study sessions schedule"). Parameters: plan_query (string). ALSO generate a structured suggested_timetable list!
14. TALK: Default value when the command is conversational or doesn't match above categories (e.g., "Hi", "Thank you", "Who are you").

Respond with:
- "action": string matching one of the exact names above (e.g. "START_TIMER")
- "parameters": object with any detected keys: "time", "duration_sec", "label", "timezone", "plan_query", "index".
- "reply_text": A helpful, friendly reply confirming the action, spoken in the same language as the user (English, Hindi, Roman Indian dialect). Make it energetic, encouraging, and clear (e.g. "Haan ji, maine 25 minute ka pomodoro shuru kar diya hai! 🎯").
- "suggested_timetable": ONLY present if action is SUGGEST_PLAN. It is an array of objects representing a timeline. Each slot has: "label" (string), "start_relative_min" (integer from now), "duration_min" (integer duration), "category" ("focus" | "break" | "general").

Now parse the command. Be extreme accurate. If it says "10 mins timer" duration_sec is 600. If "half hour" duration_sec is 1800.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: command,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              action: {
                type: Type.STRING,
                description: "The parsed action identifier. Must be one of the uppercase string categories.",
              },
              parameters: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING, description: "Alarm time e.g., '07:30 AM' or '18:00'" },
                  duration_sec: { type: Type.INTEGER, description: "Duration in seconds for timer or reminder offsets" },
                  label: { type: Type.STRING, description: "Label/title of the alarm, timer, or reminder text" },
                  timezone: { type: Type.STRING, description: "IANA timezone code parsed e.g. Asia/Kolkata, Europe/London" },
                  plan_query: { type: Type.STRING, description: "Prompt explaining study or work schedule" },
                  index: { type: Type.INTEGER, description: "Numeric handle e.g. for deleting alarm by index" }
                }
              },
              reply_text: {
                type: Type.STRING,
                description: "Immediate conversational response confirming the parsed state in the user's spoken dialect/language.",
              },
              suggested_timetable: {
                type: Type.ARRAY,
                description: "Timeline events for SUGGEST_PLAN.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING, description: "Name of the time block" },
                    start_relative_min: { type: Type.INTEGER, description: "Minutes from now when this event starts" },
                    duration_min: { type: Type.INTEGER, description: "Duration of the block in minutes" },
                    category: { type: Type.STRING, description: "focus, break, or general" }
                  },
                  required: ["label", "start_relative_min", "duration_min", "category"]
                }
              }
            },
            required: ["action", "reply_text"]
          }
        }
      });

      const text = response.text || "{}";
      const parsed = JSON.parse(text);
      return res.json({ result: parsed, fallback: false });
    } catch (error: any) {
      console.error("Gemini API Error in /api/parse-command:", error);
      // Return safe fallback to React frontend
      const fallbackResult = parseWithRules(command, referenceTime);
      return res.json({ 
        result: fallbackResult, 
        fallback: true,
        error: error.message 
      });
    }
  });

  // Serve static UI or register Vite dev middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

// Simple regex rule-based engine as fallback when API key is missing or calls fail.
function parseWithRules(command: string, refTimeStr: string): any {
  const norm = command.toLowerCase().trim();
  const refTime = refTimeStr ? new Date(refTimeStr) : new Date();

  // 1. Alarm triggers
  if (norm.includes("alarm")) {
    // try to match time (e.g. 7 am, 7:30, 14:00, 9 baje)
    const timeMatch = norm.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)?/);
    let timeVal = "07:00 AM";
    if (timeMatch) {
      let hour = parseInt(timeMatch[1]);
      let mins = timeMatch[2] ? timeMatch[2] : "00";
      let ampm = timeMatch[3];
      if (ampm === "pm" && hour < 12) hour += 12;
      if (ampm === "am" && hour === 12) hour = 0;
      timeVal = `${hour.toString().padStart(2, "0")}:${mins.padStart(2, "0")}`;
    }
    
    return {
      action: "SET_ALARM",
      parameters: {
        time: timeVal,
        label: "AI Alarm"
      },
      reply_text: `Alarm parsed (Fallback mode): Set alarm for ${timeVal} ⏰. Please add the Gemini API Key to upgrade to fully natural commands!`
    };
  }

  // 2. Timer triggers
  if (norm.includes("timer") || norm.includes("minute") || norm.includes("min") || norm.includes("sec") || norm.includes("ghante") || norm.includes("hour")) {
    let secs = 300; // default 5 min
    const matchVal = norm.match(/(\d+)\s*(min|minute|sec|second|hour|ghante|ghanta)/);
    if (matchVal) {
      const amt = parseInt(matchVal[1]);
      const unit = matchVal[2];
      if (unit.startsWith("sec")) {
        secs = amt;
      } else if (unit.startsWith("hour") || unit.startsWith("ghant")) {
        secs = amt * 3600;
      } else {
        secs = amt * 60;
      }
    }

    if (norm.includes("pomodoro") || norm.includes("focus")) {
      return {
        action: "START_TIMER",
        parameters: { duration_sec: secs, label: "Focus Session", type: "pomodoro" },
        reply_text: `Timer starting: Shuru kiya 25-minute Pomodoro style session! Let's work hard. 🎯`
      };
    }

    return {
      action: "START_TIMER",
      parameters: { duration_sec: secs, label: "Countdown Timer", type: "timer" },
      reply_text: `Thik hai! Maine ${Math.round(secs / 60)} minute ka timer start kar diya hai! ⏱️`
    };
  }

  // 3. Stopwatch triggers
  if (norm.includes("stopwatch") || norm.includes("stop watch")) {
    if (norm.includes("lap") || norm.includes("record")) {
      return { action: "LAP_STOPWATCH", parameters: {}, reply_text: "Lap log kiya! ⏱️" };
    }
    if (norm.includes("stop") || norm.includes("pause")) {
      return { action: "STOP_STOPWATCH", parameters: {}, reply_text: "Stopwatch pause ho gaya hai. ⏸️" };
    }
    if (norm.includes("reset") || norm.includes("clear")) {
      return { action: "RESET_STOPWATCH", parameters: {}, reply_text: "Stopwatch reset kar diya. 🔄" };
    }
    return { action: "START_STOPWATCH", parameters: {}, reply_text: "Stopwatch shuru kiya! 🏎️" };
  }

  // 4. Stopwatch lap shortcut single words
  if (norm === "lap" || norm === "lap stopwatch") {
    return { action: "LAP_STOPWATCH", parameters: {}, reply_text: "Lap registered! 🏎️" };
  }
  if (norm === "reset") {
    return { action: "RESET_STOPWATCH", parameters: {}, reply_text: "Stopwatch reset! 🔄" };
  }

  // 5. Timezone search
  if (norm.includes("timezone") || norm.includes("time in") || norm.includes("ka time")) {
    let tz = "Asia/Kolkata";
    let place = "Kolkata";
    if (norm.includes("london")) { tz = "Europe/London"; place = "London"; }
    else if (norm.includes("new york")) { tz = "America/New_York"; place = "New York"; }
    else if (norm.includes("tokyo")) { tz = "Asia/Tokyo"; place = "Tokyo"; }
    else if (norm.includes("dubai")) { tz = "Asia/Dubai"; place = "Dubai"; }
    
    return {
      action: "SET_TIMEZONE",
      parameters: { timezone: tz, label: place },
      reply_text: `${place} ka time zone clock add kiya! 🗺️ Current time displays on the dashboard.`
    };
  }

  // 5. General scheduling suggestions
  if (norm.includes("plan") || norm.includes("schedule") || norm.includes("timetable") || norm.includes("time table")) {
    return {
      action: "SUGGEST_PLAN",
      parameters: { plan_query: norm },
      reply_text: "Here is your customized focus schedule of 3 hours! Feel free to modify or click-to-activate events! 📝",
      suggested_timetable: [
        { label: "Deep Focus (Mera Study Session)", start_relative_min: 0, duration_min: 50, category: "focus" },
        { label: "Chota Break (Chai Break ☕)", start_relative_min: 50, duration_min: 10, category: "break" },
        { label: "Revision Focus", start_relative_min: 60, duration_min: 40, category: "focus" },
        { label: "Stretch Break", start_relative_min: 100, duration_min: 5, category: "break" },
        { label: "Final Review Task", start_relative_min: 105, duration_min: 25, category: "focus" }
      ]
    };
  }

  // Fallback default chatter
  return {
    action: "TALK",
    parameters: {},
    reply_text: `Aapka swagat hai! AI Command Clock ready hai: Main aapke alarms set kar sakta hoon ("set alarm at 6 am"), timers lagwa sakta hoon ("10 minute ka break timer lagao"), stopwatch aur schedules create kar sakta hoon! Haan ji, kya hukumat hai? 😊`
  };
}

startServer();
