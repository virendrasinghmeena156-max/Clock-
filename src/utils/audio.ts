// Web Audio API Sound Synthesizer
// Synthesizes pleasant electronic click, chime, alarm, and alert sounds in real-time.

let audioCtx: AudioContext | null = null;
let currentAlarmInterval: any = null;
let currentAlarmOscillators: OscillatorNode[] = [];

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export const playClick = () => {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(1000, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch (e) {
    console.error("Audio click sound failed", e);
  }
};

export const playReminderChime = () => {
  try {
    const ctx = getAudioContext();
    const playTone = (freq: number, startDelay: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startDelay);
      
      gain.gain.setValueAtTime(0, ctx.currentTime + startDelay);
      gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + startDelay + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startDelay + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + startDelay);
      osc.stop(ctx.currentTime + startDelay + duration);
    };

    // Beautiful high-low crystal arpeggio
    playTone(523.25, 0, 0.4); // C5
    playTone(659.25, 0.1, 0.4); // E5
    playTone(783.99, 0.2, 0.5); // G5
  } catch (e) {
    console.error("Audio reminder chime failed", e);
  }
};

export const playTimerBeep = () => {
  try {
    const ctx = getAudioContext();
    const playBeep = (startDelay: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "square";
      osc.frequency.setValueAtTime(880, ctx.currentTime + startDelay); // A5

      gain.gain.setValueAtTime(0, ctx.currentTime + startDelay);
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + startDelay + 0.02);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + startDelay + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startDelay + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + startDelay);
      osc.stop(ctx.currentTime + startDelay + 0.15);
    };

    // Play 3 rapid quick beeps (be-be-beep)
    playBeep(0);
    playBeep(0.2);
    playBeep(0.4);
  } catch (e) {
    console.error("Audio timer beep failed", e);
  }
};

export const startAlarmSiren = () => {
  try {
    // Prevent double alarms
    stopAlarmSiren();

    const ctx = getAudioContext();
    let toggle = false;

    const playPulse = () => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = "sine";
      osc2.type = "triangle";

      // Dual oscillator alarm chime
      const baseFreq = toggle ? 587.33 : 698.46; // D5 to F5 alternating
      osc1.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      osc2.frequency.setValueAtTime(baseFreq * 1.5, ctx.currentTime); // Perfect fifth fifth harmonic

      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.2, ctx.currentTime + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      
      osc1.stop(ctx.currentTime + 0.45);
      osc2.stop(ctx.currentTime + 0.45);

      currentAlarmOscillators.push(osc1, osc2);
      toggle = !toggle;
    };

    // First pulse immediately
    playPulse();

    // Pulse every 0.6 seconds
    currentAlarmInterval = setInterval(() => {
      playPulse();
      // Keep list of oscillators clean
      if (currentAlarmOscillators.length > 20) {
        currentAlarmOscillators = currentAlarmOscillators.slice(-10);
      }
    }, 600);
  } catch (e) {
    console.error("Alarm siren failed", e);
  }
};

export const stopAlarmSiren = () => {
  if (currentAlarmInterval) {
    clearInterval(currentAlarmInterval);
    currentAlarmInterval = null;
  }
  currentAlarmOscillators.forEach((osc) => {
    try {
      osc.stop();
    } catch (e) {}
  });
  currentAlarmOscillators = [];
};
