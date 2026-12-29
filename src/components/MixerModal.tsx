import React, { useEffect, useRef } from 'react';
import {
  Sliders,
  Volume2,
  X,
  Radio,
  RotateCcw,
  Music,
  Upload,
  Sparkles,
  Play,
  Pause,
  Square,
  Activity,
  SkipBack,
  SkipForward,
  Save,
} from 'lucide-react';
import { EDITION_TAG, IS_V10_EDITION } from '../config/appEdition';
import {
  AudioEffectsState,
  AudioSourceMode,
  CekSoundPattern,
  CustomMixerPreset,
  MixerChannel,
  Mp3TrackState,
} from '../types/sound';
import { soundEngine } from '../audio/SoundEngine';

interface MixerModalProps {
  isOpen: boolean;
  onClose: () => void;
  channels: MixerChannel[];
  selectedChannel: number;
  onSelectChannel: (idx: number) => void;
  onUpdateChannel: (idx: number, patch: Partial<MixerChannel>) => void;
  masterL: number;
  masterR: number;
  onUpdateMaster: (l: number, r: number) => void;
  sourceMode: AudioSourceMode;
  onChangeSourceMode: (mode: AudioSourceMode) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStopMp3?: () => void;
  onResetMix: () => void;
  mp3State: Mp3TrackState;
  onUploadMp3: (file: File) => void;
  onUploadMp3Files?: (files: FileList | File[]) => void;
  onNextMp3?: () => void;
  onPrevMp3?: () => void;
  onSeekMp3: (sec: number) => void;
  audioFx: AudioEffectsState;
  onUpdateAudioFx: (patch: Partial<AudioEffectsState>) => void;
  isCekSound?: boolean;
  onToggleCekSound?: () => void;
  cekPattern?: CekSoundPattern;
  onChangeCekPattern?: (pattern: CekSoundPattern) => void;
  customPresets?: CustomMixerPreset[];
  onSaveCustomPreset?: (slot: 1 | 2 | 3) => void;
  onLoadCustomPreset?: (slot: 1 | 2 | 3) => void;
}

const CEK_PATTERNS: { id: CekSoundPattern; label: string }[] = [
  { id: 'battle_bass', label: 'Battle Bass' },
  { id: 'koplo_kendang', label: 'Koplo Kendang' },
  { id: 'jedag_jedug', label: 'DJ Jedag Jedug' },
  { id: 'sub_sweep', label: 'Sub Sweep' },
];

export const MixerModal: React.FC<MixerModalProps> = ({
  isOpen,
  onClose,
  channels,
  selectedChannel,
  onSelectChannel,
  onUpdateChannel,
  masterL,
  masterR,
  onUpdateMaster,
  sourceMode,
  onChangeSourceMode,
  isPlaying,
  onTogglePlay,
  onStopMp3,
  onResetMix,
  mp3State,
  onUploadMp3,
  onUploadMp3Files,
  onNextMp3,
  onPrevMp3,
  onSeekMp3,
  audioFx,
  onUpdateAudioFx,
  isCekSound = false,
  onToggleCekSound,
  cekPattern = 'battle_bass',
  onChangeCekPattern,
  customPresets = [],
  onSaveCustomPreset,
  onLoadCustomPreset,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const miniRtaRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let rafId = 0;
    const drawMiniRta = () => {
      const canvas = miniRtaRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#090b10';
          ctx.fillRect(0, 0, w, h);
          const bins = soundEngine.getRtaBins();
          const bars = 16;
          const gap = 2;
          const barW = (w - gap * (bars + 1)) / bars;
          for (let i = 0; i < bars; i++) {
            const val = (bins[i * 2] ?? 0) / 255;
            const barH = Math.max(2, val * (h - 4));
            ctx.fillStyle = val > 0.82 ? '#ef4444' : val > 0.52 ? '#f59e0b' : '#10b981';
            ctx.fillRect(gap + i * (barW + gap), h - 2 - barH, barW, barH);
          }
        }
      }
      rafId = requestAnimationFrame(drawMiniRta);
    };
    rafId = requestAnimationFrame(drawMiniRta);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeCh = channels[selectedChannel] || channels[0];

  const formatDb = (val: number) => {
    if (val <= 0.02) return '-∞ dB';
    const db = (val - 0.75) * 40;
    return `${db >= 0 ? '+' : ''}${db.toFixed(1)} dB`;
  };

  const formatTime = (sec: number) => {
    if (!sec || !isFinite(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="flex h-full max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-100 shadow-2xl">
        {/* Top Console Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950 px-4 py-2">
          <div className="flex items-center gap-3">
            <Sliders className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold tracking-wider text-zinc-100 uppercase">
                Mackie 32·8 (32-Ch 8-Bus Analog Console) + MP3 & DSP FX
              </h2>
              <p className="text-[11px] text-zinc-400">
                32-Channel 8-Bus Meter Bridge · 4 Stage Monitors · Sub-Bass Horeg & Reverb Lapangan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Hidden MP3 File Input (supports single or multi-file playlist queue) */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
              className="hidden"
              onChange={(e) => {
                const files = e.target.files;
                if (files && files.length > 0) {
                  if (onUploadMp3Files) {
                    onUploadMp3Files(files);
                  } else {
                    onUploadMp3(files[0]);
                  }
                }
                e.target.value = '';
              }}
            />

            <button
              onClick={() => {
                soundEngine.primeHardwareAudioOnGesture();
                soundEngine.unlock().catch(() => {});
                fileInputRef.current?.click();
              }}
              className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 transition-colors whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{mp3State.isLoaded ? 'Ganti Lagu MP3' : 'Pilih Lagu MP3'}</span>
            </button>

            {mp3State.isLoaded && (
              <button
                onClick={() => onPrevMp3?.()}
                className="flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1.5 text-xs text-zinc-200 hover:bg-sky-600 hover:text-white"
                title="Lagu Sebelumnya (Prev)"
              >
                <SkipBack className="h-3.5 w-3.5 fill-current" />
              </button>
            )}

            <button
              onClick={() => {
                soundEngine.primeHardwareAudioOnGesture();
                soundEngine.unlock().catch(() => {});
                if (!mp3State.isLoaded) {
                  fileInputRef.current?.click();
                } else {
                  onChangeSourceMode('mp3');
                  onTogglePlay();
                }
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mp3State.isPlaying && mp3State.isLoaded
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
              }`}
            >
              {!mp3State.isLoaded ? (
                <>
                  <Radio className="h-3.5 w-3.5" />
                  <span>Pilih MP3 Untuk Play</span>
                </>
              ) : mp3State.isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  <span>Pause MP3</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Putar MP3</span>
                </>
              )}
            </button>

            {mp3State.isLoaded && (
              <>
                <button
                  onClick={() => onStopMp3?.()}
                  className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-red-600 hover:text-white whitespace-nowrap"
                  title="Stop & Ulang ke 0:00"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>Stop</span>
                </button>
                <button
                  onClick={() => onNextMp3?.()}
                  className="flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1.5 text-xs text-zinc-200 hover:bg-sky-600 hover:text-white"
                  title="Lagu Berikutnya (Next)"
                >
                  <SkipForward className="h-3.5 w-3.5 fill-current" />
                </button>
              </>
            )}

            <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 font-mono-tech text-[10px] font-bold text-emerald-300 whitespace-nowrap">
              0 dB HD ANTI-PUTUS
            </span>

            <button
              onClick={onResetMix}
              className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700 whitespace-nowrap"
              title="Reset semua Fader, EQ & Master ke 0.0 dB Unity (Jernih No Clip)"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset 0 dB
            </button>

            <button
              onClick={onClose}
              className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 hover:bg-red-600 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* MP3 Player Bar, Live RTA & V20 DSP FX Rack Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 border-b border-zinc-800 bg-zinc-950/90 px-4 py-2 text-xs">
          {/* MP3 Deck Status & Seek Bar + Mini 16-Band RTA (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5">
            <div className="flex items-center gap-3">
              <Music className={`h-4 w-4 shrink-0 ${mp3State.isDecoding ? 'text-amber-400' : 'text-sky-400'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-zinc-200">
                    {mp3State.fileName
                      ? (mp3State.playlistCount ?? 0) > 1
                        ? `[${(mp3State.playlistIndex ?? 0) + 1}/${mp3State.playlistCount}] ${mp3State.fileName}`
                        : mp3State.fileName
                      : 'Belum ada file MP3 dipilih (Klik Pilih Lagu MP3)'}
                  </span>
                  {mp3State.isDecoding ? (
                    <span className="font-mono-tech text-[10px] font-bold text-amber-300 shrink-0">
                      Memproses MP3...
                    </span>
                  ) : mp3State.isLoaded ? (
                    <span className="font-mono-tech text-[11px] text-sky-400 shrink-0">
                      {formatTime(mp3State.currentTime)} / {formatTime(mp3State.duration)}
                    </span>
                  ) : null}
                </div>
                <input
                  type="range"
                  min={0}
                  max={mp3State.duration || 100}
                  step={0.5}
                  disabled={!mp3State.isLoaded || Boolean(mp3State.isDecoding)}
                  value={mp3State.currentTime}
                  onChange={(e) => onSeekMp3(parseFloat(e.target.value))}
                  className="mt-1 h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>
              <div className="hidden sm:flex flex-col items-end shrink-0">
                <span className="flex items-center gap-1 font-mono-tech text-[8.5px] font-bold text-emerald-400">
                  <Activity className="h-2.5 w-2.5" /> RTA
                </span>
                <canvas
                  ref={miniRtaRef}
                  width={112}
                  height={28}
                  className="rounded border border-zinc-800 bg-zinc-950"
                />
              </div>
            </div>

            {/* V20 Cek Sound Pro Multi-Pattern & Quick Engineer Presets */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-zinc-800/80 pt-1.5">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  onClick={() => onToggleCekSound?.()}
                  className={`rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                    isCekSound
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'bg-zinc-800 text-emerald-300 hover:bg-zinc-700'
                  }`}
                >
                  {isCekSound ? 'Cek Sound ON' : 'Cek Sound'}
                </button>
                {!IS_V10_EDITION &&
                  CEK_PATTERNS.map((pat) => (
                    <button
                      key={pat.id}
                      onClick={() => onChangeCekPattern?.(pat.id)}
                      className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold transition-colors ${
                        cekPattern === pat.id
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {pat.label}
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {/* V20 Live Sound System Horeg & Mastering Effects (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5">
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-[9.5px] font-semibold text-amber-400 uppercase flex items-center gap-0.5">
                    <Sparkles className="h-2.5 w-2.5" /> Bass Horeg
                  </span>
                  <span className="font-mono-tech text-[9.5px] text-zinc-300">
                    {Math.round(audioFx.subHoregBoost * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.8}
                  step={0.05}
                  value={audioFx.subHoregBoost}
                  onChange={(e) =>
                    onUpdateAudioFx({ subHoregBoost: parseFloat(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-amber-400"
                />
              </div>

              {!IS_V10_EDITION && (
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between">
                    <span className="text-[9.5px] font-semibold text-rose-400 uppercase">
                      Sub Octaver
                    </span>
                    <span className="font-mono-tech text-[9.5px] text-zinc-300">
                      {Math.round((audioFx.subOctaver ?? 0.35) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioFx.subOctaver ?? 0.35}
                    onChange={(e) =>
                      onUpdateAudioFx({ subOctaver: parseFloat(e.target.value) })
                    }
                    className="h-1.5 w-full cursor-pointer accent-rose-400"
                  />
                </div>
              )}

              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-[9.5px] font-semibold text-emerald-400 uppercase">
                    Gema Lapangan
                  </span>
                  <span className="font-mono-tech text-[9.5px] text-zinc-300 tabular-nums">
                    {Math.round(audioFx.outdoorReverb * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={audioFx.outdoorReverb}
                  onChange={(e) =>
                    onUpdateAudioFx({ outdoorReverb: parseFloat(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-emerald-400"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-[9.5px] font-semibold text-sky-400 uppercase">
                    Pantulan Jauh
                  </span>
                  <span className="font-mono-tech text-[9.5px] text-zinc-300 tabular-nums">
                    {Math.round(audioFx.slapDelay * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={audioFx.slapDelay}
                  onChange={(e) =>
                    onUpdateAudioFx({ slapDelay: parseFloat(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>

              {!IS_V10_EDITION && (
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between">
                    <span className="text-[9.5px] font-semibold text-cyan-400 uppercase">
                      Stereo Wide
                    </span>
                    <span className="font-mono-tech text-[9.5px] text-zinc-300">
                      {Math.round((audioFx.stereoWidth ?? 1.05) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.5}
                    step={0.05}
                    value={audioFx.stereoWidth ?? 1.05}
                    onChange={(e) =>
                      onUpdateAudioFx({ stereoWidth: parseFloat(e.target.value) })
                    }
                    className="h-1.5 w-full cursor-pointer accent-cyan-400"
                  />
                </div>
              )}

              <div className="flex items-center justify-end">
                <button
                  onClick={() =>
                    onUpdateAudioFx({ bassShakeEnabled: !audioFx.bassShakeEnabled })
                  }
                  className={`rounded px-2 py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                    audioFx.bassShakeEnabled
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  Getar: {audioFx.bassShakeEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Pro Master Dynamics & FX Return Rack (Compressor, Limiter, Noise Gate, FX Return) */}
            <div className="grid grid-cols-2 sm:grid-cols-5 items-center gap-2 border-t border-zinc-800/80 pt-1.5 text-[10.5px]">
              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-sky-300 font-semibold">Comp Thresh</span>
                  <span className="font-mono-tech text-sky-300">
                    {Math.round(audioFx.compThresholdDb ?? -14)} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-36}
                  max={0}
                  step={1}
                  value={audioFx.compThresholdDb ?? -14}
                  onChange={(e) =>
                    onUpdateAudioFx({ compThresholdDb: parseFloat(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-indigo-300 font-semibold">Comp Ratio</span>
                  <span className="font-mono-tech text-indigo-300">
                    {(audioFx.compRatio ?? 3).toFixed(1)}:1
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={0.5}
                  value={audioFx.compRatio ?? 3}
                  onChange={(e) => onUpdateAudioFx({ compRatio: parseFloat(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer accent-indigo-400"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-rose-300 font-semibold">Limiter Max</span>
                  <span className="font-mono-tech text-rose-300">
                    {(audioFx.limiterCeilingDb ?? -1.5).toFixed(1)} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={-0.5}
                  step={0.5}
                  value={audioFx.limiterCeilingDb ?? -1.5}
                  onChange={(e) =>
                    onUpdateAudioFx({ limiterCeilingDb: parseFloat(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-rose-400"
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-teal-300 font-semibold">Noise Gate</span>
                  <span className="font-mono-tech text-teal-300">
                    {(audioFx.gateThreshold ?? 0) <= 0.004
                      ? 'OFF'
                      : `${Math.round((audioFx.gateThreshold ?? 0) * 100)}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.12}
                  step={0.005}
                  value={audioFx.gateThreshold ?? 0}
                  onChange={(e) =>
                    onUpdateAudioFx({ gateThreshold: parseFloat(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-teal-400"
                />
              </div>

              <div className="col-span-2 sm:col-span-1 flex flex-col gap-0.5">
                <div className="flex justify-between">
                  <span className="text-amber-300 font-semibold">FX Return</span>
                  <span className="font-mono-tech text-amber-300">
                    {Math.round((audioFx.fxReturnLevel ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={audioFx.fxReturnLevel ?? 1}
                  onChange={(e) =>
                    onUpdateAudioFx({ fxReturnLevel: parseFloat(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-amber-400"
                />
              </div>
            </div>

            {/* V20 Engineer Quick Console Presets + User Save/Recall Memory Slots */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-zinc-800/80 pt-1">
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-mono-tech text-[9.5px] font-bold text-amber-300 uppercase mr-1">
                  Preset {EDITION_TAG}:
                </span>
                <button
                  onClick={() => {
                    onUpdateAudioFx({
                      subHoregBoost: 0.35,
                      subOctaver: 0.35,
                      outdoorReverb: 0.42,
                      slapDelay: 0.28,
                      stereoWidth: 1.15,
                      compThresholdDb: -14,
                      compRatio: 3,
                      limiterCeilingDb: -1.5,
                      gateThreshold: 0,
                      fxReturnLevel: 1.0,
                      bassShakeEnabled: true,
                    });
                    onUpdateMaster(0.78, 0.78);
                  }}
                  className="rounded border border-emerald-400/70 bg-emerald-950/50 px-2 py-0.5 text-[9.5px] font-bold text-emerald-300 hover:bg-emerald-900/60 whitespace-nowrap"
                >
                  Live Lapangan Asli
                </button>
                <button
                  onClick={() => {
                    onUpdateAudioFx({
                      subHoregBoost: 0,
                      subOctaver: 0,
                      outdoorReverb: 0.08,
                      slapDelay: 0.04,
                      stereoWidth: 1.0,
                      compThresholdDb: -10,
                      compRatio: 2,
                      limiterCeilingDb: -1.0,
                      gateThreshold: 0,
                      fxReturnLevel: 0.8,
                    });
                    onUpdateMaster(0.75, 0.75);
                  }}
                  className="rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[9.5px] font-semibold text-zinc-200 hover:border-sky-400 whitespace-nowrap"
                >
                  0 dB Dry Studio
                </button>
                <button
                  onClick={() => {
                    onUpdateAudioFx({
                      subHoregBoost: 1.25,
                      subOctaver: 0.85,
                      outdoorReverb: 0.48,
                      slapDelay: 0.32,
                      stereoWidth: 1.3,
                      compThresholdDb: -18,
                      compRatio: 4.5,
                      limiterCeilingDb: -1.5,
                      fxReturnLevel: 1.15,
                      bassShakeEnabled: true,
                    });
                    onUpdateMaster(0.84, 0.84);
                  }}
                  className="rounded border border-rose-500/60 bg-rose-950/40 px-2 py-0.5 text-[9.5px] font-bold text-rose-300 hover:bg-rose-900/50 whitespace-nowrap"
                >
                  Horeg Battle
                </button>
                <button
                  onClick={() => {
                    onUpdateAudioFx({
                      subHoregBoost: 0.5,
                      subOctaver: 0.35,
                      outdoorReverb: 0.38,
                      slapDelay: 0.24,
                      stereoWidth: 1.15,
                      compThresholdDb: -14,
                      compRatio: 3,
                      limiterCeilingDb: -1.5,
                      fxReturnLevel: 1.0,
                    });
                    onUpdateMaster(0.78, 0.78);
                  }}
                  className="rounded border border-amber-500/60 bg-amber-950/40 px-2 py-0.5 text-[9.5px] font-bold text-amber-300 hover:bg-amber-900/50 whitespace-nowrap"
                >
                  Orkes Jernih
                </button>
                <button
                  onClick={() => {
                    onUpdateAudioFx({
                      subHoregBoost: 0.85,
                      subOctaver: 0.55,
                      outdoorReverb: 0.68,
                      slapDelay: 0.48,
                      stereoWidth: 1.45,
                      compThresholdDb: -16,
                      compRatio: 3.5,
                      limiterCeilingDb: -1.5,
                      fxReturnLevel: 1.25,
                    });
                    onUpdateMaster(0.82, 0.82);
                  }}
                  className="rounded border border-cyan-500/60 bg-cyan-950/40 px-2 py-0.5 text-[9.5px] font-bold text-cyan-300 hover:bg-cyan-900/50 whitespace-nowrap"
                >
                  Lapangan Luas
                </button>
              </div>

              {onSaveCustomPreset && onLoadCustomPreset && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-mono-tech text-[9px] font-bold text-sky-300 uppercase">
                    Memori User:
                  </span>
                  {([1, 2, 3] as const).map((slot) => {
                    const saved = customPresets.find((p) => p.slot === slot);
                    return (
                      <div
                        key={slot}
                        className="flex items-center overflow-hidden rounded border border-zinc-700 bg-zinc-950"
                      >
                        <button
                          onClick={() => onLoadCustomPreset(slot)}
                          disabled={!saved}
                          className={`px-1.5 py-0.5 text-[9px] font-bold transition-colors whitespace-nowrap ${
                            saved
                              ? 'text-emerald-300 hover:bg-emerald-950/70'
                              : 'text-zinc-600 cursor-not-allowed'
                          }`}
                          title={
                            saved
                              ? `Panggil Memori Slot ${slot}`
                              : `Slot ${slot} kosong — tekan ikon simpan`
                          }
                        >
                          M{slot}
                        </button>
                        <button
                          onClick={() => onSaveCustomPreset(slot)}
                          className="border-l border-zinc-700 px-1 py-0.5 text-amber-300 hover:bg-amber-500/20"
                          title={`Simpan setting mixer saat ini ke Slot M${slot}`}
                        >
                          <Save className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Selected Channel EQ, Pan & Preamp Strip Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 border-b border-zinc-800 bg-zinc-900/90 px-4 py-2 text-xs">
          <div className="col-span-2 sm:col-span-1 flex flex-col justify-center border-r border-zinc-800 pr-2">
            <span className="text-[10px] text-zinc-400 uppercase">Selected Strip</span>
            <span className="font-display text-sm font-bold text-amber-400">
              CH {activeCh.id}: {activeCh.name}
            </span>
            <span className="font-mono-tech text-[11px] text-zinc-400">
              Out: {formatDb(activeCh.fader)}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="text-zinc-400">PREAMP GAIN</span>
              <span className="font-mono-tech text-sky-400">{Math.round(activeCh.gain * 60)} dB</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={activeCh.gain}
              onChange={(e) => onUpdateChannel(selectedChannel, { gain: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-sky-400"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="text-zinc-400">EQ HIGH (6kHz)</span>
              <span className="font-mono-tech text-amber-400">
                {activeCh.eqHigh > 0 ? `+${activeCh.eqHigh}` : activeCh.eqHigh} dB
              </span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={activeCh.eqHigh}
              onChange={(e) => onUpdateChannel(selectedChannel, { eqHigh: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-amber-400"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="text-zinc-400">EQ MID (1.1kHz)</span>
              <span className="font-mono-tech text-emerald-400">
                {activeCh.eqMid > 0 ? `+${activeCh.eqMid}` : activeCh.eqMid} dB
              </span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={activeCh.eqMid}
              onChange={(e) => onUpdateChannel(selectedChannel, { eqMid: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-emerald-400"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="text-zinc-400">EQ LOW (90Hz)</span>
              <span className="font-mono-tech text-rose-400">
                {activeCh.eqLow > 0 ? `+${activeCh.eqLow}` : activeCh.eqLow} dB
              </span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={0.5}
              value={activeCh.eqLow}
              onChange={(e) => onUpdateChannel(selectedChannel, { eqLow: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-rose-400"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="text-zinc-400">PAN L/R</span>
              <span className="font-mono-tech text-cyan-400">
                {Math.abs(activeCh.pan) < 0.05
                  ? 'CENTER'
                  : activeCh.pan < 0
                    ? `L ${Math.round(Math.abs(activeCh.pan) * 100)}%`
                    : `R ${Math.round(activeCh.pan * 100)}%`}
              </span>
            </div>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={activeCh.pan}
              onChange={(e) => onUpdateChannel(selectedChannel, { pan: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="text-zinc-400">MON WEDGE SEND</span>
              <span className="font-mono-tech text-purple-400">{Math.round(activeCh.monSend * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={activeCh.monSend}
              onChange={(e) => onUpdateChannel(selectedChannel, { monSend: parseFloat(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-purple-400"
            />
          </div>
        </div>

        {/* Lower Fader Bank: 8 Input Channels + Master L/R */}
        <div className="flex flex-1 items-stretch gap-1.5 overflow-x-auto bg-zinc-950 p-3">
          {channels.map((ch, idx) => {
            const isSel = idx === selectedChannel;
            return (
              <div
                key={ch.id}
                onClick={() => onSelectChannel(idx)}
                className={`flex min-w-[82px] flex-1 flex-col items-center justify-between rounded-lg border p-2 transition-colors cursor-pointer ${
                  isSel
                    ? 'border-amber-500/80 bg-zinc-900'
                    : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                }`}
              >
                <div className="w-full text-center">
                  <div
                    className="mb-1 rounded py-0.5 font-mono-tech text-[10px] font-bold text-zinc-950"
                    style={{ backgroundColor: ch.color }}
                  >
                    CH {ch.id} · {ch.shortName}
                  </div>
                  <div className="truncate text-[11px] font-medium text-zinc-300">{ch.name}</div>
                </div>

                <div className="my-1.5 flex w-full gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateChannel(idx, { mute: !ch.mute });
                    }}
                    className={`flex-1 rounded py-1 font-mono-tech text-[10px] font-bold transition-colors ${
                      ch.mute
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    MUTE
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateChannel(idx, { solo: !ch.solo });
                    }}
                    className={`flex-1 rounded py-1 font-mono-tech text-[10px] font-bold transition-colors ${
                      ch.solo
                        ? 'bg-amber-500 text-zinc-950 shadow-sm'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    SOLO
                  </button>
                </div>

                <div className="relative my-1 flex h-36 w-full items-center justify-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={ch.fader}
                    onChange={(e) => onUpdateChannel(idx, { fader: parseFloat(e.target.value) })}
                    className="h-32 w-6 cursor-pointer appearance-none bg-transparent accent-zinc-200 [writing-mode:vertical-lr] [direction:rtl]"
                  />

                  <div className="relative h-32 w-2.5 overflow-hidden rounded-full bg-zinc-950 border border-zinc-800">
                    <div
                      className="absolute bottom-0 left-0 right-0 transition-all duration-75"
                      style={{
                        height: `${Math.min(100, Math.round(ch.meter * 100))}%`,
                        background:
                          ch.meter > 0.85
                            ? 'linear-gradient(to top, #10b981, #f59e0b, #ef4444)'
                            : 'linear-gradient(to top, #10b981, #34d399)',
                      }}
                    />
                  </div>
                </div>

                <div className="font-mono-tech text-[11px] text-zinc-400">{formatDb(ch.fader)}</div>
              </div>
            );
          })}

          <div className="flex min-w-[125px] flex-col items-center justify-between rounded-lg border border-red-500/40 bg-zinc-900 p-2">
            <div className="w-full text-center">
              <div className="mb-1 flex items-center justify-center gap-1 rounded bg-red-600 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                <Volume2 className="h-3 w-3" /> MASTER L/R
              </div>
              <div className="text-[11px] font-medium text-zinc-300">Main FOH Output</div>
            </div>

            <div className="my-2 flex h-36 w-full items-center justify-around">
              <div className="flex flex-col items-center">
                <span className="mb-1 font-mono-tech text-[10px] text-zinc-400">LEFT</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={masterL}
                  onChange={(e) => onUpdateMaster(parseFloat(e.target.value), masterR)}
                  className="h-32 w-6 cursor-pointer accent-red-500 [writing-mode:vertical-lr] [direction:rtl]"
                />
              </div>

              <div className="flex flex-col items-center">
                <span className="mb-1 font-mono-tech text-[10px] text-zinc-400">RIGHT</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={masterR}
                  onChange={(e) => onUpdateMaster(masterL, parseFloat(e.target.value))}
                  className="h-32 w-6 cursor-pointer accent-amber-500 [writing-mode:vertical-lr] [direction:rtl]"
                />
              </div>
            </div>

            <div className="flex w-full justify-around font-mono-tech text-[10px] text-amber-400">
              <span>L: {formatDb(masterL)}</span>
              <span>R: {formatDb(masterR)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
