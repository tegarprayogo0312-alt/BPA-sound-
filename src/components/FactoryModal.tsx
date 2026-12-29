import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  DoorOpen,
  Factory,
  Gift,
  History,
  MapPin,
  Navigation,
  Package,
  Pause,
  Play,
  PlusCircle,
  Sparkles,
  Truck,
  Users,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  CREW_AND_VILLAGE_ROSTER,
  formatRupiah,
} from '../data/crewRoster';
import {
  FACTORY_DEPARTMENTS,
  FACTORY_PRODUCT_BY_ID,
  FACTORY_PRODUCTS,
  FACTORY_SHIFT_INFO,
} from '../data/factoryCatalog';
import type {
  CrewLiveStatus,
  FactoryProductCategory,
  FactoryProductId,
  FactoryProductionState,
  FactoryShiftControlMode,
  FactoryShiftId,
  PayrollLedgerState,
} from '../types/sound';

interface FactoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  factoryState: FactoryProductionState;
  activeShift: FactoryShiftId | 'all';
  factoryDoorOpen: boolean;
  payroll: PayrollLedgerState;
  liveStatuses: CrewLiveStatus[];
  onChangeShiftMode: (mode: FactoryShiftControlMode) => void;
  onSelectProduct: (productId: FactoryProductId) => void;
  onToggleLineRunning: () => void;
  onFastCompleteBatch: () => void;
  onDeployUnitToArena: (productId: FactoryProductId) => void;
  onSellStockUnit: (productId: FactoryProductId) => void;
  onDispatchPickupNow: (orderId?: string) => void;
  onToggleFactoryDoor: () => void;
  onPayPerson: (personId: string, kind: 'gaji' | 'bonus') => void;
  onPayFactoryShift: (shift: FactoryShiftId | 'all') => void;
  onTopUpKas: (amount: number, note: string) => void;
  onWarpToPerson: (position: [number, number, number], personName: string) => void;
  autoExportAndPayroll?: boolean;
  onToggleAutoExport?: () => void;
  exportStats?: {
    totalContainersExported: number;
    totalOwnerNetProfit: number;
    totalAutoPayrollPaid: number;
    lastDestination: string;
  };
  onWarpToExportTruck?: () => void;
}

type FactoryTabId = 'produksi' | 'bagian' | 'karyawan' | 'riwayat';
type WorkerFilterId = 'active' | 1 | 2 | 3 | 'all';
type ProductCategoryFilter = 'all' | FactoryProductCategory;

const PRODUCT_CATEGORY_TABS: { id: ProductCategoryFilter; label: string }[] = [
  { id: 'all', label: 'Semua Alat' },
  { id: 'foh_lapangan', label: 'Sound Lapangan FOH' },
  { id: 'line_array_mon', label: 'Line Array & Monitor' },
  { id: 'power_genset', label: 'Power, Rack & Genset' },
  { id: 'ampli_hardcase', label: 'Ampli & Hardcase' },
];

const SHIFT_MODES: { id: FactoryShiftControlMode; label: string; sub: string }[] = [
  { id: 'auto', label: 'Auto Jam Dunia', sub: 'Ikut Pagi / Sore / Malam' },
  { id: 's1', label: 'Shift 1 · Pagi', sub: '06:00–14:00 · 16 Karyawan' },
  { id: 's2', label: 'Shift 2 · Sore', sub: '14:00–22:00 · 16 Karyawan' },
  { id: 's3', label: 'Shift 3 · Malam', sub: '22:00–06:00 · +20% Lembur' },
  { id: 'lembur_all', label: 'Lembur 3 Shift', sub: '48 Karyawan Kerja Bareng' },
];

export const FactoryModal: React.FC<FactoryModalProps> = ({
  isOpen,
  onClose,
  factoryState,
  activeShift,
  factoryDoorOpen,
  payroll,
  liveStatuses,
  onChangeShiftMode,
  onSelectProduct,
  onToggleLineRunning,
  onFastCompleteBatch,
  onDeployUnitToArena,
  onSellStockUnit,
  onDispatchPickupNow,
  onToggleFactoryDoor,
  onPayPerson,
  onPayFactoryShift,
  onTopUpKas,
  onWarpToPerson,
  autoExportAndPayroll = true,
  onToggleAutoExport,
  exportStats,
  onWarpToExportTruck,
}) => {
  const [activeTab, setActiveTab] = useState<FactoryTabId>('produksi');
  const [workerFilter, setWorkerFilter] = useState<WorkerFilterId>('active');
  const [productCategory, setProductCategory] = useState<ProductCategoryFilter>('all');
  const [justPaidKey, setJustPaidKey] = useState<string | null>(null);

  const filteredProducts = useMemo(
    () =>
      productCategory === 'all'
        ? FACTORY_PRODUCTS
        : FACTORY_PRODUCTS.filter((p) => p.category === productCategory),
    [productCategory]
  );

  const pendingPickups = factoryState.pendingPickups ?? [];
  const pendingPickupTotal = useMemo(
    () => pendingPickups.reduce((sum, o) => sum + o.totalPrice, 0),
    [pendingPickups]
  );

  const factoryWorkers = useMemo(
    () => CREW_AND_VILLAGE_ROSTER.filter((m) => m.division.startsWith('pabrik_')),
    []
  );

  const liveById = useMemo(() => {
    const map = new Map<string, CrewLiveStatus>();
    liveStatuses.forEach((st) => map.set(st.id, st));
    return map;
  }, [liveStatuses]);

  const totalStockUnits = useMemo(
    () =>
      Object.values(factoryState.stockByProduct).reduce(
        (acc, val) => acc + (val ?? 0),
        0
      ),
    [factoryState.stockByProduct]
  );

  const filteredWorkers = useMemo(() => {
    if (workerFilter === 'all') return factoryWorkers;
    if (workerFilter === 'active') {
      if (activeShift === 'all') return factoryWorkers;
      return factoryWorkers.filter((w) => w.shift === activeShift);
    }
    return factoryWorkers.filter((w) => w.shift === workerFilter);
  }, [activeShift, factoryWorkers, workerFilter]);

  const bulkShiftTarget: FactoryShiftId | 'all' =
    workerFilter === 'active' ? activeShift : workerFilter;

  const unpaidInFilter = useMemo(
    () => filteredWorkers.filter((w) => (payroll.paidCountById[w.id] ?? 0) === 0),
    [filteredWorkers, payroll.paidCountById]
  );

  const unpaidInFilterCost = useMemo(
    () => unpaidInFilter.reduce((sum, w) => sum + w.dailyWage, 0),
    [unpaidInFilter]
  );

  if (!isOpen) return null;

  const activeProduct =
    FACTORY_PRODUCT_BY_ID[factoryState.activeProductId] ?? FACTORY_PRODUCTS[0];
  const progressRounded = Math.min(100, Math.max(0, Math.round(factoryState.productionProgress)));
  const activeShiftLabel =
    activeShift === 'all'
      ? `Lembur Full · ${factoryWorkers.length} Karyawan (Shift 1 + 2 + 3)`
      : `${FACTORY_SHIFT_INFO[activeShift].name} · ${FACTORY_SHIFT_INFO[activeShift].hours}`;

  const s1Count = factoryWorkers.filter((w) => w.shift === 1).length;
  const s2Count = factoryWorkers.filter((w) => w.shift === 2).length;
  const s3Count = factoryWorkers.filter((w) => w.shift === 3).length;
  const activeWorkerCount =
    activeShift === 'all'
      ? factoryWorkers.length
      : activeShift === 1
        ? s1Count
        : activeShift === 2
          ? s2Count
          : s3Count;

  const triggerIndividualPay = (personId: string, kind: 'gaji' | 'bonus') => {
    onPayPerson(personId, kind);
    const key = `${personId}:${kind}`;
    setJustPaidKey(key);
    window.setTimeout(() => {
      setJustPaidKey((prev) => (prev === key ? null : prev));
    }, 1300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/90 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/40 bg-sky-500/15 text-sky-400">
              <Factory className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm sm:text-base font-bold text-white">
                MEGA-PABRIK AUDIO BPA (1 AULA RAKSASA 52m × 27m) · 100 KARYAWAN SIBUK BEKERJA
              </h2>
              <p className="truncate text-[11px] text-zinc-400">
                100 Karyawan Aktif ({factoryWorkers.length} Spesialis + 52 Operator Mesin) · {FACTORY_PRODUCTS.length} Alat Asli Lapangan &amp; Gudang · Hasil:{' '}
                <span className="font-mono-tech font-bold text-emerald-300">
                  {factoryState.totalProduced} unit
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block text-right">
              <div className="text-[10px] uppercase tracking-wider text-zinc-400">Saldo Kas BPA</div>
              <div className="font-mono-tech text-sm font-bold text-emerald-300">
                {formatRupiah(payroll.kasSaldo)}
              </div>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white"
              aria-label="Tutup panel pabrik"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Shift Switcher + Live Production Line Banner */}
        <div className="grid grid-cols-1 gap-3 border-b border-zinc-800 bg-zinc-900/40 p-3 lg:grid-cols-12">
          {/* Shift Controls */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Clock className="h-3.5 w-3.5" />
                <span>100 Karyawan Pabrik Aktif Bekerja Serentak (48 Spesialis + 52 Operator Lini)</span>
              </div>
              <button
                onClick={onToggleFactoryDoor}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition-colors ${
                  factoryDoorOpen
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                }`}
              >
                <DoorOpen className="h-3.5 w-3.5" />
                <span>{factoryDoorOpen ? 'Pintu Loading: Terbuka' : 'Pintu Loading: Tertutup'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {SHIFT_MODES.map((m) => {
                const selected = factoryState.shiftControlMode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => onChangeShiftMode(m.id)}
                    className={`flex flex-col items-start rounded-lg border px-2 py-1.5 text-left transition-colors ${
                      selected
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <span className="text-[11px] font-bold leading-tight">{m.label}</span>
                    <span className="mt-0.5 text-[9.5px] opacity-80 leading-tight">{m.sub}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 text-[11px] text-zinc-400">
              Seluruh 100 karyawan pabrik ({factoryWorkers.length} kepala regu/spesialis + 52 operator mesin GPU-Instanced) semuanya sibuk bekerja aktif di stasiun CNC, Konveyor, Robot 6-Axis, Lini SMT, Laser 6kW, Trafo Toroid &amp; Burn-In tanpa lag.
            </div>
          </div>

          {/* Active Production Line Card */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Sedang Diproduksi di Conveyor
                </div>
                <div className="truncate font-display text-sm font-bold text-white mt-0.5">
                  {activeProduct.name}
                </div>
                <div className="truncate text-[11px] text-sky-300">
                  {activeProduct.lineName}
                </div>
              </div>
              <div className="shrink-0 text-right font-mono-tech text-lg font-extrabold text-emerald-300">
                {progressRounded}%
              </div>
            </div>

            <div className="my-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  factoryState.isLineRunning ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${progressRounded}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onToggleLineRunning}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    factoryState.isLineRunning
                      ? 'border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                      : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                  }`}
                >
                  {factoryState.isLineRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Jeda Lini</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Jalankan Lini</span>
                    </>
                  )}
                </button>

                <button
                  onClick={onFastCompleteBatch}
                  className="flex items-center gap-1 rounded-lg border border-sky-500/50 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/30"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Selesai Cepat +1</span>
                </button>
              </div>

              <span className="font-mono-tech text-[11px] text-zinc-400">
                Stok Gudang: <strong className="text-white">{totalStockUnits} unit</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveTab('produksi')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'produksi'
                  ? 'bg-sky-500 text-zinc-950'
                  : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              <span>Produksi &amp; Ekspor Luar Negeri ({totalStockUnits})</span>
            </button>
            <button
              onClick={() => setActiveTab('bagian')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'bagian'
                  ? 'bg-cyan-400 text-zinc-950'
                  : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Mesin Asli &amp; 8 Bagian (100 Kru)</span>
            </button>
            <button
              onClick={() => setActiveTab('karyawan')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'karyawan'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Karyawan &amp; Gaji Otomatis ({factoryWorkers.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('riwayat')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'riwayat'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Riwayat Setoran ({factoryState.logs.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div>
              <span className="text-zinc-400">Setoran Bersih Saya: </span>
              <span className="font-mono-tech font-bold text-emerald-300">
                {formatRupiah(exportStats?.totalOwnerNetProfit ?? factoryState.totalSoldRevenue)}
              </span>
            </div>
            <div className="hidden sm:block">
              <span className="text-zinc-400">Gaji Otomatis Kru: </span>
              <span className="font-mono-tech font-bold text-amber-300">
                {formatRupiah(exportStats?.totalAutoPayrollPaid ?? 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {activeTab === 'produksi' && (
            <div className="space-y-3">
              {/* Live 40ft Overseas Export Container Truck & Auto-Payroll / Owner Deposit Banner */}
              <div
                className={`rounded-xl border p-3.5 transition-colors ${
                  pendingPickups.length > 0
                    ? 'border-emerald-500/60 bg-emerald-950/25'
                    : 'border-sky-500/40 bg-sky-950/20'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        pendingPickups.length > 0
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-sky-400/50 bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      <Truck className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-white">
                          {pendingPickups.length > 0
                            ? `Truk Kontainer Ekspor 40ft Sedang Muat & Kirim ke Luar Negeri (${pendingPickups.length} Kargo · ${formatRupiah(pendingPickupTotal)})`
                            : 'Dermaga Truk Tronton Kontainer Ekspor 40ft (BPA Global Export) · Tim Angkut Aktif'}
                        </span>
                        <span className="rounded-md border border-emerald-500/50 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          78% Setoran Saya · 22% Gaji Otomatis 100 Kru
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-300">
                        6 Kuli Angkut &amp; Forklift di <strong>Bagian 8</strong> otomatis mengangkut peti sound ke Truk Kontainer 40ft di dermaga untuk disetor ke luar negeri ({exportStats?.lastDestination ?? 'Tokyo · Berlin · Dubai'}).
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {onToggleAutoExport && (
                      <button
                        onClick={onToggleAutoExport}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                          autoExportAndPayroll
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                            : 'border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {autoExportAndPayroll
                            ? 'Auto-Ekspor & Gaji Otomatis: ON'
                            : 'Auto-Ekspor & Gaji Otomatis: OFF'}
                        </span>
                      </button>
                    )}

                    {onWarpToExportTruck && (
                      <button
                        onClick={onWarpToExportTruck}
                        className="flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/30"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>Lihat Truk Besar &amp; Tim Angkut</span>
                      </button>
                    )}

                    {pendingPickups.length > 0 && (
                      <button
                        onClick={() => onDispatchPickupNow()}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 shrink-0"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        <span>Setor Sekarang ({formatRupiah(pendingPickupTotal)})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Financial Summary Strip */}
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5">
                    <div className="text-[10px] text-zinc-400">Kontainer Ekspor Terkirim</div>
                    <div className="font-mono-tech text-xs font-bold text-sky-300">
                      {exportStats?.totalContainersExported ?? 14} Kontainer 40ft
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5">
                    <div className="text-[10px] text-zinc-400">Total Setoran Bersih ke Saya</div>
                    <div className="font-mono-tech text-xs font-bold text-emerald-300">
                      +{formatRupiah(exportStats?.totalOwnerNetProfit ?? 68_400_000)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5">
                    <div className="text-[10px] text-zinc-400">Total Gaji Otomatis 100 Kru</div>
                    <div className="font-mono-tech text-xs font-bold text-amber-300">
                      {formatRupiah(exportStats?.totalAutoPayrollPaid ?? 19_200_000)} Lunas
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5">
                    <div className="text-[10px] text-zinc-400">Tujuan Ekspor Terakhir</div>
                    <div className="truncate text-[11px] font-bold text-white">
                      {exportStats?.lastDestination ?? 'Ekspor Jepang · Tokyo Dome'}
                    </div>
                  </div>
                </div>

                {pendingPickups.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                    {pendingPickups.map((order) => {
                      const statusLabel =
                        order.status === 'loading'
                          ? 'Diangkut ke Truk 40ft'
                          : order.status === 'departing'
                            ? 'Ekspor Berangkat · Cair'
                            : 'Siap di Dermaga Ekspor';
                      const statusColor =
                        order.status === 'loading'
                          ? 'text-sky-300 border-sky-500/40 bg-sky-500/15'
                          : order.status === 'departing'
                            ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15'
                            : 'text-amber-300 border-amber-500/40 bg-amber-500/15';
                      return (
                        <div
                          key={order.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-bold text-white">{order.productName}</div>
                            <div className="truncate text-[10px] text-zinc-400">
                              {order.buyerName} ·{' '}
                              <span className="font-mono-tech font-semibold text-emerald-300">
                                +{formatRupiah(order.totalPrice)}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold ${statusColor}`}
                          >
                            {statusLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Equipment Category Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                {PRODUCT_CATEGORY_TABS.map((cat) => {
                  const active = productCategory === cat.id;
                  const count =
                    cat.id === 'all'
                      ? FACTORY_PRODUCTS.length
                      : FACTORY_PRODUCTS.filter((p) => p.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setProductCategory(cat.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        active
                          ? 'bg-sky-500 text-zinc-950'
                          : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((prod) => {
                  const isActive = factoryState.activeProductId === prod.id;
                  const stock = factoryState.stockByProduct[prod.id] ?? 0;

                  return (
                    <div
                      key={prod.id}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                        isActive
                          ? 'border-sky-500/70 bg-sky-950/20'
                          : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-display text-sm font-bold text-white">
                              {prod.name}
                            </h3>
                            <p className="mt-0.5 text-[11px] font-medium text-sky-300">
                              {prod.lineName} · {prod.buildSeconds} dtk/unit
                            </p>
                          </div>
                          <span className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono-tech text-xs font-bold text-emerald-300">
                            {stock} stok
                          </span>
                        </div>

                        {prod.sourceZone && (
                          <div className="mt-1.5">
                            <span
                              className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
                                prod.sourceZone === 'lapangan'
                                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                                  : prod.sourceZone === 'gudang'
                                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              }`}
                            >
                              {prod.sourceZone === 'lapangan'
                                ? 'Asli Lapangan FOH/Panggung'
                                : prod.sourceZone === 'gudang'
                                  ? 'Asli Gudang BPA'
                                  : 'Lapangan & Gudang BPA'}
                            </span>
                          </div>
                        )}

                        <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">
                          {prod.specsNote}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between border-t border-zinc-800/80 pt-2 text-xs">
                          <span className="text-zinc-400">Harga Jual Unit</span>
                          <span className="font-mono-tech font-bold text-amber-300">
                            {formatRupiah(prod.sellPrice)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-1.5">
                        <button
                          onClick={() => onSelectProduct(prod.id)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                            isActive
                              ? 'bg-sky-500 text-zinc-950'
                              : 'border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                          }`}
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          <span>{isActive ? 'Sedang Diproduksi' : 'Pilih & Produksi Ini'}</span>
                        </button>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            onClick={() => onDeployUnitToArena(prod.id)}
                            disabled={stock <= 0}
                            className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors ${
                              stock > 0
                                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                                : 'border border-zinc-800 bg-zinc-900 text-zinc-600 cursor-not-allowed'
                            }`}
                          >
                            <Package className="h-3 w-3" />
                            <span>Pasang 3D</span>
                          </button>

                          <button
                            onClick={() => onSellStockUnit(prod.id)}
                            disabled={stock <= 0}
                            className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors ${
                              stock > 0
                                ? 'border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                                : 'border border-zinc-800 bg-zinc-900 text-zinc-600 cursor-not-allowed'
                            }`}
                          >
                            <Truck className="h-3 w-3" />
                            <span>Ekspor Truk 40ft</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'bagian' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-sky-950/20 p-3">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-white">
                    8 Bagian Mesin Industri Asli &amp; Pembagian Tugas 100 Karyawan Pabrik BPA
                  </div>
                  <div className="text-[11px] text-zinc-300">
                    Setiap bagian memiliki mesin industri tersendiri hingga <strong>Bagian 8 (Tim Angkut &amp; Forklift)</strong> yang memikul peti kargo masuk ke <strong>Truk Tronton Kontainer Ekspor 40ft</strong> untuk disetor ke luar negeri.
                  </div>
                </div>
                {onWarpToExportTruck && (
                  <button
                    onClick={onWarpToExportTruck}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    <span>Samperin Truk Kontainer Ekspor 40ft</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {FACTORY_DEPARTMENTS.map((dept) => (
                  <div
                    key={dept.id}
                    className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/80 p-3.5 hover:border-zinc-700"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 font-mono-tech text-[10.5px] font-bold text-sky-300">
                          {dept.code} · {dept.zoneCoordLabel}
                        </span>
                        <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-xs font-bold text-emerald-300">
                          {dept.workerCount} Karyawan Aktif
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-sm font-bold text-white">
                        {dept.name}
                      </h3>
                      <div className="mt-1 text-xs font-semibold text-amber-300">
                        Mesin Asli: {dept.machineName}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                        {dept.dutySummary}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'karyawan' && (
            <div className="space-y-3">
              {/* Payroll Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'active', label: `Shift Aktif (${activeWorkerCount})` },
                      { id: 1, label: `Shift 1 · Pagi (${s1Count})` },
                      { id: 2, label: `Shift 2 · Sore (${s2Count})` },
                      { id: 3, label: `Shift 3 · Malam (${s3Count})` },
                      { id: 'all', label: `Semua ${factoryWorkers.length} Karyawan` },
                    ] as { id: WorkerFilterId; label: string }[]
                  ).map((f) => (
                    <button
                      key={String(f.id)}
                      onClick={() => setWorkerFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        workerFilter === f.id
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onTopUpKas(3_000_000, 'Terima Penjualan Partai Sound Pabrik BPA')}
                    className="flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>+3 Jt Kas</span>
                  </button>

                  <button
                    onClick={() => onPayFactoryShift(bulkShiftTarget)}
                    disabled={unpaidInFilter.length === 0 || payroll.kasSaldo < unpaidInFilterCost}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      unpaidInFilter.length === 0
                        ? 'border border-emerald-500/40 bg-emerald-950/50 text-emerald-300 cursor-default'
                        : payroll.kasSaldo < unpaidInFilterCost
                          ? 'border border-red-500/40 bg-red-950/40 text-red-300 cursor-not-allowed'
                          : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>
                      {unpaidInFilter.length === 0
                        ? 'Semua Karyawan Filter Ini Lunas'
                        : payroll.kasSaldo < unpaidInFilterCost
                          ? `Kas Kurang (${formatRupiah(unpaidInFilterCost)})`
                          : `Gaji Semua (${unpaidInFilter.length}) · ${formatRupiah(unpaidInFilterCost)}`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Workers Grid */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {filteredWorkers.map((member) => {
                  const live = liveById.get(member.id);
                  const isWorkingNow =
                    activeShift === 'all' || member.shift === activeShift;
                  const paidCount = payroll.paidCountById[member.id] ?? 0;
                  const totalReceived = payroll.totalReceivedById[member.id] ?? 0;
                  const canAffordWage = payroll.kasSaldo >= member.dailyWage;
                  const canAffordBonus = payroll.kasSaldo >= 50_000;
                  const paidFlash = justPaidKey === `${member.id}:gaji`;
                  const bonusFlash = justPaidKey === `${member.id}:bonus`;

                  return (
                    <div
                      key={member.id}
                      className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/75 p-3 hover:border-zinc-700"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-display text-sm font-bold text-white">
                                {member.name}
                              </span>
                              <span className="text-[11px] font-medium text-zinc-400">
                                · {member.gender === 'female' ? 'Cewek' : 'Cowok'} · Sif {member.shift} ·{' '}
                                <span className={isWorkingNow ? 'text-emerald-400' : 'text-zinc-400'}>
                                  {isWorkingNow ? 'Sedang Dinas' : 'Istirahat'}
                                </span>
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs font-semibold text-amber-300">
                              {member.roleTitle}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-mono-tech text-xs font-bold text-emerald-300">
                              {formatRupiah(member.dailyWage)}
                            </div>
                            <div className="text-[10px] text-zinc-500">per shift</div>
                          </div>
                        </div>

                        <p className="mt-1.5 text-[11px] text-zinc-400">{member.taskSummary}</p>

                        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {live?.isWalking ? (
                              <Navigation className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                            )}
                            <span className="truncate text-[11px] text-zinc-200">
                              {live?.locationLabel ?? 'Area Pabrik Audio BPA'}
                            </span>
                          </div>
                          {live && (
                            <button
                              onClick={() => {
                                onWarpToPerson(live.position, member.name);
                                onClose();
                              }}
                              className="shrink-0 rounded-md border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500/30"
                            >
                              Samperin
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2">
                        <div className="text-[11px]">
                          {paidCount > 0 ? (
                            <span className="flex items-center gap-1 font-semibold text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>
                                Digaji {paidCount}x · {formatRupiah(totalReceived)}
                              </span>
                            </span>
                          ) : (
                            <span className="text-zinc-400">Belum digaji shift ini</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => triggerIndividualPay(member.id, 'bonus')}
                            disabled={!canAffordBonus}
                            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition-colors ${
                              bonusFlash
                                ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                                : canAffordBonus
                                  ? 'border-amber-500/50 bg-amber-950/40 text-amber-200 hover:bg-amber-900/60'
                                  : 'border-zinc-800 bg-zinc-900 text-zinc-500 cursor-not-allowed'
                            }`}
                          >
                            <Gift className="h-3 w-3" />
                            <span>{bonusFlash ? 'Terkirim!' : 'Bonus +50rb'}</span>
                          </button>

                          <button
                            onClick={() => triggerIndividualPay(member.id, 'gaji')}
                            disabled={!canAffordWage}
                            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                              paidFlash
                                ? 'bg-emerald-500 text-zinc-950'
                                : canAffordWage
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                  : 'border border-zinc-800 bg-zinc-900 text-zinc-500 cursor-not-allowed'
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>{paidFlash ? 'Lunas!' : 'Bayar Gaji'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'riwayat' && (
            <>
              {factoryState.logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 py-12 text-center text-zinc-400">
                  <History className="mb-2 h-8 w-8 text-zinc-600" />
                  <p className="text-sm font-semibold text-zinc-300">Belum ada catatan aktivitas pabrik</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Biarkan lini produksi berjalan, jual hasil stok, atau bayar gaji shift karyawan untuk melihat riwayat.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {factoryState.logs.map((entry) => {
                    const timeStr = new Date(entry.timestamp).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const isSold = entry.action === 'sold';
                    const isPickupQueued = entry.action === 'pickup_queued';
                    const isDeployed = entry.action === 'deployed';
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className={`font-bold uppercase text-[10px] ${
                                isSold
                                  ? 'text-emerald-400'
                                  : isPickupQueued
                                    ? 'text-amber-400'
                                    : isDeployed
                                      ? 'text-purple-400'
                                      : 'text-sky-400'
                              }`}
                            >
                              {isSold
                                ? 'Dijemput Truk'
                                : isPickupQueued
                                  ? 'Order Truk'
                                  : isDeployed
                                    ? 'Pasang 3D'
                                    : 'Produksi'}
                            </span>
                            <span className="truncate font-bold text-white">
                              {entry.productName}
                            </span>
                            <span className="text-[10px] text-zinc-500">{timeStr}</span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                            {entry.shiftLabel} ·{' '}
                            {isSold
                              ? 'Sudah dijemput truk pembeli & masuk Kas BPA'
                              : isPickupQueued
                                ? 'Menunggu truk dijemput di dermaga pabrik'
                                : isDeployed
                                  ? 'Dipasang sebagai unit 3D di arena/gudang'
                                  : `${entry.amount} unit masuk gudang stok`}
                          </p>
                        </div>
                        {(isSold || isPickupQueued) && entry.amount > 0 && (
                          <span
                            className={`shrink-0 font-mono-tech text-xs font-bold ${
                              isSold ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {isSold ? '+' : ''}
                            {formatRupiah(entry.amount)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
