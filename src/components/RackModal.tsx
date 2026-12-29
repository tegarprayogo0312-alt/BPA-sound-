import React, { useEffect, useRef, useState } from 'react';
import {
  Server,
  Power,
  Cable,
  X,
  CheckCircle2,
  AlertTriangle,
  Zap,
  RotateCcw,
  SlidersHorizontal,
  Activity,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CableConnection,
  DspCrossoverState,
  GEQ_FREQUENCIES,
  PowerGridTelemetry,
  RackUnitState,
} from '../types/sound';
import { soundEngine } from '../audio/SoundEngine';
import { EDITION_TAG, IS_V10_EDITION } from '../config/appEdition';

interface RackModalProps {
  isOpen: boolean;
  onClose: () => void;
  rackUnits: RackUnitState[];
  onUpdateRackUnit: (id: string, patch: Partial<RackUnitState>) => void;
  cables: CableConnection[];
  onToggleCable: (id: string) => void;
  powerGrid?: PowerGridTelemetry;
  onResetMcb?: () => void;
  dspState?: DspCrossoverState;
  onUpdateDspState?: (patch: Partial<DspCrossoverState>) => void;
  initialTab?: 'rack' | 'dsp';
  gensetPowerOn?: boolean;
  onToggleGensetPower?: () => void;
  gensetAudioEnabled?: boolean;
  onToggleGensetAudio?: () => void;
}

const DEFAULT_DSP: DspCrossoverState = {
  subHpfHz: 32,
  subLpfHz: 100,
  midHighSplitHz: 1400,
  subGainDb: 0,
  midGainDb: 0,
  highGainDb: 0,
  subMute: false,
  midHighMute: false,
  monMute: false,
  geqBands: new Array(15).fill(0),
};

export const RackModal: React.FC<RackModalProps> = ({
  isOpen,
  onClose,
  rackUnits,
  onUpdateRackUnit,
  cables,
  onToggleCable,
  powerGrid,
  onResetMcb,
  dspState = DEFAULT_DSP,
  onUpdateDspState,
  initialTab = 'rack',
  gensetPowerOn = true,
  onToggleGensetPower,
  gensetAudioEnabled = true,
  onToggleGensetAudio,
}) => {
  const [activeTab, setActiveTab] = useState<'rack' | 'dsp'>(initialTab);
  const rtaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const peakCapsRef = useRef<number[]>(new Array(32).fill(0));

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'dsp') return;
    let rafId = 0;
    const renderRta = () => {
      const canvas = rtaCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#090b10';
          ctx.fillRect(0, 0, w, h);

          // dB grid lines
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 1;
          for (let gy = 1; gy <= 4; gy++) {
            const y = Math.round((h / 5) * gy) + 0.5;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }

          const bins = soundEngine.getRtaBins();
          const barCount = 32;
          const gap = 3;
          const barW = (w - gap * (barCount + 1)) / barCount;

          for (let i = 0; i < barCount; i++) {
            const raw = (bins[i] ?? 0) / 255;
            const prevPeak = peakCapsRef.current[i] ?? 0;
            const peak = raw > prevPeak ? raw : Math.max(0, prevPeak - 0.012);
            peakCapsRef.current[i] = peak;

            const barH = Math.max(2, raw * (h - 14));
            const x = gap + i * (barW + gap);
            const y = h - 4 - barH;

            const grad = ctx.createLinearGradient(0, h, 0, 8);
            grad.addColorStop(0, '#10b981');
            grad.addColorStop(0.62, '#f59e0b');
            grad.addColorStop(1, '#ef4444');
            ctx.fillStyle = grad;
            ctx.fillRect(x, y, barW, barH);

            const capY = Math.max(3, h - 5 - peak * (h - 14));
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(x, capY, barW, 2);
          }
        }
      }
      rafId = requestAnimationFrame(renderRta);
    };
    rafId = requestAnimationFrame(renderRta);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const grid: PowerGridTelemetry = powerGrid ?? {
    voltage: 224,
    freqHz: 50.0,
    loadWatts: 480,
    loadAmps: 2.1,
    loadPercent: 3,
    mcbTripped: false,
    protectCount: 0,
    overloadWarning: false,
  };

  const loadBarColor =
    grid.mcbTripped || grid.loadPercent >= 92
      ? 'bg-red-500'
      : grid.loadPercent >= 75 || grid.overloadWarning
      ? 'bg-amber-400'
      : 'bg-emerald-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="flex h-full max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-3">
          <div className="flex items-center gap-3">
            <Server className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold tracking-wider uppercase">
                Rak ACC Klark Teknik + Power Crest Pro 9200 & Crown Macro-Tech
              </h2>
              <p className="text-[11px] text-zinc-400">
                Techcron AC-802A, Klark Teknik DN7204/DN504/DN9848/DN530/DN410/DN370, Crest Pro 9200 & 4x Crown Macro-Tech
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-1">
              <button
                onClick={() => setActiveTab('rack')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                  activeTab === 'rack'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Server className="h-3.5 w-3.5" />
                <span>Power, Rack & Kabel</span>
              </button>
              <button
                onClick={() => setActiveTab('dsp')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                  activeTab === 'dsp'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>DLMS Crossover & EQ / RTA</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 hover:bg-red-600 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile Tab Bar */}
        <div className="flex sm:hidden items-center gap-1.5 border-b border-zinc-800 bg-zinc-950 px-3 py-2">
          <button
            onClick={() => setActiveTab('rack')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
              activeTab === 'rack'
                ? 'bg-emerald-500 text-zinc-950'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            <Server className="h-3.5 w-3.5" />
            <span>Rack & Kabel</span>
          </button>
          <button
            onClick={() => setActiveTab('dsp')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
              activeTab === 'dsp'
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>DLMS & EQ / RTA</span>
          </button>
        </div>

        {activeTab === 'dsp' ? (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            {/* Live RTA Smaart Spectrum Display */}
            <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-sky-400" />
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-sky-300">
                    Smaart Live RTA 32-Band Spectrum (20 Hz – 20 kHz)
                  </span>
                </div>
                <span className="font-mono-tech text-[10px] text-zinc-400">
                  HPF {dspState.subHpfHz}Hz · X-Over {dspState.subLpfHz}Hz · Horn Split{' '}
                  {dspState.midHighSplitHz}Hz
                </span>
              </div>
              <canvas
                ref={rtaCanvasRef}
                width={760}
                height={135}
                className="w-full h-32 rounded-lg border border-zinc-800 bg-zinc-950"
              />
            </div>

            {/* Klark Teknik DN9848 / DBX 4-Way DLMS Crossover */}
            <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-amber-300">
                  Klark Teknik DN9848 · DLMS 4-Way Crossover & Output Matrix
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onUpdateDspState?.({ subMute: !dspState.subMute })}
                    className={`rounded-md border px-2 py-1 font-mono-tech text-[10px] font-bold ${
                      dspState.subMute
                        ? 'border-red-500 bg-red-600 text-white'
                        : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                    }`}
                  >
                    {dspState.subMute ? 'SUB MUTED' : 'SUB ON'}
                  </button>
                  <button
                    onClick={() => onUpdateDspState?.({ midHighMute: !dspState.midHighMute })}
                    className={`rounded-md border px-2 py-1 font-mono-tech text-[10px] font-bold ${
                      dspState.midHighMute
                        ? 'border-red-500 bg-red-600 text-white'
                        : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                    }`}
                  >
                    {dspState.midHighMute ? 'TOP/HORN MUTED' : 'TOP/HORN ON'}
                  </button>
                  <button
                    onClick={() => onUpdateDspState?.({ monMute: !dspState.monMute })}
                    className={`rounded-md border px-2 py-1 font-mono-tech text-[10px] font-bold ${
                      dspState.monMute
                        ? 'border-red-500 bg-red-600 text-white'
                        : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                    }`}
                  >
                    {dspState.monMute ? 'MON MUTED' : 'MON ON'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono-tech text-xs">
                <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">SUBSONIC HPF</span>
                    <span className="text-sky-300 font-bold">{dspState.subHpfHz} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={28}
                    max={55}
                    step={1}
                    value={dspState.subHpfHz}
                    onChange={(e) =>
                      onUpdateDspState?.({ subHpfHz: parseInt(e.target.value, 10) })
                    }
                    className="w-full cursor-pointer accent-sky-400"
                  />
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">SUB ↔ MID X-OVER</span>
                    <span className="text-amber-300 font-bold">{dspState.subLpfHz} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={65}
                    max={140}
                    step={2}
                    value={dspState.subLpfHz}
                    onChange={(e) =>
                      onUpdateDspState?.({ subLpfHz: parseInt(e.target.value, 10) })
                    }
                    className="w-full cursor-pointer accent-amber-400"
                  />
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">MID ↔ HORN SPLIT</span>
                    <span className="text-emerald-300 font-bold">{dspState.midHighSplitHz} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={900}
                    max={2600}
                    step={50}
                    value={dspState.midHighSplitHz}
                    onChange={(e) =>
                      onUpdateDspState?.({ midHighSplitHz: parseInt(e.target.value, 10) })
                    }
                    className="w-full cursor-pointer accent-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono-tech text-xs">
                <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">OUT 1·2 SUB GAIN</span>
                    <span className="text-rose-300 font-bold">
                      {dspState.subGainDb >= 0 ? `+${dspState.subGainDb}` : dspState.subGainDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={6}
                    step={0.5}
                    value={dspState.subGainDb}
                    onChange={(e) =>
                      onUpdateDspState?.({ subGainDb: parseFloat(e.target.value) })
                    }
                    className="w-full cursor-pointer accent-rose-500"
                  />
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">OUT 3·4 LOW-MID GAIN</span>
                    <span className="text-amber-300 font-bold">
                      {dspState.midGainDb >= 0 ? `+${dspState.midGainDb}` : dspState.midGainDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={6}
                    step={0.5}
                    value={dspState.midGainDb}
                    onChange={(e) =>
                      onUpdateDspState?.({ midGainDb: parseFloat(e.target.value) })
                    }
                    className="w-full cursor-pointer accent-amber-400"
                  />
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-zinc-400">OUT 5·6 HORN HIGH</span>
                    <span className="text-sky-300 font-bold">
                      {dspState.highGainDb >= 0 ? `+${dspState.highGainDb}` : dspState.highGainDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={6}
                    step={0.5}
                    value={dspState.highGainDb}
                    onChange={(e) =>
                      onUpdateDspState?.({ highGainDb: parseFloat(e.target.value) })
                    }
                    className="w-full cursor-pointer accent-sky-400"
                  />
                </div>
              </div>
            </div>

            {/* Klark Teknik DN370 15-Band Graphic EQ */}
            <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Klark Teknik DN370 · 15-Band Graphic EQ (-9 dB s/d +9 dB)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onUpdateDspState?.(DEFAULT_DSP)}
                    className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-bold text-zinc-200 hover:border-sky-400"
                  >
                    Flat (0 dB)
                  </button>
                  <button
                    onClick={() =>
                      onUpdateDspState?.({
                        subHpfHz: 30,
                        subLpfHz: 95,
                        subGainDb: 2.5,
                        midGainDb: 0,
                        highGainDb: 1.5,
                        geqBands: [
                          1.5, 4.0, 4.5, 1.5, -1.5, -1.0, 0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 2.5, 1.5,
                        ],
                      })
                    }
                    className="rounded border border-rose-500/60 bg-rose-950/40 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-900/50"
                  >
                    Preset: Horeg Glerr
                  </button>
                  <button
                    onClick={() =>
                      onUpdateDspState?.({
                        subHpfHz: 34,
                        subLpfHz: 105,
                        subGainDb: 1.0,
                        midGainDb: 1.0,
                        highGainDb: 1.5,
                        geqBands: [
                          0, 2.0, 3.0, 2.5, 0.5, -1.0, -0.5, 1.0, 2.0, 2.5, 2.0, 2.5, 2.0, 1.5, 1.0,
                        ],
                      })
                    }
                    className="rounded border border-amber-500/60 bg-amber-950/40 px-2 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-900/50"
                  >
                    Preset: Live Orkes Koplo
                  </button>
                  {!IS_V10_EDITION && (
                    <>
                      <button
                        onClick={() =>
                          onUpdateDspState?.({
                            subHpfHz: 32,
                            subLpfHz: 92,
                            midHighSplitHz: 1350,
                            subGainDb: 2.0,
                            midGainDb: 0.5,
                            highGainDb: 2.0,
                            geqBands: [
                              1.0, 3.0, 3.5, 2.0, -0.5, -0.5, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 3.0, 2.0,
                            ],
                          })
                        }
                        className="rounded border border-cyan-500/60 bg-cyan-950/40 px-2 py-1 text-[10px] font-bold text-cyan-300 hover:bg-cyan-900/50"
                      >
                        {EDITION_TAG}: Line Array Festival
                      </button>
                      <button
                        onClick={() =>
                          onUpdateDspState?.({
                            subHpfHz: 29,
                            subLpfHz: 88,
                            midHighSplitHz: 1400,
                            subGainDb: 3.5,
                            midGainDb: -0.5,
                            highGainDb: 1.5,
                            geqBands: [
                              2.5, 5.0, 5.0, 2.5, -1.5, -1.5, 0, 0.5, 1.0, 1.5, 2.0, 2.5, 2.5, 2.0, 1.0,
                            ],
                          })
                        }
                        className="rounded border border-fuchsia-500/60 bg-fuchsia-950/40 px-2 py-1 text-[10px] font-bold text-fuchsia-300 hover:bg-fuchsia-900/50"
                      >
                        {EDITION_TAG}: Sub Glerr 32Hz
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 pt-1">
                {GEQ_FREQUENCIES.map((freq, idx) => {
                  const val = dspState.geqBands[idx] ?? 0;
                  const label = freq >= 1000 ? `${freq / 1000}k` : `${freq}`;
                  return (
                    <div
                      key={freq}
                      className="flex flex-col items-center rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-1 py-2"
                    >
                      <span className="font-mono-tech text-[9px] font-bold text-amber-300">
                        {val > 0 ? `+${val}` : val}
                      </span>
                      <input
                        type="range"
                        min={-9}
                        max={9}
                        step={0.5}
                        value={val}
                        onChange={(e) => {
                          const nextBands = [...(dspState.geqBands ?? new Array(15).fill(0))];
                          nextBands[idx] = parseFloat(e.target.value);
                          onUpdateDspState?.({ geqBands: nextBands });
                        }}
                        className="my-2 h-20 w-4 cursor-pointer accent-emerald-400"
                        style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                      />
                      <span className="font-mono-tech text-[9px] font-bold text-zinc-400">
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
        /* Content Grid: Left = Power Grid + 6 Rack Units, Right = Audio Cable Patching */
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto p-4">
          {/* 10U Hardware Rack Stack (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-2.5">
            {/* Genset 150 kVA -> Techcron AC-802A Real-Time Electrical Monitor */}
            <div
              className={`rounded-lg border p-3 ${
                grid.mcbTripped
                  ? 'border-red-500 bg-red-950/50'
                  : grid.overloadWarning
                  ? 'border-amber-500/80 bg-amber-950/30'
                  : 'border-zinc-700 bg-zinc-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Zap
                    className={`h-4 w-4 ${
                      grid.mcbTripped
                        ? 'text-red-400'
                        : grid.overloadWarning
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  />
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-zinc-200">
                    Distro Genset 150 kVA → Techcron AC-802A
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {onToggleGensetPower && (
                    <button
                      onClick={onToggleGensetPower}
                      className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition-colors ${
                        gensetPowerOn
                          ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60'
                          : 'border-red-500 bg-red-600 text-white'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      <span>{gensetPowerOn ? 'Genset ON' : 'Genset OFF'}</span>
                    </button>
                  )}

                  {onToggleGensetAudio && (
                    <button
                      onClick={onToggleGensetAudio}
                      className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition-colors ${
                        gensetAudioEnabled
                          ? 'border-sky-500/50 bg-sky-950/50 text-sky-300'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                      }`}
                      title="Suara Mesin Diesel Genset"
                    >
                      {gensetAudioEnabled ? (
                        <Volume2 className="h-3 w-3" />
                      ) : (
                        <VolumeX className="h-3 w-3" />
                      )}
                      <span>{gensetAudioEnabled ? 'Suara Mesin' : 'Mesin Mute'}</span>
                    </button>
                  )}

                  {grid.mcbTripped ? (
                    <button
                      onClick={() => onResetMcb?.()}
                      className="flex items-center gap-1.5 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-500 transition-colors shadow-[0_0_12px_rgba(239,68,68,0.6)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>MCB TRIP! RESET MCB</span>
                    </button>
                  ) : (
                    <span
                      className={`font-mono-tech text-[11px] font-bold ${
                        !gensetPowerOn
                          ? 'text-red-400'
                          : grid.overloadWarning
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {!gensetPowerOn
                        ? 'GENSET MATI'
                        : grid.overloadWarning
                        ? 'TEGANGAN DROP / OVERLOAD'
                        : 'LISTRIK STABIL'}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2 grid grid-cols-4 gap-2 font-mono-tech text-xs">
                <div className="rounded bg-zinc-900 px-2 py-1 border border-zinc-800">
                  <div className="text-[9px] text-zinc-400">VOLTASE</div>
                  <div
                    className={`font-bold ${
                      grid.mcbTripped || grid.voltage < 198
                        ? 'text-red-400'
                        : grid.voltage < 208
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                    }`}
                  >
                    {grid.mcbTripped ? '000 V' : `${grid.voltage.toFixed(1)} V`}
                  </div>
                </div>
                <div className="rounded bg-zinc-900 px-2 py-1 border border-zinc-800">
                  <div className="text-[9px] text-zinc-400">FREKUENSI</div>
                  <div className="font-bold text-sky-300">
                    {grid.mcbTripped ? '00.0 Hz' : `${grid.freqHz.toFixed(1)} Hz`}
                  </div>
                </div>
                <div className="rounded bg-zinc-900 px-2 py-1 border border-zinc-800">
                  <div className="text-[9px] text-zinc-400">ARUS</div>
                  <div className="font-bold text-zinc-100">{grid.loadAmps.toFixed(1)} A</div>
                </div>
                <div className="rounded bg-zinc-900 px-2 py-1 border border-zinc-800">
                  <div className="text-[9px] text-zinc-400">BEBAN WATT</div>
                  <div className="font-bold text-amber-300">
                    {(grid.loadWatts / 1000).toFixed(2)} kW
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full transition-all duration-150 ${loadBarColor}`}
                    style={{ width: `${Math.min(100, Math.max(2, grid.loadPercent))}%` }}
                  />
                </div>
                <span className="font-mono-tech text-[10px] font-bold text-zinc-300 w-16 text-right">
                  {grid.loadPercent}% Load
                </span>
              </div>
            </div>

            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Unit Peralatan Rack (Atas ke Bawah Sesuai Foto)
            </div>

            {rackUnits.map((unit) => (
              <div
                key={unit.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
                  unit.protect
                    ? 'border-red-500/80 bg-red-950/30'
                    : unit.power
                    ? 'border-zinc-700 bg-zinc-950'
                    : 'border-zinc-800/60 bg-zinc-950/40 opacity-70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onUpdateRackUnit(unit.id, { power: !unit.power })}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border font-mono-tech text-xs font-bold transition-colors ${
                      unit.power
                        ? unit.protect
                          ? 'border-red-500 bg-red-600 text-white'
                          : 'border-emerald-500/50 bg-emerald-600 text-white'
                        : 'border-zinc-700 bg-zinc-800 text-zinc-400'
                    }`}
                    title="Saklar Power Unit"
                  >
                    <Power className="h-4 w-4" />
                  </button>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-zinc-100">
                        {unit.name}
                      </span>
                      <span className="font-mono-tech text-[11px] text-zinc-400">
                        · {unit.model}
                      </span>
                    </div>

                    {unit.id === 'avr_top' ? (
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono-tech text-xs">
                        <span
                          className={`rounded px-2 py-0.5 font-bold border ${
                            grid.mcbTripped
                              ? 'bg-red-950/90 text-red-300 border-red-700'
                              : grid.voltage < 208
                              ? 'bg-amber-950/90 text-amber-300 border-amber-700'
                              : 'bg-emerald-950/90 text-emerald-300 border-emerald-800/60'
                          }`}
                        >
                          {unit.power && !grid.mcbTripped ? `${Math.round(grid.voltage)} V` : 'MCB OFF'}
                        </span>
                        <span className="rounded bg-zinc-900 px-2 py-0.5 font-bold text-sky-300 border border-zinc-700">
                          {unit.power && !grid.mcbTripped ? `${grid.freqHz.toFixed(1)} Hz` : '00.0 Hz'}
                        </span>
                        <span className="text-zinc-400">
                          {grid.mcbTripped ? 'MCB Overload Trip' : `${grid.loadAmps.toFixed(1)}A · Techcron AC-802A`}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-zinc-400">
                        <span>Temp: {unit.power ? `${unit.tempC.toFixed(0)}°C` : '--'}</span>
                        <span>·</span>
                        <span>{unit.power ? `${unit.wattDraw ?? 0}W` : '0W'}</span>
                        <span>·</span>
                        <span
                          className={
                            !unit.power
                              ? 'text-zinc-500'
                              : unit.protect
                              ? 'text-red-400 font-bold'
                              : unit.clip
                              ? 'text-amber-400 font-bold'
                              : 'text-emerald-400'
                          }
                        >
                          {!unit.power
                            ? 'STANDBY'
                            : unit.protect
                            ? 'PROTECT! (OVERHEAT/CLIP)'
                            : unit.clip
                            ? 'CLIP LIMIT'
                            : 'SIGNAL OK'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ch A & Ch B Gain Controls */}
                {unit.id !== 'avr_top' && (
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col gap-1 w-28">
                      <div className="flex justify-between font-mono-tech text-[10px]">
                        <span className="text-zinc-400">CH A GAIN</span>
                        <span className="text-emerald-400">{Math.round(unit.gainA * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        disabled={!unit.power}
                        value={unit.gainA}
                        onChange={(e) =>
                          onUpdateRackUnit(unit.id, { gainA: parseFloat(e.target.value) })
                        }
                        className="h-1.5 w-full cursor-pointer accent-emerald-400"
                      />
                    </div>

                    <div className="flex flex-col gap-1 w-28">
                      <div className="flex justify-between font-mono-tech text-[10px]">
                        <span className="text-zinc-400">CH B GAIN</span>
                        <span className="text-emerald-400">{Math.round(unit.gainB * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        disabled={!unit.power}
                        value={unit.gainB}
                        onChange={(e) =>
                          onUpdateRackUnit(unit.id, { gainB: parseFloat(e.target.value) })
                        }
                        className="h-1.5 w-full cursor-pointer accent-emerald-400"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Physical Cable Patchbay & Routing (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Cable className="h-4 w-4 text-amber-400" />
              Koneksi Kabel Audio & Speaker (Interaktif)
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-400">
              Kabel di bawah ini terhubung secara fisik di sekitar meja FOH, jalur kabel kuning-hitam, dan tumpukan speaker. Mencabut kabel akan memutus aliran suara ke komponen terkait.
            </div>

            {cables.map((cable) => (
              <div
                key={cable.id}
                className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
                  cable.connected
                    ? 'border-zinc-700 bg-zinc-950'
                    : 'border-amber-500/50 bg-amber-950/20'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-zinc-100 truncate">
                      {cable.name}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono-tech text-[11px] text-zinc-400">
                    {cable.fromLabel} → {cable.toLabel}
                  </div>
                </div>

                <button
                  onClick={() => onToggleCable(cable.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 font-mono-tech text-xs font-bold transition-colors ${
                    cable.connected
                      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-red-600/20 hover:text-red-300 hover:border-red-500/40'
                      : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                  }`}
                >
                  {cable.connected ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Terpasang
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Pasang Kabel
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
