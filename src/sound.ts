// Little electronic beeps made with Web Audio (no sound files needed).
//
// Phones are picky about web audio:
//  - iPhones mute web audio with the side silent switch unless the page asks
//    for "playback" audio (Audio Session API, iOS 16.4+), or has played an
//    <audio> element from a tap (older iOS).
//  - Turning the camera on can suspend ("interrupt") the AudioContext, so it
//    is resumed before every sound and on every tap.

let ctx: AudioContext | null = null;
let primed = false;

// 0.1 s of silence as a WAV data URI, played once from a tap to wake iOS audio up.
const SILENT_WAV = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

/** Call from a tap (any tap is fine; calling it often is harmless). */
export function unlockAudio(): void {
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  try {
    // Play sounds even when an iPhone's silent switch is on.
    if (nav.audioSession && nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback';
  } catch {
    /* not supported */
  }
  if (!primed) {
    primed = true;
    try {
      const a = new Audio(SILENT_WAV);
      a.setAttribute('playsinline', '');
      a.play().catch(() => { primed = false; });
    } catch {
      primed = false;
    }
  }
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch {
    ctx = null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.06) {
  if (!ctx) return;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur);
}

export function beepFound(): void {
  tone(880, 0, 0.09);
  tone(1320, 0.1, 0.09);
  tone(1760, 0.2, 0.18);
}

export function beepTap(): void {
  tone(660, 0, 0.05, 'square', 0.04);
}

export function beepMiss(): void {
  tone(330, 0, 0.12, 'triangle', 0.08);
  tone(247, 0.13, 0.18, 'triangle', 0.08);
}
