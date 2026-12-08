let beepContext: AudioContext | undefined;

export function prepareTimerAlarmAudio() {
  try {
    const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) return;
    beepContext ??= new Audio();
    if (beepContext.state === "suspended") void beepContext.resume().catch(() => undefined);
  } catch {
    // The timer still reports completion visually when audio is unavailable.
  }
}

export function playTimerAlarm() {
  const context = beepContext;
  if (!context || context.state !== "running") return;
  for (const delay of [0, 0.3, 0.6]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    oscillator.frequency.value = 880;
    oscillator.connect(gain);
    gain.connect(context.destination);
    gain.gain.setValueAtTime(0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
    oscillator.start(start);
    oscillator.stop(start + 0.2);
  }
}
