import { BasuriMelodyId, BOX_STYLE_OPTIONS, BoxEnclosureStyle } from '../types/v40';

interface NoteStep {
  freq: number;
  dur: number;
  gap?: number;
}

const MELODIES: Record<BasuriMelodyId, NoteStep[]> = {
  basuri_v3: [
    { freq: 523.25, dur: 0.14, gap: 0.03 },
    { freq: 587.33, dur: 0.14, gap: 0.03 },
    { freq: 659.25, dur: 0.16, gap: 0.03 },
    { freq: 783.99, dur: 0.22, gap: 0.04 },
    { freq: 659.25, dur: 0.14, gap: 0.03 },
    { freq: 783.99, dur: 0.28, gap: 0.04 },
    { freq: 880.0, dur: 0.18, gap: 0.03 },
    { freq: 783.99, dur: 0.34, gap: 0.05 },
  ],
  alzifa: [
    { freq: 659.25, dur: 0.12, gap: 0.02 },
    { freq: 659.25, dur: 0.12, gap: 0.02 },
    { freq: 783.99, dur: 0.18, gap: 0.03 },
    { freq: 880.0, dur: 0.16, gap: 0.03 },
    { freq: 783.99, dur: 0.14, gap: 0.02 },
    { freq: 659.25, dur: 0.14, gap: 0.02 },
    { freq: 587.33, dur: 0.18, gap: 0.03 },
    { freq: 659.25, dur: 0.16, gap: 0.03 },
    { freq: 523.25, dur: 0.36, gap: 0.05 },
  ],
  maulaya: [
    { freq: 440.0, dur: 0.16, gap: 0.03 },
    { freq: 523.25, dur: 0.16, gap: 0.03 },
    { freq: 587.33, dur: 0.22, gap: 0.03 },
    { freq: 659.25, dur: 0.26, gap: 0.04 },
    { freq: 587.33, dur: 0.16, gap: 0.03 },
    { freq: 523.25, dur: 0.16, gap: 0.03 },
    { freq: 587.33, dur: 0.32, gap: 0.05 },
  ],
  strawberry: [
    { freq: 587.33, dur: 0.11, gap: 0.02 },
    { freq: 659.25, dur: 0.11, gap: 0.02 },
    { freq: 783.99, dur: 0.12, gap: 0.02 },
    { freq: 880.0, dur: 0.12, gap: 0.02 },
    { freq: 987.77, dur: 0.14, gap: 0.03 },
    { freq: 880.0, dur: 0.12, gap: 0.02 },
    { freq: 783.99, dur: 0.18, gap: 0.03 },
    { freq: 1046.5, dur: 0.3, gap: 0.05 },
  ],
  susi: [
    { freq: 523.25, dur: 0.11, gap: 0.02 },
    { freq: 659.25, dur: 0.11, gap: 0.02 },
    { freq: 587.33, dur: 0.11, gap: 0.02 },
    { freq: 783.99, dur: 0.11, gap: 0.02 },
    { freq: 659.25, dur: 0.11, gap: 0.02 },
    { freq: 880.0, dur: 0.14, gap: 0.02 },
    { freq: 783.99, dur: 0.14, gap: 0.02 },
    { freq: 659.25, dur: 0.12, gap: 0.02 },
    { freq: 523.25, dur: 0.28, gap: 0.04 },
  ],
  fuso_air: [
    { freq: 311.13, dur: 0.42, gap: 0.08 },
    { freq: 311.13, dur: 0.56, gap: 0.05 },
  ],
};

class BasuriAndSfxEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];
  private stopTimer: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public stopBasuri(): void {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Node may have already ended
      }
    }
    this.activeNodes = [];
  }

  public playBasuri(melodyId: BasuriMelodyId, volume = 0.26): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopBasuri();

    const steps = MELODIES[melodyId] || MELODIES.basuri_v3;
    const masterGain = ctx.createGain();
    masterGain.gain.value = Math.max(0.05, Math.min(0.6, volume));

    // Gentle low-pass horn resonance
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = melodyId === 'fuso_air' ? 520 : 1280;
    filter.Q.value = melodyId === 'fuso_air' ? 0.9 : 1.35;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 4;

    filter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    this.activeNodes.push(masterGain, filter, compressor);

    let cursor = ctx.currentTime + 0.02;
    const harmonics = melodyId === 'fuso_air' ? [1, 1.258, 1.5] : [1, 1.25];

    for (const step of steps) {
      for (let h = 0; h < harmonics.length; h += 1) {
        const osc = ctx.createOscillator();
        osc.type = h === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(step.freq * harmonics[h], cursor);
        // Tiny air-pressure pitch bend at attack
        osc.frequency.exponentialRampToValueAtTime(step.freq * harmonics[h] * 1.008, cursor + 0.03);
        osc.frequency.exponentialRampToValueAtTime(step.freq * harmonics[h], cursor + step.dur);

        const noteGain = ctx.createGain();
        const peak = h === 0 ? 0.55 : h === 1 ? 0.26 : 0.18;
        noteGain.gain.setValueAtTime(0.001, cursor);
        noteGain.gain.linearRampToValueAtTime(peak, cursor + 0.018);
        noteGain.gain.setValueAtTime(peak * 0.9, cursor + Math.max(0.02, step.dur - 0.03));
        noteGain.gain.exponentialRampToValueAtTime(0.001, cursor + step.dur);

        osc.connect(noteGain);
        noteGain.connect(filter);
        osc.start(cursor);
        osc.stop(cursor + step.dur + 0.015);
        this.activeNodes.push(osc, noteGain);
      }
      cursor += step.dur + (step.gap ?? 0.03);
    }

    const totalMs = Math.ceil((cursor - ctx.currentTime + 0.1) * 1000);
    this.stopTimer = window.setTimeout(() => {
      this.stopBasuri();
    }, totalMs);
  }

  public playAirBrake(volume = 0.24): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4200, now);
    bp.frequency.exponentialRampToValueAtTime(1600, now + 0.65);
    bp.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.75);
  }

  public playCo2Jet(volume = 0.22): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.setValueAtTime(volume * 0.85, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.0);
  }

  public playFireworks(volume = 0.28): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Launch whistle
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(1650, now + 0.35);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(volume * 0.22, now + 0.05);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(wGain);
    wGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);

    // Dual burst cracks
    [0.36, 0.58].forEach((offset, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(idx === 0 ? 1800 : 1200, now + offset);
      lp.frequency.exponentialRampToValueAtTime(180, now + offset + 0.55);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(volume * (idx === 0 ? 0.95 : 0.65), now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.58);

      src.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      src.start(now + offset);
      src.stop(now + offset + 0.62);
    });
  }

  public playCrowdCheer(volume = 0.16): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.Q.value = 0.85;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.4);
  }

  public playProtectAlarm(volume = 0.15): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i += 1) {
      const t = now + i * 0.18;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(980, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  public playCashRegister(volume = 0.18): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [1318.5, 1760.0, 2093.0];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(volume, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playRadioChirp(volume = 0.12): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.setValueAtTime(1180, now + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export const basuriAndSfx = new BasuriAndSfxEngine();

/**
 * Estimates realistic sound system SPL (dB) based on speaker count, playback state,
 * box enclosure bonus, master volume, and optional bass energy/boost.
 */
export function computeLiveSplDb(params: {
  isPlaying: boolean;
  subCount: number;
  lineArrayCount: number;
  masterVolume: number;
  boxStyle: BoxEnclosureStyle;
  bassLevel?: number;
  hypeBoostPct?: number;
}): number {
  const {
    isPlaying,
    subCount,
    lineArrayCount,
    masterVolume,
    boxStyle,
    bassLevel = 0.72,
    hypeBoostPct = 0,
  } = params;
  if (!isPlaying) return 52 + Math.random() * 1.4;
  const boxBonus = BOX_STYLE_OPTIONS.find((b) => b.id === boxStyle)?.splBonus ?? 2.8;
  const cabinetGain = Math.min(24, Math.log2(Math.max(1, subCount + 1)) * 5.2 + Math.log2(Math.max(1, lineArrayCount + 1)) * 2.4);
  const volDb = Math.max(0.1, Math.min(1.5, masterVolume)) * 18;
  const dynamicBass = bassLevel * 8.5 + (Math.random() - 0.5) * 2.2;
  const hypeBonus = Math.min(6, (hypeBoostPct / 100) * 6);
  return Math.round(Math.min(149.8, 76 + cabinetGain + boxBonus + volDb + dynamicBass + hypeBonus) * 10) / 10;
}

/**
 * Simple 3D distance + front/behind-stage spatial attenuation factor (0..1).
 */
export function computeSpatialGain(distanceMeters: number, behindStage: boolean): number {
  const d = Math.max(1, distanceMeters);
  const distAtten = 1 / (1 + d * 0.045);
  const rearAtten = behindStage ? 0.62 : 1.0;
  return Math.max(0.18, Math.min(1, distAtten * rearAtten));
}
