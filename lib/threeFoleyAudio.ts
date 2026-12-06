/**
 * Web Audio API Procedural Foley Engine.
 * Generates terrain footsteps, ambient biome soundscapes, and action sound cues
 * in real-time in the browser with 0 network latency, 0 downloads, and 100% free synthesis.
 */

class WebAudioFoleyEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private lastFootstepTime: number = 0;

  // 7-Channel DAW Mixer Buses
  private channels: Map<string, { gainNode: GainNode; volume: number; isMuted: boolean }> = new Map();
  private originalBgmVol: number = 0.28;

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : 0.85;
        this.masterGain.connect(this.ctx.destination);

        // Initialize 7 Channels: dialogue, narration, bgm, foley, ambience, sfx, master
        const channelNames = ["dialogue", "narration", "bgm", "foley", "ambience", "sfx"];
        channelNames.forEach((name) => {
          const g = this.ctx!.createGain();
          const defaultVol = name === "bgm" ? 0.28 : name === "ambience" ? 0.35 : 0.8;
          g.gain.value = defaultVol;
          g.connect(this.masterGain!);
          this.channels.set(name, { gainNode: g, volume: defaultVol, isMuted: false });
        });
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setChannelVolume(channel: string, volume: number): void {
    const ctx = this.getAudioContext();
    if (channel === "master") {
      if (this.masterGain && ctx) {
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : volume, ctx.currentTime);
      }
      return;
    }

    const ch = this.channels.get(channel);
    if (ch && ctx) {
      ch.volume = volume;
      if (!ch.isMuted) {
        ch.gainNode.gain.setValueAtTime(volume, ctx.currentTime);
      }
      if (channel === "bgm") this.originalBgmVol = volume;
    }
  }

  public getChannelVolume(channel: string): number {
    if (channel === "master") return this.masterGain?.gain.value || 0.85;
    return this.channels.get(channel)?.volume ?? 0.8;
  }

  public setChannelMute(channel: string, muted: boolean): void {
    const ctx = this.getAudioContext();
    if (channel === "master") {
      this.setMuted(muted);
      return;
    }

    const ch = this.channels.get(channel);
    if (ch && ctx) {
      ch.isMuted = muted;
      ch.gainNode.gain.setValueAtTime(muted ? 0 : ch.volume, ctx.currentTime);
    }
  }

  /**
   * Smoothly ducks background music during active character speech or voiceover.
   */
  public duckBgm(ducked: boolean, attackMs: number = 200, releaseMs: number = 400): void {
    const ctx = this.getAudioContext();
    const bgmCh = this.channels.get("bgm");
    if (!ctx || !bgmCh || bgmCh.isMuted) return;

    const now = ctx.currentTime;
    const target = ducked ? Math.max(0.04, this.originalBgmVol * 0.35) : this.originalBgmVol;
    const duration = (ducked ? attackMs : releaseMs) / 1000;

    bgmCh.gainNode.gain.cancelScheduledValues(now);
    bgmCh.gainNode.gain.linearRampToValueAtTime(target, now + duration);
  }

  public getAllChannelVolumes(): Record<string, number> {
    const res: Record<string, number> = {
      master: this.masterGain?.gain.value || 0.85,
    };
    this.channels.forEach((val, key) => {
      res[key] = val.volume;
    });
    return res;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.45, this.ctx.currentTime);
    }
  }

  /**
   * Plays a terrain-specific footstep sound (grass, stone, snow, wood).
   */
  public playFootstep(terrain: string = "grass", volume: number = 0.22): void {
    if (this.isMuted) return;
    const ctx = this.getAudioContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    if (now - this.lastFootstepTime < 0.22) return; // Debounce fast steps
    this.lastFootstepTime = now;

    // Procedural noise burst with bandpass filtering
    const bufferSize = Math.floor(ctx.sampleRate * 0.08); // 80ms
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();

    if (terrain === "stone") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2800, now);
      filter.Q.setValueAtTime(3.5, now);
      gainNode.gain.setValueAtTime(volume * 1.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    } else if (terrain === "snow") {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1100, now);
      gainNode.gain.setValueAtTime(volume * 0.85, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else if (terrain === "wood") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(650, now);
      filter.Q.setValueAtTime(2.2, now);
      gainNode.gain.setValueAtTime(volume * 1.0, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else if (terrain === "water") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1800, now);
      filter.Q.setValueAtTime(1.0, now);
      gainNode.gain.setValueAtTime(volume * 0.9, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (terrain === "metal") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3600, now);
      filter.Q.setValueAtTime(4.0, now);
      gainNode.gain.setValueAtTime(volume * 1.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else {
      // Grass / Dirt
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.8, now);
      gainNode.gain.setValueAtTime(volume, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    }

    whiteNoise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    whiteNoise.start(now);
    whiteNoise.stop(now + 0.08);
  }

  /**
   * Plays action sound cues (swoosh, sparkle, chimes, knock).
   */
  public playActionCue(actionType: string, volume: number = 0.25): void {
    if (this.isMuted) return;
    const ctx = this.getAudioContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    if (actionType === "sparkle" || actionType === "touch_flower" || actionType === "celebrate") {
      // Magical ascending chime arpeggio
      const notes = [587.33, 783.99, 880.0, 1174.66]; // D5, G5, A5, D6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);

        gain.gain.setValueAtTime(0, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(volume * 0.35, now + idx * 0.06 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.35);

        osc.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.4);
      });
    } else if (actionType === "jump" || actionType === "fly" || actionType === "swoosh") {
      // Atmospheric wind rush / whoosh
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);

      gain.gain.setValueAtTime(volume * 0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.3);
    } else if (actionType === "knock_door" || actionType === "open_box") {
      // Wood resonance tap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

      gain.gain.setValueAtTime(volume * 0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.1);
    }
  }

  /**
   * Starts subtle ambient biome room-tone / background drone.
   */
  public startAmbientBiome(environment: string = "sunny_park", volume: number = 0.08): void {
    if (this.isMuted) return;
    const ctx = this.getAudioContext();
    if (!ctx || !this.masterGain) return;

    this.stopAmbientBiome();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const env = environment.toLowerCase();
    if (env.includes("forest") || env.includes("park")) {
      osc.type = "sine";
      osc.frequency.setValueAtTime(432, now); // Harmonic nature pitch
    } else if (env.includes("snow")) {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(280, now);
    } else if (env.includes("castle") || env.includes("temple")) {
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, now);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.8);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    this.ambientOsc = osc;
    this.ambientGain = gain;
  }

  /**
   * Stops current ambient biome tone smoothly.
   */
  public stopAmbientBiome(): void {
    if (this.ambientOsc && this.ambientGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.ambientGain.gain.linearRampToValueAtTime(0.001, now + 0.3);
        const osc = this.ambientOsc;
        setTimeout(() => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // Already stopped
          }
        }, 350);
      } catch {
        // Ignored
      }
      this.ambientOsc = null;
      this.ambientGain = null;
    }
  }
}

export const foleyAudioEngine = new WebAudioFoleyEngine();
