// Sound for Streetlights: a slow felt-piano loop in F (an original tune, 66 bpm), a chord-tone note per keepsake, a
// low note as each streetlight catches, a warm music-box bell from the ice-cream truck, an arrival arpeggio.
// Sparse and warm (sound.md): nothing loud, nothing busy. M mutes the music; the small sounds stay.
import { FeltPianoPlayer, scheduleFeltNote, scheduleWarmBell, scheduleHarpPluck } from 'papercraft/lib/paper-music.js';

const CH = {
  F: [53, 57, 60, 64], CE: [52, 55, 60, 64], Dm: [50, 53, 57, 60], Bb: [46, 50, 53, 57], FA: [53, 57, 60, 65],
  Gm: [50, 53, 55, 58], Cs: [48, 53, 55, 60], C: [48, 52, 55, 60], Am: [52, 55, 57, 60], C7: [48, 52, 55, 58],
};
const bar = (chord, bass, melody) => ({ beats: 4, chord: CH[chord], bass, melody });
const SCORE = {
  bpm: 66, gain: 0.5, wet: 0.36, seed: 94, chordVel: 0.11, bassVel: 0.17, melodyVel: 0.2,
  bars: [
    bar('F', [[0, 41], [2, 48]], [[0, 72], [1.5, 69], [2, 72], [3, 76]]),
    bar('CE', [[0, 40], [2, 48]], [[0, 74], [2, 72], [3, 67]]),
    bar('Dm', [[0, 38], [2, 45]], [[0, 69], [1, 72], [2, 74], [3.5, 72]]),
    bar('Bb', [[0, 34], [2, 41]], [[0, 69], [2, 65], [3, 67]]),
    bar('FA', [[0, 45], [2, 48]], [[0, 72], [1.5, 69], [2, 72], [3, 77]]),
    bar('Gm', [[0, 43], [2, 50]], [[0, 76], [1, 74], [2, 70], [3, 74]]),
    bar('Cs', [[0, 36], [2, 43]], [[0, 72], [2, 77], [3, 76]]),
    bar('C', [[0, 36], [2, 43]], [[0, 72], [2, 67]]),
    bar('F', [[0, 41], [2, 48]], [[0, 81], [1, 79], [2, 77], [3, 76]]),
    bar('Am', [[0, 45], [2, 52]], [[0, 76], [1.5, 72], [2, 74], [3, 76]]),
    bar('Bb', [[0, 34], [2, 41]], [[0, 77], [2, 74], [3, 72]]),
    bar('FA', [[0, 45], [2, 48]], [[0, 72], [1, 69], [2, 72], [3, 74]]),
    bar('Gm', [[0, 43], [2, 50]], [[0, 74], [1.5, 70], [2, 74], [3, 77]]),
    bar('C7', [[0, 36], [2, 46]], [[0, 76], [2, 72], [3, 70]]),
    bar('Bb', [[0, 34], [2, 41]], [[0, 69], [1, 70], [2, 72], [3, 74]]),
    bar('F', [[0, 41], [2, 48]], [[0, 72], [2, 69]]),
  ],
};
const PICK = [72, 74, 77, 79, 81, 84, 86];   // F major pentatonic, one step up per keepsake

export class Sound {
  constructor() {
    this.music = new FeltPianoPlayer(SCORE);
    this.fx = new FeltPianoPlayer({ gain: 0.62, wet: 0.4, seed: 31, bars: [] });   // never started: its bus and cache only
    this.muted = false; this.ok = false;
  }
  unlock() {
    try { const ctx = this.music.unlock(); this.fx.unlock(ctx); this.ok = true; } catch { this.ok = false; }
  }
  start() { this.unlock(); if (this.ok) this.music.start(); }
  stop() { this.music.stop(); }
  toggle() { this.muted = !this.muted; this.music.setMuted(this.muted); }
  get ctx() { return this.ok ? this.fx.ctx : null; }
  note(m, vel, when = 0, pan = 0) { const c = this.ctx; if (!c) return; scheduleFeltNote(c, this.fx.chain.bus, this.fx.cache, m, vel, c.currentTime + 0.02 + when, { seed: 31, pan }); }
  pickup(n) { const m = PICK[Math.max(0, Math.min(PICK.length - 1, n - 1))]; this.note(m, 0.3, 0, 0.1); this.note(m - 12, 0.12, 0.02, -0.1); }
  lampNote(i) { const lo = [41, 36, 38, 34, 41, 43, 36, 41, 29]; this.note(lo[(i - 1) % lo.length], 0.22, 0, -0.2); const c = this.ctx; if (c) scheduleWarmBell(c, this.fx.chain.bus, 77 + (i % 2 ? 0 : 4), c.currentTime + 0.25, { vel: 0.035, pan: 0.2, dur: 2.2 }); }
  truckTune() {
    const c = this.ctx; if (!c) return;
    const tune = [[0, 84], [0.28, 81], [0.56, 84], [0.84, 86], [1.12, 84], [1.68, 81], [1.96, 77], [2.24, 79], [2.8, 77]];
    for (const [t, m] of tune) scheduleWarmBell(c, this.fx.chain.bus, m, c.currentTime + 0.05 + t, { vel: 0.05, pan: 0.35, dur: 1.6 });
  }
  arrive() {
    const c = this.ctx; if (!c) return;
    this.music.stop();
    [65, 69, 72, 77, 81].forEach((m, i) => this.note(m, 0.24, i * 0.16, -0.3 + i * 0.15));
    this.note(41, 0.2, 0, 0); this.note(53, 0.14, 0.02, 0);
    for (const [i, m] of [84, 88, 89].entries()) scheduleHarpPluck(c, this.fx.chain.bus, m, c.currentTime + 1.0 + i * 0.09, { vel: 0.08 });
  }
}
