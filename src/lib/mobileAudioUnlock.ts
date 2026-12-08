
let didUnlock = false;

export function unlockMobileAudio(): void {
  if (didUnlock || typeof window === "undefined") return;
  didUnlock = true;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    void ctx.resume();
    const buffer = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    try {
      src.start(0);
      src.stop(0.001);
    } catch {
      // Some browsers refuse a buffer this short; the context is resumed either way, which is the point.
    }
    void ctx.close();
  } catch {
    // Best effort: without Web Audio the first real play() asks for the gesture itself.
  }
}
