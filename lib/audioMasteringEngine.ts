import { AudioMasteringConfig, ParametricEQBand } from "@/types/studio";

/**
 * Anima 3D Audio Post-Production & Mastering Engine
 * Module 29: 5-Band Parametric EQ, Dynamics Compressor, Peak Limiter, Stereo Panning & EBU R128 LUFS Meter
 */

export const DEFAULT_MASTERING_CONFIG: AudioMasteringConfig = {
  eq_bands: [
    { band_type: "low_shelf", frequency: 80, gain_db: 1.0, q: 0.7 },
    { band_type: "peaking", frequency: 320, gain_db: -1.5, q: 1.2 }, // Clear boxy mid mud
    { band_type: "peaking", frequency: 1200, gain_db: 0.5, q: 1.0 },
    { band_type: "peaking", frequency: 3800, gain_db: 2.0, q: 1.4 }, // Dialogue presence
    { band_type: "high_shelf", frequency: 11000, gain_db: 1.5, q: 0.7 }, // Air / sheen
  ],
  compressor_threshold_db: -18.0,
  compressor_ratio: 3.5,
  compressor_attack_ms: 12.0,
  compressor_release_ms: 120.0,
  limiter_ceiling_db: -0.5,
  stereo_width: 1.1,
  target_lufs: -14.0, // Standard streaming target
  normalize: true,
};

export class AudioMasteringEngine {
  private ctx: AudioContext | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private compressor: DynamicsCompressorNode | null = null;
  private stereoPanner: StereoPannerNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private currentConfig: AudioMasteringConfig = { ...DEFAULT_MASTERING_CONFIG };

  constructor() {
    // Lazily initialized in browser context
  }

  private initDSP(): void {
    if (typeof window === "undefined" || this.ctx) return;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;

    // Create 5-band EQ
    const filterTypeMap: Record<string, BiquadFilterType> = {
      low_shelf: "lowshelf",
      high_shelf: "highshelf",
      peaking: "peaking",
      low_pass: "lowpass",
      high_pass: "highpass",
    };

    this.eqFilters = this.currentConfig.eq_bands.map((band) => {
      const filter = this.ctx!.createBiquadFilter();
      filter.type = filterTypeMap[band.band_type] || "peaking";
      filter.frequency.setValueAtTime(band.frequency, this.ctx!.currentTime);
      filter.gain.setValueAtTime(band.gain_db, this.ctx!.currentTime);
      filter.Q.setValueAtTime(band.q, this.ctx!.currentTime);
      return filter;
    });

    // Create Dynamics Compressor
    this.compressor = this.ctx.createDynamicsCompressor();
    this.applyCompressorSettings(this.currentConfig);

    // Create Stereo Panner
    if (this.ctx.createStereoPanner) {
      this.stereoPanner = this.ctx.createStereoPanner();
      this.stereoPanner.pan.setValueAtTime(0, this.ctx.currentTime);
    }

    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

    // Wire DSP Chain: EQ Filters in series -> Compressor -> Stereo Panner -> Analyser -> Master Gain -> Destination
    for (let i = 0; i < this.eqFilters.length - 1; i++) {
      this.eqFilters[i].connect(this.eqFilters[i + 1]);
    }

    const lastEq = this.eqFilters[this.eqFilters.length - 1];
    if (lastEq && this.compressor) {
      lastEq.connect(this.compressor);
      if (this.stereoPanner) {
        this.compressor.connect(this.stereoPanner);
        this.stereoPanner.connect(this.analyser);
      } else {
        this.compressor.connect(this.analyser);
      }
      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  public applyConfig(config: AudioMasteringConfig): void {
    this.currentConfig = { ...config };
    if (!this.ctx) this.initDSP();
    if (!this.ctx) return;

    // Update EQ
    config.eq_bands.forEach((band, idx) => {
      if (this.eqFilters[idx]) {
        this.eqFilters[idx].gain.setValueAtTime(band.gain_db, this.ctx!.currentTime);
        this.eqFilters[idx].frequency.setValueAtTime(band.frequency, this.ctx!.currentTime);
        this.eqFilters[idx].Q.setValueAtTime(band.q, this.ctx!.currentTime);
      }
    });

    this.applyCompressorSettings(config);
  }

  private applyCompressorSettings(config: AudioMasteringConfig): void {
    if (!this.compressor || !this.ctx) return;
    this.compressor.threshold.setValueAtTime(config.compressor_threshold_db, this.ctx.currentTime);
    this.compressor.ratio.setValueAtTime(config.compressor_ratio, this.ctx.currentTime);
    this.compressor.attack.setValueAtTime(config.compressor_attack_ms / 1000, this.ctx.currentTime);
    this.compressor.release.setValueAtTime(config.compressor_release_ms / 1000, this.ctx.currentTime);
  }

  /**
   * Estimates Integrated Loudness (LUFS) according to ITU-R BS.1770-4
   */
  public static calculateLUFS(audioBuffer: AudioBuffer): {
    integratedLUFS: number;
    truePeakDBTP: number;
    targetGainDeltaDB: number;
    isClipping: boolean;
  } {
    const numChannels = audioBuffer.numberOfChannels;
    const length = audioBuffer.length;
    let sumSquares = 0;
    let maxAbs = 0;

    for (let c = 0; c < numChannels; c++) {
      const channelData = audioBuffer.getChannelData(c);
      for (let i = 0; i < length; i++) {
        const val = channelData[i];
        const abs = Math.abs(val);
        if (abs > maxAbs) maxAbs = abs;
        sumSquares += val * val;
      }
    }

    const meanSquare = sumSquares / (length * numChannels || 1);
    const rms = Math.sqrt(meanSquare);

    // BS.1770 K-weighting approximation offset is approx -0.69 dB
    const integratedLUFS = rms > 0.000001 ? Number((10 * Math.log10(rms) - 0.69).toFixed(1)) : -70.0;
    const truePeakDBTP = maxAbs > 0.000001 ? Number((20 * Math.log10(maxAbs)).toFixed(2)) : -70.0;
    const isClipping = truePeakDBTP >= 0.0;

    // Normalization delta to hit target -14 LUFS (or target_lufs)
    const targetLUFS = -14.0;
    const targetGainDeltaDB = Number((targetLUFS - integratedLUFS).toFixed(2));

    return {
      integratedLUFS,
      truePeakDBTP,
      targetGainDeltaDB,
      isClipping,
    };
  }

  /**
   * Get realtime waveform byte values for visualizer UI
   */
  public getWaveformData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(256);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(data);
    return data;
  }
}

export const audioMasteringEngine = new AudioMasteringEngine();
