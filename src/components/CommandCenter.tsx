import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Send, Sparkles, Terminal, Info } from "lucide-react";
import { CommandLine } from "../types";
import { playClick, playReminderChime } from "../utils/audio";

interface CommandCenterProps {
  onProcessCommand: (command: string) => Promise<string>;
  chatLog: CommandLine[];
  setChatLog: React.Dispatch<React.SetStateAction<CommandLine[]>>;
  isProcessing: boolean;
}

export default function CommandCenter({
  onProcessCommand,
  chatLog,
  setChatLog,
  isProcessing,
}: CommandCenterProps) {
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Quick suggestion list to allow instant testing
  const suggestions = [
    { text: "सुबह 6:00 baje alarm lagao", tag: "Alarm ⏰" },
    { text: "Start 25 mins Pomodoro", tag: "Pomodoro ⏳" },
    { text: "Pani peene ka reminder do in 10 mins", tag: "Reminder 💧" },
    { text: "Lap stopwatch", tag: "Stopwatch 🏁" },
    { text: "Show London time", tag: "Timezone 🗺️" },
    { text: "Make a 3 hour exam study table", tag: "Plan 📝" },
  ];

  useEffect(() => {
    // Check SpeechRecognition support in preview browser frame safely
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "hi-IN"; // Sets Hindi/Urdu/Hinglish localized parser, also works great for English

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (event: any) => {
        const text = event.results[event.results.length - 1][0].transcript;
        setInputValue(text);
      };

      rec.onerror = (e: any) => {
        console.error("Speech recognition error", e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Scroll chat logs automatically
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLog]);

  const handleMicToggle = () => {
    playClick();
    if (!speechSupported) {
      setChatLog((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "system",
          text: "Voice recognition is not fully supported in this iframe/sandbox. Please type your command!",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setInputValue("");
      recognitionRef.current._started = true;
      recognitionRef.current.start();
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isProcessing) return;

    const command = inputValue.trim();
    setInputValue("");
    playClick();

    // 1. Add user command to log
    const userLine: CommandLine = {
      id: Date.now().toString(),
      sender: "user",
      text: command,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setChatLog((p) => [...p, userLine]);

    // 2. Trigger processing
    await onProcessCommand(command);
  };

  const handleSuggestionClick = (text: string) => {
    setInputValue(text);
    playClick();
  };

  return (
    <div className="flex flex-col bg-slate-950/80 backdrop-blur-md rounded-3xl border border-slate-850 shadow-2xl overflow-hidden h-[460px]">
      {/* Title Bar */}
      <div className="flex items-center justify-between bg-slate-900 px-5 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Terminal className="w-4.5 h-4.5 text-emerald-400" />
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider font-mono">
            Command Center
          </h2>
        </div>
        <span className="flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-400 px-2.5 py-0.5 rounded-full font-mono font-medium border border-emerald-500/20">
          <Sparkles className="w-3 h-3 text-emerald-400 animate-pulse" />
          NLU Active
        </span>
      </div>

      {/* Chat Logs Window */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 scrollbar-thin scrollbar-thumb-slate-800">
        {chatLog.map((line) => {
          let styleClass = "";
          let prefix = "";

          if (line.sender === "user") {
            styleClass = "bg-emerald-500/10 text-slate-100 border-l-4 border-emerald-500 rounded-r-xl rounded-bl-xl ml-8";
            prefix = "⚡ Me: ";
          } else if (line.sender === "ai") {
            styleClass = "bg-slate-900 text-emerald-300 border-l-4 border-cyan-400 rounded-r-xl rounded-bl-xl mr-8 shadow-md";
            prefix = "🤖 AI Command Clock: ";
          } else {
            styleClass = "bg-slate-950/60 text-slate-400 text-xs border border-slate-850 rounded-xl px-4 py-2 flex items-center gap-2";
            prefix = "";
          }

          return (
            <div
              key={line.id}
              className={`p-3.5 leading-relaxed text-sm transition-all duration-300 ${styleClass}`}
            >
              <div className="flex justify-between items-start">
                <span className="font-sans font-medium whitespace-pre-line">
                  {prefix}
                  {line.text}
                </span>
                <span className="text-[9px] text-slate-500 font-mono mt-0.5 whitespace-nowrap">
                  {line.timestamp}
                </span>
              </div>
            </div>
          );
        })}

        {isProcessing && (
          <div className="p-3.5 bg-slate-900 border-l-4 border-amber-500 text-slate-300 rounded-r-xl rounded-bl-xl mr-8 animate-pulse flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-mono">Parsing command via Gemini...</span>
          </div>
        )}

        {chatLog.length === 0 && (
          <div className="flex flex-col items-center justify-center text-center py-10 text-slate-500">
            <Sparkles className="w-8 h-8 text-slate-700 mb-2 animate-bounce" />
            <p className="text-xs font-sans max-w-[280px]">
              Type or speak any instruction. For example say: <br />
              <span className="text-emerald-400 font-mono mt-1 block">"Set alarm at 05:00 PM"</span>
            </p>
          </div>
        )}
        <div ref={logEndRef} />
      </div>

      {/* Suggestion list */}
      <div className="bg-slate-900/40 px-5 py-2.5 border-t border-slate-900 flex gap-2 overflow-x-auto custom-scrollbar whitespace-nowrap">
        {suggestions.map((sug, i) => (
          <button
            key={i}
            onClick={() => handleSuggestionClick(sug.text)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs hover:border-emerald-500/50 hover:bg-slate-850 hover:text-white transition-all cursor-pointer font-sans"
          >
            <span className="text-[10px] text-emerald-400 font-mono font-semibold bg-emerald-500/5 px-1 py-0.5 rounded border border-emerald-500/10">
              {sug.tag}
            </span>
            {sug.text}
          </button>
        ))}
      </div>

      {/* Input controls form */}
      <form onSubmit={handleFormSubmit} className="bg-slate-900 border-t border-slate-800 p-3.5 flex gap-2">
        <button
          type="button"
          onClick={handleMicToggle}
          className={`p-3 rounded-xl flex items-center justify-center transition-all ${
            isListening
              ? "bg-rose-500 text-white animate-pulse"
              : "bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-750"
          }`}
          title={isListening ? "Listening... click to stop" : "Speak your voice command"}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={isListening ? "Aap bolo, hum sun rahe hain... 🎙️" : "Type command, e.g., '10 min ka study timer'..."}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 text-slate-100 text-sm focus:outline-none focus:border-emerald-500 placeholder-slate-500 font-sans"
          disabled={isProcessing}
        />

        <button
          type="submit"
          disabled={!inputValue.trim() || isProcessing}
          className="p-3 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-bold transition-all disabled:opacity-50 disabled:hover:bg-emerald-500"
          title="Send command"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
