import {
  AudioEffectsState,
  AudioSourceMode,
  CableConnection,
  CekSoundPattern,
  DspCrossoverState,
  GEQ_FREQUENCIES,
  MixerChannel,
  Mp3TrackState,
  PowerGridTelemetry,
  RackUnitState,
  TimeOfDayMode,
  WeatherMode,
} from '../types/sound';

interface ChannelNodes {
  inputGain: GainNode;
  lowFilter: BiquadFilterNode;
  midFilter: BiquadFilterNode;
  highFilter: BiquadFilterNode;
  panner: StereoPannerNode;
  faderGain: GainNode;
  monSendGain: GainNode;
}

export class LiveSoundEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private sourceMode: AudioSourceMode = 'mp3';

  // Clean series MP3 bus (prevents 8-band parallel phase smear / serak distortion)
  private mp3PreGain: GainNode | null = null;
  private mp3EqLow: BiquadFilterNode | null = null;
  private mp3EqLowMid: BiquadFilterNode | null = null;
  private mp3EqMid: BiquadFilterNode | null = null;
  private mp3EqHigh: BiquadFilterNode | null = null;
  private mp3PanNode: StereoPannerNode | null = null;
  private mp3MixGain: GainNode | null = null;
  private mp3MonSendGain: GainNode | null = null;

  private channelNodes: ChannelNodes[] = [];
  private preDspSumGain: GainNode | null = null;
  private geqFilters: BiquadFilterNode[] = [];
  private geqBypassed = true;
  private subSonicHpfFilter: BiquadFilterNode | null = null;
  private subBassFilter: BiquadFilterNode | null = null;
  private subHoregPeaking: BiquadFilterNode | null = null;
  private subOctaveFilter: BiquadFilterNode | null = null;
  private subOctaveShaper: WaveShaperNode | null = null;
  private subOctaveGain: GainNode | null = null;
  private subGainNode: GainNode | null = null;

  private midHighFilter: BiquadFilterNode | null = null;
  private midHornTrimFilter: BiquadFilterNode | null = null;
  private highHornTrimFilter: BiquadFilterNode | null = null;
  private midHighInvertGain: GainNode | null = null;
  private acousticDirectivityFilter: BiquadFilterNode | null = null;
  private midHighGainNode: GainNode | null = null;
  private midHighSplitter: ChannelSplitterNode | null = null;
  private leftStackGain: GainNode | null = null;
  private rightStackGain: GainNode | null = null;
  private leftStackBleedGain: GainNode | null = null;
  private rightStackBleedGain: GainNode | null = null;
  private leftStackPanner: StereoPannerNode | null = null;
  private rightStackPanner: StereoPannerNode | null = null;
  private fieldAirBus: GainNode | null = null;
  private monitorBusGain: GainNode | null = null;

  // Authentic Open-Field PA Horn Voicing + 4-Tap Canopy & Distant Horizon Reflection Matrix
  private paHornMudCutFilter: BiquadFilterNode | null = null;
  private paHornPresenceFilter: BiquadFilterNode | null = null;
  private fieldGroundNotchFilter: BiquadFilterNode | null = null;
  private earlyDelayL: DelayNode | null = null;
  private earlyDelayR: DelayNode | null = null;
  private earlyDelayMid: DelayNode | null = null;
  private earlyDelayFar: DelayNode | null = null;
  private earlyCanopyPannerL: StereoPannerNode | null = null;
  private earlyCanopyPannerR: StereoPannerNode | null = null;
  private earlyCanopyFeedback: GainNode | null = null;
  private earlyCanopyGain: GainNode | null = null;
  private reverbHpFilter: BiquadFilterNode | null = null;
  private reverbToneFilter: BiquadFilterNode | null = null;
  private reverbSendGain: GainNode | null = null;
  private delayHpFilter: BiquadFilterNode | null = null;
  private delayToneFilter: BiquadFilterNode | null = null;
  private delayNodeL: DelayNode | null = null;
  private delayNodeR: DelayNode | null = null;
  private delayPannerL: StereoPannerNode | null = null;
  private delayPannerR: StereoPannerNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delaySendGain: GainNode | null = null;
  private fxReturnGain: GainNode | null = null;

  // Weather Rain & Thunder Audio (lazy-started only when rain/mendung + ambientAudioEnabled)
  private rainSourceNode: AudioBufferSourceNode | null = null;
  private rainGainNode: GainNode | null = null;
  private rainFilterNode: BiquadFilterNode | null = null;
  private currentWeather: WeatherMode = 'cerah';
  private ambientAudioEnabled = false;
  private nextBreezeAt = 2.0;

  // MP3 / Local Audio Player:
  // Dual-Layer Hardware-Accelerated Android Media3/MediaPlayer + WebAudio DSP Engine:
  // - Layer 1 (directAudioEl): Un-hijacked native <audio> streamed straight to Android hardware speaker
  //   (0% main-thread decode CPU, 0MB JS ArrayBuffer freeze, 100% immune to WebAudio suspension!)
  // - Layer 2 (dspAudioEl): Parallel synced <audio> routed via MediaElementAudioSourceNode into WebAudio
  //   DSP chain (Bass Horeg, Sub Octaver, Gema Lapangan, Pantulan Jauh, Stereo Wide, 3-Band/15-Band EQ & RTA)
  private decodedMp3Buffer: AudioBuffer | null = null;
  private mp3BufferSource: AudioBufferSourceNode | null = null;
  private mp3RawBytes: Uint8Array | null = null;
  private mp3Chunks: {
    sliceStartByte: number;
    endByte: number;
    sliceStartSec: number;
    chunkStartSec: number;
    chunkEndSec: number;
  }[] = [];
  private mp3UsesChunked = false;
  private chunkActiveIndex = 0;
  private chunkActiveSource: AudioBufferSourceNode | null = null;
  private chunkActiveGain: GainNode | null = null;
  private chunkActiveCtxStart = 0;
  private chunkActiveSongStartSec = 0;
  private chunkActiveSongEndSec = 0;
  private chunkNextScheduledIndex: number | null = null;
  private chunkNextScheduledSource: AudioBufferSourceNode | null = null;
  private chunkNextScheduledGain: GainNode | null = null;
  private chunkNextCtxStart = 0;
  private chunkNextSongStartSec = 0;
  private chunkNextSongEndSec = 0;
  private chunkPredecoded: {
    index: number;
    buffer: AudioBuffer;
    trimSec: number;
    playDurSec: number;
    songStartSec: number;
    songEndSec: number;
  } | null = null;
  private chunkPredecodingIdx: number | null = null;
  private chunkSchedulerTimer: number | null = null;
  private mp3OffsetSec = 0;
  private mp3StartedCtxTime = 0;
  private mp3DurationSec = 0;
  private mp3LoadToken = 0;
  private mp3IsDecoding = false;
  private mp3UsesDirectElement = true;
  private directAudioEl: HTMLAudioElement | null = null;
  private dspAudioEl: HTMLAudioElement | null = null;
  private dspMediaSourceNode: MediaElementAudioSourceNode | null = null;
  private dspSourceConnected = false;
  private dspAudioVerified = false;
  private dspHealthyTicks = 0;
  private dspZeroSignalTicks = 0;
  private dspPendingSeekSec: number | null = null;
  private directElementGesturePrimed = false;
  private globalGestureBound = false;
  private mp3Playlist: File[] = [];
  private mp3PlaylistIndex = 0;
  private currentMp3File: File | null = null;
  private directBlobRetried = false;
  private directTargetVolume = 0.96;
  private directDistAtten = 0.95;
  private mp3FileName: string | null = null;
  private mp3ObjectUrl: string | null = null;
  private mp3ErrorMessage: string | null = null;
  private audioUnlocked = false;
  private pendingPlayRetry = false;
  private onMp3ReadyCallback: ((state: Mp3TrackState, error: string | null) => void) | null = null;

  private masterAnalyser: AnalyserNode | null = null;
  private fftData: Uint8Array<ArrayBuffer> = new Uint8Array(64);
  private masterTimeData: Float32Array<ArrayBuffer> = new Float32Array(128);
  private noiseBuffer: AudioBuffer | null = null;
  private paramCache = new WeakMap<AudioParam, number>();
  private lastFftSampleMs = 0;
  private cachedChannelMeters: number[] = [];
  private cachedMasterVuL = 0;
  private cachedMasterVuR = 0;
  private cachedSubBassEnergy = 0;
  private visibilityListenerBound = false;

  // Built-in Cek Sound V20 Pro Patterns (plays through channels 0..6 when active)
  private cekLoopTimer: number | null = null;
  private cekBeatIndex = 0;
  private cekActive = false;
  private cekPattern: CekSoundPattern = 'battle_bass';
  private cekSweepStep = 0;
  private cachedStereoWidth = 1.0;
  private cachedSubOctaver = 0.0;

  // Truck Diesel Engine Audio
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  // Genset 150 kVA Silent Diesel Audio (distance-attenuated)
  private gensetOsc: OscillatorNode | null = null;
  private gensetSubOsc: OscillatorNode | null = null;
  private gensetGain: GainNode | null = null;
  private gensetAudioEnabled = false;
  private gensetHardwareOn = true;

  // Current spatial listener & room-door state
  private listenerPos = { x: 0, y: 1.65, z: 5.2 };
  private listenerYaw = 0;
  private studioDoorOpen = true;
  private gudangDoorOpen = true;
  private lastAcousticZone:
    | 'studio_hall'
    | 'studio_stage'
    | 'studio_rear'
    | 'outside_open'
    | 'outside_closed'
    | 'gudang'
    | 'rumah'
    | null = null;

  // Real Electrical Grid, Voltage Sag, Amp Thermal/Clip Protect & MCB Simulation
  private sagMasterGain: GainNode | null = null;
  private noiseGateGain: GainNode | null = null;
  private busCompressor: DynamicsCompressorNode | null = null;
  private safetyLimiter: DynamicsCompressorNode | null = null;
  private softClipGuard: WaveShaperNode | null = null;
  private masterHeadroomGain: GainNode | null = null;
  private baseSubPreSpatial = 0;
  private baseMidHighPreSpatial = 0;
  private baseMonTargetGain = 0;
  private activeSubTargetGain = 0;
  private activeMidHighTargetGain = 0;
  private cachedSpeakonL = true;
  private cachedSpeakonR = true;
  private cachedMasterL = 0.75;
  private cachedMasterR = 0.75;
  private cachedFxReverb = 0.42;
  private cachedFxDelay = 0.28;
  private cachedFxReturn = 1.0;
  private cachedGateThreshold = 0;
  private wasPlayingBeforeHide = false;
  private lastSpatialUpdateMs = 0;
  private lastSpatialPos = { x: 999, z: 999, yaw: 999 };
  private lastGridTickMs = 0;
  private overloadAccumSec = 0;
  private ampClipAccumSec: Record<string, number> = {};
  private ampProtectRemainSec: Record<string, number> = {};
  private servicedCoolingMap: Record<string, boolean> = {};
  private powerGrid: PowerGridTelemetry = {
    voltage: 224,
    freqHz: 50.0,
    loadWatts: 480,
    loadAmps: 2.1,
    loadPercent: 3,
    mcbTripped: false,
    protectCount: 0,
    overloadWarning: false,
  };

  private lastSyncArgs: Parameters<LiveSoundEngine['syncState']> | null = null;

  private setParamSmooth(
    param: AudioParam | null | undefined,
    value: number,
    tau: number
  ): void {
    if (!this.ctx || !param || !Number.isFinite(value)) return;
    const prev = this.paramCache.get(param);
    if (prev !== undefined && Math.abs(prev - value) < 0.0006) return;
    this.paramCache.set(param, value);
    if (this.ctx.state !== 'running') {
      try {
        param.cancelScheduledValues(this.ctx.currentTime);
        param.value = value;
      } catch {
        // Ignore transient param set error
      }
      return;
    }
    param.setTargetAtTime(value, this.ctx.currentTime, tau);
  }

  public isContextRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public hasPendingPlayRetry(): boolean {
    return this.pendingPlayRetry;
  }

  public primeHardwareAudioOnGesture(): void {
    this.setupDirectAudioElement();
    if (!this.directAudioEl) return;

    // Case A: An MP3 is already loaded and waiting/playing -> synchronously trigger .play() inside the user gesture!
    if (this.mp3FileName && (this.pendingPlayRetry || this.isPlaying)) {
      this.pendingPlayRetry = false;
      this.isPlaying = true;
      this.directAudioEl.muted = false;
      this.syncDirectAudioVolume();
      if (this.directAudioEl.paused) {
        this.directAudioEl
          .play()
          .then(() => {
            this.directElementGesturePrimed = true;
            this.pendingPlayRetry = false;
            this.syncDspAudioCompanion(true);
            this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
          })
          .catch(() => {
            this.pendingPlayRetry = true;
          });
      } else {
        this.syncDspAudioCompanion(true);
      }
      return;
    }

    // Case B: No MP3 loaded yet (e.g., user just tapped "Pilih MP3" or touched the screen) ->
    // Pre-unlock the HTMLAudioElement with a 44-byte silent WAV data URI BEFORE Android DocumentsUI opens!
    if (!this.directElementGesturePrimed && !this.mp3FileName) {
      const SILENT_WAV =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      try {
        this.directAudioEl.muted = true;
        this.directAudioEl.src = SILENT_WAV;
        const p = this.directAudioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.directElementGesturePrimed = true;
            if (!this.mp3FileName && this.directAudioEl) {
              this.directAudioEl.pause();
              this.directAudioEl.muted = false;
            }
          }).catch(() => {});
        }
        if (this.dspAudioEl) {
          this.dspAudioEl.muted = true;
          this.dspAudioEl.src = SILENT_WAV;
          const p2 = this.dspAudioEl.play();
          if (p2 && typeof p2.then === 'function') {
            p2.then(() => {
              if (!this.mp3FileName && this.dspAudioEl) {
                this.dspAudioEl.pause();
                this.dspAudioEl.muted = false;
              }
            }).catch(() => {});
          }
        }
      } catch {
        // Ignore silent pre-prime error
      }
    }
  }

  private bindGlobalGestureUnlock(): void {
    if (this.globalGestureBound || typeof window === 'undefined') return;
    this.globalGestureBound = true;
    const onUserGesture = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.primeHardwareAudioOnGesture();
    };
    window.addEventListener('pointerdown', onUserGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onUserGesture, { capture: true, passive: true });
    window.addEventListener('click', onUserGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onUserGesture, { capture: true, passive: true });
  }

  public async unlock(): Promise<void> {
    this.bindGlobalGestureUnlock();
    // CRITICAL FOR ANDROID/iOS: Synchronously trigger direct <audio>.play() and ctx.resume() BEFORE any await
    // so mobile browsers never drop the user-gesture activation token across a microtask.
    this.primeHardwareAudioOnGesture();

    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    const resumePromise =
      this.ctx.state !== 'running' ? this.ctx.resume().catch(() => {}) : Promise.resolve();

    if (!this.audioUnlocked) {
      try {
        const silentBuf = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
        const silentSrc = this.ctx.createBufferSource();
        silentSrc.buffer = silentBuf;
        silentSrc.connect(this.ctx.destination);
        silentSrc.start(0);
        if (this.ctx.state === 'running') {
          this.audioUnlocked = true;
        }
      } catch {
        // Ignore silent prime error
      }
    }

    await resumePromise;

    if (this.ctx.state === 'running') {
      this.audioUnlocked = true;
      this.ensureDspCompanionConnected();
      if (this.pendingPlayRetry && this.mp3FileName) {
        this.pendingPlayRetry = false;
        this.setPlaying(true);
        this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
      } else if (this.isPlaying && this.mp3FileName) {
        this.syncDirectAudioVolume();
        this.syncDspAudioCompanion(true);
      }
    }
  }

  public init(): void {
    this.bindGlobalGestureUnlock();
    this.setupDirectAudioElement();
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    try {
      this.ctx = new AudioCtx({ latencyHint: 'playback' });
    } catch {
      this.ctx = new AudioCtx();
    }

    // Auto-resume AudioContext if Android/iOS briefly suspends audio focus while MP3/Cek Sound is playing
    this.ctx.addEventListener?.('statechange', () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'running') {
        this.audioUnlocked = true;
        this.ensureDspCompanionConnected();
        this.syncDirectAudioVolume();
        if (this.isPlaying && this.mp3FileName) {
          this.syncDspAudioCompanion(true);
        }
        if (this.pendingPlayRetry && this.mp3FileName && this.directAudioEl && this.directAudioEl.paused) {
          this.pendingPlayRetry = false;
          this.isPlaying = true;
          this.syncDirectAudioVolume();
          this.directAudioEl.play().catch(() => {
            this.pendingPlayRetry = true;
          });
          this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
        }
      } else if (
        this.ctx.state === 'suspended' &&
        (this.isPlaying || this.cekActive || this.pendingPlayRetry) &&
        !document.hidden
      ) {
        this.ctx.resume().catch(() => {});
      }
    });

    if (!this.visibilityListenerBound && typeof document !== 'undefined') {
      this.visibilityListenerBound = true;
      const handleVisibilityOrFocus = () => {
        if (document.hidden) {
          this.wasPlayingBeforeHide = this.isPlaying;
          return;
        }
        const shouldResume = this.isPlaying || this.wasPlayingBeforeHide || this.pendingPlayRetry;
        if (this.ctx && this.ctx.state === 'suspended' && (shouldResume || this.cekActive)) {
          this.ctx.resume().catch(() => {});
        }
        if (this.directAudioEl && this.directAudioEl.paused && this.mp3FileName && shouldResume) {
          this.wasPlayingBeforeHide = false;
          this.syncDirectAudioVolume();
          this.directAudioEl
            .play()
            .then(() => {
              this.pendingPlayRetry = false;
              this.isPlaying = true;
              this.syncDspAudioCompanion(true);
              this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
            })
            .catch(() => {
              this.pendingPlayRetry = true;
            });
        } else if (this.isPlaying && this.mp3FileName) {
          this.syncDirectAudioVolume();
          this.syncDspAudioCompanion(true);
        }
      };
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
      window.addEventListener('focus', handleVisibilityOrFocus);
      window.addEventListener('pageshow', handleVisibilityOrFocus);
    }

    const sampleRate = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sampleRate * 3, sampleRate);
    const output = this.noiseBuffer.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < sampleRate * 3; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    // Pre-DSP Master Sum -> Klark Teknik 15-Band Graphic EQ Chain (explicit stereo prevents mono MP3 silence on R stack)
    this.preDspSumGain = this.ctx.createGain();
    this.preDspSumGain.channelCount = 2;
    this.preDspSumGain.channelCountMode = 'explicit';
    this.preDspSumGain.channelInterpretation = 'speakers';
    this.preDspSumGain.gain.value = 1.0;

    this.geqFilters = GEQ_FREQUENCIES.map((freq) => {
      const f = this.ctx!.createBiquadFilter();
      f.type = 'peaking';
      f.frequency.value = freq;
      f.Q.value = 2.6;
      f.gain.value = 0;
      return f;
    });

    // Subsonic HPF Guard (28-55 Hz) -> True 0 dB Flat Linkwitz-Riley LR2 Crossover (Q = 0.50 + phase-aligned MidHigh invert)
    this.subSonicHpfFilter = this.ctx.createBiquadFilter();
    this.subSonicHpfFilter.type = 'highpass';
    this.subSonicHpfFilter.frequency.value = 32;
    this.subSonicHpfFilter.Q.value = 0.707;

    this.subBassFilter = this.ctx.createBiquadFilter();
    this.subBassFilter.type = 'lowpass';
    this.subBassFilter.frequency.value = 100;
    this.subBassFilter.Q.value = 0.5;

    this.subHoregPeaking = this.ctx.createBiquadFilter();
    this.subHoregPeaking.type = 'peaking';
    this.subHoregPeaking.frequency.value = 54;
    this.subHoregPeaking.Q.value = 0.85;
    this.subHoregPeaking.gain.value = 0;

    // Parallel Warm Sub-Harmonic Saturator Path (Sub Octaver -> deep 38-55 Hz glerr weight!)
    this.subOctaveFilter = this.ctx.createBiquadFilter();
    this.subOctaveFilter.type = 'lowpass';
    this.subOctaveFilter.frequency.value = 58;
    this.subOctaveFilter.Q.value = 0.75;

    this.subOctaveShaper = this.ctx.createWaveShaper();
    const subLen = 512;
    const subCurve = new Float32Array(subLen);
    for (let i = 0; i < subLen; i++) {
      const x = (i * 2) / (subLen - 1) - 1;
      // Gentle asymmetric 2nd-order sub-harmonic thickness + warmth (0% harsh fuzz)
      subCurve[i] = Math.tanh(x * 1.9 + x * x * 0.32) * 0.75;
    }
    this.subOctaveShaper.curve = subCurve;
    this.subOctaveShaper.oversample = 'none';

    this.subOctaveGain = this.ctx.createGain();
    this.subOctaveGain.gain.value = 0.25;

    this.subGainNode = this.ctx.createGain();
    this.subGainNode.gain.value = 1.0;

    // Mid-High Horn Array LR2 Highpass + Mid/Horn Split Trim + Polarity Invert (-1) + Spatial Directivity Filter
    this.midHighFilter = this.ctx.createBiquadFilter();
    this.midHighFilter.type = 'highpass';
    this.midHighFilter.frequency.value = 100;
    this.midHighFilter.Q.value = 0.5;

    this.midHornTrimFilter = this.ctx.createBiquadFilter();
    this.midHornTrimFilter.type = 'lowshelf';
    this.midHornTrimFilter.frequency.value = 1400;
    this.midHornTrimFilter.gain.value = 0;

    this.highHornTrimFilter = this.ctx.createBiquadFilter();
    this.highHornTrimFilter.type = 'highshelf';
    this.highHornTrimFilter.frequency.value = 1400;
    this.highHornTrimFilter.gain.value = 0;

    this.midHighInvertGain = this.ctx.createGain();
    this.midHighInvertGain.gain.value = -1.0;

    this.acousticDirectivityFilter = this.ctx.createBiquadFilter();
    this.acousticDirectivityFilter.type = 'lowpass';
    this.acousticDirectivityFilter.frequency.value = 18500;

    this.midHighGainNode = this.ctx.createGain();
    this.midHighGainNode.gain.value = 1.0;

    this.monitorBusGain = this.ctx.createGain();
    this.monitorBusGain.gain.value = 0.04;

    // Clean Series Stereo EQ Bus for MP3 Playback (0.72 = punchy loud FOH level protected by limiter & soft-clip guard)
    this.mp3PreGain = this.ctx.createGain();
    this.mp3PreGain.gain.value = 0.74;

    this.mp3EqLow = this.ctx.createBiquadFilter();
    this.mp3EqLow.type = 'lowshelf';
    this.mp3EqLow.frequency.value = 95;
    this.mp3EqLow.gain.value = 0;

    this.mp3EqLowMid = this.ctx.createBiquadFilter();
    this.mp3EqLowMid.type = 'peaking';
    this.mp3EqLowMid.frequency.value = 340;
    this.mp3EqLowMid.Q.value = 0.65;
    this.mp3EqLowMid.gain.value = 0;

    this.mp3EqMid = this.ctx.createBiquadFilter();
    this.mp3EqMid.type = 'peaking';
    this.mp3EqMid.frequency.value = 1350;
    this.mp3EqMid.Q.value = 0.65;
    this.mp3EqMid.gain.value = 0;

    this.mp3EqHigh = this.ctx.createBiquadFilter();
    this.mp3EqHigh.type = 'highshelf';
    this.mp3EqHigh.frequency.value = 5500;
    this.mp3EqHigh.gain.value = 0;

    this.mp3PanNode = this.ctx.createStereoPanner();
    this.mp3PanNode.pan.value = 0;

    this.mp3MixGain = this.ctx.createGain();
    this.mp3MixGain.gain.value = 1.0;

    this.mp3MonSendGain = this.ctx.createGain();
    this.mp3MonSendGain.gain.value = 0.25;

    this.mp3PreGain.connect(this.mp3EqLow);
    this.mp3EqLow.connect(this.mp3EqLowMid);
    this.mp3EqLowMid.connect(this.mp3EqMid);
    this.mp3EqMid.connect(this.mp3EqHigh);
    this.mp3EqHigh.connect(this.mp3PanNode);
    this.mp3PanNode.connect(this.mp3MixGain);
    this.mp3MixGain.connect(this.preDspSumGain);
    this.mp3MixGain.connect(this.mp3MonSendGain);
    this.mp3MonSendGain.connect(this.monitorBusGain);

    // Dynamic GEQ bypass on initial load (all bands flat 0 dB -> skip 15 serial biquads!)
    this.geqBypassed = true;
    this.preDspSumGain.connect(this.subSonicHpfFilter);
    this.preDspSumGain.connect(this.midHighFilter);

    // Master Analyser
    this.masterAnalyser = this.ctx.createAnalyser();
    this.masterAnalyser.fftSize = 128;
    this.masterAnalyser.smoothingTimeConstant = 0.78;
    this.fftData = new Uint8Array(this.masterAnalyser.frequencyBinCount);
    this.masterTimeData = new Float32Array(this.masterAnalyser.fftSize);

    // Authentic Outdoor Line-Array PA Horn Voicing + Open-Grass Ground-Bounce Clarity
    this.paHornMudCutFilter = this.ctx.createBiquadFilter();
    this.paHornMudCutFilter.type = 'peaking';
    this.paHornMudCutFilter.frequency.value = 235;
    this.paHornMudCutFilter.Q.value = 0.9;
    this.paHornMudCutFilter.gain.value = -1.2;

    this.paHornPresenceFilter = this.ctx.createBiquadFilter();
    this.paHornPresenceFilter.type = 'peaking';
    this.paHornPresenceFilter.frequency.value = 2750;
    this.paHornPresenceFilter.Q.value = 0.85;
    this.paHornPresenceFilter.gain.value = 1.6;

    this.fieldGroundNotchFilter = this.ctx.createBiquadFilter();
    this.fieldGroundNotchFilter.type = 'peaking';
    this.fieldGroundNotchFilter.frequency.value = 325;
    this.fieldGroundNotchFilter.Q.value = 1.15;
    this.fieldGroundNotchFilter.gain.value = -0.6;

    // 4-Tap Open-Field Stage Canopy & Grass-Field Horizon Reflection Network (distinct live outdoor bloom!)
    this.reverbHpFilter = this.ctx.createBiquadFilter();
    this.reverbHpFilter.type = 'highpass';
    this.reverbHpFilter.frequency.value = 185;
    this.reverbToneFilter = this.ctx.createBiquadFilter();
    this.reverbToneFilter.type = 'lowpass';
    this.reverbToneFilter.frequency.value = 3450;
    this.earlyDelayL = this.ctx.createDelay(0.6);
    this.earlyDelayL.delayTime.value = 0.052;
    this.earlyDelayR = this.ctx.createDelay(0.6);
    this.earlyDelayR.delayTime.value = 0.094;
    this.earlyDelayMid = this.ctx.createDelay(0.6);
    this.earlyDelayMid.delayTime.value = 0.158;
    this.earlyDelayFar = this.ctx.createDelay(0.6);
    this.earlyDelayFar.delayTime.value = 0.246;
    this.earlyCanopyPannerL = this.ctx.createStereoPanner();
    this.earlyCanopyPannerL.pan.value = -0.78;
    this.earlyCanopyPannerR = this.ctx.createStereoPanner();
    this.earlyCanopyPannerR.pan.value = 0.78;
    this.earlyCanopyFeedback = this.ctx.createGain();
    this.earlyCanopyFeedback.gain.value = 0.34;
    this.earlyCanopyGain = this.ctx.createGain();
    this.earlyCanopyGain.gain.value = 0.62;
    this.reverbSendGain = this.ctx.createGain();
    this.reverbSendGain.gain.value = 0.48;

    // Distant Open-Field Tree-Line & Kampung Houses Ping-Pong Echo (warm air-absorbed cross-stereo repeats)
    this.delayHpFilter = this.ctx.createBiquadFilter();
    this.delayHpFilter.type = 'highpass';
    this.delayHpFilter.frequency.value = 240;
    this.delayToneFilter = this.ctx.createBiquadFilter();
    this.delayToneFilter.type = 'lowpass';
    this.delayToneFilter.frequency.value = 2350;
    this.delayNodeL = this.ctx.createDelay(1.0);
    this.delayNodeL.delayTime.value = 0.215;
    this.delayNodeR = this.ctx.createDelay(1.0);
    this.delayNodeR.delayTime.value = 0.345;
    this.delayPannerL = this.ctx.createStereoPanner();
    this.delayPannerL.pan.value = -0.84;
    this.delayPannerR = this.ctx.createStereoPanner();
    this.delayPannerR.pan.value = 0.84;
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.36;
    this.delaySendGain = this.ctx.createGain();
    this.delaySendGain.gain.value = 0.32;

    this.delayHpFilter.connect(this.delayToneFilter);
    this.delayToneFilter.connect(this.delayNodeL);
    this.delayNodeL.connect(this.delayNodeR);
    this.delayNodeR.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNodeL);

    // True Stereo Dual PA Stack Acoustic Matrix (Left & Right stage arrays + dynamic Stereo Wide control)
    this.midHighSplitter = this.ctx.createChannelSplitter(2);
    this.leftStackGain = this.ctx.createGain();
    this.leftStackGain.gain.value = 1.0;
    this.rightStackGain = this.ctx.createGain();
    this.rightStackGain.gain.value = 1.0;
    this.leftStackBleedGain = this.ctx.createGain();
    this.leftStackBleedGain.gain.value = 0.10;
    this.rightStackBleedGain = this.ctx.createGain();
    this.rightStackBleedGain.gain.value = 0.10;
    this.leftStackPanner = this.ctx.createStereoPanner();
    this.leftStackPanner.pan.value = -0.62;
    this.rightStackPanner = this.ctx.createStereoPanner();
    this.rightStackPanner.pan.value = 0.62;
    this.fieldAirBus = this.ctx.createGain();
    this.fieldAirBus.gain.value = 1.0;

    // Master FX Return Gain (controls wet level of both Reverb + Slapback Delay)
    this.fxReturnGain = this.ctx.createGain();
    this.fxReturnGain.gain.value = 1.0;

    // Master Dynamics Chain: Power/Sag Gate -> Noise Gate -> Bus Compressor -> Brickwall Limiter -> Soft-Clip Guard
    this.sagMasterGain = this.ctx.createGain();
    this.sagMasterGain.gain.value = 1.0;

    this.noiseGateGain = this.ctx.createGain();
    this.noiseGateGain.gain.value = 1.0;

    this.busCompressor = this.ctx.createDynamicsCompressor();
    this.busCompressor.threshold.value = -14.0;
    this.busCompressor.knee.value = 6.0;
    this.busCompressor.ratio.value = 3.0;
    this.busCompressor.attack.value = 0.012;
    this.busCompressor.release.value = 0.16;

    this.safetyLimiter = this.ctx.createDynamicsCompressor();
    this.safetyLimiter.threshold.value = -1.5;
    this.safetyLimiter.knee.value = 4.0;
    this.safetyLimiter.ratio.value = 20.0;
    this.safetyLimiter.attack.value = 0.002;
    this.safetyLimiter.release.value = 0.12;

    this.softClipGuard = this.ctx.createWaveShaper();
    const curveLen = 1024;
    const curve = new Float32Array(curveLen);
    for (let i = 0; i < curveLen; i++) {
      const x = (i * 2) / (curveLen - 1) - 1;
      const absX = Math.abs(x);
      if (absX <= 0.88) {
        curve[i] = x;
      } else {
        const excess = (absX - 0.88) / 0.12;
        curve[i] = Math.sign(x) * (0.88 + 0.09 * Math.tanh(excess));
      }
    }
    this.softClipGuard.curve = curve;
    this.softClipGuard.oversample = 'none';

    this.masterHeadroomGain = this.ctx.createGain();
    this.masterHeadroomGain.gain.value = 0.96;

    this.subSonicHpfFilter.connect(this.subBassFilter);
    this.subBassFilter.connect(this.subHoregPeaking);
    this.subHoregPeaking.connect(this.subGainNode);
    // Parallel Sub-Harmonic Weight Path
    this.subBassFilter.connect(this.subOctaveFilter);
    this.subOctaveFilter.connect(this.subOctaveShaper);
    this.subOctaveShaper.connect(this.subOctaveGain);
    this.subOctaveGain.connect(this.subGainNode);

    this.midHighFilter.connect(this.midHornTrimFilter);
    this.midHornTrimFilter.connect(this.highHornTrimFilter);
    this.highHornTrimFilter.connect(this.paHornMudCutFilter);
    this.paHornMudCutFilter.connect(this.paHornPresenceFilter);
    this.paHornPresenceFilter.connect(this.fieldGroundNotchFilter);
    this.fieldGroundNotchFilter.connect(this.midHighInvertGain);
    this.midHighInvertGain.connect(this.acousticDirectivityFilter);
    this.acousticDirectivityFilter.connect(this.midHighGainNode);

    this.midHighGainNode.connect(this.midHighSplitter);
    this.midHighSplitter.connect(this.leftStackGain, 0);
    this.midHighSplitter.connect(this.rightStackBleedGain, 1);
    this.midHighSplitter.connect(this.rightStackGain, 1);
    this.midHighSplitter.connect(this.leftStackBleedGain, 0);

    this.leftStackGain.connect(this.leftStackPanner);
    this.rightStackBleedGain.connect(this.leftStackPanner);
    this.rightStackGain.connect(this.rightStackPanner);
    this.leftStackBleedGain.connect(this.rightStackPanner);

    this.leftStackPanner.connect(this.fieldAirBus);
    this.rightStackPanner.connect(this.fieldAirBus);

    // 4-Tap Open-Field Canopy & Horizon Reflection Loop
    this.fieldAirBus.connect(this.reverbSendGain);
    this.reverbSendGain.connect(this.reverbHpFilter);
    this.reverbHpFilter.connect(this.reverbToneFilter);
    this.reverbToneFilter.connect(this.earlyDelayL);
    this.reverbToneFilter.connect(this.earlyDelayR);
    this.reverbToneFilter.connect(this.earlyDelayMid);
    this.reverbToneFilter.connect(this.earlyDelayFar);
    this.earlyDelayFar.connect(this.earlyCanopyFeedback);
    this.earlyCanopyFeedback.connect(this.earlyDelayL);
    this.earlyDelayL.connect(this.earlyCanopyPannerL);
    this.earlyDelayR.connect(this.earlyCanopyPannerR);
    this.earlyCanopyPannerL.connect(this.earlyCanopyGain);
    this.earlyCanopyPannerR.connect(this.earlyCanopyGain);
    this.earlyDelayMid.connect(this.earlyCanopyGain);
    this.earlyDelayFar.connect(this.earlyCanopyGain);
    this.earlyCanopyGain.connect(this.fxReturnGain);

    // Distant Open-Field Horizon Slapback Echo
    this.fieldAirBus.connect(this.delaySendGain);
    this.delaySendGain.connect(this.delayHpFilter);
    this.delayNodeL.connect(this.delayPannerL);
    this.delayNodeR.connect(this.delayPannerR);
    this.delayPannerL.connect(this.fxReturnGain);
    this.delayPannerR.connect(this.fxReturnGain);
    this.fxReturnGain.connect(this.sagMasterGain);

    this.subGainNode.connect(this.sagMasterGain);
    this.fieldAirBus.connect(this.sagMasterGain);
    this.monitorBusGain.connect(this.sagMasterGain);

    this.sagMasterGain.connect(this.noiseGateGain);
    this.noiseGateGain.connect(this.busCompressor);
    this.busCompressor.connect(this.safetyLimiter);
    this.safetyLimiter.connect(this.softClipGuard);
    this.softClipGuard.connect(this.masterHeadroomGain);
    this.masterHeadroomGain.connect(this.masterAnalyser);
    this.masterAnalyser.connect(this.ctx.destination);

    // Channel strip synth nodes are built lazily when Cek Sound is activated
    this.channelNodes = [];

    // Immediately apply cached mixer/DSP/rack state if syncState was called before AudioContext initialized
    if (this.lastSyncArgs) {
      this.syncState(...this.lastSyncArgs);
    }
  }

  private ensureChannelNodes(): void {
    if (!this.ctx || !this.preDspSumGain || !this.monitorBusGain || this.channelNodes.length > 0) {
      return;
    }
    for (let i = 0; i < 8; i++) {
      const inputGain = this.ctx.createGain();

      const lowFilter = this.ctx.createBiquadFilter();
      lowFilter.type = 'lowshelf';
      lowFilter.frequency.value = 90;

      const midFilter = this.ctx.createBiquadFilter();
      midFilter.type = 'peaking';
      midFilter.frequency.value = 1100;
      midFilter.Q.value = 1.0;

      const highFilter = this.ctx.createBiquadFilter();
      highFilter.type = 'highshelf';
      highFilter.frequency.value = 5500;

      const panner = this.ctx.createStereoPanner();
      const faderGain = this.ctx.createGain();
      const monSendGain = this.ctx.createGain();

      inputGain.connect(lowFilter);
      lowFilter.connect(midFilter);
      midFilter.connect(highFilter);
      highFilter.connect(panner);
      panner.connect(faderGain);

      faderGain.connect(this.preDspSumGain);

      highFilter.connect(monSendGain);
      monSendGain.connect(this.monitorBusGain);

      this.channelNodes.push({
        inputGain,
        lowFilter,
        midFilter,
        highFilter,
        panner,
        faderGain,
        monSendGain,
      });
    }
    if (this.lastSyncArgs) {
      this.syncState(...this.lastSyncArgs);
    }
  }

  private inferAudioMimeType(file: File): string {
    const raw = (file.type || '').trim().toLowerCase();
    if (raw && raw.startsWith('audio/') && raw !== 'audio/mp3') {
      return raw;
    }
    const lower = (file.name || '').toLowerCase();
    if (lower.endsWith('.wav')) return 'audio/wav';
    if (lower.endsWith('.m4a') || lower.endsWith('.mp4')) return 'audio/mp4';
    if (lower.endsWith('.ogg') || lower.endsWith('.oga')) return 'audio/ogg';
    if (lower.endsWith('.aac')) return 'audio/aac';
    if (lower.endsWith('.flac')) return 'audio/flac';
    return 'audio/mpeg';
  }

  private ensureDspCompanionConnected(): void {
    if (this.dspSourceConnected || !this.ctx || !this.mp3PreGain || !this.dspAudioEl) return;
    try {
      if (!this.dspMediaSourceNode) {
        this.dspMediaSourceNode = this.ctx.createMediaElementSource(this.dspAudioEl);
      }
      this.dspMediaSourceNode.connect(this.mp3PreGain);
      this.dspSourceConnected = true;
    } catch {
      // Ignore if MediaElementSource already created or unsupported on legacy WebView
    }
  }

  private syncDspAudioCompanion(shouldPlay: boolean, seekSec?: number): void {
    if (!this.dspAudioEl || !this.directAudioEl || !this.mp3ObjectUrl) return;
    if (shouldPlay && !this.ctx) {
      this.init();
    }
    if (shouldPlay && this.ctx && this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.isPlaying && this.directAudioEl && !this.directAudioEl.paused) {
            this.syncDspAudioCompanion(true, seekSec);
          }
        })
        .catch(() => {});
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running') {
      if (!this.dspAudioEl.paused) {
        this.dspAudioEl.pause();
      }
      return;
    }
    this.ensureDspCompanionConnected();
    if (!this.dspSourceConnected) return;

    if (this.dspAudioEl.src !== this.directAudioEl.src && this.directAudioEl.src) {
      this.dspPendingSeekSec =
        typeof seekSec === 'number' && Number.isFinite(seekSec)
          ? seekSec
          : this.directAudioEl.currentTime || 0;
      this.dspAudioEl.src = this.directAudioEl.src;
      this.dspAudioEl.load();
    }
    this.dspAudioEl.muted = false;
    this.dspAudioEl.volume = 1.0;

    const targetSeek =
      typeof seekSec === 'number' && Number.isFinite(seekSec)
        ? seekSec
        : Math.abs((this.dspAudioEl.currentTime || 0) - (this.directAudioEl.currentTime || 0)) > 0.12
          ? this.directAudioEl.currentTime || 0
          : null;

    if (targetSeek !== null) {
      if (this.dspAudioEl.readyState >= 1) {
        try {
          this.dspAudioEl.currentTime = targetSeek;
          this.dspPendingSeekSec = null;
        } catch {
          this.dspPendingSeekSec = targetSeek;
        }
      } else {
        this.dspPendingSeekSec = targetSeek;
      }
    }

    if (shouldPlay && this.isPlaying && !this.directAudioEl.paused) {
      if (this.dspAudioEl.paused) {
        this.dspAudioEl.play().catch(() => {});
      }
    } else if (!this.dspAudioEl.paused) {
      this.dspAudioEl.pause();
    }
  }

  private setupDirectAudioElement(): void {
    if (this.directAudioEl) return;
    const createHiddenAudio = (): HTMLAudioElement => {
      const a = document.createElement('audio');
      a.loop = false;
      a.preload = 'auto';
      a.muted = false;
      a.style.display = 'none';
      (a as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      a.setAttribute('playsinline', '');
      a.setAttribute('webkit-playsinline', '');
      if ('preservesPitch' in a) {
        (a as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
      }
      return a;
    };

    const el = createHiddenAudio();
    const dspEl = createHiddenAudio();
    el.volume = 0.96;
    dspEl.volume = 1.0;

    const syncDspOnReady = () => {
      if (!this.dspAudioEl || !this.mp3FileName) return;
      const desiredTime =
        this.dspPendingSeekSec !== null
          ? this.dspPendingSeekSec
          : this.directAudioEl && this.directAudioEl.currentTime > 0.08
            ? this.directAudioEl.currentTime
            : null;
      if (desiredTime !== null && Number.isFinite(desiredTime)) {
        try {
          const dur = this.dspAudioEl.duration;
          this.dspAudioEl.currentTime =
            dur && Number.isFinite(dur) ? Math.min(Math.max(0, desiredTime), Math.max(0, dur - 0.05)) : Math.max(0, desiredTime);
          this.dspPendingSeekSec = null;
        } catch {
          // Will resync in telemetry loop
        }
      }
      if (
        this.isPlaying &&
        this.directAudioEl &&
        !this.directAudioEl.paused &&
        this.ctx?.state === 'running' &&
        this.dspSourceConnected &&
        this.dspAudioEl.paused
      ) {
        this.dspAudioEl.play().catch(() => {});
      }
    };
    dspEl.onloadedmetadata = syncDspOnReady;
    dspEl.oncanplay = syncDspOnReady;

    el.onended = () => {
      if (!this.mp3FileName) return;
      if (this.mp3Playlist.length > 1) {
        this.nextMp3();
      } else {
        try {
          el.currentTime = 0;
          el.play().catch(() => {});
          this.syncDspAudioCompanion(true, 0);
        } catch {
          // Ignore loop restart error
        }
      }
    };

    el.onplay = () => {
      this.directElementGesturePrimed = true;
      this.pendingPlayRetry = false;
      this.syncDirectAudioVolume();
      this.syncDspAudioCompanion(true);
    };

    el.onpause = () => {
      if (this.dspAudioEl && !this.dspAudioEl.paused) {
        this.dspAudioEl.pause();
      }
    };

    el.onloadedmetadata = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        this.mp3DurationSec = el.duration;
        this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
      }
    };

    el.onerror = () => {
      if (!this.mp3FileName || !this.currentMp3File) return;
      // Android WebView scoped-storage File fallback: copy raw bytes into a fresh in-memory Blob once
      if (!this.directBlobRetried && this.currentMp3File) {
        this.directBlobRetried = true;
        const retryToken = this.mp3LoadToken;
        const srcFile = this.currentMp3File;
        this.readFileBytesSafe(srcFile)
          .then((buf) => {
            if (retryToken !== this.mp3LoadToken || !this.directAudioEl) return;
            const cleanBlob = new Blob([buf], { type: this.inferAudioMimeType(srcFile) });
            if (this.mp3ObjectUrl) {
              URL.revokeObjectURL(this.mp3ObjectUrl);
            }
            this.mp3ObjectUrl = URL.createObjectURL(cleanBlob);
            this.directAudioEl.muted = false;
            this.directAudioEl.src = this.mp3ObjectUrl;
            this.directAudioEl.load();
            if (this.dspAudioEl) {
              this.dspAudioEl.src = this.mp3ObjectUrl;
              this.dspAudioEl.load();
            }
            this.syncDirectAudioVolume();
            if (this.isPlaying) {
              this.directAudioEl
                .play()
                .then(() => {
                  if (retryToken === this.mp3LoadToken) {
                    this.directElementGesturePrimed = true;
                    this.pendingPlayRetry = false;
                    this.mp3ErrorMessage = null;
                    this.syncDspAudioCompanion(true);
                    this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
                  }
                })
                .catch(() => {
                  if (retryToken === this.mp3LoadToken) {
                    this.pendingPlayRetry = true;
                    this.onMp3ReadyCallback?.(
                      this.getMp3State(),
                      'Tap layar atau tombol Putar sekali lagi untuk memulai audio'
                    );
                  }
                });
            }
          })
          .catch(() => {
            if (retryToken !== this.mp3LoadToken) return;
            this.mp3IsDecoding = false;
            this.isPlaying = false;
            this.mp3ErrorMessage = 'File audio tidak bisa dibaca — pilih file MP3/WAV/M4A lain.';
            this.onMp3ReadyCallback?.(this.getMp3State(), this.mp3ErrorMessage);
          });
        return;
      }
      this.mp3IsDecoding = false;
      this.isPlaying = false;
      this.mp3ErrorMessage = 'Format audio tidak didukung perangkat ini — coba file MP3/WAV/M4A lain.';
      this.onMp3ReadyCallback?.(this.getMp3State(), this.mp3ErrorMessage);
    };

    if (typeof document !== 'undefined' && document.body) {
      document.body.appendChild(el);
      document.body.appendChild(dspEl);
    }
    this.directAudioEl = el;
    this.dspAudioEl = dspEl;
    this.ensureDspCompanionConnected();
  }

  private syncDirectAudioVolume(): void {
    if (!this.directAudioEl) return;
    let faderLevel = 0.96;
    if (this.lastSyncArgs) {
      const [
        channels,
        masterFaderL,
        masterFaderR,
        rackUnits,
        cables,
        ,
        mixerPowerOn,
        dsp,
        gensetOn,
      ] = this.lastSyncArgs;
      const avrOn =
        gensetOn &&
        (rackUnits.find((r) => r.id === 'avr_top')?.power ?? true) &&
        !this.powerGrid.mcbTripped;
      const dspUnitOn = rackUnits.find((r) => r.id === 'dsp_lms')?.power ?? true;
      const snakeConn = cables.find((c) => c.id === 'cable_snake_main')?.connected ?? true;
      const xlrConn = cables.find((c) => c.id === 'cable_xlr_rack')?.connected ?? true;
      const spkL = cables.find((c) => c.id === 'cable_speakon_left')?.connected ?? true;
      const spkR = cables.find((c) => c.id === 'cable_speakon_right')?.connected ?? true;
      const ampSub = rackUnits.find((r) => r.id === 'amp_sub');
      const ampMid = rackUnits.find((r) => r.id === 'amp_midhigh');
      const subOutActive =
        ampSub &&
        ampSub.power &&
        !ampSub.mutedA &&
        !ampSub.mutedB &&
        !ampSub.protect &&
        !(dsp?.subMute ?? false);
      const midOutActive =
        ampMid &&
        ampMid.power &&
        !ampMid.mutedA &&
        !ampMid.mutedB &&
        !ampMid.protect &&
        !(dsp?.midHighMute ?? false);
      const anyPaOutputActive = Boolean((subOutActive || midOutActive) && (spkL || spkR));

      if (
        !mixerPowerOn ||
        !avrOn ||
        !dspUnitOn ||
        !snakeConn ||
        !xlrConn ||
        !anyPaOutputActive ||
        (masterFaderL + masterFaderR) * 0.5 < 0.02
      ) {
        this.directTargetVolume = 0;
        this.directAudioEl.volume = 0;
        return;
      }
      const anySolo = channels.some((c) => c.solo);
      let activeSum = 0;
      let activeCnt = 0;
      for (const ch of channels) {
        if (!ch.mute && (!anySolo || ch.solo)) {
          activeSum += ch.fader;
          activeCnt++;
        }
      }
      if (activeCnt === 0) {
        this.directTargetVolume = 0;
        this.directAudioEl.volume = 0;
        return;
      }
      const chAvg = activeSum / activeCnt;
      const masterAvg = (masterFaderL + masterFaderR) * 0.5;
      const ampGainFactor = Math.max(
        subOutActive && ampSub ? (ampSub.gainA + ampSub.gainB) * 0.5 : 0,
        midOutActive && ampMid ? (ampMid.gainA + ampMid.gainB) * 0.5 : 0
      );
      // Unity 0 dB default (master=0.75, chAvg=0.75) yields a loud, punchy ~0.96 output volume
      faderLevel = Math.min(
        1,
        Math.max(0.08, masterAvg * 1.28 * Math.min(1.08, 0.32 + chAvg * 0.96) * Math.max(0.25, ampGainFactor))
      );
    }
    const atten = Math.max(0.05, Math.min(1.0, this.directDistAtten));
    const target = Math.max(0, Math.min(1, faderLevel * atten));
    this.directTargetVolume = target;
    // Only duck directAudioEl to 0 AFTER WebAudio DSP companion is verified outputting real non-zero PCM audio!
    // This eliminates phase flanging AND guarantees 100% hardware speaker sound on OEM Android ROMs (ColorOS/MIUI/Vivo).
    const dspRunning = Boolean(
      this.dspAudioVerified &&
        this.dspSourceConnected &&
        this.ctx &&
        this.ctx.state === 'running' &&
        this.dspAudioEl &&
        !this.dspAudioEl.paused
    );
    this.directAudioEl.muted = false;
    this.directAudioEl.volume = dspRunning ? 0 : target;
  }

  private startDirectHtmlAudio(token: number, file: File, resumeSec: number): void {
    if (token !== this.mp3LoadToken) return;
    this.mp3IsDecoding = false;
    this.mp3UsesDirectElement = true;
    this.mp3UsesChunked = false;
    this.directBlobRetried = false;
    this.dspAudioVerified = false;
    this.dspHealthyTicks = 0;
    this.dspZeroSignalTicks = 0;
    this.stopBufferSourceOnly();
    this.setupDirectAudioElement();
    if (!this.directAudioEl) return;

    if (this.mp3ObjectUrl) {
      URL.revokeObjectURL(this.mp3ObjectUrl);
    }
    this.mp3ObjectUrl = URL.createObjectURL(file);
    this.directAudioEl.muted = false;
    this.directAudioEl.src = this.mp3ObjectUrl;
    this.directAudioEl.load();
    if (this.dspAudioEl) {
      this.dspAudioEl.muted = false;
      this.dspAudioEl.src = this.mp3ObjectUrl;
      this.dspAudioEl.load();
    }
    this.syncDirectAudioVolume();

    const tryPlay = () => {
      if (token !== this.mp3LoadToken || !this.directAudioEl) return;
      if (resumeSec > 0.05) {
        try {
          const dur = this.directAudioEl.duration;
          this.directAudioEl.currentTime =
            dur && Number.isFinite(dur) ? Math.min(dur - 0.1, resumeSec) : resumeSec;
        } catch {
          // Ignore early seek error
        }
      }
      if (!this.isPlaying) return;
      this.syncDirectAudioVolume();
      const playPromise = this.directAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (token === this.mp3LoadToken) {
              this.directElementGesturePrimed = true;
              this.pendingPlayRetry = false;
              this.mp3ErrorMessage = null;
              if (!this.ctx) {
                this.init();
              }
              this.syncDirectAudioVolume();
              this.syncDspAudioCompanion(true, resumeSec > 0.05 ? resumeSec : undefined);
              this.applySpatialAcoustics(0.04);
              this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
            }
          })
          .catch((err: unknown) => {
            if (token !== this.mp3LoadToken || !this.directAudioEl) return;
            const errName = (err as { name?: string } | null)?.name ?? '';
            if (errName === 'AbortError') {
              // Retry once automatically as soon as media headers finish loading
              this.directAudioEl.addEventListener(
                'canplay',
                () => {
                  if (token === this.mp3LoadToken && this.isPlaying && this.directAudioEl?.paused) {
                    this.syncDirectAudioVolume();
                    this.directAudioEl
                      .play()
                      .then(() => {
                        this.pendingPlayRetry = false;
                        this.syncDspAudioCompanion(true);
                        this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
                      })
                      .catch(() => {
                        this.pendingPlayRetry = true;
                      });
                  }
                },
                { once: true }
              );
              return;
            }
            this.pendingPlayRetry = true;
            this.onMp3ReadyCallback?.(
              this.getMp3State(),
              null
            );
          });
      }
    };

    tryPlay();
  }

  private readFileBytesSafe(file: File): Promise<ArrayBuffer> {
    if (typeof file.arrayBuffer === 'function') {
      return file.arrayBuffer().catch(
        () =>
          new Promise<ArrayBuffer>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              if (reader.result instanceof ArrayBuffer) {
                resolve(reader.result);
              } else {
                reject(new Error('Gagal membaca file audio'));
              }
            };
            reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file audio'));
            reader.readAsArrayBuffer(file);
          })
      );
    }
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer) {
          resolve(reader.result);
        } else {
          reject(new Error('Gagal membaca file audio'));
        }
      };
      reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file audio'));
      reader.readAsArrayBuffer(file);
    });
  }

  private decodeAudioDataSafe(buffer: ArrayBuffer, timeoutMs = 4200): Promise<AudioBuffer> {
    if (!this.ctx) return Promise.reject(new Error('AudioContext belum siap'));
    const ctx = this.ctx;
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Decode audio timeout'));
        }
      }, timeoutMs);
      const onDone = (decoded: AudioBuffer) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (!decoded || decoded.duration <= 0.02) {
          reject(new Error('Buffer audio kosong'));
          return;
        }
        resolve(decoded);
      };
      const onFail = (err: unknown) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(err ?? new Error('Decode audio gagal'));
      };
      try {
        const res = ctx.decodeAudioData(buffer, onDone, onFail);
        if (res && typeof (res as Promise<AudioBuffer>).then === 'function') {
          (res as Promise<AudioBuffer>).then(onDone, onFail);
        }
      } catch (err) {
        onFail(err);
      }
    });
  }

  private setGeqBypassed(bypass: boolean): void {
    if (!this.preDspSumGain || !this.subSonicHpfFilter || !this.midHighFilter) return;
    if (this.geqBypassed === bypass) return;
    this.geqBypassed = bypass;
    try {
      this.preDspSumGain.disconnect();
      const tail = this.geqFilters[this.geqFilters.length - 1];
      if (tail) tail.disconnect();
      if (bypass) {
        this.preDspSumGain.connect(this.subSonicHpfFilter);
        this.preDspSumGain.connect(this.midHighFilter);
      } else {
        let chain: AudioNode = this.preDspSumGain;
        for (let i = 0; i < this.geqFilters.length; i++) {
          const f = this.geqFilters[i];
          f.disconnect();
          chain.connect(f);
          chain = f;
        }
        chain.connect(this.subSonicHpfFilter);
        chain.connect(this.midHighFilter);
      }
    } catch {
      // Ignore transient disconnect race
    }
  }

  private ensureWeatherAudioStarted(): void {
    if (!this.ctx || !this.noiseBuffer || this.rainSourceNode) return;
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;

    this.rainFilterNode = this.ctx.createBiquadFilter();
    this.rainFilterNode.type = 'bandpass';
    this.rainFilterNode.frequency.value = 1800;
    this.rainFilterNode.Q.value = 0.7;

    this.rainGainNode = this.ctx.createGain();
    this.rainGainNode.gain.value = 0;

    rainSrc.connect(this.rainFilterNode);
    this.rainFilterNode.connect(this.rainGainNode);
    this.rainGainNode.connect(this.ctx.destination);
    rainSrc.start();
    this.rainSourceNode = rainSrc;
  }

  private stopWeatherAudio(): void {
    if (this.rainSourceNode) {
      try {
        this.rainSourceNode.stop();
        this.rainSourceNode.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.rainSourceNode = null;
    }
    try {
      this.rainFilterNode?.disconnect();
      this.rainGainNode?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    this.rainFilterNode = null;
    this.rainGainNode = null;
  }

  public setWeatherMode(weather: WeatherMode): void {
    this.currentWeather = weather;
    if (!this.ctx) return;
    if (!this.ambientAudioEnabled || weather === 'cerah') {
      this.stopWeatherAudio();
      return;
    }
    this.ensureWeatherAudioStarted();
    if (!this.rainGainNode) return;
    if (weather === 'hujan') {
      this.setParamSmooth(this.rainGainNode.gain, 0.3, 0.45);
    } else if (weather === 'mendung') {
      this.setParamSmooth(this.rainGainNode.gain, 0.04, 0.45);
    }
  }

  public triggerThunderClap(): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambientAudioEnabled || this.currentWeather !== 'hujan') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, t);
    filter.frequency.exponentialRampToValueAtTime(48, t + 2.4);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.01, t);
    env.gain.linearRampToValueAtTime(0.75, t + 0.12);
    env.gain.exponentialRampToValueAtTime(0.001, t + 2.6);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.ctx.destination);
    src.start(t, 0, 2.7);
  }

  public setAmbientAudioEnabled(enabled: boolean): void {
    this.ambientAudioEnabled = enabled;
    if (!this.ctx) return;
    if (!enabled) {
      this.stopWeatherAudio();
    } else {
      this.setWeatherMode(this.currentWeather);
    }
  }

  public updateAmbientNatureAudio(
    timeOfDay: TimeOfDayMode,
    weather: WeatherMode,
    elapsed: number,
    enabled: boolean
  ): void {
    this.ambientAudioEnabled = enabled;
    if (!enabled || !this.ctx || this.ctx.state !== 'running') return;

    // Soft tropical breeze gust (siang / sore / mendung) — zero animal sounds
    if (
      this.noiseBuffer &&
      weather !== 'hujan' &&
      (timeOfDay === 'siang' || timeOfDay === 'sore' || weather === 'mendung') &&
      elapsed >= this.nextBreezeAt
    ) {
      this.nextBreezeAt = elapsed + 5.5 + Math.random() * 5.0;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(360 + Math.random() * 140, t);
      lp.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.026, t + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.7);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.ctx.destination);
      src.start(t, 0, 2.8);
    }
  }

  private stopChunkedPlaybackOnly(): void {
    if (this.chunkSchedulerTimer !== null) {
      clearInterval(this.chunkSchedulerTimer);
      this.chunkSchedulerTimer = null;
    }
    if (this.chunkActiveSource) {
      try {
        this.chunkActiveSource.onended = null;
        this.chunkActiveSource.stop();
        this.chunkActiveSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.chunkActiveSource = null;
    }
    if (this.chunkActiveGain) {
      try {
        this.chunkActiveGain.disconnect();
      } catch {
        // Ignore
      }
      this.chunkActiveGain = null;
    }
    if (this.chunkNextScheduledSource) {
      try {
        this.chunkNextScheduledSource.onended = null;
        this.chunkNextScheduledSource.stop();
        this.chunkNextScheduledSource.disconnect();
      } catch {
        // Ignore
      }
      this.chunkNextScheduledSource = null;
    }
    if (this.chunkNextScheduledGain) {
      try {
        this.chunkNextScheduledGain.disconnect();
      } catch {
        // Ignore
      }
      this.chunkNextScheduledGain = null;
    }
    this.chunkNextScheduledIndex = null;
    this.chunkPredecodingIdx = null;
  }

  private stopBufferSourceOnly(): void {
    this.stopChunkedPlaybackOnly();
    if (this.mp3BufferSource) {
      try {
        this.mp3BufferSource.onended = null;
        this.mp3BufferSource.stop();
        this.mp3BufferSource.disconnect();
      } catch {
        // Already stopped
      }
      this.mp3BufferSource = null;
    }
  }

  private buildMp3ChunkPlan(
    bytes: Uint8Array
  ): {
    chunks: {
      sliceStartByte: number;
      endByte: number;
      sliceStartSec: number;
      chunkStartSec: number;
      chunkEndSec: number;
    }[];
    totalDurationSec: number;
  } | null {
    const len = bytes.length;
    if (len < 4096) return null;

    // Strip trailing ID3v1 ('TAG' at len - 128) so final chunk never feeds non-MPEG tag garbage to MediaCodec
    let effectiveLen = len;
    if (
      len > 128 &&
      bytes[len - 128] === 0x54 &&
      bytes[len - 127] === 0x41 &&
      bytes[len - 126] === 0x47
    ) {
      effectiveLen = len - 128;
    }

    // Skip ID3v2 header if present
    let pos = 0;
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33 && effectiveLen > 10) {
      const syncSize =
        ((bytes[6] & 0x7f) << 21) |
        ((bytes[7] & 0x7f) << 14) |
        ((bytes[8] & 0x7f) << 7) |
        (bytes[9] & 0x7f);
      const hasFooter = (bytes[5] & 0x10) !== 0;
      pos = Math.min(effectiveLen, 10 + syncSize + (hasFooter ? 10 : 0));
    }

    const BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
    const BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
    const SR_V1 = [44100, 48000, 32000, 0];
    const SR_V2 = [22050, 24000, 16000, 0];
    const SR_V25 = [11025, 12000, 8000, 0];

    const parseHeaderAt = (offset: number): { frameLen: number; frameDurSec: number } | null => {
      if (offset + 4 > effectiveLen) return null;
      const b0 = bytes[offset];
      const b1 = bytes[offset + 1];
      if (b0 !== 0xff || (b1 & 0xe0) !== 0xe0) return null;
      const verBits = (b1 >> 3) & 0x03;
      const layerBits = (b1 >> 1) & 0x03;
      if (verBits === 1 || layerBits !== 1) return null; // Layer III only
      const b2 = bytes[offset + 2];
      const brIdx = (b2 >> 4) & 0x0f;
      const srIdx = (b2 >> 2) & 0x03;
      const pad = (b2 >> 1) & 0x01;
      if (brIdx === 0 || brIdx === 15 || srIdx === 3) return null;

      const isV1 = verBits === 3;
      const sr = isV1 ? SR_V1[srIdx] : verBits === 2 ? SR_V2[srIdx] : SR_V25[srIdx];
      const kbps = isV1 ? BITRATES_V1_L3[brIdx] : BITRATES_V2_L3[brIdx];
      if (!sr || !kbps) return null;
      const samples = isV1 ? 1152 : 576;
      const coeff = isV1 ? 144000 : 72000;
      const frameLen = Math.floor((coeff * kbps) / sr) + pad;
      if (frameLen < 24 || offset + frameLen > effectiveLen) return null;
      return { frameLen, frameDurSec: samples / sr };
    };

    // Find first confirmed valid MPEG frame (verify next 2 frame syncs right after it)
    const searchLimit = Math.min(effectiveLen - 12, pos + 131072);
    let firstFramePos = -1;
    for (let i = pos; i < searchLimit; i++) {
      if (bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0) {
        const h1 = parseHeaderAt(i);
        if (h1 && i + h1.frameLen + 4 <= effectiveLen) {
          const h2 = parseHeaderAt(i + h1.frameLen);
          if (h2) {
            firstFramePos = i;
            // Skip initial Xing / Info / VBRI VBR metadata silent frame if present so chunk 0 starts cleanly on audio
            const fEnd = Math.min(effectiveLen - 4, i + h1.frameLen);
            for (let m = i + 4; m < fEnd; m++) {
              const c0 = bytes[m];
              if (
                (c0 === 0x58 && bytes[m + 1] === 0x69 && bytes[m + 2] === 0x6e && bytes[m + 3] === 0x67) || // 'Xing'
                (c0 === 0x49 && bytes[m + 1] === 0x6e && bytes[m + 2] === 0x66 && bytes[m + 3] === 0x6f) || // 'Info'
                (c0 === 0x56 && bytes[m + 1] === 0x42 && bytes[m + 2] === 0x52 && bytes[m + 3] === 0x49) // 'VBRI'
              ) {
                firstFramePos = i + h1.frameLen;
                break;
              }
            }
            break;
          }
        }
      }
    }
    if (firstFramePos < 0) return null;

    const frames: { offset: number; timeSec: number }[] = [];
    let cur = firstFramePos;
    let tSec = 0;
    while (cur + 4 <= effectiveLen) {
      const h = parseHeaderAt(cur);
      if (!h) {
        // Attempt resync within small 512-byte gap if malformed frame encountered
        let resync = -1;
        const cap = Math.min(effectiveLen - 4, cur + 512);
        for (let k = cur + 1; k < cap; k++) {
          if (bytes[k] === 0xff && (bytes[k + 1] & 0xe0) === 0xe0) {
            const h2 = parseHeaderAt(k);
            if (h2 && k + h2.frameLen + 4 <= effectiveLen && parseHeaderAt(k + h2.frameLen)) {
              resync = k;
              break;
            }
          }
        }
        if (resync < 0) break;
        cur = resync;
        continue;
      }
      frames.push({ offset: cur, timeSec: tSec });
      tSec += h.frameDurSec;
      cur += h.frameLen;
    }

    if (frames.length < 32 || tSec < 3.0) return null;

    // Partition into fast 6s intro chunk + rolling 22s chunks with 10-frame overlap lead-in (~260ms bit-reservoir prime)
    const chunks: {
      sliceStartByte: number;
      endByte: number;
      sliceStartSec: number;
      chunkStartSec: number;
      chunkEndSec: number;
    }[] = [];

    let startFrameIdx = 0;
    while (startFrameIdx < frames.length) {
      const targetLenSec = chunks.length === 0 ? 6.0 : 22.0;
      const chunkStartSec = frames[startFrameIdx].timeSec;
      const targetEndSec = chunkStartSec + targetLenSec;

      let endFrameIdx = startFrameIdx + 1;
      while (endFrameIdx < frames.length && frames[endFrameIdx].timeSec < targetEndSec) {
        endFrameIdx++;
      }

      // Avoid tiny < 3.5s tail chunk by folding it into the current chunk
      if (endFrameIdx < frames.length && tSec - frames[endFrameIdx].timeSec < 3.5) {
        endFrameIdx = frames.length;
      }

      const leadInFrameIdx = Math.max(0, startFrameIdx - 10);
      const trailFrameIdx = Math.min(frames.length, endFrameIdx + 4);
      const endByte =
        trailFrameIdx < frames.length ? frames[trailFrameIdx].offset : cur;
      const chunkEndSec =
        endFrameIdx < frames.length ? frames[endFrameIdx].timeSec : tSec;

      chunks.push({
        sliceStartByte: frames[leadInFrameIdx].offset,
        endByte,
        sliceStartSec: frames[leadInFrameIdx].timeSec,
        chunkStartSec,
        chunkEndSec,
      });

      startFrameIdx = endFrameIdx;
    }

    return { chunks, totalDurationSec: tSec };
  }

  private async decodeMp3ChunkSlice(
    token: number,
    chunkIdx: number
  ): Promise<{
    index: number;
    buffer: AudioBuffer;
    trimSec: number;
    playDurSec: number;
    songStartSec: number;
    songEndSec: number;
  } | null> {
    if (!this.ctx || !this.mp3RawBytes || token !== this.mp3LoadToken) return null;
    const chunk = this.mp3Chunks[chunkIdx];
    if (!chunk) return null;
    const sliceCopy = this.mp3RawBytes.slice(chunk.sliceStartByte, chunk.endByte).buffer;
    const decoded = await this.decodeAudioDataSafe(sliceCopy, 3200);
    if (token !== this.mp3LoadToken) return null;

    const rawTrim = Math.max(0, chunk.chunkStartSec - chunk.sliceStartSec);
    const expectedSliceDur = Math.max(0.05, chunk.chunkEndSec - chunk.sliceStartSec);
    // Compensate decoder priming trim if Chromium strips lead frames
    const decoderStrip = Math.max(0, expectedSliceDur - decoded.duration);
    const trimSec = Math.max(0, Math.min(decoded.duration - 0.05, rawTrim - decoderStrip * 0.5));
    const maxPlayable = Math.max(0.05, decoded.duration - trimSec);
    const playDurSec = Math.min(maxPlayable, Math.max(0.05, chunk.chunkEndSec - chunk.chunkStartSec));
    if (playDurSec < 0.25) {
      throw new Error('Chunk MP3 terlalu pendek');
    }

    return {
      index: chunkIdx,
      buffer: decoded,
      trimSec,
      playDurSec,
      songStartSec: chunk.chunkStartSec,
      songEndSec: chunk.chunkStartSec + playDurSec,
    };
  }

  private failoverChunkedToDirect(token: number, resumeSec: number): void {
    if (token !== this.mp3LoadToken || !this.currentMp3File) return;
    this.stopChunkedPlaybackOnly();
    this.mp3UsesChunked = false;
    this.startDirectHtmlAudio(token, this.currentMp3File, Math.max(0, resumeSec));
  }

  private schedulePredecodeNextChunk(token: number, nextIdx: number, retryCount = 0): void {
    if (
      token !== this.mp3LoadToken ||
      !this.mp3UsesChunked ||
      !this.isPlaying ||
      this.mp3Chunks.length === 0
    ) {
      return;
    }
    const wrapped = nextIdx % this.mp3Chunks.length;
    if (this.chunkPredecoded?.index === wrapped || this.chunkPredecodingIdx === wrapped) return;
    this.chunkPredecodingIdx = wrapped;
    this.decodeMp3ChunkSlice(token, wrapped)
      .then((res) => {
        if (this.chunkPredecodingIdx === wrapped) {
          this.chunkPredecodingIdx = null;
        }
        if (res && token === this.mp3LoadToken) {
          this.chunkPredecoded = res;
        }
      })
      .catch(() => {
        if (this.chunkPredecodingIdx === wrapped) {
          this.chunkPredecodingIdx = null;
        }
        if (token !== this.mp3LoadToken || !this.mp3UsesChunked || !this.isPlaying) return;
        if (retryCount < 1) {
          window.setTimeout(() => {
            this.schedulePredecodeNextChunk(token, wrapped, retryCount + 1);
          }, 120);
        } else {
          // Seamless failover to native HTML5 audio at exact playback position so music NEVER dies mid-song!
          this.failoverChunkedToDirect(token, this.getChunkedPlaybackPos());
        }
      });
  }

  private getChunkedPlaybackPos(): number {
    if (!this.mp3UsesChunked || this.mp3DurationSec <= 0) return 0;
    if (!this.isPlaying || !this.ctx || !this.chunkActiveSource) {
      return this.mp3OffsetSec % this.mp3DurationSec;
    }
    const nowCtx = this.ctx.currentTime;
    if (this.chunkNextScheduledSource && nowCtx >= this.chunkNextCtxStart) {
      const elapsedNext = Math.max(0, nowCtx - this.chunkNextCtxStart);
      return (this.chunkNextSongStartSec + elapsedNext) % this.mp3DurationSec;
    }
    const maxChunkSpan = Math.max(0.1, this.chunkActiveSongEndSec - this.chunkActiveSongStartSec + 0.5);
    const elapsed = Math.min(maxChunkSpan, Math.max(0, nowCtx - this.chunkActiveCtxStart));
    return (this.chunkActiveSongStartSec + elapsed) % this.mp3DurationSec;
  }

  private startChunkedFromOffset(token: number, offsetSec: number): void {
    if (!this.ctx || !this.mp3PreGain || !this.mp3UsesChunked || this.mp3Chunks.length === 0) return;
    if (token !== this.mp3LoadToken) return;

    if (this.ctx.state === 'suspended') {
      this.pendingPlayRetry = true;
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx?.state === 'running' && this.isPlaying && token === this.mp3LoadToken) {
            this.pendingPlayRetry = false;
            this.startChunkedFromOffset(token, offsetSec);
          } else if (token === this.mp3LoadToken) {
            this.pendingPlayRetry = true;
            this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
          }
        })
        .catch(() => {
          this.pendingPlayRetry = true;
          this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
        });
      return;
    }

    this.stopChunkedPlaybackOnly();
    this.chunkPredecoded = null;

    const wrappedSec = ((offsetSec % this.mp3DurationSec) + this.mp3DurationSec) % this.mp3DurationSec;
    let targetIdx = 0;
    for (let i = 0; i < this.mp3Chunks.length; i++) {
      if (wrappedSec >= this.mp3Chunks[i].chunkStartSec && wrappedSec < this.mp3Chunks[i].chunkEndSec) {
        targetIdx = i;
        break;
      }
    }

    this.mp3IsDecoding = true;
    this.decodeMp3ChunkSlice(token, targetIdx)
      .then((res) => {
        if (!res || token !== this.mp3LoadToken || !this.ctx || !this.mp3PreGain) return;
        this.mp3IsDecoding = false;
        if (!this.isPlaying) return;

        const intraOffset = Math.max(0, wrappedSec - res.songStartSec);
        const startOffsetInBuf = Math.min(
          Math.max(0, res.buffer.duration - 0.05),
          res.trimSec + intraOffset
        );
        const remainPlaySec = Math.max(0.05, res.playDurSec - intraOffset);

        const g = this.ctx.createGain();
        const now = this.ctx.currentTime;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(1.0, now + 0.024);
        g.connect(this.mp3PreGain);

        const src = this.ctx.createBufferSource();
        src.buffer = res.buffer;
        src.connect(g);
        src.start(now, startOffsetInBuf);

        this.chunkActiveIndex = targetIdx;
        this.chunkActiveSource = src;
        this.chunkActiveGain = g;
        this.chunkActiveCtxStart = now;
        this.chunkActiveSongStartSec = wrappedSec;
        this.chunkActiveSongEndSec = res.songStartSec + res.playDurSec;
        this.mp3OffsetSec = wrappedSec;
        this.pendingPlayRetry = false;

        // Preload next chunk immediately so it is always ready well before handoff
        this.schedulePredecodeNextChunk(token, targetIdx + 1);

        this.chunkSchedulerTimer = window.setInterval(() => {
          if (!this.ctx || !this.mp3PreGain || !this.isPlaying || token !== this.mp3LoadToken) {
            return;
          }
          if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
            return;
          }
          const ct = this.ctx.currentTime;

          // Promote scheduled next chunk once ct passes its start time
          if (this.chunkNextScheduledSource && ct >= this.chunkNextCtxStart + 0.04) {
            if (this.chunkActiveSource) {
              try {
                this.chunkActiveSource.onended = null;
                this.chunkActiveSource.stop();
                this.chunkActiveSource.disconnect();
              } catch {
                // Ignore
              }
            }
            if (this.chunkActiveGain) {
              try {
                this.chunkActiveGain.disconnect();
              } catch {
                // Ignore
              }
            }
            this.chunkActiveIndex = this.chunkNextScheduledIndex ?? 0;
            this.chunkActiveSource = this.chunkNextScheduledSource;
            this.chunkActiveGain = this.chunkNextScheduledGain;
            this.chunkActiveCtxStart = this.chunkNextCtxStart;
            this.chunkActiveSongStartSec = this.chunkNextSongStartSec;
            this.chunkActiveSongEndSec = this.chunkNextSongEndSec;
            this.chunkNextScheduledSource = null;
            this.chunkNextScheduledGain = null;
            this.chunkNextScheduledIndex = null;
            // Immediately start predecoding the following chunk
            this.schedulePredecodeNextChunk(token, this.chunkActiveIndex + 1);
          }

          const currentSongPos =
            this.chunkActiveSongStartSec + Math.max(0, ct - this.chunkActiveCtxStart);
          const timeToChunkEnd = this.chunkActiveSongEndSec - currentSongPos;

          // Predecode next chunk ~12s ahead
          if (timeToChunkEnd <= 12.0 && !this.chunkNextScheduledSource) {
            this.schedulePredecodeNextChunk(token, this.chunkActiveIndex + 1);
          }

          // Sample-accurate handoff + 16ms crossfade ~1.8s before chunk ends
          if (
            timeToChunkEnd <= 1.8 &&
            !this.chunkNextScheduledSource &&
            this.chunkPredecoded &&
            this.chunkPredecoded.index === (this.chunkActiveIndex + 1) % this.mp3Chunks.length
          ) {
            const pre = this.chunkPredecoded;
            this.chunkPredecoded = null;

            const spliceAt = Math.max(ct + 0.025, ct + timeToChunkEnd);
            const fadeSec = 0.016;

            if (this.chunkActiveGain) {
              this.chunkActiveGain.gain.setValueAtTime(1.0, Math.max(ct, spliceAt - 0.002));
              this.chunkActiveGain.gain.linearRampToValueAtTime(0.0, spliceAt + fadeSec);
            }
            try {
              this.chunkActiveSource?.stop(spliceAt + fadeSec + 0.04);
            } catch {
              // Ignore
            }

            const nextG = this.ctx.createGain();
            nextG.gain.setValueAtTime(0.0, spliceAt);
            nextG.gain.linearRampToValueAtTime(1.0, spliceAt + fadeSec);
            nextG.connect(this.mp3PreGain);

            const nextSrc = this.ctx.createBufferSource();
            nextSrc.buffer = pre.buffer;
            nextSrc.connect(nextG);
            nextSrc.start(spliceAt, pre.trimSec);

            this.chunkNextScheduledIndex = pre.index;
            this.chunkNextScheduledSource = nextSrc;
            this.chunkNextScheduledGain = nextG;
            this.chunkNextCtxStart = spliceAt;
            this.chunkNextSongStartSec = pre.songStartSec;
            this.chunkNextSongEndSec = pre.songStartSec + pre.playDurSec;
          } else if (timeToChunkEnd <= -0.35 && !this.chunkNextScheduledSource) {
            // Watchdog: if active chunk expired without next chunk scheduled, failover immediately so audio never goes silent!
            const resumeTarget = (this.chunkActiveSongEndSec % this.mp3DurationSec);
            this.failoverChunkedToDirect(token, resumeTarget);
          }
        }, 160);

        this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
      })
      .catch(() => {
        if (token === this.mp3LoadToken && this.currentMp3File) {
          this.failoverChunkedToDirect(token, wrappedSec);
        }
      });
  }

  private getBufferPlaybackPos(): number {
    if (this.mp3UsesChunked) {
      return this.getChunkedPlaybackPos();
    }
    if (!this.decodedMp3Buffer || this.mp3DurationSec <= 0) return 0;
    if (!this.isPlaying || !this.ctx || !this.mp3BufferSource || this.mp3UsesDirectElement) {
      return this.mp3OffsetSec % this.mp3DurationSec;
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.mp3StartedCtxTime);
    return (this.mp3OffsetSec + elapsed) % this.mp3DurationSec;
  }

  private startBufferFromOffset(offsetSec: number): void {
    if (!this.ctx || !this.decodedMp3Buffer || !this.mp3PreGain) return;
    if (this.ctx.state === 'suspended') {
      this.pendingPlayRetry = true;
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx?.state === 'running' && this.isPlaying && this.decodedMp3Buffer) {
            this.pendingPlayRetry = false;
            this.startBufferFromOffset(offsetSec);
            this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
          } else {
            this.pendingPlayRetry = true;
            this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
          }
        })
        .catch(() => {
          this.pendingPlayRetry = true;
          this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
        });
      return;
    }
    this.stopBufferSourceOnly();
    const dur = Math.max(0.01, this.decodedMp3Buffer.duration);
    const wrappedOffset = ((offsetSec % dur) + dur) % dur;
    const src = this.ctx.createBufferSource();
    src.buffer = this.decodedMp3Buffer;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = dur;
    src.connect(this.mp3PreGain);

    // Smooth 28ms click-free fade-in when starting or seeking MP3
    const now = this.ctx.currentTime;
    this.mp3PreGain.gain.cancelScheduledValues(now);
    this.mp3PreGain.gain.setValueAtTime(0.0005, now);
    this.mp3PreGain.gain.linearRampToValueAtTime(0.76, now + 0.028);

    this.mp3OffsetSec = wrappedOffset;
    this.mp3StartedCtxTime = now;
    this.mp3BufferSource = src;
    this.pendingPlayRetry = false;
    src.start(0, wrappedOffset);
  }

  public setOnMp3ReadyCallback(
    cb: ((state: Mp3TrackState, error: string | null) => void) | null
  ): void {
    this.onMp3ReadyCallback = cb;
  }

  public loadMp3Files(files: FileList | File[]): void {
    const arr = Array.from(files).filter((f) => Boolean(f && f.name));
    if (arr.length === 0) return;
    if (arr.length > 1) {
      this.mp3Playlist = arr;
      this.mp3PlaylistIndex = 0;
      this.loadMp3Internal(arr[0]);
      return;
    }
    const single = arr[0];
    const existingIdx = this.mp3Playlist.findIndex(
      (f) => f.name === single.name && f.size === single.size
    );
    if (existingIdx >= 0) {
      this.mp3Playlist[existingIdx] = single;
      this.mp3PlaylistIndex = existingIdx;
    } else {
      this.mp3Playlist.push(single);
      this.mp3PlaylistIndex = this.mp3Playlist.length - 1;
    }
    this.loadMp3Internal(single);
  }

  public loadMp3File(file: File): void {
    this.loadMp3Files([file]);
  }

  public nextMp3(): void {
    if (this.mp3Playlist.length > 1) {
      this.mp3PlaylistIndex = (this.mp3PlaylistIndex + 1) % this.mp3Playlist.length;
      const nextFile = this.mp3Playlist[this.mp3PlaylistIndex];
      if (nextFile) {
        this.loadMp3Internal(nextFile);
      }
      return;
    }
    if (this.mp3FileName) {
      this.seekMp3(0);
      this.setPlaying(true);
    }
  }

  public prevMp3(): void {
    if (this.directAudioEl && this.directAudioEl.currentTime > 4.0 && this.mp3Playlist.length <= 1) {
      this.seekMp3(0);
      this.setPlaying(true);
      return;
    }
    if (this.mp3Playlist.length > 1) {
      this.mp3PlaylistIndex =
        (this.mp3PlaylistIndex - 1 + this.mp3Playlist.length) % this.mp3Playlist.length;
      const prevFile = this.mp3Playlist[this.mp3PlaylistIndex];
      if (prevFile) {
        this.loadMp3Internal(prevFile);
      }
      return;
    }
    if (this.mp3FileName) {
      this.seekMp3(0);
      this.setPlaying(true);
    }
  }

  private loadMp3Internal(file: File): void {
    if (this.cekActive) {
      this.stopCekSound();
    }

    // Stop any previous playback cleanly before loading new track
    this.stopBufferSourceOnly();
    if (this.directAudioEl) {
      this.directAudioEl.pause();
      try {
        this.directAudioEl.currentTime = 0;
      } catch {
        // Ignore reset error
      }
    }
    if (this.dspAudioEl) {
      this.dspAudioEl.pause();
      try {
        this.dspAudioEl.currentTime = 0;
      } catch {
        // Ignore reset error
      }
    }
    if (this.mp3ObjectUrl) {
      URL.revokeObjectURL(this.mp3ObjectUrl);
      this.mp3ObjectUrl = null;
    }

    const token = ++this.mp3LoadToken;
    this.currentMp3File = file;
    this.mp3FileName = file.name;
    this.mp3ErrorMessage = null;
    this.pendingPlayRetry = false;
    this.sourceMode = 'mp3';
    this.decodedMp3Buffer = null;
    this.mp3RawBytes = null;
    this.mp3Chunks = [];
    this.mp3UsesChunked = false;
    this.chunkPredecoded = null;
    this.mp3OffsetSec = 0;
    this.mp3DurationSec = 0;
    // Always use hardware-decoded native <audio> + parallel WebAudio DSP companion:
    // 0% main-thread CPU decode freeze, 0MB JS ArrayBuffer stall, 100% phone speaker output!
    this.mp3UsesDirectElement = true;
    this.mp3IsDecoding = false;
    this.isPlaying = true;

    if (!this.ctx) this.init();
    this.unlock().catch(() => {});
    this.startDirectHtmlAudio(token, file, 0);
  }

  public hasMp3Loaded(): boolean {
    return Boolean(this.mp3FileName);
  }

  public seekMp3(seconds: number): void {
    if (!this.mp3FileName) return;
    if (this.mp3UsesDirectElement && this.directAudioEl) {
      const dur = this.directAudioEl.duration;
      const clamped =
        dur && isFinite(dur) ? Math.min(dur, Math.max(0, seconds)) : Math.max(0, seconds);
      try {
        this.directAudioEl.currentTime = clamped;
      } catch {
        // Ignore seek error
      }
      this.syncDspAudioCompanion(this.isPlaying && !this.directAudioEl.paused, clamped);
      return;
    }
    if (this.mp3UsesChunked && this.mp3DurationSec > 0) {
      const clamped = Math.min(this.mp3DurationSec - 0.1, Math.max(0, seconds));
      this.mp3OffsetSec = clamped;
      if (this.isPlaying) {
        this.startChunkedFromOffset(this.mp3LoadToken, clamped);
      }
      return;
    }
    if (!this.mp3UsesDirectElement && this.decodedMp3Buffer) {
      const dur = this.mp3DurationSec || this.decodedMp3Buffer.duration || 0;
      const clamped = dur > 0 ? Math.min(dur - 0.01, Math.max(0, seconds)) : Math.max(0, seconds);
      this.mp3OffsetSec = clamped;
      if (this.isPlaying) {
        this.startBufferFromOffset(clamped);
      }
    }
  }

  public stopAndRewindMp3(): void {
    this.pendingPlayRetry = false;
    this.wasPlayingBeforeHide = false;
    this.mp3IsDecoding = false;
    if (!this.mp3UsesDirectElement) {
      this.stopBufferSourceOnly();
      this.mp3OffsetSec = 0;
    }
    if (this.directAudioEl && this.mp3FileName) {
      this.directAudioEl.pause();
      try {
        this.directAudioEl.currentTime = 0;
      } catch {
        // Ignore reset error
      }
    }
    if (this.dspAudioEl) {
      this.dspAudioEl.pause();
      try {
        this.dspAudioEl.currentTime = 0;
      } catch {
        // Ignore reset error
      }
    }
    if (!this.cekActive) {
      this.isPlaying = false;
    }
  }

  public getMp3State(): Mp3TrackState {
    if (!this.mp3FileName) {
      return {
        fileName: null,
        isLoaded: false,
        isPlaying: false,
        isDecoding: false,
        currentTime: 0,
        duration: 0,
        playlistIndex: 0,
        playlistCount: this.mp3Playlist.length,
      };
    }
    if (this.mp3UsesDirectElement) {
      if (!this.directAudioEl) {
        return {
          fileName: this.mp3FileName,
          isLoaded: true,
          isPlaying: false,
          isDecoding: false,
          currentTime: 0,
          duration: 0,
          playlistIndex: this.mp3PlaylistIndex,
          playlistCount: Math.max(1, this.mp3Playlist.length),
        };
      }
      const dur = Number.isFinite(this.directAudioEl.duration) && this.directAudioEl.duration > 0
        ? this.directAudioEl.duration
        : this.mp3DurationSec;
      return {
        fileName: this.mp3FileName,
        isLoaded: true,
        isPlaying: !this.directAudioEl.paused && !this.pendingPlayRetry,
        isDecoding: false,
        currentTime: this.directAudioEl.currentTime || 0,
        duration: dur,
        playlistIndex: this.mp3PlaylistIndex,
        playlistCount: Math.max(1, this.mp3Playlist.length),
      };
    }
    const webAudioActuallyRunning = Boolean(
      this.isPlaying &&
        !this.pendingPlayRetry &&
        this.ctx &&
        this.ctx.state === 'running' &&
        (this.mp3IsDecoding || this.chunkActiveSource !== null || this.mp3BufferSource !== null)
    );
    if (this.mp3UsesChunked || this.decodedMp3Buffer) {
      return {
        fileName: this.mp3FileName,
        isLoaded: true,
        isPlaying: webAudioActuallyRunning,
        isDecoding: this.mp3IsDecoding,
        currentTime: this.getBufferPlaybackPos(),
        duration: this.mp3DurationSec,
        playlistIndex: this.mp3PlaylistIndex,
        playlistCount: Math.max(1, this.mp3Playlist.length),
      };
    }
    return {
      fileName: this.mp3FileName,
      isLoaded: true,
      isPlaying: webAudioActuallyRunning,
      isDecoding: this.mp3IsDecoding,
      currentTime: 0,
      duration: 0,
      playlistIndex: this.mp3PlaylistIndex,
      playlistCount: Math.max(1, this.mp3Playlist.length),
    };
  }

  public setPlaying(play: boolean): void {
    if (!this.mp3FileName) {
      this.isPlaying = false;
      this.pendingPlayRetry = false;
      return;
    }

    if (play && !this.ctx) {
      this.init();
    }
    if (play && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.mp3UsesDirectElement) {
      this.isPlaying = play;
      if (!play) {
        this.pendingPlayRetry = false;
        this.wasPlayingBeforeHide = false;
      }
      if (this.directAudioEl) {
        if (play) {
          this.directAudioEl.muted = false;
          this.syncDirectAudioVolume();
          this.directAudioEl
            .play()
            .then(() => {
              this.directElementGesturePrimed = true;
              this.pendingPlayRetry = false;
              this.syncDirectAudioVolume();
              this.syncDspAudioCompanion(true);
              this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
            })
            .catch(() => {
              this.pendingPlayRetry = true;
              this.onMp3ReadyCallback?.(this.getMp3State(), this.getSilenceReason());
            });
        } else {
          this.directAudioEl.pause();
          if (this.dspAudioEl && !this.dspAudioEl.paused) {
            this.dspAudioEl.pause();
          }
        }
      }
      return;
    }

    if (play) {
      this.unlock().catch(() => {});
    } else {
      this.pendingPlayRetry = false;
      this.wasPlayingBeforeHide = false;
    }

    if (play) {
      this.isPlaying = true;
      if (this.mp3UsesChunked) {
        if (!this.chunkActiveSource) {
          this.startChunkedFromOffset(this.mp3LoadToken, this.mp3OffsetSec);
        }
      } else if (this.decodedMp3Buffer && !this.mp3BufferSource) {
        this.startBufferFromOffset(this.mp3OffsetSec);
      }
    } else {
      if (this.isPlaying && (this.mp3UsesChunked || this.decodedMp3Buffer)) {
        this.mp3OffsetSec = this.getBufferPlaybackPos();
      }
      this.mp3IsDecoding = false;
      this.isPlaying = false;
      this.stopBufferSourceOnly();
    }
  }

  public getPlaying(): boolean {
    const mp3Playing = Boolean(
      this.mp3FileName &&
        !this.pendingPlayRetry &&
        ((!this.mp3UsesDirectElement &&
          this.isPlaying &&
          this.ctx?.state === 'running' &&
          (this.chunkActiveSource !== null || this.mp3BufferSource !== null)) ||
          (this.mp3UsesDirectElement && this.directAudioEl && !this.directAudioEl.paused))
    );
    return mp3Playing || this.cekActive;
  }

  public getSilenceReason(): string | null {
    if (this.mp3ErrorMessage) return this.mp3ErrorMessage;
    if (this.pendingPlayRetry || (!this.mp3UsesDirectElement && this.ctx && this.ctx.state === 'suspended')) {
      return 'Audio HP masih terkunci — tap layar atau tekan PUTAR sekali lagi.';
    }
    if (!this.lastSyncArgs) return null;
    const [channels, masterFaderL, masterFaderR, rackUnits, cables, , mixerPowerOn, dsp, gensetOn] =
      this.lastSyncArgs;
    if (!gensetOn) return 'Genset 150 kVA sedang MATI — nyalakan Genset untuk membunyikan Sound.';
    if (this.powerGrid.mcbTripped) {
      return 'MCB Rack Listrik TRIP! Buka Rack & Kabel lalu tekan Reset MCB.';
    }
    const avr = rackUnits.find((r) => r.id === 'avr_top');
    if (avr && !avr.power) return 'Saklar AVR / Distro Rack mati — nyalakan di menu Rack.';
    if (!mixerPowerOn) return 'Power Meja Mixer masih MATI — nyalakan Mixer untuk bunyi.';
    const dspUnit = rackUnits.find((r) => r.id === 'dsp_lms');
    if (dspUnit && !dspUnit.power) return 'Power DSP / DLMS di Rack mati — nyalakan di menu Rack.';
    if ((masterFaderL + masterFaderR) * 0.5 < 0.02) {
      return 'Master Fader L/R masih di posisi 0 — naikkan fader Master di Mixer.';
    }
    const snakeConnected = cables.find((c) => c.id === 'cable_snake_main')?.connected ?? true;
    const xlrConnected = cables.find((c) => c.id === 'cable_xlr_rack')?.connected ?? true;
    const spkL = cables.find((c) => c.id === 'cable_speakon_left')?.connected ?? true;
    const spkR = cables.find((c) => c.id === 'cable_speakon_right')?.connected ?? true;
    if (!snakeConnected) return 'Kabel Snake FOH terlepas — colokkan kembali di Rack & Kabel.';
    if (!xlrConnected) return 'Kabel Master XLR terlepas — colokkan kembali di Rack & Kabel.';
    if (!spkL && !spkR) return 'Kabel Speakon Speaker Kiri & Kanan terlepas.';
    const anySolo = channels.some((c) => c.solo);
    const anyChAudible = channels.some(
      (c) => !c.mute && (!anySolo || c.solo) && c.fader > 0.02
    );
    if (!anyChAudible) return 'Semua channel Mixer dalam kondisi Mute / Fader 0.';
    const ampSub = rackUnits.find((r) => r.id === 'amp_sub');
    const ampMid = rackUnits.find((r) => r.id === 'amp_midhigh');
    const subOk =
      ampSub && ampSub.power && !ampSub.mutedA && !ampSub.mutedB && !ampSub.protect && !(dsp?.subMute ?? false);
    const midOk =
      ampMid && ampMid.power && !ampMid.mutedA && !ampMid.mutedB && !ampMid.protect && !(dsp?.midHighMute ?? false);
    if (!subOk && !midOk) {
      return 'Power Amplifier Sub & Mid-High sedang mati/mute/protect di Rack.';
    }
    return null;
  }

  public isCekSoundActive(): boolean {
    return this.cekActive;
  }

  public getCekSoundPattern(): CekSoundPattern {
    return this.cekPattern;
  }

  public setCekSoundPattern(pattern: CekSoundPattern): void {
    this.cekPattern = pattern;
    if (this.cekActive) {
      this.stopCekSound();
      this.toggleCekSound(pattern);
    }
  }

  public toggleCekSound(pattern?: CekSoundPattern): boolean {
    if (pattern) {
      this.cekPattern = pattern;
    }
    if (!this.ctx) this.init();
    if (!this.ctx) return false;
    this.ensureChannelNodes();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.cekActive && !pattern) {
      this.stopCekSound();
      return false;
    }
    if (this.cekLoopTimer !== null) {
      clearInterval(this.cekLoopTimer);
      this.cekLoopTimer = null;
    }

    this.cekActive = true;
    this.isPlaying = true;
    this.cekBeatIndex = 0;
    this.cekSweepStep = 0;

    const triggerBeat = () => {
      if (!this.cekActive || !this.ctx || this.channelNodes.length === 0) return;
      const t = this.ctx.currentTime;
      const step = this.cekBeatIndex % 8;
      const pat = this.cekPattern;
      this.cekBeatIndex++;

      if (pat === 'sub_sweep') {
        // Precision 28 Hz -> 95 Hz Subwoofer Excursion Test + Reference Tick
        const freq = 28 + (this.cekSweepStep % 24) * 2.8;
        this.cekSweepStep++;
        const swOsc = this.ctx.createOscillator();
        const swGain = this.ctx.createGain();
        swOsc.type = 'sine';
        swOsc.frequency.setValueAtTime(freq, t);
        swOsc.frequency.linearRampToValueAtTime(freq + 2.5, t + 0.24);
        swGain.gain.setValueAtTime(0.001, t);
        swGain.gain.linearRampToValueAtTime(0.85, t + 0.02);
        swGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        swOsc.connect(swGain);
        swGain.connect(this.channelNodes[0].inputGain);
        swOsc.start(t);
        swOsc.stop(t + 0.26);
        return;
      }

      if (pat === 'koplo_kendang') {
        // Dangdut Koplo Ketipung / Kendang ("Tak-Tung-Ndut") + Kick + Bass Groove
        if (step === 0 || step === 3 || step === 4 || step === 6) {
          const ndutOsc = this.ctx.createOscillator();
          const ndutGain = this.ctx.createGain();
          ndutOsc.type = 'sine';
          const isTak = step === 3;
          ndutOsc.frequency.setValueAtTime(isTak ? 260 : 148, t);
          ndutOsc.frequency.exponentialRampToValueAtTime(isTak ? 135 : 54, t + (isTak ? 0.09 : 0.19));
          ndutGain.gain.setValueAtTime(0.001, t);
          ndutGain.gain.linearRampToValueAtTime(isTak ? 0.62 : 0.88, t + 0.01);
          ndutGain.gain.exponentialRampToValueAtTime(0.001, t + (isTak ? 0.12 : 0.28));
          ndutOsc.connect(ndutGain);
          ndutGain.connect(this.channelNodes[isTak ? 1 : 0].inputGain);
          ndutOsc.start(t);
          ndutOsc.stop(t + 0.3);
        }
        if (step % 2 === 1) {
          const bassOsc = this.ctx.createOscillator();
          const bassGain = this.ctx.createGain();
          bassOsc.type = 'triangle';
          const koploNotes = [65.4, 73.4, 82.4, 98.0];
          bassOsc.frequency.setValueAtTime(koploNotes[(step >> 1) % koploNotes.length], t);
          bassGain.gain.setValueAtTime(0.001, t);
          bassGain.gain.linearRampToValueAtTime(0.56, t + 0.012);
          bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
          bassOsc.connect(bassGain);
          bassGain.connect(this.channelNodes[2].inputGain);
          bassOsc.start(t);
          bassOsc.stop(t + 0.21);
        }
        if ((step === 2 || step === 5 || step === 7) && this.noiseBuffer) {
          const hatSrc = this.ctx.createBufferSource();
          hatSrc.buffer = this.noiseBuffer;
          const hp = this.ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 3400;
          const hg = this.ctx.createGain();
          hg.gain.setValueAtTime(0.5, t);
          hg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          hatSrc.connect(hp);
          hp.connect(hg);
          hg.connect(this.channelNodes[4].inputGain);
          hatSrc.start(t, 0, 0.09);
        }
        return;
      }

      if (pat === 'jedag_jedug') {
        // DJ Horeg Jedag-Jedug 135 BPM Kick + Saw Lead + Sub Drop
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(132, t);
        kickOsc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
        kickGain.gain.setValueAtTime(0.001, t);
        kickGain.gain.linearRampToValueAtTime(0.95, t + 0.008);
        kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        kickOsc.connect(kickGain);
        kickGain.connect(this.channelNodes[0].inputGain);
        kickOsc.start(t);
        kickOsc.stop(t + 0.28);

        if (step % 2 === 1) {
          const leadOsc = this.ctx.createOscillator();
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(2200, t);
          lp.frequency.exponentialRampToValueAtTime(420, t + 0.16);
          const lg = this.ctx.createGain();
          leadOsc.type = 'sawtooth';
          const arp = [110, 130.8, 146.8, 164.8];
          leadOsc.frequency.setValueAtTime(arp[(step >> 1) % arp.length], t);
          lg.gain.setValueAtTime(0.001, t);
          lg.gain.linearRampToValueAtTime(0.36, t + 0.01);
          lg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          leadOsc.connect(lp);
          lp.connect(lg);
          lg.connect(this.channelNodes[4].inputGain);
          leadOsc.start(t);
          leadOsc.stop(t + 0.2);
        }
        if ((step === 2 || step === 6) && this.noiseBuffer) {
          const clSrc = this.ctx.createBufferSource();
          clSrc.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1900;
          const cg = this.ctx.createGain();
          cg.gain.setValueAtTime(0.65, t);
          cg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          clSrc.connect(bp);
          bp.connect(cg);
          cg.connect(this.channelNodes[1].inputGain);
          clSrc.start(t, 0, 0.13);
        }
        return;
      }

      // Default: 'battle_bass' (Heavy Indonesian Horeg Kick Sub + Groove)
      if (step % 2 === 0) {
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(118, t);
        kickOsc.frequency.exponentialRampToValueAtTime(40, t + 0.22);

        kickGain.gain.setValueAtTime(0.001, t);
        kickGain.gain.linearRampToValueAtTime(0.95, t + 0.012);
        kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

        kickOsc.connect(kickGain);
        kickGain.connect(this.channelNodes[0].inputGain);
        kickOsc.start(t);
        kickOsc.stop(t + 0.38);
      }

      if (step === 1 || step === 3 || step === 5 || step === 7) {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(step === 7 ? 73.4 : 55.0, t);
        bassGain.gain.setValueAtTime(0.001, t);
        bassGain.gain.linearRampToValueAtTime(0.58, t + 0.015);
        bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

        bassOsc.connect(bassGain);
        bassGain.connect(this.channelNodes[2].inputGain);
        bassOsc.start(t);
        bassOsc.stop(t + 0.24);
      }

      if ((step === 2 || step === 6) && this.noiseBuffer) {
        const snSrc = this.ctx.createBufferSource();
        snSrc.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800;
        const snGain = this.ctx.createGain();
        snGain.gain.setValueAtTime(0.72, t);
        snGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        snSrc.connect(hp);
        hp.connect(snGain);
        snGain.connect(this.channelNodes[1].inputGain);
        snSrc.start(t, 0, 0.15);
      }
    };

    const intervalMs =
      this.cekPattern === 'jedag_jedug'
        ? 220
        : this.cekPattern === 'koplo_kendang'
          ? 200
          : this.cekPattern === 'sub_sweep'
            ? 280
            : 260;

    triggerBeat();
    this.cekLoopTimer = window.setInterval(triggerBeat, intervalMs);
    return true;
  }

  public stopCekSound(): void {
    this.cekActive = false;
    if (this.cekLoopTimer !== null) {
      clearInterval(this.cekLoopTimer);
      this.cekLoopTimer = null;
    }
    const mp3ActuallyPlaying = Boolean(
      this.mp3FileName &&
        (this.mp3UsesDirectElement
          ? this.directAudioEl && !this.directAudioEl.paused
          : this.chunkActiveSource || this.mp3BufferSource)
    );
    if (!mp3ActuallyPlaying) {
      this.isPlaying = false;
    }
  }

  public updateTruckEngineAudio(isDriving: boolean, speedAbs: number): void {
    if (!this.ctx) return;
    if (!isDriving || !this.ambientAudioEnabled) {
      if (this.engineGain) {
        this.setParamSmooth(this.engineGain.gain, 0, 0.08);
      }
      return;
    }
    if (!this.engineOsc || !this.engineSubOsc || !this.engineGain) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 46;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 24;

      const dieselFilter = this.ctx.createBiquadFilter();
      dieselFilter.type = 'lowpass';
      dieselFilter.frequency.value = 180;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc.connect(dieselFilter);
      this.engineSubOsc.connect(dieselFilter);
      dieselFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.engineSubOsc.start();
    }

    const rev = Math.min(1, speedAbs / 4.5);
    this.setParamSmooth(this.engineOsc.frequency, 44 + rev * 46, 0.08);
    this.setParamSmooth(this.engineSubOsc.frequency, 22 + rev * 22, 0.08);
    this.setParamSmooth(this.engineGain.gain, 0.045 + rev * 0.065, 0.08);
  }

  public setGensetAudioEnabled(enabled: boolean): void {
    this.gensetAudioEnabled = enabled;
    if (!enabled && this.ctx && this.gensetGain) {
      this.setParamSmooth(this.gensetGain.gain, 0, 0.08);
    }
  }

  public isGensetAudioEnabled(): boolean {
    return this.gensetAudioEnabled;
  }

  public updateGensetAudio(gensetActive: boolean, distToGenset: number, loadRatio: number): void {
    this.gensetHardwareOn = gensetActive;
    if (!this.ctx) return;
    if (!gensetActive || !this.gensetAudioEnabled || distToGenset > 20) {
      if (this.gensetGain) {
        this.setParamSmooth(this.gensetGain.gain, 0, 0.12);
      }
      return;
    }
    if (!this.gensetOsc || !this.gensetSubOsc || !this.gensetGain) {
      this.gensetOsc = this.ctx.createOscillator();
      this.gensetOsc.type = 'sawtooth';
      this.gensetOsc.frequency.value = 50;

      this.gensetSubOsc = this.ctx.createOscillator();
      this.gensetSubOsc.type = 'triangle';
      this.gensetSubOsc.frequency.value = 25;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 145;

      this.gensetGain = this.ctx.createGain();
      this.gensetGain.gain.value = 0;

      this.gensetOsc.connect(lp);
      this.gensetSubOsc.connect(lp);
      lp.connect(this.gensetGain);
      this.gensetGain.connect(this.ctx.destination);
      this.gensetOsc.start();
      this.gensetSubOsc.start();
    }

    const proximity = Math.max(0, 1 - distToGenset / 18);
    const atten = proximity * proximity;
    const rpmDrop = Math.min(2.2, loadRatio * 2.2);
    this.setParamSmooth(this.gensetOsc.frequency, 50 - rpmDrop, 0.15);
    this.setParamSmooth(this.gensetSubOsc.frequency, 25 - rpmDrop * 0.5, 0.15);
    this.setParamSmooth(this.gensetGain.gain, atten * (0.016 + loadRatio * 0.014), 0.14);
  }

  public getRtaBins(): Uint8Array<ArrayBuffer> {
    const dspCompanionActive = Boolean(
      this.dspSourceConnected &&
        this.ctx &&
        this.ctx.state === 'running' &&
        this.dspAudioEl &&
        !this.dspAudioEl.paused
    );
    if (this.mp3UsesDirectElement && !this.cekActive && !dspCompanionActive) {
      if (!this.directAudioEl || this.directAudioEl.paused) {
        this.fftData.fill(0);
      }
      return this.fftData;
    }
    if (this.masterAnalyser && this.ctx && this.ctx.state === 'running') {
      this.masterAnalyser.getByteFrequencyData(this.fftData);
    } else {
      this.fftData.fill(0);
    }
    return this.fftData;
  }

  public setSourceMode(mode: AudioSourceMode): void {
    this.sourceMode = mode;
    if (this.mp3FileName) {
      this.setPlaying(this.isPlaying);
    }
  }

  public setRoomDoorStates(studioOpen: boolean, gudangOpen: boolean): void {
    const changed = this.studioDoorOpen !== studioOpen || this.gudangDoorOpen !== gudangOpen;
    this.studioDoorOpen = studioOpen;
    this.gudangDoorOpen = gudangOpen;
    if (!changed) return;
    this.updateDirectFallbackAtten();
    if (this.ctx) {
      this.applySpatialAcoustics(0.11);
    }
  }

  private computeRoomZone(lx: number, ly: number, lz: number): {
    zone:
      | 'studio_hall'
      | 'studio_stage'
      | 'studio_rear'
      | 'outside_open'
      | 'outside_closed'
      | 'gudang'
      | 'rumah';
    inStudio: boolean;
    inGudang: boolean;
    inRumah: boolean;
    wallDist: number;
    distToStudioDoor: number;
    westExposure: number;
  } {
    const inStudio = lx >= -12.4 && lx <= 12.4 && lz >= -12.7 && lz <= 13.1;
    const inGudang = lx >= -51.5 && lx <= -31.6 && lz >= -12.2 && lz <= -0.8;
    const inRumah = lx < -32.2 && lx > -48.5 && lz >= 1.7 && lz <= 12.3;

    const ex = Math.max(0, Math.abs(lx) - 12.4);
    const ez = lz < -12.7 ? -12.7 - lz : lz > 13.1 ? lz - 13.1 : 0;
    const wallDist = Math.hypot(ex, ez);

    // West Studio Roller Shutter opening centered at x = -12.4, z in [-4.75, +0.75] (center z = -2.0)
    const doorDx = lx - -12.4;
    const doorDz = lz - -2.0;
    const distToStudioDoor = Math.hypot(doorDx, doorDz);
    // 1.0 directly outside West shutter, tapering smoothly around building corners to 0.22 on East/far walls
    let westExposure = 0.22;
    if (lx <= -12.2) {
      const zOff = Math.max(0, Math.abs(lz - -2.0) - 2.9);
      westExposure = Math.max(0.45, Math.min(1.0, 1.0 - zOff / 18.0));
    } else if (lx < 0) {
      westExposure = Math.max(0.24, 0.55 - (lx + 12.2) / 28.0);
    }

    let zone:
      | 'studio_hall'
      | 'studio_stage'
      | 'studio_rear'
      | 'outside_open'
      | 'outside_closed'
      | 'gudang'
      | 'rumah';
    if (inStudio) {
      const onStage = ly > 2.1 && Math.abs(lx) < 6.0 && lz < -3.4 && lz > -10.2;
      const behindStacks = lz < -4.8 && !onStage;
      zone = onStage ? 'studio_stage' : behindStacks ? 'studio_rear' : 'studio_hall';
    } else if (inGudang) {
      zone = 'gudang';
    } else if (inRumah) {
      zone = 'rumah';
    } else {
      zone = this.studioDoorOpen ? 'outside_open' : 'outside_closed';
    }

    return { zone, inStudio, inGudang, inRumah, wallDist, distToStudioDoor, westExposure };
  }

  private updateDirectFallbackAtten(): void {
    if (!this.mp3UsesDirectElement) return;
    const { x: lx, y: ly, z: lz } = this.listenerPos;
    const room = this.computeRoomZone(lx, ly, lz);
    const distLeft = Math.hypot(-7.25 - lx, -4.25 - lz);
    const distRight = Math.hypot(7.25 - lx, -4.25 - lz);
    const avgDist = (distLeft + distRight) * 0.5;

    if (room.inStudio) {
      this.directDistAtten = Math.max(0.76, Math.min(1.0, 1.02 - Math.max(0, avgDist - 5.5) * 0.012));
    } else if (room.inRumah) {
      this.directDistAtten = this.studioDoorOpen ? 0.16 : 0.09;
    } else if (room.inGudang) {
      const openPath = this.studioDoorOpen && this.gudangDoorOpen;
      this.directDistAtten = openPath ? 0.34 : this.studioDoorOpen ? 0.16 : 0.10;
    } else if (!this.studioDoorOpen) {
      // Closed Studio acoustic walls: muffled exterior rumble fading cleanly with distance
      this.directDistAtten = Math.max(0.06, Math.min(0.36, 0.36 / (1 + room.wallDist * 0.085)));
    } else {
      // Open Studio West Shutter: sound pours out the doorway and tapers across courtyard/village
      const doorCarry = 0.88 / (1 + room.distToStudioDoor * 0.055);
      const sideBleed = 0.34 / (1 + room.wallDist * 0.075);
      this.directDistAtten = Math.max(
        0.07,
        Math.min(0.92, sideBleed + (doorCarry - sideBleed) * room.westExposure)
      );
    }
    this.syncDirectAudioVolume();
  }

  public updateListenerTransform(x: number, y: number, z: number, yaw: number): void {
    this.listenerPos = { x, y, z };
    this.listenerYaw = yaw;
    const nowMs = performance.now();
    const moved =
      Math.abs(x - this.lastSpatialPos.x) > 0.08 ||
      Math.abs(z - this.lastSpatialPos.z) > 0.08 ||
      Math.abs(yaw - this.lastSpatialPos.yaw) > 0.03;
    if (!moved || nowMs - this.lastSpatialUpdateMs < 55) return;
    this.lastSpatialUpdateMs = nowMs;
    this.lastSpatialPos = { x, z, yaw };
    if (this.mp3UsesDirectElement) {
      this.updateDirectFallbackAtten();
    }
    if (this.ctx) {
      this.applySpatialAcoustics(0.065);
    }
  }

  private applySpatialAcoustics(rampTau = 0.045): void {
    if (!this.ctx) return;

    const lx = this.listenerPos.x;
    const ly = this.listenerPos.y;
    const lz = this.listenerPos.z;
    const room = this.computeRoomZone(lx, ly, lz);

    const dxL = -7.25 - lx;
    const dzL = -4.25 - lz;
    const dxR = 7.25 - lx;
    const dzR = -4.25 - lz;

    const distLeft = Math.hypot(dxL, dzL);
    const distRight = Math.hypot(dxR, dzR);
    const avgDist = (distLeft + distRight) * 0.5;

    // Effective stereo source direction: inside studio -> L/R PA stacks; outside open studio -> West doorway diffraction
    const rightX = Math.cos(this.listenerYaw);
    const rightZ = -Math.sin(this.listenerYaw);
    const forwardX = -Math.sin(this.listenerYaw);
    const forwardZ = -Math.cos(this.listenerYaw);
    const widthMult = Math.max(0.4, Math.min(1.5, this.cachedStereoWidth));

    let panL: number;
    let panR: number;
    if (room.inStudio) {
      panL = Math.max(-0.98, Math.min(0.98, ((dxL * rightX + dzL * rightZ) / Math.max(1.2, distLeft)) * 0.92 * widthMult));
      panR = Math.max(-0.98, Math.min(0.98, ((dxR * rightX + dzR * rightZ) / Math.max(1.2, distRight)) * 0.92 * widthMult));
    } else if (this.studioDoorOpen && room.westExposure > 0.45 && !room.inRumah) {
      // Sound radiates from the open West Studio doorway (-12.4, -2.0) with slight doorway stereo spread
      const dDoorL_x = -12.4 - lx;
      const dDoorL_z = -4.0 - lz;
      const dDoorR_x = -12.4 - lx;
      const dDoorR_z = 0.0 - lz;
      const dDL = Math.max(1.5, Math.hypot(dDoorL_x, dDoorL_z));
      const dDR = Math.max(1.5, Math.hypot(dDoorR_x, dDoorR_z));
      panL = Math.max(-0.95, Math.min(0.95, ((dDoorL_x * rightX + dDoorL_z * rightZ) / dDL) * 0.85 * Math.min(1.15, widthMult)));
      panR = Math.max(-0.95, Math.min(0.95, ((dDoorR_x * rightX + dDoorR_z * rightZ) / dDR) * 0.85 * Math.min(1.15, widthMult)));
    } else {
      // Enclosed exterior / distant building: narrower stereo image coming from studio building center (0, 0)
      const toStudioX = 0 - lx;
      const toStudioZ = 0 - lz;
      const dS = Math.max(2.0, Math.hypot(toStudioX, toStudioZ));
      const basePan = Math.max(-0.82, Math.min(0.82, ((toStudioX * rightX + toStudioZ * rightZ) / dS) * 0.72));
      panL = Math.max(-0.9, basePan - 0.08);
      panR = Math.min(0.9, basePan + 0.08);
    }

    this.setParamSmooth(this.leftStackPanner?.pan, panL, rampTau);
    this.setParamSmooth(this.rightStackPanner?.pan, panR, rampTau);

    const bleedAmt = room.inStudio
      ? widthMult < 1.0
        ? 0.1 + (1.0 - widthMult) * 0.55
        : Math.max(0.0, 0.1 - (widthMult - 1.0) * 0.2)
      : 0.28;
    this.setParamSmooth(this.leftStackBleedGain?.gain, bleedAmt, rampTau);
    this.setParamSmooth(this.rightStackBleedGain?.gain, bleedAmt, rampTau);

    // Distance & Room-Physics Attenuation for Sub-Bass vs Mid-Highs
    let subSpatial = 0;
    let midSpatial = 0;
    let midAttenL = 0;
    let midAttenR = 0;

    if (room.inStudio) {
      // Inside Studio Sound System BPA: tight indoor bass loading + crisp line-array throw across the 25m hall
      const subL = this.cachedSpeakonL ? Math.min(1.08, 1.06 * (11.5 / (10.0 + distLeft * 0.16))) : 0;
      const subR = this.cachedSpeakonR ? Math.min(1.08, 1.06 * (11.5 / (10.0 + distRight * 0.16))) : 0;
      subSpatial = (subL + subR) * 0.5;

      midAttenL = this.cachedSpeakonL ? Math.min(1.02, 10.2 / (8.4 + distLeft * 0.24)) : 0;
      midAttenR = this.cachedSpeakonR ? Math.min(1.02, 10.2 / (8.4 + distRight * 0.24)) : 0;
      midSpatial = (midAttenL + midAttenR) * 0.5;

      // Behind PA stacks inside studio: slightly lower direct mid-high, heavy sub wrap-around
      if (room.zone === 'studio_rear') {
        midSpatial *= 0.68;
        subSpatial *= 1.05;
      } else if (room.zone === 'studio_stage') {
        midSpatial *= 0.86;
        subSpatial *= 0.96;
      }
    } else if (room.inRumah) {
      // Inside Rumah Bangto: enclosed residential walls heavily block mid-highs, only faint low sub-bass thump penetrates
      const spkActive = (this.cachedSpeakonL ? 0.5 : 0) + (this.cachedSpeakonR ? 0.5 : 0);
      const doorFactor = this.studioDoorOpen ? 1.0 : 0.58;
      subSpatial = spkActive * 0.24 * doorFactor;
      midSpatial = spkActive * 0.065 * doorFactor;
      midAttenL = this.cachedSpeakonL ? midSpatial : 0;
      midAttenR = this.cachedSpeakonR ? midSpatial : 0;
    } else if (room.inGudang) {
      // Inside Gudang & Workshop BPA: concrete/metal warehouse ~28m west of Studio
      const spkActive = (this.cachedSpeakonL ? 0.5 : 0) + (this.cachedSpeakonR ? 0.5 : 0);
      const openCorridor = this.studioDoorOpen && this.gudangDoorOpen;
      const distFactor = 1.0 / (1 + Math.max(0, room.distToStudioDoor - 18) * 0.045);
      if (openCorridor) {
        subSpatial = spkActive * 0.42 * distFactor;
        midSpatial = spkActive * 0.24 * distFactor;
      } else if (this.studioDoorOpen || this.gudangDoorOpen) {
        subSpatial = spkActive * 0.28 * distFactor;
        midSpatial = spkActive * 0.095 * distFactor;
      } else {
        subSpatial = spkActive * 0.18 * distFactor;
        midSpatial = spkActive * 0.045 * distFactor;
      }
      midAttenL = this.cachedSpeakonL ? midSpatial : 0;
      midAttenR = this.cachedSpeakonR ? midSpatial : 0;
    } else if (!this.studioDoorOpen) {
      // Outside Studio with Roller Shutter CLOSED:
      // Acoustic concrete walls block mid-highs sharply, while deep sub-bass still rumbles through walls!
      const spkActive = (this.cachedSpeakonL ? 0.5 : 0) + (this.cachedSpeakonR ? 0.5 : 0);
      subSpatial = spkActive * Math.max(0.045, 0.58 / (1 + room.wallDist * 0.062));
      midSpatial = spkActive * Math.max(0.018, 0.20 / (1 + room.wallDist * 0.095));
      midAttenL = this.cachedSpeakonL ? midSpatial : 0;
      midAttenR = this.cachedSpeakonR ? midSpatial : 0;
    } else {
      // Outside Studio with West Roller Shutter OPEN:
      // Crisp sound spills out of the West doorway (-12.4, -2.0) and decays naturally across courtyard & village!
      const spkActive = (this.cachedSpeakonL ? 0.5 : 0) + (this.cachedSpeakonR ? 0.5 : 0);
      const subDoor = 0.88 / (1 + room.distToStudioDoor * 0.042);
      const subWall = 0.56 / (1 + room.wallDist * 0.062);
      subSpatial = spkActive * Math.max(0.055, subWall + (subDoor - subWall) * room.westExposure);

      const midDoor = 0.78 / (1 + room.distToStudioDoor * 0.065);
      const midWall = 0.20 / (1 + room.wallDist * 0.095);
      midSpatial = spkActive * Math.max(0.022, midWall + (midDoor - midWall) * room.westExposure);
      midAttenL = this.cachedSpeakonL ? midSpatial : 0;
      midAttenR = this.cachedSpeakonR ? midSpatial : 0;
    }

    if (this.leftStackGain && this.rightStackGain) {
      const denom = Math.max(0.02, (midAttenL + midAttenR) * 0.5);
      const wideGainBoost = room.inStudio && widthMult > 1.05 ? 1.0 + (widthMult - 1.05) * 0.16 : 1.0;
      const avgMaster = Math.max(0.05, (this.cachedMasterL + this.cachedMasterR) * 0.5);
      const balL = Math.max(0, Math.min(1.6, this.cachedMasterL / avgMaster));
      const balR = Math.max(0, Math.min(1.6, this.cachedMasterR / avgMaster));
      const ratioL = this.cachedSpeakonL
        ? Math.max(0, Math.min(1.45, (midAttenL / denom) * wideGainBoost * balL))
        : 0;
      const ratioR = this.cachedSpeakonR
        ? Math.max(0, Math.min(1.45, (midAttenR / denom) * wideGainBoost * balR))
        : 0;
      this.setParamSmooth(this.leftStackGain.gain, ratioL, rampTau);
      this.setParamSmooth(this.rightStackGain.gain, ratioR, rampTau);
    }

    // Acoustic Directivity, Wall Occlusion Low-Pass & Head Orientation Filtering
    if (this.acousticDirectivityFilter) {
      const targetX = room.inStudio ? 0 : this.studioDoorOpen && room.westExposure > 0.45 ? -12.4 : 0;
      const targetZ = room.inStudio ? -4.25 : this.studioDoorOpen && room.westExposure > 0.45 ? -2.0 : 0;
      const toSrcX = targetX - lx;
      const toSrcZ = targetZ - lz;
      const distSrc = Math.max(0.5, Math.hypot(toSrcX, toSrcZ));
      const facingDot = (toSrcX * forwardX + toSrcZ * forwardZ) / distSrc; // +1 facing sound, -1 facing away
      const headAngleFactor = facingDot < 0 ? 1 + facingDot * 0.34 : 1.0;

      let targetCutoff = 17500;
      if (room.inStudio) {
        if (room.zone === 'studio_rear') {
          targetCutoff = 1950;
        } else if (room.zone === 'studio_stage') {
          targetCutoff = Math.max(3600, 9200 * headAngleFactor);
        } else {
          // Crisp indoor studio PA horn clarity with gentle natural air roll-off across 25m hall
          const studioAir = Math.max(7200, 18800 * Math.exp(-Math.max(0, avgDist - 3.0) * 0.024));
          targetCutoff = Math.max(4200, studioAir * headAngleFactor);
        }
      } else if (room.inRumah) {
        targetCutoff = this.studioDoorOpen ? 460 : 340;
      } else if (room.inGudang) {
        if (this.studioDoorOpen && this.gudangDoorOpen) {
          targetCutoff = Math.max(1150, 2450 * headAngleFactor);
        } else {
          targetCutoff = this.studioDoorOpen || this.gudangDoorOpen ? 680 : 390;
        }
      } else if (!this.studioDoorOpen) {
        // Closed soundproof studio walls: unmistakable muffled low-pass bleed (720 Hz near wall -> 260 Hz far away)
        targetCutoff = Math.max(260, 740 * Math.exp(-room.wallDist * 0.028));
      } else {
        // Open Studio West Shutter: crisp bright spill right outside doorway, fading smoothly with outdoor distance
        const openAirCutoff = Math.max(1350, 11800 * Math.exp(-room.distToStudioDoor * 0.042));
        const closedWallCutoff = Math.max(320, 780 * Math.exp(-room.wallDist * 0.025));
        const blended = closedWallCutoff + (openAirCutoff - closedWallCutoff) * room.westExposure;
        targetCutoff = Math.max(380, blended * headAngleFactor);
      }
      this.setParamSmooth(this.acousticDirectivityFilter.frequency, targetCutoff, 0.085);
    }

    // Room-Specific Early Reflection & Echo Geometry (update delay times ONLY on zone change to avoid Doppler pitch warble!)
    const zoneChanged = this.lastAcousticZone !== room.zone;
    if (zoneChanged) {
      this.lastAcousticZone = room.zone;
      if (room.inStudio) {
        // Treated 24.8m x 25.8m x 7.4m Indoor Studio Acoustic Hall reflections
        this.setParamSmooth(this.earlyDelayL?.delayTime, 0.017, 0.05);
        this.setParamSmooth(this.earlyDelayR?.delayTime, 0.029, 0.05);
        this.setParamSmooth(this.earlyDelayMid?.delayTime, 0.048, 0.05);
        this.setParamSmooth(this.earlyDelayFar?.delayTime, 0.079, 0.05);
        this.setParamSmooth(this.delayNodeL?.delayTime, 0.092, 0.05);
        this.setParamSmooth(this.delayNodeR?.delayTime, 0.148, 0.05);
      } else if (room.inGudang) {
        // Concrete & Steel Warehouse reverberant reflection times
        this.setParamSmooth(this.earlyDelayL?.delayTime, 0.028, 0.05);
        this.setParamSmooth(this.earlyDelayR?.delayTime, 0.052, 0.05);
        this.setParamSmooth(this.earlyDelayMid?.delayTime, 0.088, 0.05);
        this.setParamSmooth(this.earlyDelayFar?.delayTime, 0.138, 0.05);
        this.setParamSmooth(this.delayNodeL?.delayTime, 0.142, 0.05);
        this.setParamSmooth(this.delayNodeR?.delayTime, 0.218, 0.05);
      } else if (room.inRumah) {
        // Small residential enclosed plaster rooms
        this.setParamSmooth(this.earlyDelayL?.delayTime, 0.011, 0.05);
        this.setParamSmooth(this.earlyDelayR?.delayTime, 0.019, 0.05);
        this.setParamSmooth(this.earlyDelayMid?.delayTime, 0.031, 0.05);
        this.setParamSmooth(this.earlyDelayFar?.delayTime, 0.049, 0.05);
        this.setParamSmooth(this.delayNodeL?.delayTime, 0.068, 0.05);
        this.setParamSmooth(this.delayNodeR?.delayTime, 0.105, 0.05);
      } else {
        // Open Courtyard, Road & Village Horizon outdoor reflection times
        this.setParamSmooth(this.earlyDelayL?.delayTime, 0.054, 0.05);
        this.setParamSmooth(this.earlyDelayR?.delayTime, 0.098, 0.05);
        this.setParamSmooth(this.earlyDelayMid?.delayTime, 0.165, 0.05);
        this.setParamSmooth(this.earlyDelayFar?.delayTime, 0.255, 0.05);
        this.setParamSmooth(this.delayNodeL?.delayTime, 0.215, 0.05);
        this.setParamSmooth(this.delayNodeR?.delayTime, 0.345, 0.05);
      }
    }

    // Room Acoustic Voicing (Indoor Studio Room Mode vs Warehouse Ring vs Outdoor Grass Ground-Bounce)
    const outdoorDistFactor = room.inStudio ? 0 : Math.min(1, Math.max(0, room.distToStudioDoor / 28.0));
    const fieldLiveDepth = Math.min(1, Math.max(0, this.cachedFxReverb * 1.15 + this.cachedFxDelay * 0.75));

    if (room.inStudio) {
      // Warm indoor acoustic room coupling (+1.35 dB @ 185 Hz) instead of outdoor grass notch
      this.setParamSmooth(this.fieldGroundNotchFilter?.frequency, 185, 0.1);
      this.setParamSmooth(this.fieldGroundNotchFilter?.gain, 1.35, 0.1);
      this.setParamSmooth(this.paHornPresenceFilter?.gain, 1.1 + fieldLiveDepth * 1.35, 0.08);
      this.setParamSmooth(this.paHornMudCutFilter?.gain, -0.75 - fieldLiveDepth * 0.85, 0.08);
      this.setParamSmooth(this.reverbToneFilter?.frequency, 3150, 0.09);
      this.setParamSmooth(this.delayToneFilter?.frequency, 2550, 0.09);
    } else if (room.inGudang) {
      // Bright concrete/sheet-metal warehouse ring
      this.setParamSmooth(this.fieldGroundNotchFilter?.frequency, 420, 0.1);
      this.setParamSmooth(this.fieldGroundNotchFilter?.gain, 1.8, 0.1);
      this.setParamSmooth(this.paHornPresenceFilter?.gain, 1.4, 0.08);
      this.setParamSmooth(this.paHornMudCutFilter?.gain, -0.6, 0.08);
      this.setParamSmooth(this.reverbToneFilter?.frequency, this.gudangDoorOpen ? 3850 : 1250, 0.09);
      this.setParamSmooth(this.delayToneFilter?.frequency, 2400, 0.09);
    } else if (room.inRumah) {
      // Soft enclosed residential rooms
      this.setParamSmooth(this.fieldGroundNotchFilter?.frequency, 220, 0.1);
      this.setParamSmooth(this.fieldGroundNotchFilter?.gain, 0.6, 0.1);
      this.setParamSmooth(this.paHornPresenceFilter?.gain, -1.5, 0.08);
      this.setParamSmooth(this.paHornMudCutFilter?.gain, -0.3, 0.08);
      this.setParamSmooth(this.reverbToneFilter?.frequency, 1150, 0.09);
      this.setParamSmooth(this.delayToneFilter?.frequency, 900, 0.09);
    } else if (!this.studioDoorOpen) {
      // Outside closed studio walls: dark, damped exterior bleed
      this.setParamSmooth(this.fieldGroundNotchFilter?.frequency, 290, 0.1);
      this.setParamSmooth(this.fieldGroundNotchFilter?.gain, -0.8, 0.1);
      this.setParamSmooth(this.paHornPresenceFilter?.gain, -1.2, 0.08);
      this.setParamSmooth(this.paHornMudCutFilter?.gain, -0.4, 0.08);
      this.setParamSmooth(this.reverbToneFilter?.frequency, 950, 0.09);
      this.setParamSmooth(this.delayToneFilter?.frequency, 850, 0.09);
    } else {
      // Open-air courtyard & village with open Studio door: grass ground-bounce notch + outdoor air bloom
      this.setParamSmooth(this.fieldGroundNotchFilter?.frequency, 325, 0.1);
      this.setParamSmooth(this.fieldGroundNotchFilter?.gain, -0.55 - outdoorDistFactor * 1.85, 0.1);
      this.setParamSmooth(this.paHornPresenceFilter?.gain, 0.65 + fieldLiveDepth * 1.65 + outdoorDistFactor * 0.55, 0.08);
      this.setParamSmooth(this.paHornMudCutFilter?.gain, -0.5 - fieldLiveDepth * 1.1, 0.08);
      this.setParamSmooth(this.reverbToneFilter?.frequency, Math.max(1550, 2650 - outdoorDistFactor * 950), 0.09);
      this.setParamSmooth(this.delayToneFilter?.frequency, Math.max(1250, 2150 - outdoorDistFactor * 750), 0.09);
    }

    // Room-Matched Reverb & Slapback Echo Sends
    const revRaw = Math.max(0, Math.min(1, this.cachedFxReverb));
    const delRaw = Math.max(0, Math.min(1, this.cachedFxDelay));

    if (this.reverbSendGain) {
      let reverbLevel = 0;
      if (room.inStudio) {
        // Realistic studio room reflections: subtle natural room air even at low knob + lush hall bloom as slider rises
        reverbLevel = revRaw < 0.02 ? 0.08 : Math.min(0.84, 0.12 + revRaw * 0.68);
      } else if (room.inGudang) {
        reverbLevel = this.gudangDoorOpen ? Math.min(0.86, 0.24 + revRaw * 0.58) : 0.12;
      } else if (room.inRumah) {
        reverbLevel = 0.06;
      } else if (!this.studioDoorOpen) {
        reverbLevel = revRaw * 0.22;
      } else {
        reverbLevel = revRaw < 0.02 ? 0 : Math.min(0.92, revRaw * 0.72 + outdoorDistFactor * revRaw * 0.22);
      }
      this.setParamSmooth(this.reverbSendGain.gain, reverbLevel, 0.055);
    }
    if (this.earlyCanopyGain) {
      const canopyLevel = room.inStudio
        ? 0.42 + revRaw * 0.44
        : room.inGudang
          ? 0.58 + revRaw * 0.36
          : !this.studioDoorOpen || room.inRumah
            ? 0.24
            : 0.46 + revRaw * 0.46 + outdoorDistFactor * 0.16;
      this.setParamSmooth(this.earlyCanopyGain.gain, canopyLevel, 0.055);
    }
    if (this.earlyCanopyFeedback) {
      const canopyFb = room.inStudio
        ? Math.min(0.44, 0.18 + revRaw * 0.24)
        : room.inGudang
          ? Math.min(0.54, 0.28 + revRaw * 0.26)
          : !this.studioDoorOpen || room.inRumah
            ? 0.12
            : Math.min(0.52, 0.16 + revRaw * 0.34);
      this.setParamSmooth(this.earlyCanopyFeedback.gain, canopyFb, 0.06);
    }

    if (this.delaySendGain) {
      let delayLevel = 0;
      if (room.inStudio) {
        // Controlled studio room slapback (tight, never muddy unless user boosts delay)
        delayLevel = delRaw < 0.02 ? 0 : Math.min(0.52, delRaw * 0.48);
      } else if (room.inGudang) {
        delayLevel = this.gudangDoorOpen && delRaw >= 0.02 ? Math.min(0.58, 0.1 + delRaw * 0.45) : 0;
      } else if (room.inRumah || !this.studioDoorOpen) {
        delayLevel = delRaw * 0.14;
      } else {
        delayLevel = delRaw < 0.02 ? 0 : Math.min(0.84, delRaw * 0.65 + outdoorDistFactor * delRaw * 0.2);
      }
      this.setParamSmooth(this.delaySendGain.gain, delayLevel, 0.055);
    }
    if (this.delayFeedback) {
      const fb = room.inStudio
        ? Math.min(0.38, 0.12 + delRaw * 0.24)
        : !this.studioDoorOpen || room.inRumah
          ? 0.12
          : Math.min(0.56, 0.18 + delRaw * 0.34 + outdoorDistFactor * 0.06);
      this.setParamSmooth(this.delayFeedback.gain, fb, 0.06);
    }

    this.activeSubTargetGain = this.baseSubPreSpatial * subSpatial;
    this.activeMidHighTargetGain = this.baseMidHighPreSpatial * midSpatial;
    this.updateDirectFallbackAtten();
    this.setParamSmooth(this.subGainNode?.gain, this.activeSubTargetGain, rampTau);
    this.setParamSmooth(this.midHighGainNode?.gain, this.activeMidHighTargetGain, rampTau);
  }

  public syncState(
    channels: MixerChannel[],
    masterFaderL: number,
    masterFaderR: number,
    rackUnits: RackUnitState[],
    cables: CableConnection[],
    fx?: AudioEffectsState,
    mixerPowerOn = true,
    dsp?: DspCrossoverState,
    gensetHardwareOn = true
  ): void {
    this.lastSyncArgs = [
      channels,
      masterFaderL,
      masterFaderR,
      rackUnits,
      cables,
      fx,
      mixerPowerOn,
      dsp,
      gensetHardwareOn,
    ];
    this.gensetHardwareOn = gensetHardwareOn;
    if (this.mp3UsesDirectElement) {
      this.syncDirectAudioVolume();
    }
    if (!this.ctx) return;

    const anySolo = channels.some((c) => c.solo);

    const snakeConnected = cables.find((c) => c.id === 'cable_snake_main')?.connected ?? true;
    const xlrRackConnected = cables.find((c) => c.id === 'cable_xlr_rack')?.connected ?? true;
    const speakonLConnected = cables.find((c) => c.id === 'cable_speakon_left')?.connected ?? true;
    const speakonRConnected = cables.find((c) => c.id === 'cable_speakon_right')?.connected ?? true;
    const speakonMonConnected = cables.find((c) => c.id === 'cable_speakon_mon')?.connected ?? true;

    const avrOn =
      gensetHardwareOn &&
      (rackUnits.find((r) => r.id === 'avr_top')?.power ?? true) &&
      !this.powerGrid.mcbTripped;
    const dspUnit = rackUnits.find((r) => r.id === 'dsp_lms');
    const eqUnit = rackUnits.find((r) => r.id === 'eq_graphic');
    const ampSub = rackUnits.find((r) => r.id === 'amp_sub');
    const ampMidHigh = rackUnits.find((r) => r.id === 'amp_midhigh');
    const ampMon = rackUnits.find((r) => r.id === 'amp_mon');

    const systemPowered = avrOn && (dspUnit?.power ?? true) && mixerPowerOn;

    if (this.channelNodes.length > 0) {
      channels.forEach((ch, idx) => {
        const node = this.channelNodes[idx];
        if (!node) return;

        const isAudible = !ch.mute && (!anySolo || ch.solo) && snakeConnected && mixerPowerOn;
        const faderCurve = isAudible ? Math.pow(ch.fader, 1.75) * 0.85 : 0;
        const gainCurve = 0.22 + ch.gain * 0.72;

        this.setParamSmooth(node.inputGain.gain, gainCurve, 0.025);
        this.setParamSmooth(node.lowFilter.gain, Math.min(6.5, ch.eqLow * 0.65), 0.025);
        this.setParamSmooth(node.midFilter.gain, Math.min(6.0, ch.eqMid * 0.65), 0.025);
        this.setParamSmooth(node.highFilter.gain, Math.min(6.5, ch.eqHigh * 0.65), 0.025);
        this.setParamSmooth(node.panner.pan, ch.pan, 0.025);
        this.setParamSmooth(node.faderGain.gain, faderCurve, 0.025);
        this.setParamSmooth(node.monSendGain.gain, isAudible ? ch.monSend * 0.45 : 0, 0.025);
      });
    }

    // Map 8 Mixer Strips smoothly onto the clean Series MP3 EQ Bus (responsive to user EQ & Preamp!)
    if (this.mp3MixGain && this.mp3EqLow && this.mp3EqLowMid && this.mp3EqMid && this.mp3EqHigh) {
      const chAudible = (idx: number) => {
        const c = channels[idx];
        return c && !c.mute && (!anySolo || c.solo) && snakeConnected ? c : null;
      };
      const sumWeight = (indices: number[]) => {
        let sum = 0;
        let count = 0;
        indices.forEach((i) => {
          const c = chAudible(i);
          if (c) {
            sum += c.fader * (0.55 + c.gain * 0.65);
          }
          count++;
        });
        return count > 0 ? sum / count : 0;
      };

      const wLow = sumWeight([0, 2]);
      const wLowMid = sumWeight([1, 3]);
      const wMid = sumWeight([4, 5, 6]);
      const wHigh = sumWeight([1, 7]);
      const weightedAvg = wLow * 0.25 + wLowMid * 0.25 + wMid * 0.35 + wHigh * 0.15;
      // Exact 0 dB unity reference: fader=0.75, gain=0.50 => 0.75 * (0.55 + 0.50*0.65) = 0.65625
      const unityRef = 0.65625;
      const overallMix =
        snakeConnected && mixerPowerOn && avrOn
          ? Math.min(1.28, Math.max(0, weightedAvg / unityRef))
          : 0;

      // Aggregate EQ Low/Mid/High, Stereo Pan, and Monitor Send across ALL audible channels (no dead knobs!)
      let eqLowSum = 0;
      let eqMidSum = 0;
      let eqHighSum = 0;
      let panSum = 0;
      let monSum = 0;
      let weightTotal = 0;
      for (let i = 0; i < channels.length; i++) {
        const c = chAudible(i);
        if (!c) continue;
        const w = Math.max(0.15, c.fader);
        eqLowSum += c.eqLow * w;
        eqMidSum += c.eqMid * w;
        eqHighSum += c.eqHigh * w;
        panSum += c.pan * w;
        monSum += c.monSend * w;
        weightTotal += w;
      }
      const eqLowVal = weightTotal > 0 ? (eqLowSum / weightTotal) * 0.72 : 0;
      const eqMidVal = weightTotal > 0 ? (eqMidSum / weightTotal) * 0.68 : 0;
      const eqHighVal = weightTotal > 0 ? (eqHighSum / weightTotal) * 0.72 : 0;
      const avgPan = weightTotal > 0 ? Math.max(-1, Math.min(1, panSum / weightTotal)) : 0;
      const avgMonSend = weightTotal > 0 ? Math.max(0, Math.min(1, monSum / weightTotal)) : 0;

      const bandDeltaLow = (wLow - unityRef) * 4.2 + eqLowVal;
      const bandDeltaLowMid = (wLowMid - unityRef) * 3.5;
      const bandDeltaMid = (wMid - unityRef) * 3.8 + eqMidVal;
      const bandDeltaHigh = (wHigh - unityRef) * 4.2 + eqHighVal;

      this.setParamSmooth(this.mp3EqLow.gain, Math.max(-12, Math.min(9.5, bandDeltaLow)), 0.03);
      this.setParamSmooth(this.mp3EqLowMid.gain, Math.max(-10, Math.min(6.0, bandDeltaLowMid)), 0.03);
      this.setParamSmooth(this.mp3EqMid.gain, Math.max(-12, Math.min(9.0, bandDeltaMid)), 0.03);
      this.setParamSmooth(this.mp3EqHigh.gain, Math.max(-12, Math.min(9.5, bandDeltaHigh)), 0.03);
      this.setParamSmooth(this.mp3PanNode?.pan, avgPan, 0.03);
      this.setParamSmooth(this.mp3MixGain.gain, overallMix, 0.03);
      this.setParamSmooth(this.mp3MonSendGain?.gain, avgMonSend * 0.72, 0.03);
    }

    // Cache outdoor FX, Master L/R balance, Dynamics & stack speakon states
    this.cachedSpeakonL = speakonLConnected;
    this.cachedSpeakonR = speakonRConnected;
    this.cachedMasterL = Math.max(0, Math.min(1, masterFaderL));
    this.cachedMasterR = Math.max(0, Math.min(1, masterFaderR));
    if (fx) {
      this.cachedSubOctaver = fx.subOctaver ?? 0;
      this.cachedStereoWidth = fx.stereoWidth ?? 1.0;
      this.cachedGateThreshold = Math.max(0, Math.min(0.12, fx.gateThreshold ?? 0));
      this.cachedFxReturn = Math.max(0, Math.min(1.5, fx.fxReturnLevel ?? 1.0));
      if (this.subHoregPeaking) {
        const subBoostDb = Math.min(11.5, fx.subHoregBoost * 5.2 + this.cachedSubOctaver * 3.8);
        this.setParamSmooth(
          this.subHoregPeaking.frequency,
          this.cachedSubOctaver > 0.3 ? 46 : 53,
          0.035
        );
        this.setParamSmooth(this.subHoregPeaking.gain, subBoostDb, 0.025);
      }
      if (this.subOctaveGain) {
        this.setParamSmooth(this.subOctaveGain.gain, Math.min(1.18, this.cachedSubOctaver * 1.12), 0.025);
      }
      if (this.busCompressor) {
        const compThresh = Math.max(-36, Math.min(0, fx.compThresholdDb ?? -14));
        const compRatio = Math.max(1, Math.min(12, fx.compRatio ?? 3));
        this.setParamSmooth(this.busCompressor.threshold, compThresh, 0.035);
        this.setParamSmooth(this.busCompressor.ratio, compRatio, 0.035);
      }
      if (this.safetyLimiter) {
        const limCeiling = Math.max(-12, Math.min(-0.5, fx.limiterCeilingDb ?? -1.5));
        this.setParamSmooth(this.safetyLimiter.threshold, limCeiling, 0.035);
      }
      if (this.fxReturnGain) {
        this.setParamSmooth(this.fxReturnGain.gain, this.cachedFxReturn, 0.04);
      }
      if (this.cachedGateThreshold <= 0.004 && this.noiseGateGain) {
        this.setParamSmooth(this.noiseGateGain.gain, 1.0, 0.03);
      }
      this.cachedFxReverb = fx.outdoorReverb;
      this.cachedFxDelay = fx.slapDelay;
    }

    const distStage = Math.hypot(this.listenerPos.x - 0, this.listenerPos.z - -6.2);

    // Apply 15-Band Graphic EQ with dynamic bypass when all bands are flat 0 dB
    const eqActive = Boolean(eqUnit?.power ?? true);
    let anyNonFlatGeq = false;
    this.geqFilters.forEach((f, idx) => {
      const bandDb = eqActive && dsp ? dsp.geqBands[idx] ?? 0 : 0;
      if (Math.abs(bandDb) > 0.05) anyNonFlatGeq = true;
      this.setParamSmooth(f.gain, Math.max(-9, Math.min(9, bandDb)), 0.03);
    });
    this.setGeqBypassed(!anyNonFlatGeq);

    const subHpfHz = dsp ? Math.max(26, Math.min(60, dsp.subHpfHz)) : 32;
    const crossHz = dsp ? Math.max(60, Math.min(150, dsp.subLpfHz)) : 100;
    const hornSplitHz = dsp ? Math.max(850, Math.min(2800, dsp.midHighSplitHz)) : 1400;

    this.setParamSmooth(this.subSonicHpfFilter?.frequency, subHpfHz, 0.03);
    this.setParamSmooth(this.subBassFilter?.frequency, crossHz, 0.03);
    this.setParamSmooth(this.midHighFilter?.frequency, crossHz, 0.03);
    if (this.midHornTrimFilter) {
      this.setParamSmooth(this.midHornTrimFilter.frequency, hornSplitHz, 0.03);
      this.setParamSmooth(this.midHornTrimFilter.gain, 0, 0.03);
    }
    if (this.highHornTrimFilter) {
      this.setParamSmooth(this.highHornTrimFilter.frequency, hornSplitHz, 0.03);
      const hornDeltaDb = dsp ? dsp.highGainDb - dsp.midGainDb : 0;
      this.setParamSmooth(this.highHornTrimFilter.gain, Math.max(-10, Math.min(8, hornDeltaDb)), 0.03);
    }

    const dbToLin = (db: number) => Math.pow(10, Math.max(-12, Math.min(6, db)) / 20);

    const masterScalar =
      (masterFaderL + masterFaderR) * 0.5 * (xlrRackConnected && systemPowered ? 1 : 0);

    const subAmpActive =
      ampSub &&
      ampSub.power &&
      !ampSub.mutedA &&
      !ampSub.mutedB &&
      !ampSub.protect &&
      !(dsp?.subMute ?? false);
    const subAmpGain = subAmpActive ? (ampSub.gainA + ampSub.gainB) * 0.5 : 0;
    const horegMult = fx ? 1.0 + Math.min(1.8, fx.subHoregBoost) * 0.38 : 1.0;
    const dspSubMult = dsp ? dbToLin(dsp.subGainDb) : 1.0;

    this.baseSubPreSpatial = masterScalar * subAmpGain * horegMult * dspSubMult * 1.54;

    const midHighActive =
      ampMidHigh &&
      ampMidHigh.power &&
      !ampMidHigh.mutedA &&
      !ampMidHigh.mutedB &&
      !ampMidHigh.protect &&
      !(dsp?.midHighMute ?? false);
    const midHighGain = midHighActive ? (ampMidHigh.gainA + ampMidHigh.gainB) * 0.5 : 0;
    const dspMidMult = dsp ? dbToLin(dsp.midGainDb) : 1.0;
    this.baseMidHighPreSpatial = masterScalar * midHighGain * dspMidMult * 1.38;

    this.applySpatialAcoustics(0.035);

    const monActive =
      avrOn &&
      speakonMonConnected &&
      ampMon &&
      ampMon.power &&
      !ampMon.mutedA &&
      !ampMon.protect &&
      !(dsp?.monMute ?? false);
    const monStageProximity = distStage < 6.0 ? 0.12 : 0.015;
    this.baseMonTargetGain = monActive ? ampMon.gainA * monStageProximity : 0;
    this.setParamSmooth(this.monitorBusGain?.gain, this.baseMonTargetGain, 0.035);
  }

  public resetMcbBreaker(rackUnits: RackUnitState[]): void {
    this.powerGrid.mcbTripped = false;
    this.overloadAccumSec = 0;
    this.ampClipAccumSec = {};
    this.ampProtectRemainSec = {};
    const avr = rackUnits.find((u) => u.id === 'avr_top');
    if (avr) avr.power = true;
    rackUnits.forEach((u) => {
      u.protect = false;
      u.clip = false;
      u.tempC = Math.min(u.tempC, 46);
    });
    this.playClickSound(840);
  }

  public serviceRackUnit(unitId: string, rackUnits: RackUnitState[]): void {
    this.ampClipAccumSec[unitId] = 0;
    this.ampProtectRemainSec[unitId] = 0;
    this.servicedCoolingMap[unitId] = true;
    if (unitId === 'avr_top') {
      this.powerGrid.mcbTripped = false;
      this.overloadAccumSec = 0;
    }
    const target = rackUnits.find((u) => u.id === unitId);
    if (target) {
      target.protect = false;
      target.clip = false;
      target.power = true;
      target.tempC = 32.5;
    }
    this.playWorkshopToolSound('relay');
  }

  public triggerAmpTestFault(unitId: string, rackUnits: RackUnitState[]): void {
    this.servicedCoolingMap[unitId] = false;
    this.ampProtectRemainSec[unitId] = 8.0;
    const target = rackUnits.find((u) => u.id === unitId);
    if (target) {
      target.protect = true;
      target.clip = true;
      target.tempC = Math.max(target.tempC, 89.5);
    }
    this.playMcbTripSound(340);
  }

  public getPowerGrid(): PowerGridTelemetry {
    return this.powerGrid;
  }

  public getTelemetry(
    channels: MixerChannel[],
    rackUnits: RackUnitState[]
  ): {
    channelMeters: number[];
    fft: Uint8Array<ArrayBuffer>;
    masterVuL: number;
    masterVuR: number;
    subBassEnergy: number;
    powerGrid: PowerGridTelemetry;
  } {
    const nowMs = performance.now();
    const dt =
      this.lastGridTickMs > 0
        ? Math.min(0.25, Math.max(0.008, (nowMs - this.lastGridTickMs) / 1000))
        : 0.016;
    this.lastGridTickMs = nowMs;

    const isAudioActive =
      (this.getPlaying() || this.cekActive) &&
      Boolean(this.mp3FileName || this.cekActive) &&
      (this.mp3UsesDirectElement || Boolean(this.ctx));

    let channelMeters: number[] = this.cachedChannelMeters;
    let subBassEnergy = this.cachedSubBassEnergy;
    let masterVuL = this.cachedMasterVuL;
    let masterVuR = this.cachedMasterVuR;

    if (!isAudioActive) {
      if (this.cachedChannelMeters.length !== channels.length) {
        this.cachedChannelMeters = new Array(channels.length).fill(0);
      } else {
        this.cachedChannelMeters.fill(0);
      }
      channelMeters = this.cachedChannelMeters;
      this.cachedSubBassEnergy = 0;
      this.cachedMasterVuL = 0;
      this.cachedMasterVuR = 0;
      subBassEnergy = 0;
      masterVuL = 0;
      masterVuR = 0;
    } else if (nowMs - this.lastFftSampleMs >= 48 || this.cachedChannelMeters.length !== channels.length) {
      // Sample FFT at ~20 Hz instead of 60 Hz to prevent Android WebView audio-thread buffer lock contention
      this.lastFftSampleMs = nowMs;
      const dspCompanionActive = Boolean(
        this.dspSourceConnected &&
          this.ctx &&
          this.ctx.state === 'running' &&
          this.dspAudioEl &&
          !this.dspAudioEl.paused
      );
      if (this.mp3UsesDirectElement) {
        if (this.isPlaying && this.directAudioEl && !this.directAudioEl.paused) {
          this.syncDspAudioCompanion(true);
        }
        if (dspCompanionActive && this.masterAnalyser) {
          this.masterAnalyser.getFloatTimeDomainData(this.masterTimeData);
          let sumSqProbe = 0;
          for (let i = 0; i < this.masterTimeData.length; i++) {
            const s = this.masterTimeData[i];
            sumSqProbe += s * s;
          }
          const probeRms = Math.sqrt(sumSqProbe / Math.max(1, this.masterTimeData.length));
          if (probeRms > 0.0018) {
            this.dspHealthyTicks++;
            this.dspZeroSignalTicks = 0;
            if (this.dspHealthyTicks >= 2 && !this.dspAudioVerified) {
              this.dspAudioVerified = true;
            }
          } else if (!this.dspAudioVerified) {
            // Only track zero-signal before initial DSP verification; never un-verify during quiet song passages!
            this.dspZeroSignalTicks++;
            this.dspHealthyTicks = 0;
          }
        } else {
          this.dspAudioVerified = false;
          this.dspHealthyTicks = 0;
        }
        this.syncDirectAudioVolume();
      }
      if (this.mp3UsesDirectElement && (!dspCompanionActive || !this.dspAudioVerified) && !this.cekActive) {
        const t = nowMs * 0.001;
        const drive = this.directTargetVolume;
        for (let b = 0; b < this.fftData.length; b++) {
          const bandProfile = Math.max(0.18, 1 - b / (this.fftData.length * 1.15));
          const wave = 0.52 + 0.48 * Math.sin(t * (7.4 + (b % 5) * 2.1) + b * 0.85);
          this.fftData[b] = Math.round(Math.min(240, drive * bandProfile * wave * 230));
        }
        const anySolo = channels.some((c) => c.solo);
        if (this.cachedChannelMeters.length !== channels.length) {
          this.cachedChannelMeters = new Array(channels.length).fill(0);
        }
        for (let i = 0; i < channels.length; i++) {
          const ch = channels[i];
          const active = ch && !ch.mute && (!anySolo || ch.solo);
          const pulse = 0.48 + 0.45 * Math.abs(Math.sin(t * (4.8 + i * 0.9)));
          this.cachedChannelMeters[i] = active ? Math.min(1, ch.fader * drive * pulse) : 0;
        }
        channelMeters = this.cachedChannelMeters;
        subBassEnergy = Math.min(1, drive * (0.45 + 0.35 * Math.abs(Math.sin(t * 4.4))));
        masterVuL = Math.min(1, drive * 0.72);
        masterVuR = Math.min(1, drive * 0.70);
        this.cachedSubBassEnergy = subBassEnergy;
        this.cachedMasterVuL = masterVuL;
        this.cachedMasterVuR = masterVuR;
      } else {
        if (this.masterAnalyser) {
          this.masterAnalyser.getByteFrequencyData(this.fftData);
          this.masterAnalyser.getFloatTimeDomainData(this.masterTimeData);
        }

        const binRanges: [number, number][] = [
          [0, 2],
          [2, 5],
          [5, 8],
          [8, 13],
          [13, 20],
          [20, 29],
          [29, 40],
          [40, 56],
        ];
        const anySolo = channels.some((c) => c.solo);
        if (this.cachedChannelMeters.length !== channels.length) {
          this.cachedChannelMeters = new Array(channels.length).fill(0);
        }
        for (let i = 0; i < channels.length; i++) {
          const ch = channels[i];
          const [b0, b1] = binRanges[i] ?? [0, 8];
          let peakBin = 0;
          for (let b = b0; b < b1; b++) {
            const val = (this.fftData[b] || 0) / 255;
            if (val > peakBin) peakBin = val;
          }
          const active = ch && !ch.mute && (!anySolo || ch.solo);
          const weight = active ? Math.min(1.25, ch.fader * (0.65 + ch.gain * 0.65)) : 0;
          this.cachedChannelMeters[i] = Math.min(1, peakBin * weight * 1.15);
        }
        channelMeters = this.cachedChannelMeters;

        let sumSub = 0;
        for (let i = 0; i < 6; i++) sumSub += this.fftData[i] || 0;
        subBassEnergy = Math.min(1, sumSub / (6 * 245));

        let truePeak = 0;
        let sumSq = 0;
        for (let i = 0; i < this.masterTimeData.length; i++) {
          const s = this.masterTimeData[i];
          const abs = Math.abs(s);
          if (abs > truePeak) truePeak = abs;
          sumSq += s * s;
        }
        const rms = Math.sqrt(sumSq / Math.max(1, this.masterTimeData.length));
        // Real RMS Noise Gate processor (when enabled > 0.4% threshold, smoothly clamps low noise floor)
        if (this.noiseGateGain && this.ctx) {
          if (this.cachedGateThreshold > 0.004) {
            const gateOpen = rms >= this.cachedGateThreshold;
            this.setParamSmooth(this.noiseGateGain.gain, gateOpen ? 1.0 : 0.06, gateOpen ? 0.02 : 0.14);
          } else {
            this.setParamSmooth(this.noiseGateGain.gain, 1.0, 0.03);
          }
        }
        const calibratedVu = Math.min(1, rms * 1.45 + truePeak * 0.38);
        const avgMaster = Math.max(0.05, (this.cachedMasterL + this.cachedMasterR) * 0.5);
        masterVuL = Math.min(1, calibratedVu * Math.min(1.35, this.cachedMasterL / avgMaster));
        masterVuR = Math.min(
          1,
          calibratedVu * Math.min(1.35, this.cachedMasterR / avgMaster) * 0.98 +
            ((this.fftData[18] || 0) / 255) * 0.04
        );

        this.cachedSubBassEnergy = subBassEnergy;
        this.cachedMasterVuL = masterVuL;
        this.cachedMasterVuR = masterVuR;
      }
    }

    // --- Real Electrical Load, Voltage Drop, Thermal & Clip/Protect Physics ---
    const avrUnit = rackUnits.find((u) => u.id === 'avr_top');
    const avrOn =
      this.gensetHardwareOn && Boolean(avrUnit?.power) && !this.powerGrid.mcbTripped;

    let totalWatts = 0;
    let protectCount = 0;

    rackUnits.forEach((u) => {
      if (!avrOn || !u.power) {
        u.meterA = 0;
        u.meterB = 0;
        u.clip = false;
        u.protect = false;
        u.wattDraw = 0;
        u.tempC = Math.max(30, Math.round((u.tempC - dt * 1.6) * 10) / 10);
        this.ampClipAccumSec[u.id] = 0;
        this.ampProtectRemainSec[u.id] = 0;
        return;
      }

      if (u.id === 'avr_top' || u.id === 'dsp_lms' || u.id === 'eq_graphic') {
        const w = u.id === 'avr_top' ? 65 : u.id === 'dsp_lms' ? 95 : 85;
        u.wattDraw = w;
        u.meterA = isAudioActive ? Math.min(1, masterVuL * 0.85) : 0;
        u.meterB = isAudioActive ? Math.min(1, masterVuR * 0.85) : 0;
        u.clip = false;
        u.protect = false;
        totalWatts += w;
        return;
      }

      // Handle cooldown when amp is in extreme thermal/clip Protect
      const remProt = this.ampProtectRemainSec[u.id] || 0;
      if (remProt > 0) {
        const nextRem = Math.max(0, remProt - dt);
        this.ampProtectRemainSec[u.id] = nextRem;
        u.protect = nextRem > 0;
        u.clip = true;
        u.meterA = 0;
        u.meterB = 0;
        u.wattDraw = 140;
        u.tempC = Math.max(36, Math.round((u.tempC - dt * 4.5) * 10) / 10);
        totalWatts += 140;
        if (u.protect) protectCount++;
        return;
      }

      // Active Power Amp Load & Drive (0 dB reference sits cleanly at ~55-72%, zero clip!)
      const driveBoost =
        u.id === 'amp_sub' ? 0.92 + subBassEnergy * 0.08 : u.id === 'amp_midhigh' ? 0.88 : 0.82;
      const mA = isAudioActive && !u.mutedA ? Math.min(1, masterVuL * u.gainA * driveBoost) : 0;
      const mB = isAudioActive && !u.mutedB ? Math.min(1, masterVuR * u.gainB * driveBoost) : 0;
      u.meterA = mA;
      u.meterB = mB;

      const avgLoad = (mA + mB) * 0.5;
      const idleW = u.id === 'amp_sub' ? 540 : u.id === 'amp_midhigh' ? 340 : 410;
      const maxPeakW = u.id === 'amp_sub' ? 11200 : u.id === 'amp_midhigh' ? 6200 : 5400;
      const unitWatts = Math.round(idleW + Math.pow(avgLoad, 1.35) * maxPeakW);
      u.wattDraw = unitWatts;
      totalWatts += unitWatts;

      const clipThreshold = u.id === 'amp_sub' ? 0.95 : u.id === 'amp_midhigh' ? 0.96 : 0.97;
      const isClipping = mA > clipThreshold || mB > clipThreshold;
      u.clip = isClipping;

      // Dynamic Temperature (°C) — freshly serviced amps with clean fan & paste run cooler
      const coolingOffset = this.servicedCoolingMap[u.id] ? 7.5 : 0;
      const targetTemp = Math.max(
        31,
        36 + avgLoad * 32 + (isClipping ? 20 : 0) - coolingOffset
      );
      u.tempC = Math.round((u.tempC + (targetTemp - u.tempC) * Math.min(1, dt * 0.35)) * 10) / 10;

      // Clip / Thermal Protect accumulation ONLY triggers after sustained >7.5s heavy redline or >= 88°C
      if (isClipping || u.tempC >= 88) {
        this.ampClipAccumSec[u.id] = (this.ampClipAccumSec[u.id] || 0) + dt;
        if (this.ampClipAccumSec[u.id] >= 7.5 || u.tempC >= 88) {
          this.ampClipAccumSec[u.id] = 0;
          this.ampProtectRemainSec[u.id] = 4.0;
          u.protect = true;
          protectCount++;
          this.playMcbTripSound(420);
        }
      } else {
        this.ampClipAccumSec[u.id] = Math.max(0, (this.ampClipAccumSec[u.id] || 0) - dt * 2.2);
        u.protect = false;
      }
    });

    if (!avrOn) {
      this.powerGrid.voltage = 0;
      this.powerGrid.freqHz = 0;
      this.powerGrid.loadWatts = 0;
      this.powerGrid.loadAmps = 0;
      this.powerGrid.loadPercent = 0;
      this.powerGrid.protectCount = 0;
      this.powerGrid.overloadWarning = false;
      this.overloadAccumSec = 0;
    } else {
      // Nominal 224V AC with realistic sag telemetry (never modulates MP3 audio volume up/down!)
      const sagDrop = (totalWatts / 1000) * 1.35 + subBassEnergy * (totalWatts > 5000 ? 5.2 : 1.2);
      const targetVoltage = Math.max(185, Math.min(225, 224.5 - sagDrop));
      const smoothV =
        this.powerGrid.voltage === 0
          ? targetVoltage
          : this.powerGrid.voltage + (targetVoltage - this.powerGrid.voltage) * Math.min(1, dt * 5.0);

      const loadPercent = Math.round((totalWatts / 18500) * 100);
      const targetFreq = 50.0 - Math.max(0, (loadPercent - 55) * 0.02);
      const smoothFreq =
        this.powerGrid.freqHz === 0
          ? targetFreq
          : this.powerGrid.freqHz + (targetFreq - this.powerGrid.freqHz) * Math.min(1, dt * 4.0);

      this.powerGrid.voltage = Math.round(smoothV * 10) / 10;
      this.powerGrid.freqHz = Math.round(smoothFreq * 10) / 10;
      this.powerGrid.loadWatts = Math.round(totalWatts);
      this.powerGrid.loadAmps = Math.round((totalWatts / Math.max(150, smoothV)) * 10) / 10;
      this.powerGrid.loadPercent = loadPercent;
      this.powerGrid.protectCount = protectCount;
      this.powerGrid.overloadWarning = smoothV < 204 || loadPercent >= 88;

      // Sustained extreme overload (>19,800W or <189V for >7s) trips Techcron AC-802A MCB
      if (totalWatts >= 19800 || smoothV <= 189) {
        this.overloadAccumSec += dt;
        if (this.overloadAccumSec >= 7.0) {
          this.overloadAccumSec = 0;
          this.powerGrid.mcbTripped = true;
          if (avrUnit) avrUnit.power = false;
          this.powerGrid.voltage = 0;
          this.powerGrid.freqHz = 0;
          this.playMcbTripSound(190);
        }
      } else {
        this.overloadAccumSec = Math.max(0, this.overloadAccumSec - dt * 1.8);
      }
    }

    // Steady power gate (dirty-checked: zero 60fps AudioParam spam on MP3!)
    if (this.ctx) {
      const ampSub = rackUnits.find((r) => r.id === 'amp_sub');
      const ampMid = rackUnits.find((r) => r.id === 'amp_midhigh');
      const ampMon = rackUnits.find((r) => r.id === 'amp_mon');

      this.setParamSmooth(this.sagMasterGain?.gain, avrOn ? 1.0 : 0, 0.03);

      const subMult = avrOn && !ampSub?.protect ? 1 : 0;
      this.setParamSmooth(this.subGainNode?.gain, this.activeSubTargetGain * subMult, 0.025);

      const midMult = avrOn && !ampMid?.protect ? 1 : 0;
      this.setParamSmooth(this.midHighGainNode?.gain, this.activeMidHighTargetGain * midMult, 0.025);

      const monMult = avrOn && !ampMon?.protect ? 1 : 0;
      this.setParamSmooth(this.monitorBusGain?.gain, this.baseMonTargetGain * monMult, 0.025);
    }

    return {
      channelMeters,
      fft: this.fftData,
      masterVuL,
      masterVuR,
      subBassEnergy,
      powerGrid: this.powerGrid,
    };
  }

  public playMcbTripSound(baseFreq = 190): void {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.08);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  public triggerStageFxSound(kind: 'co2' | 'pyro'): void {
    if (!this.ctx) this.init();
    if (!this.ctx || !this.noiseBuffer) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    if (kind === 'co2') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(950, t + 1.4);
      filter.Q.value = 0.65;
      env.gain.setValueAtTime(0.01, t);
      env.gain.linearRampToValueAtTime(0.45, t + 0.08);
      env.gain.exponentialRampToValueAtTime(0.001, t + 1.65);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.ctx.destination);
      src.start(t, 0, 1.7);
    } else {
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3800, t);
      env.gain.setValueAtTime(0.01, t);
      env.gain.linearRampToValueAtTime(0.32, t + 0.05);
      env.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.ctx.destination);
      src.start(t, 0, 1.3);
    }
  }

  public playClickSound(_pitch = 680): void {
    // Muted by user request
  }

  public playTruckHornSound(): void {
    // Muted by user request (eliminates intrusive air-horn tone)
  }

  public playCarHornSound(_isBike = false): void {
    // Muted by user request (eliminates intrusive vehicle horn tone)
  }

  public playKretekPuffSound(): void {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, t);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(t, 0, 0.34);
  }

  public playCoffeeSipSound(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.09);
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playWaterSplashSound(): void {
    if (!this.ctx || !this.noiseBuffer) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, t);
    bp.frequency.exponentialRampToValueAtTime(750, t + 0.25);
    bp.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(t, 0, 0.3);
  }

  public playFootstepSound(surface: 'sand' | 'wood' | 'concrete' | 'metal'): void {
    if (!this.ambientAudioEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const startHz =
      surface === 'metal' ? 210 : surface === 'wood' ? 145 : surface === 'concrete' ? 120 : 88;
    osc.type = surface === 'metal' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.055);
    g.gain.setValueAtTime(0.028, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  public playRollerDoorSound(opening: boolean): void {
    if (!this.ctx || !this.noiseBuffer) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 320 : 480, t);
    bp.frequency.linearRampToValueAtTime(opening ? 520 : 220, t + 0.45);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(t, 0, 0.5);
  }

  public playWorkshopToolSound(mode: 'multimeter' | 'solder' | 'relay' | 'cleaner'): void {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const t = this.ctx.currentTime;
    if ((mode === 'solder' || mode === 'cleaner') && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(mode === 'cleaner' ? 3200 : 2100, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.ctx.destination);
      src.start(t, 0, 0.3);
      return;
    }
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = mode === 'relay' ? 'square' : 'sine';
    const freq = mode === 'relay' ? 280 : 1960;
    const dur = mode === 'relay' ? 0.06 : 0.14;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(mode === 'relay' ? 0.11 : 0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }
}

export const soundEngine = new LiveSoundEngine();
