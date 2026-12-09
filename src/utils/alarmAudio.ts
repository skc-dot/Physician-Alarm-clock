import {SirenProfile} from '../types/alarm';

class AlarmAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private activeNodes: AudioNode[] = [];
  private patternTimer: number | null = null;
  private rampTimer: number | null = null;
  private isPlaying = false;
  private currentVolume = 1.0;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getState(): AudioContextState | 'uninitialized' {
    return this.ctx ? this.ctx.state : 'uninitialized';
  }

  public async unlock(): Promise<boolean> {
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      // Silent 1-sample buffer to confirm unlock on strict browsers
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }

  public getAnalyserData(targetArray: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) {
      return false;
    }
    this.analyser.getByteFrequencyData(targetArray);
    return true;
  }

  public startAlarm(profile: SirenProfile, maxVolume: number, escalateSeconds: number): void {
    this.stopAlarm();
    const ctx = this.ensureContext();
    this.isPlaying = true;
    this.currentVolume = Math.max(0.25, Math.min(1.0, maxVolume));

    // DynamicsCompressor maximizes perceived loudness cleanly without harsh clipping
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.knee.setValueAtTime(6, ctx.currentTime);
    compressor.ratio.setValueAtTime(12, ctx.currentTime);
    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
    compressor.release.setValueAtTime(0.08, ctx.currentTime);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;

    const masterGain = ctx.createGain();
    const startGain = escalateSeconds > 0 ? Math.min(0.35, this.currentVolume) : this.currentVolume;
    masterGain.gain.setValueAtTime(startGain, ctx.currentTime);

    if (escalateSeconds > 0) {
      masterGain.gain.linearRampToValueAtTime(this.currentVolume, ctx.currentTime + escalateSeconds);
    }

    masterGain.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(ctx.destination);

    this.masterGain = masterGain;
    this.compressor = compressor;
    this.analyser = analyser;

    this.runProfilePattern(ctx, masterGain, profile);
  }

  private runProfilePattern(ctx: AudioContext, dest: AudioNode, profile: SirenProfile): void {
    const clearActiveOscillators = () => {
      this.activeNodes.forEach((n) => {
        try {
          if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
            (n as OscillatorNode).stop();
          }
          n.disconnect();
        } catch {
          // ignore already stopped
        }
      });
      this.activeNodes = [];
    };

    if (profile === 'code_blue') {
      // Penetrating dual-tone hospital klaxon with rapid 4Hz chop
      let highStep = false;
      const tick = () => {
        if (!this.isPlaying) return;
        const now = ctx.currentTime;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'square';

        const f1 = highStep ? 1140 : 880;
        const f2 = highStep ? 1710 : 1320;
        osc1.frequency.setValueAtTime(f1, now);
        osc2.frequency.setValueAtTime(f2, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.55, now + 0.015);
        gain.gain.setValueAtTime(0.55, now + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(dest);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.22);
        osc2.stop(now + 0.22);

        highStep = !highStep;
      };
      tick();
      this.patternTimer = window.setInterval(tick, 240);
    } else if (profile === 'telemetry_critical') {
      // IEC 60601-1-8 high-priority 5-pulse cardiac monitor burst (3+2 cadence)
      const fireBurst = () => {
        if (!this.isPlaying) return;
        const now = ctx.currentTime;
        const offsets = [0, 0.14, 0.28, 0.5, 0.64];
        const freqs = [988, 1318, 988, 1318, 1568];

        offsets.forEach((offset, idx) => {
          const osc = ctx.createOscillator();
          const harmonic = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          harmonic.type = 'square';
          osc.frequency.setValueAtTime(freqs[idx], now + offset);
          harmonic.frequency.setValueAtTime(freqs[idx] * 2, now + offset);

          const hGain = ctx.createGain();
          hGain.gain.setValueAtTime(0.35, now + offset);

          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.linearRampToValueAtTime(0.75, now + offset + 0.01);
          gain.gain.setValueAtTime(0.75, now + offset + 0.085);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.115);

          osc.connect(gain);
          harmonic.connect(hGain);
          hGain.connect(gain);
          gain.connect(dest);

          osc.start(now + offset);
          harmonic.start(now + offset);
          osc.stop(now + offset + 0.12);
          harmonic.stop(now + offset + 0.12);
        });
      };
      fireBurst();
      this.patternTimer = window.setInterval(fireBurst, 1100);
    } else if (profile === 'pager_burst') {
      // Piercing 2.4kHz + 3.1kHz square-wave hospital pager shriek
      const firePager = () => {
        if (!this.isPlaying) return;
        const now = ctx.currentTime;
        for (let i = 0; i < 4; i++) {
          const start = now + i * 0.11;
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'square';
          osc2.type = 'square';
          osc1.frequency.setValueAtTime(2400, start);
          osc2.frequency.setValueAtTime(3080, start);

          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(0.45, start + 0.006);
          gain.gain.setValueAtTime(0.45, start + 0.06);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.085);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(dest);

          osc1.start(start);
          osc2.start(start);
          osc1.stop(start + 0.09);
          osc2.stop(start + 0.09);
        }
      };
      firePager();
      this.patternTimer = window.setInterval(firePager, 700);
    } else {
      // emergency_escalator: continuous FM-swept sawtooth + sub-harmonic siren
      clearActiveOscillators();
      const oscMain = ctx.createOscillator();
      const oscSub = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const mixGain = ctx.createGain();

      oscMain.type = 'sawtooth';
      oscSub.type = 'square';
      oscMain.frequency.setValueAtTime(980, ctx.currentTime);
      oscSub.frequency.setValueAtTime(490, ctx.currentTime);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(1.8, ctx.currentTime);
      lfoGain.gain.setValueAtTime(420, ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(oscMain.frequency);
      lfoGain.connect(oscSub.frequency);

      mixGain.gain.setValueAtTime(0.55, ctx.currentTime);
      oscMain.connect(mixGain);
      oscSub.connect(mixGain);
      mixGain.connect(dest);

      oscMain.start();
      oscSub.start();
      lfo.start();
      this.activeNodes.push(oscMain, oscSub, lfo, lfoGain, mixGain);
    }
  }

  public stopAlarm(): void {
    this.isPlaying = false;
    if (this.patternTimer !== null) {
      window.clearInterval(this.patternTimer);
      this.patternTimer = null;
    }
    if (this.rampTimer !== null) {
      window.clearInterval(this.rampTimer);
      this.rampTimer = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeNodes = [];

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // ignore
      }
      this.masterGain = null;
    }
    if (this.compressor) {
      try {
        this.compressor.disconnect();
      } catch {
        // ignore
      }
      this.compressor = null;
    }
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // ignore
      }
      this.analyser = null;
    }
  }

  public previewProfile(profile: SirenProfile, volume: number): void {
    this.startAlarm(profile, volume, 0);
    window.setTimeout(() => {
      if (this.isPlaying) {
        this.stopAlarm();
      }
    }, 1600);
  }

  public playErrorBuzz(): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.18);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    } catch {
      // ignore
    }
  }

  public playStepSolvedChime(): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      [660, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.22, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.22);
      });
    } catch {
      // ignore
    }
  }

  public playDismissalChime(): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.24, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.38);
      });
    } catch {
      // ignore
    }
  }

  public playMetronomeTick(accent = false): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(accent ? 1200 : 880, now);
      gain.gain.setValueAtTime(accent ? 0.28 : 0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore
    }
  }

  public playCycleCheckAlert(): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      [988, 1318, 988].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.28, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.12);
      });
    } catch {
      // ignore
    }
  }

  public playEpiReminderChime(): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      [784, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.26, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.2);
      });
    } catch {
      // ignore
    }
  }
}

export const alarmAudio = new AlarmAudioEngine();
