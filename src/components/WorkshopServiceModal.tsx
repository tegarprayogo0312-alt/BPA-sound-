import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cable,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  ShieldCheck,
  Sliders,
  Speaker,
  Thermometer,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  CableConnection,
  EquipmentHealthRecord,
  PowerGridTelemetry,
  RackUnitState,
  ServiceCategory,
  ServiceLogEntry,
  SpeakerBoxItem,
} from '../types/sound';
import { soundEngine } from '../audio/SoundEngine';

export interface WorkshopTargetItem {
  id: string;
  name: string;
  subtitle: string;
  category: ServiceCategory;
  health: number;
  fault: string | null;
  tempC?: number;
  wattDraw?: number;
  inProtect?: boolean;
  isClipping?: boolean;
  disconnectedCable?: boolean;
  sourceType: 'rack' | 'box' | 'mixer' | 'cable';
  rackUnitId?: string;
  boxId?: string;
  cableId?: string;
  lastServicedAt?: number;
}

interface ServiceActionSpec {
  id: string;
  label: string;
  detail: string;
  restoreAmount: number;
  toolMode: 'cleaner' | 'solder' | 'multimeter' | 'relay';
  fullRestore?: boolean;
}

const SERVICE_ACTIONS_BY_CATEGORY: Record<ServiceCategory, ServiceActionSpec[]> = {
  power: [
    {
      id: 'clean_fan',
      label: 'Bersihkan Fan & Debu Heatsink',
      detail: 'Semprot kompresor angin, bersihkan sirip pendingin & kisi kipas',
      restoreAmount: 20,
      toolMode: 'cleaner',
    },
    {
      id: 'thermal_bias',
      label: 'Ganti Thermal Paste & Cek Bias Final',
      detail: 'Oles pasta silikon baru pada transistor final & ukur bias DC offset',
      restoreAmount: 35,
      toolMode: 'solder',
    },
    {
      id: 'elco_relay',
      label: 'Ganti Elco PSU & Relay Protect',
      detail: 'Solder ulang kapasitor bank tegangan tinggi & reset modul proteksi',
      restoreAmount: 45,
      toolMode: 'relay',
    },
    {
      id: 'overhaul_power',
      label: 'Servis Total & Kalibrasi Gain',
      detail: 'Tes beban dummy load 2Ω / 4Ω penuh, dinginkan suhu ke 32°C',
      restoreAmount: 100,
      toolMode: 'relay',
      fullRestore: true,
    },
  ],
  speaker: [
    {
      id: 'speakon_tighten',
      label: 'Bersihkan & Kencangkan Soket Speakon',
      detail: 'Cek pin 1+/1- NL4 agar tidak kendor saat getaran sub horeg',
      restoreAmount: 25,
      toolMode: 'cleaner',
    },
    {
      id: 'crossover_fuse',
      label: 'Servis Crossover Pasif & Fuse Tweeter',
      detail: 'Ganti bohlam protek driver high & solder komponen crossover',
      restoreAmount: 35,
      toolMode: 'solder',
    },
    {
      id: 'damper_cone',
      label: 'Lem Ulang Daun, Dustcap & Spider',
      detail: 'Perkuat suspensi woofer 18 inch dengan lem epoxy khusus audio',
      restoreAmount: 40,
      toolMode: 'cleaner',
    },
    {
      id: 'recone_spul',
      label: 'Recone & Gulung Spul Voice Coil Full',
      detail: 'Ganti spul tembaga tahan panas & cek polaritas fasa baterai 9V',
      restoreAmount: 100,
      toolMode: 'relay',
      fullRestore: true,
    },
  ],
  genset: [
    {
      id: 'filter_radiator',
      label: 'Bersihkan Filter Udara & Radiator',
      detail: 'Stabilkan pendinginan mesin diesel 150kVA agar tidak overheat',
      restoreAmount: 25,
      toolMode: 'cleaner',
    },
    {
      id: 'oli_solar',
      label: 'Ganti Oli Mesin & Filter Solar',
      detail: 'Perawatan berkala mesin diesel silent untuk tarikan beban bas stabil',
      restoreAmount: 35,
      toolMode: 'cleaner',
    },
    {
      id: 'kalibrasi_avr',
      label: 'Kalibrasi AVR 224V & Reset MCB',
      detail: 'Setel output tegangan 224V AC / 50.0Hz & kencangkan busbar R-S-T',
      restoreAmount: 45,
      toolMode: 'multimeter',
    },
    {
      id: 'overhaul_genset',
      label: 'Servis Total Genset & Distro AC-802A',
      detail: 'Pulihkan suplai listrik panggung 100% prima siap beban puncak',
      restoreAmount: 100,
      toolMode: 'relay',
      fullRestore: true,
    },
  ],
  mixer_kabel: [
    {
      id: 'contact_cleaner',
      label: 'Semprot Contact Cleaner Fader & Knob',
      detail: 'Hilangkan suara kresek pada fader Mackie 32·8 & potensio EQ',
      restoreAmount: 30,
      toolMode: 'cleaner',
    },
    {
      id: 'solder_xlr',
      label: 'Solder Ulang Pin XLR / Speakon / Snake',
      detail: 'Perbaiki kabel putus, cold solder, & sambung ulang jalur ke rack',
      restoreAmount: 40,
      toolMode: 'solder',
    },
    {
      id: 'kalibrasi_dlms',
      label: 'Kalibrasi Processor DLMS & RTA Mic',
      detail: 'Sinkronkan crossover, limiter, dan fase delay antar sub & mid-high',
      restoreAmount: 40,
      toolMode: 'multimeter',
    },
    {
      id: 'servis_full_foh',
      label: 'Servis Total Jalur FOH & Sambung Kabel',
      detail: 'Normalkan mixer, DLMS, dan pasang semua kabel yang terlepas',
      restoreAmount: 100,
      toolMode: 'relay',
      fullRestore: true,
    },
  ],
};

function classifyBoxCategory(box: SpeakerBoxItem): ServiceCategory | null {
  if (
    box.type === 'power_amp_rack' ||
    box.type === 'amp_crest_9200' ||
    box.type === 'amp_crown_2400' ||
    box.type === 'amp_crown_3600vz' ||
    box.type === 'amp_crown_5000vz' ||
    box.type === 'amp_crown_5002vz' ||
    box.type.startsWith('amp_combo_') ||
    box.type === 'bpa_peavey_kb300' ||
    box.type.startsWith('bpa_combo_')
  ) {
    return 'power';
  }
  if (box.type === 'power_genset' || box.type === 'power_distro') {
    return 'genset';
  }
  if (box.type === 'acc_rack') {
    return 'mixer_kabel';
  }
  if (
    box.type === 'sub_double' ||
    box.type === 'low_mid' ||
    box.type === 'mid_bass_wbin' ||
    box.type === 'high_horn_top' ||
    box.type === 'monitor_wedge' ||
    box.type === 'side_fill' ||
    box.type === 'bpa_top' ||
    box.type === 'bpa_sub' ||
    box.type === 'bpa_line_array_sub' ||
    box.type === 'bpa_line_array_top'
  ) {
    return 'speaker';
  }
  return null;
}

interface WorkshopServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  rackUnits: RackUnitState[];
  speakerBoxes: SpeakerBoxItem[];
  cables: CableConnection[];
  powerGrid: PowerGridTelemetry;
  healthMap: Record<string, EquipmentHealthRecord>;
  serviceLogs: ServiceLogEntry[];
  initialFocusTargetId?: string | null;
  onPerformService: (
    target: WorkshopTargetItem,
    action: ServiceActionSpec
  ) => void;
  onServiceAllFaulty: (targets: WorkshopTargetItem[]) => void;
  onSimulateFault: (target: WorkshopTargetItem) => void;
}

export const WorkshopServiceModal: React.FC<WorkshopServiceModalProps> = ({
  isOpen,
  onClose,
  rackUnits,
  speakerBoxes,
  cables,
  powerGrid,
  healthMap,
  serviceLogs,
  initialFocusTargetId,
  onPerformService,
  onServiceAllFaulty,
  onSimulateFault,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | ServiceCategory>('power');
  const [selectedTargetId, setSelectedTargetId] = useState<string>('amp_sub');
  const [benchStatusText, setBenchStatusText] = useState<string>(
    'Meja servis siap. Pilih alat di kiri untuk cek multimeter atau lakukan servis.'
  );
  const [meterSweepResult, setMeterSweepResult] = useState<{
    targetId: string;
    voltageAc: string;
    dcOffsetMv: string;
    impedanceOhm: string;
    tempLabel: string;
  } | null>(null);

  const allTargets = useMemo<WorkshopTargetItem[]>(() => {
    const list: WorkshopTargetItem[] = [];

    // 1. Primary Rack Power Amplifiers, Distro & Processors
    rackUnits.forEach((u) => {
      const cat: ServiceCategory =
        u.id === 'avr_top'
          ? 'genset'
          : u.id === 'dsp_lms' || u.id === 'eq_graphic'
          ? 'mixer_kabel'
          : 'power';
      const rec = healthMap[`rack:${u.id}`];
      const baseHealth = rec?.health ?? 94;
      const effectiveHealth = u.protect
        ? Math.min(baseHealth, 42)
        : u.id === 'avr_top' && powerGrid.mcbTripped
        ? Math.min(baseHealth, 48)
        : u.clip
        ? Math.min(baseHealth, 74)
        : baseHealth;
      const fault = u.protect
        ? 'Proteksi Thermal/Clip Aktif (Relay Terputus)'
        : u.id === 'avr_top' && powerGrid.mcbTripped
        ? 'MCB Trip Akibat Overload Daya Genset'
        : u.tempC >= 74
        ? `Suhu Panas (${u.tempC.toFixed(0)}°C) · Perlu Ganti Pasta & Bersih Fan`
        : rec?.fault ?? null;

      list.push({
        id: `rack:${u.id}`,
        name: u.name,
        subtitle: `${u.model} · Rak FOH`,
        category: cat,
        health: effectiveHealth,
        fault,
        tempC: u.tempC,
        wattDraw: u.wattDraw,
        inProtect: Boolean(u.protect),
        isClipping: u.clip,
        sourceType: 'rack',
        rackUnitId: u.id,
        lastServicedAt: rec?.lastServicedAt,
      });
    });

    // 2. Main FOH Mixing Console (Mackie 32·8)
    const mixerRec = healthMap['system:mixer_mackie'];
    list.push({
      id: 'system:mixer_mackie',
      name: 'Mixer Mackie 32·8 Bus Console',
      subtitle: 'Meja FOH Utama · 8 Channel + Master L/R',
      category: 'mixer_kabel',
      health: mixerRec?.health ?? 96,
      fault: mixerRec?.fault ?? null,
      sourceType: 'mixer',
      lastServicedAt: mixerRec?.lastServicedAt,
    });

    // 3. Cables (Snake, XLR, Speakon, USB RTA)
    cables.forEach((c) => {
      const rec = healthMap[`cable:${c.id}`];
      const health = !c.connected ? Math.min(rec?.health ?? 55, 55) : rec?.health ?? 95;
      list.push({
        id: `cable:${c.id}`,
        name: c.name,
        subtitle: `${c.type} · ${c.fromLabel} → ${c.toLabel}`,
        category: 'mixer_kabel',
        health,
        fault: !c.connected
          ? 'Kabel Terlepas / Konektor Belum Terpasang'
          : rec?.fault ?? null,
        disconnectedCable: !c.connected,
        sourceType: 'cable',
        cableId: c.id,
        lastServicedAt: rec?.lastServicedAt,
      });
    });

    // 4. Movable 3D Equipment Boxes (Power Amps, Genset, Distro, Speakers, Combos)
    // Summarize speakers by type/group or list individual modular amps, gensets, and representative speakers
    const seenSpeakerLabels = new Set<string>();
    speakerBoxes.forEach((box) => {
      const cat = classifyBoxCategory(box);
      if (!cat) return;

      // Always show power amps, genset, distro, combo amps individually; group identical speakers cleanly if many,
      // but always show any box that has damage or matches initialFocusTargetId
      const boxKey = `box:${box.id}`;
      const rec = healthMap[boxKey];
      const boxHealth = box.health ?? rec?.health ?? 96;
      const boxFault = box.serviceFault ?? rec?.fault ?? null;
      const isUniqueOrDamaged =
        cat === 'power' ||
        cat === 'genset' ||
        boxHealth < 95 ||
        Boolean(boxFault) ||
        initialFocusTargetId === boxKey ||
        initialFocusTargetId === box.id;

      if (!isUniqueOrDamaged) {
        const groupKey = `${box.type}:${box.side}`;
        if (seenSpeakerLabels.has(groupKey)) return;
        seenSpeakerLabels.add(groupKey);
      }

      const locLabel = box.position[0] < -26 ? 'Area Gudang/Markas' : box.side === 'left' ? 'Sayap Kiri' : box.side === 'right' ? 'Sayap Kanan' : 'Panggung / FOH';
      list.push({
        id: boxKey,
        name: box.name,
        subtitle: `${locLabel}${box.powerOn === false ? ' · Saklar OFF' : ''}`,
        category: cat,
        health: boxHealth,
        fault: boxFault,
        sourceType: 'box',
        boxId: box.id,
        lastServicedAt: rec?.lastServicedAt,
      });
    });

    return list;
  }, [cables, healthMap, initialFocusTargetId, powerGrid.mcbTripped, rackUnits, speakerBoxes]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialFocusTargetId) {
      const match = allTargets.find(
        (t) =>
          t.id === initialFocusTargetId ||
          t.boxId === initialFocusTargetId ||
          t.rackUnitId === initialFocusTargetId
      );
      if (match) {
        setActiveCategory(match.category);
        setSelectedTargetId(match.id);
        setBenchStatusText(`Unit "${match.name}" siap diperiksa di meja servis Gudang BPA.`);
        return;
      }
    }
    const firstFaulty = allTargets.find((t) => t.health < 85 || t.fault);
    if (firstFaulty) {
      setActiveCategory(firstFaulty.category);
      setSelectedTargetId(firstFaulty.id);
    } else if (!allTargets.some((t) => t.id === selectedTargetId)) {
      setSelectedTargetId(allTargets[0]?.id ?? 'rack:amp_sub');
    }
  }, [isOpen, initialFocusTargetId]);

  if (!isOpen) return null;

  const filteredTargets =
    activeCategory === 'all'
      ? allTargets
      : allTargets.filter((t) => t.category === activeCategory);

  const selectedTarget =
    allTargets.find((t) => t.id === selectedTargetId) ??
    filteredTargets[0] ??
    allTargets[0];

  const faultyTargets = allTargets.filter((t) => t.health < 95 || Boolean(t.fault));
  const actions = selectedTarget
    ? SERVICE_ACTIONS_BY_CATEGORY[selectedTarget.category]
    : SERVICE_ACTIONS_BY_CATEGORY.power;

  const handleRunMultimeter = () => {
    if (!selectedTarget) return;
    soundEngine.playWorkshopToolSound('multimeter');
    const isPower = selectedTarget.category === 'power';
    const isSpeaker = selectedTarget.category === 'speaker';
    const isGenset = selectedTarget.category === 'genset';
    const vAc = isGenset || isPower
      ? powerGrid.mcbTripped
        ? '0.0 V (MCB OFF)'
        : `${powerGrid.voltage.toFixed(1)} V / ${powerGrid.freqHz.toFixed(1)} Hz`
      : 'Signal Bus 1.23 Vrms';
    const dcMv = selectedTarget.fault
      ? `${(18 + (100 - selectedTarget.health) * 0.7).toFixed(1)} mV (Tinggi)`
      : '0.4 mV (Normal)';
    const ohm = isSpeaker
      ? selectedTarget.health < 70
        ? '1.6 Ω (Short Spul!)'
        : '4.0 Ω (Presisi)'
      : isPower
      ? 'Dummy Load 2.0 Ω'
      : '600 Ω Balanced';
    const tempLabel =
      selectedTarget.tempC !== undefined
        ? `${selectedTarget.tempC.toFixed(1)}°C`
        : selectedTarget.health < 75
        ? '68.0°C (Hangat)'
        : '34.0°C (Dingin)';

    setMeterSweepResult({
      targetId: selectedTarget.id,
      voltageAc: vAc,
      dcOffsetMv: dcMv,
      impedanceOhm: ohm,
      tempLabel,
    });
    setBenchStatusText(
      `Hasil ukur multimeter ${selectedTarget.name}: ${vAc} · DC Offset ${dcMv} · ${ohm}`
    );
  };

  const handleApplyAction = (action: ServiceActionSpec) => {
    if (!selectedTarget) return;
    soundEngine.playWorkshopToolSound(action.toolMode);
    onPerformService(selectedTarget, action);
    setBenchStatusText(
      `Selesai: "${action.label}" pada ${selectedTarget.name}.`
    );
  };

  const categoryCounts = {
    power: allTargets.filter((t) => t.category === 'power').length,
    speaker: allTargets.filter((t) => t.category === 'speaker').length,
    genset: allTargets.filter((t) => t.category === 'genset').length,
    mixer_kabel: allTargets.filter((t) => t.category === 'mixer_kabel').length,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="flex h-full max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Wrench className="h-5 w-5 shrink-0 text-amber-400" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold tracking-wide uppercase truncate">
                Bengkel & Meja Servis Gudang BPA
              </h2>
              <p className="text-[11px] text-zinc-400 truncate">
                Servis Power Amplifier · Recone Speaker 18&quot; · Genset &amp; Distro · Mixer, DLMS &amp; Kabel
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {faultyTargets.length > 0 && (
              <button
                onClick={() => {
                  soundEngine.playWorkshopToolSound('relay');
                  onServiceAllFaulty(faultyTargets);
                  setBenchStatusText(
                    `Semua ${faultyTargets.length} unit telah diservis total dan kembali prima 100%.`
                  );
                }}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Servis Semua ({faultyTargets.length})</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
              aria-label="Tutup Bengkel Servis"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Segmented Category Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950/70 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-1">
            {(
              [
                { id: 'power', label: `Power Amp (${categoryCounts.power})`, icon: Cpu },
                { id: 'speaker', label: `Speaker & Sub (${categoryCounts.speaker})`, icon: Speaker },
                { id: 'genset', label: `Genset & Listrik (${categoryCounts.genset})`, icon: Zap },
                { id: 'mixer_kabel', label: `Mixer & Kabel (${categoryCounts.mixer_kabel})`, icon: Cable },
                { id: 'all', label: `Semua (${allTargets.length})`, icon: Wrench },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-zinc-400 font-mono-tech tabular-nums">
            <span>Grid: {powerGrid.mcbTripped ? 'MCB TRIP' : `${Math.round(powerGrid.voltage)}V`}</span>
            <span aria-hidden="true">·</span>
            <span>Protect: {powerGrid.protectCount} unit</span>
            <span aria-hidden="true">·</span>
            <span>Perlu Servis: {faultyTargets.length}</span>
          </div>
        </div>

        {/* Main 2-Column Workshop Workspace */}
        <div className="grid flex-1 min-h-0 grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Column: Equipment Inventory List */}
          <div className="md:col-span-5 flex flex-col border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-950/40 min-h-0 max-h-[34vh] md:max-h-none overflow-y-auto divide-y divide-zinc-800/70">
            {filteredTargets.map((item) => {
              const isSelected = selectedTarget?.id === item.id;
              const healthColor =
                item.health >= 85
                  ? 'text-emerald-400'
                  : item.health >= 60
                  ? 'text-amber-400'
                  : 'text-red-400';
              const barColor =
                item.health >= 85
                  ? 'bg-emerald-500'
                  : item.health >= 60
                  ? 'bg-amber-400'
                  : 'bg-red-500';

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    soundEngine.playClickSound(620);
                    setSelectedTargetId(item.id);
                    setBenchStatusText(`Memeriksa "${item.name}" di meja teknisi.`);
                  }}
                  className={`flex w-full flex-col gap-1.5 px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-zinc-800/90'
                      : 'hover:bg-zinc-900/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-100 truncate">
                      {item.name}
                    </span>
                    <span className={`font-mono-tech tabular-nums text-[11px] font-bold shrink-0 ${healthColor}`}>
                      {Math.round(item.health)}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                    <span className="truncate">{item.subtitle}</span>
                    {item.tempC !== undefined && (
                      <span className="font-mono-tech tabular-nums shrink-0 text-zinc-300">
                        {item.tempC.toFixed(0)}°C
                      </span>
                    )}
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`h-full transition-all duration-200 ${barColor}`}
                      style={{ width: `${Math.max(4, Math.min(100, item.health))}%` }}
                    />
                  </div>

                  {item.fault && (
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-red-300">
                      <AlertTriangle className="h-3 w-3 shrink-0 text-red-400" />
                      <span className="truncate">{item.fault}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Column: Bench Diagnostics, Tools & Repair Actions */}
          <div className="md:col-span-7 flex flex-col min-h-0 overflow-y-auto p-4 gap-4">
            {selectedTarget && (
              <>
                {/* Selected Equipment Diagnostic Header */}
                <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                        <span>Meja Kerja Teknisi BPA</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {selectedTarget.category === 'power'
                            ? 'Divisi Power Amplifier'
                            : selectedTarget.category === 'speaker'
                            ? 'Divisi Speaker & Spul'
                            : selectedTarget.category === 'genset'
                            ? 'Divisi Genset & Listrik'
                            : 'Divisi Mixer & Kabel'}
                        </span>
                      </div>
                      <h3 className="mt-0.5 text-sm sm:text-base font-bold text-white truncate">
                        {selectedTarget.name}
                      </h3>
                      <p className="text-[11px] text-zinc-400">{selectedTarget.subtitle}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="text-[10px] text-zinc-400">Kondisi Unit</div>
                        <div
                          className={`font-mono-tech tabular-nums text-lg font-bold ${
                            selectedTarget.health >= 85
                              ? 'text-emerald-400'
                              : selectedTarget.health >= 60
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }`}
                        >
                          {Math.round(selectedTarget.health)}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Diagnostic Telemetry Readout */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-zinc-800/80 pt-2.5 text-[11px]">
                    <div className="flex flex-col">
                      <span className="text-zinc-500">Status</span>
                      <span
                        className={`font-semibold flex items-center gap-1 ${
                          selectedTarget.fault ? 'text-red-300' : 'text-emerald-300'
                        }`}
                      >
                        {selectedTarget.fault ? (
                          <>
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>Perlu Servis</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                            <span>Normal Prima</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span className="text-zinc-500">Suhu Kerja</span>
                      <span className="font-mono-tech tabular-nums font-semibold text-zinc-200 flex items-center gap-1">
                        <Thermometer className="h-3 w-3 text-amber-400" />
                        <span>
                          {selectedTarget.tempC !== undefined
                            ? `${selectedTarget.tempC.toFixed(1)}°C`
                            : selectedTarget.health < 75
                            ? '66.0°C'
                            : '34.0°C'}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span className="text-zinc-500">Tegangan / Daya</span>
                      <span className="font-mono-tech tabular-nums font-semibold text-zinc-200">
                        {selectedTarget.wattDraw !== undefined
                          ? `${selectedTarget.wattDraw} W`
                          : powerGrid.mcbTripped
                          ? '0 V (Trip)'
                          : `${Math.round(powerGrid.voltage)} V AC`}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span className="text-zinc-500">Riwayat Servis</span>
                      <span className="font-mono-tech tabular-nums font-semibold text-zinc-300">
                        {selectedTarget.lastServicedAt
                          ? new Date(selectedTarget.lastServicedAt).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Belum pernah'}
                      </span>
                    </div>
                  </div>

                  {selectedTarget.fault && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                      <span>
                        <strong>Diagnosa Teknisi:</strong> {selectedTarget.fault}
                      </span>
                    </div>
                  )}

                  {/* Interactive Bench Diagnostic Tools */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      onClick={handleRunMultimeter}
                      className="flex items-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
                    >
                      <Gauge className="h-3.5 w-3.5 shrink-0" />
                      <span>Cek Multimeter &amp; Dummy Load</span>
                    </button>

                    <button
                      onClick={() => {
                        onSimulateFault(selectedTarget);
                        setBenchStatusText(
                          `Simulasi trouble dijalankan pada ${selectedTarget.name}. Silakan lakukan servis!`
                        );
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-red-500/60 hover:text-red-300 transition-colors whitespace-nowrap"
                      title="Simulasikan kerusakan (overheat/protect/spul/kabel) untuk tes perbaikan"
                    >
                      <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                      <span>Tes Simulasi Trouble</span>
                    </button>
                  </div>

                  {meterSweepResult && meterSweepResult.targetId === selectedTarget.id && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-amber-500/40 bg-zinc-900 px-3 py-2 font-mono-tech tabular-nums text-[11px]">
                      <div>
                        <div className="text-[9px] text-zinc-400">AC / Signal</div>
                        <div className="font-bold text-amber-300">{meterSweepResult.voltageAc}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-zinc-400">DC Offset</div>
                        <div className="font-bold text-emerald-300">{meterSweepResult.dcOffsetMv}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-zinc-400">Impedansi</div>
                        <div className="font-bold text-sky-300">{meterSweepResult.impedanceOhm}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-zinc-400">Suhu Ukur</div>
                        <div className="font-bold text-zinc-200">{meterSweepResult.tempLabel}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Repair Action List */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                      <Sliders className="h-3.5 w-3.5 text-amber-400" />
                      <span>Tindakan Servis &amp; Perawatan Teknisi</span>
                    </h4>
                    <span className="text-[11px] text-zinc-400">{benchStatusText}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {actions.map((action) => (
                      <button
                        key={action.id}
                        onClick={() => handleApplyAction(action)}
                        className={`flex flex-col justify-between gap-1.5 rounded-xl border p-3 text-left transition-colors ${
                          action.fullRestore
                            ? 'border-emerald-500/60 bg-emerald-950/35 hover:bg-emerald-900/50'
                            : 'border-zinc-800 bg-zinc-950/80 hover:border-amber-500/60 hover:bg-zinc-900'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-white">
                            {action.label}
                          </span>
                          <span
                            className={`font-mono-tech tabular-nums text-[10px] font-bold shrink-0 ${
                              action.fullRestore ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {action.fullRestore ? '100%' : `+${action.restoreAmount}%`}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-snug">
                          {action.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Technician Service History Log */}
                <div className="flex flex-col gap-1.5 border-t border-zinc-800 pt-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400">
                    <span className="flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Catatan Pekerjaan Bengkel BPA</span>
                    </span>
                    <span className="font-mono-tech tabular-nums">
                      {serviceLogs.length} catatan
                    </span>
                  </div>

                  {serviceLogs.length === 0 ? (
                    <p className="text-[11px] text-zinc-500">
                      Belum ada riwayat servis hari ini. Pilih tindakan servis di atas untuk mencatat pekerjaan.
                    </p>
                  ) : (
                    <div className="flex flex-col divide-y divide-zinc-800/70 rounded-lg border border-zinc-800 bg-zinc-950/60">
                      {serviceLogs.slice(0, 6).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between gap-2 px-3 py-1.5 text-[11px]"
                        >
                          <div className="min-w-0 truncate text-zinc-200">
                            <span className="font-semibold">{log.targetName}</span>
                            <span className="mx-1.5 text-zinc-500">·</span>
                            <span className="text-zinc-400">{log.actionLabel}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono-tech tabular-nums text-[10px]">
                            <span className="text-emerald-400">
                              {Math.round(log.beforeHealth)}% → {Math.round(log.afterHealth)}%
                            </span>
                            <span className="text-zinc-500">
                              {new Date(log.timestamp).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
