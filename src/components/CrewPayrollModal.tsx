import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Coins,
  Heart,
  History,
  Home,
  MapPin,
  PackageCheck,
  PlusCircle,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  ActiveRentalJob,
  CrewLiveStatus,
  PayrollLedgerState,
  RentalJobOffer,
  SpeakerBoxItem,
} from '../types/sound';
import {
  CREW_AND_VILLAGE_ROSTER,
  JOB_VENUE_SLOTS,
  OWNER_MONTHLY_SALARY,
  TRUCK_FLEET_SPECS,
  WIFE_MONTHLY_ALLOWANCE,
  formatRupiah,
  getRevenueTierInfo,
  getScheduledOffersForDay,
  getSimDayInfo,
} from '../data/crewRoster';

interface CrewPayrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPersonId?: string | null;
  payroll: PayrollLedgerState;
  liveStatuses: CrewLiveStatus[];
  activeRentalJob: ActiveRentalJob | null;
  activeRentalJobs?: ActiveRentalJob[];
  rentalJobOffers: RentalJobOffer[];
  gudangGearBoxes: SpeakerBoxItem[];
  stageRigStep: 0 | 1 | 2 | 3 | 4;
  crewAutoAcceptJob: boolean;
  onToggleCrewAutoAcceptJob: () => void;
  onSetStageRigStep: (step: 0 | 1 | 2 | 3 | 4) => void;
  onLoadAllGudangToTruck: () => void;
  onDeployAllAtLocation: () => void;
  onDismantleAllToGudang: () => void;
  onAdvanceSimDay: (days?: number) => void;
  onStartRentalJob: (offer: RentalJobOffer) => void;
  onFastForwardJobDay: () => void;
  onManualLoadGudangGear: (boxId: string) => void;
  onManualUnloadGudangGear: (boxId: string) => void;
  onPayCrewMonthly: (personId: string) => void;
  onPayAllCrewMonthly: () => void;
  onClaimOwnerMonthlySalary: () => void;
  onSendWifeAllowance: () => void;
  onTreatNeighbor: (personId: string) => void;
  onPayPerson: (personId: string, kind: 'gaji' | 'bonus') => void;
  onPayAllUnpaid: () => void;
  onTopUpKas: (amount: number, note: string) => void;
  onWarpToPerson: (position: [number, number, number], name: string) => void;
  onWarpToVenueSlot?: (slotIndex: 0 | 1 | 2 | 3) => void;
}

type ModalTab = 'jobs' | 'payroll' | 'neighbors' | 'history';

export const CrewPayrollModal: React.FC<CrewPayrollModalProps> = ({
  isOpen,
  onClose,
  initialPersonId = null,
  payroll,
  liveStatuses,
  activeRentalJob,
  activeRentalJobs = [],
  rentalJobOffers,
  gudangGearBoxes,
  stageRigStep,
  crewAutoAcceptJob,
  onToggleCrewAutoAcceptJob,
  onSetStageRigStep,
  onLoadAllGudangToTruck,
  onDeployAllAtLocation,
  onDismantleAllToGudang,
  onAdvanceSimDay,
  onStartRentalJob,
  onFastForwardJobDay,
  onManualLoadGudangGear,
  onManualUnloadGudangGear,
  onPayCrewMonthly,
  onPayAllCrewMonthly,
  onClaimOwnerMonthlySalary,
  onSendWifeAllowance,
  onTreatNeighbor,
  onPayPerson,
  onTopUpKas,
  onWarpToPerson,
  onWarpToVenueSlot,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('jobs');
  const [showManualGear, setShowManualGear] = useState<boolean>(false);
  const jobsList = useMemo(
    () =>
      activeRentalJobs.length > 0
        ? activeRentalJobs
        : activeRentalJob
          ? [activeRentalJob]
          : [],
    [activeRentalJobs, activeRentalJob]
  );

  useEffect(() => {
    if (!isOpen || !initialPersonId) return;
    const target = CREW_AND_VILLAGE_ROSTER.find((m) => m.id === initialPersonId);
    if (!target) return;
    if (target.division === 'tetangga') {
      setActiveTab('neighbors');
    } else if (target.division === 'rumah' || target.division === 'gudang') {
      setActiveTab('payroll');
    }
  }, [isOpen, initialPersonId]);

  const statusById = useMemo(() => {
    const map: Record<string, CrewLiveStatus> = {};
    liveStatuses.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [liveStatuses]);

  const gudangCrew = useMemo(
    () => CREW_AND_VILLAGE_ROSTER.filter((m) => m.division === 'gudang'),
    []
  );
  const wifeMember = useMemo(
    () => CREW_AND_VILLAGE_ROSTER.find((m) => m.division === 'rumah') ?? null,
    []
  );
  const neighbors = useMemo(
    () => CREW_AND_VILLAGE_ROSTER.filter((m) => m.division === 'tetangga'),
    []
  );

  const unpaidGudangCrew = useMemo(
    () =>
      gudangCrew.filter((m) => (payroll.paidMonthsByCrewId[m.id] ?? 0) < payroll.simMonth),
    [gudangCrew, payroll.paidMonthsByCrewId, payroll.simMonth]
  );

  const totalUnpaidMonthly = useMemo(
    () =>
      unpaidGudangCrew.reduce(
        (sum, m) => sum + (m.monthlySalary ?? m.dailyWage * 22),
        0
      ),
    [unpaidGudangCrew]
  );

  const ownerSalaryClaimed = Boolean(payroll.ownerPaidMonths[payroll.simMonth]);
  const ownerMonthlyAmount = payroll.ownerMonthlySalary || OWNER_MONTHLY_SALARY;
  const wifeAllowancePaid = Boolean(payroll.wifeAllowancePaidMonths[payroll.simMonth]);

  const loadedOnTruckCount = useMemo(
    () => gudangGearBoxes.filter((b) => Boolean(b.loadedOnTruckId)).length,
    [gudangGearBoxes]
  );
  const deployedAtSiteCount = useMemo(
    () => gudangGearBoxes.filter((b) => !b.loadedOnTruckId && b.position[0] > 30).length,
    [gudangGearBoxes]
  );
  const inGudangCount = useMemo(
    () => Math.max(0, gudangGearBoxes.length - loadedOnTruckCount - deployedAtSiteCount),
    [gudangGearBoxes.length, loadedOnTruckCount, deployedAtSiteCount]
  );

  const dayInfo = useMemo(
    () => getSimDayInfo(payroll.simDay, payroll.simMonth),
    [payroll.simDay, payroll.simMonth]
  );
  const revTier = useMemo(
    () => getRevenueTierInfo(payroll.totalGrossRevenue ?? 0),
    [payroll.totalGrossRevenue]
  );
  const scheduledOffers = useMemo(
    () => getScheduledOffersForDay(payroll.simDay, payroll.simMonth, payroll.totalGrossRevenue ?? 0),
    [payroll.simDay, payroll.simMonth, payroll.totalGrossRevenue]
  );

  if (!isOpen) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4">
      <div className="flex w-full max-w-5xl max-h-[92vh] flex-col overflow-hidden rounded-xl border border-zinc-700/80 bg-zinc-950 text-zinc-100 shadow-2xl">
        {/* HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-3.5 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold tracking-wide text-amber-300">
                MONITORING OTOMATIS KRU GUDANG, TRUK &amp; LOKASI JOB BPA
              </h2>
              <p className="font-mono-tech text-[11px] text-zinc-400 tabular-nums">
                <strong className="text-sky-300">{dayInfo.weekdayName}</strong> · Bln {payroll.simMonth} H
                {payroll.simDay}/30 ({dayInfo.dayTypeLabel}) ·{' '}
                <strong className="text-amber-300">{revTier.tierName}</strong>
                {revTier.bonusPct > 0 ? ` (+${revTier.bonusPct}%)` : ''} · Armada:{' '}
                <strong className="text-emerald-300">
                  {jobsList.length}/{TRUCK_FLEET_SPECS.length} Truk BPA
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="rounded-lg border border-sky-500/40 bg-sky-950/30 px-2.5 py-1.5 text-right">
              <div className="text-[10px] text-sky-300 uppercase tracking-wider">
                Total Omzet ({payroll.completedJobCount ?? 0} Job)
              </div>
              <div className="font-mono-tech text-xs sm:text-sm font-bold text-sky-200 tabular-nums">
                {formatRupiah(payroll.totalGrossRevenue ?? 0)}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-right">
              <div className="text-[10px] text-zinc-400 uppercase tracking-wider">Kas Gudang BPA</div>
              <div className="font-mono-tech text-xs sm:text-sm font-bold text-emerald-400 tabular-nums">
                {formatRupiah(payroll.kasSaldo)}
              </div>
            </div>
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-2.5 py-1.5 text-right">
              <div className="text-[10px] text-amber-300/90 uppercase tracking-wider">Dompet Saya</div>
              <div className="font-mono-tech text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
                {formatRupiah(payroll.ownerBalance)}
              </div>
            </div>
            <button
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-red-600 hover:text-white transition-colors"
              title="Tutup Panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS + CALENDAR QUICK BAR */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/60 px-3.5 py-2 sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'jobs',
                  label: 'Pantau Job Otomatis Kru',
                  icon: Truck,
                },
                {
                  id: 'payroll',
                  label:
                    unpaidGudangCrew.length > 0
                      ? `Kru & Gaji (${unpaidGudangCrew.length})`
                      : 'Kru & Gaji',
                  icon: Wallet,
                },
                {
                  id: 'neighbors',
                  label: `Tetangga (${neighbors.length})`,
                  icon: Users,
                },
                {
                  id: 'history',
                  label: 'Riwayat',
                  icon: History,
                },
              ] as { id: ModalTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-amber-400 bg-amber-500 text-zinc-950'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="hidden sm:inline-flex items-center gap-1 font-mono-tech text-[11px] text-zinc-400 tabular-nums mr-1">
              <Calendar className="h-3.5 w-3.5 text-sky-400" />
              Bln {payroll.simMonth} · H{payroll.simDay}
            </span>
            <button
              onClick={() => onAdvanceSimDay(1)}
              className="flex min-h-[38px] items-center rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-[11px] font-bold text-zinc-200 hover:border-sky-400 hover:text-sky-300 whitespace-nowrap"
            >
              +1 Hari
            </button>
            <button
              onClick={() => onAdvanceSimDay(7)}
              className="flex min-h-[38px] items-center rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-[11px] font-bold text-zinc-200 hover:border-sky-400 hover:text-sky-300 whitespace-nowrap"
            >
              +7 Hari
            </button>
            <button
              onClick={() => onAdvanceSimDay(30 - payroll.simDay + 1)}
              className="flex min-h-[38px] items-center rounded-md border border-emerald-500/60 bg-emerald-950/50 px-2.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-600 hover:text-zinc-950 whitespace-nowrap"
              title="Lompat ke awal bulan berikutnya untuk Gajian Bulanan"
            >
              Tutup Bulan
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* ==================== TAB 1: PANTAU JOB OTOMATIS KRU, RIGGING PANGGUNG & TRUK BPA ==================== */}
          {activeTab === 'jobs' && (
            <div className="space-y-4">
              {/* BANNER SISTEM MANDIRI 100% OTOMATIS + TOMBOL LIHAT KAMERA 3D */}
              <div className="rounded-xl border border-emerald-500/50 bg-zinc-900/95 p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>100% OTOMATIS MANDIRI · TANPA PERLU DIPERINTAH</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                      Kru Gudang Otomatis Menerima Job, Memuat Truk, Berangkat & Memasang Panggung + Sound Sendiri
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Bang Adit, Mas Riko, Mas Dika, dan Mas Toni bekerja otomatis penuh: memuat{' '}
                      {gudangGearBoxes.length} unit alat Gudang & rangka panggung ke Truk BPA,
                      berangkat ke Lokasi Job Desa, merakit panggung & sound system, menjaga acara
                      sesuai durasi hari, hingga membongkar kembali ke Gudang.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] tabular-nums">
                    <span className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-zinc-300">
                      Di Gudang: <strong className="text-sky-300">{inGudangCount}</strong>
                    </span>
                    <span className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-zinc-300">
                      Di Truk BPA: <strong className="text-amber-300">{loadedOnTruckCount}</strong>
                    </span>
                    <span className="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-zinc-300">
                      Terpasang di Lokasi:{' '}
                      <strong className="text-emerald-300">{deployedAtSiteCount}</strong>
                    </span>
                  </div>
                </div>

                {/* Tombol Pantau Kamera 3D (Bukan Menyuruh Kru, Hanya Melihat Kru Bekerja di 3D) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => {
                      const targetSlot = jobsList[0]?.venueSlotIndex ?? 0;
                      if (onWarpToVenueSlot) {
                        onWarpToVenueSlot(targetSlot);
                      } else {
                        onWarpToPerson([-94.0, 0.0, 4.5], 'Lokasi Job Luar Kota');
                      }
                      onClose();
                    }}
                    className="flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-amber-400/70 bg-amber-500 px-3 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
                  >
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span>Lihat Kru & Panggung di Lokasi Job (3D)</span>
                  </button>
                  <button
                    onClick={() => {
                      onWarpToPerson([-23.5, 0.0, -7.8], 'Gudang & Parkiran Truk BPA');
                      onClose();
                    }}
                    className="flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-sky-500/60 bg-sky-950/60 px-3 text-xs font-bold text-sky-200 hover:bg-sky-500 hover:text-zinc-950 transition-colors"
                  >
                    <Truck className="h-4 w-4 shrink-0" />
                    <span>Lihat Kru & 4 Truk di Gudang Markas BPA (3D)</span>
                  </button>
                </div>
              </div>

              {/* ARMADA 4 TRUK BPA STATUS STRIP */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {TRUCK_FLEET_SPECS.map((tSpec) => {
                  const truckJob = jobsList.find((j) => j.assignedTruckId === tSpec.id) ?? null;
                  const isLineArray = truckJob?.soundRigType === 'line_array';
                  const slotSpec = truckJob ? JOB_VENUE_SLOTS[truckJob.venueSlotIndex] : null;
                  return (
                    <div
                      key={tSpec.id}
                      className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                        truckJob
                          ? 'border-amber-500/60 bg-zinc-900/95'
                          : 'border-zinc-800 bg-zinc-900/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono-tech text-[11px] font-bold text-sky-300">
                            {tSpec.shortTag}
                          </span>
                          {truckJob ? (
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono-tech text-[9.5px] font-bold ${
                                isLineArray
                                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                                  : 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                              }`}
                            >
                              {isLineArray ? 'LINE ARRAY' : 'GAJAHAN'}
                            </span>
                          ) : (
                            <span className="rounded border border-emerald-500/40 bg-emerald-950/50 px-1.5 py-0.5 font-mono-tech text-[9.5px] font-bold text-emerald-300">
                              SIAGA GUDANG
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-zinc-200 mt-1 truncate">
                          {truckJob ? truckJob.title : tSpec.specialty}
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5 truncate">
                          {truckJob
                            ? `${truckJob.cityName ?? slotSpec?.shortCity ?? 'Arena Job'} · ${truckJob.distanceKm ?? slotSpec?.distanceKm ?? 0} km · ${truckJob.gearIds.length} Alat`
                            : 'Parkir di Halaman Gudang BPA'}
                        </div>
                      </div>

                      {truckJob ? (
                        <button
                          onClick={() => {
                            if (onWarpToVenueSlot) {
                              onWarpToVenueSlot(truckJob.venueSlotIndex);
                            } else if (slotSpec) {
                              onWarpToPerson(slotSpec.stagePos, slotSpec.label);
                            }
                            onClose();
                          }}
                          className="flex min-h-[32px] w-full items-center justify-center gap-1 rounded-md border border-amber-400/60 bg-amber-500/20 px-2 text-[10.5px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950 transition-colors"
                        >
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">Lihat {slotSpec?.shortCity ?? `Arena #${truckJob.venueSlotIndex + 1}`}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            onWarpToPerson(tSpec.homePos, tSpec.label);
                            onClose();
                          }}
                          className="flex min-h-[32px] w-full items-center justify-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 text-[10.5px] font-bold text-zinc-300 hover:border-sky-400 hover:text-sky-300 transition-colors"
                        >
                          <Truck className="h-3 w-3 shrink-0" />
                          <span>Cek di Gudang</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* STATUS PEKERJAAN KRU SAAT INI (HINGGA 4 JOB BERSAMAAN) */}
              {jobsList.length > 0 ? (
                <div className="space-y-3">
                  {jobsList.map((job) => {
                    const tSpec = TRUCK_FLEET_SPECS.find((t) => t.id === job.assignedTruckId);
                    const isLineArray = job.soundRigType === 'line_array';
                    const slotSpec = JOB_VENUE_SLOTS[job.venueSlotIndex];
                    return (
                      <div
                        key={`${job.assignedTruckId}-${job.venueSlotIndex}`}
                        className="rounded-xl border border-amber-500/50 bg-zinc-900/90 p-3.5 sm:p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="rounded border border-sky-400/50 bg-sky-500/20 px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-sky-300">
                                {tSpec?.shortTag ?? 'Truk BPA'}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                                  isLineArray
                                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                                    : 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                }`}
                              >
                                {job.soundRigLabel}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                                  (job.province ?? slotSpec?.province) === 'Jatim'
                                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                                    : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                }`}
                              >
                                {(job.province ?? slotSpec?.province ?? 'Jateng').toUpperCase()} · {job.cityName ?? slotSpec?.shortCity ?? `Arena #${job.venueSlotIndex + 1}`}
                              </span>
                              {(job.distanceKm ?? slotSpec?.distanceKm) ? (
                                <span className="rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 font-mono-tech text-[10px] text-zinc-300 tabular-nums">
                                  {job.distanceKm ?? slotSpec?.distanceKm} km
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                              {job.phase === 'loading'
                                ? `Tahap 1/7 · Kru Memuat Panggung, ACC & ${job.gearIds.length} Alat ke ${tSpec?.shortTag ?? 'Truk'}`
                                : job.phase === 'transit_to_site'
                                  ? `Tahap 2/7 · ${tSpec?.shortTag ?? 'Truk'} Konvoi Tol Trans-Jawa ke ${job.cityName ?? slotSpec?.shortCity ?? 'Lokasi'}`
                                  : job.phase === 'rigging_at_site'
                                    ? `Tahap 3/7 · Kru Merakit Panggung, ACC FOH & ${isLineArray ? 'Line Array' : 'Sound Gajahan'} (${job.riggedCount}/${job.gearIds.length})`
                                    : job.phase === 'on_job'
                                      ? `Tahap 4/7 · Panggung, ACC FOH & ${isLineArray ? 'Line Array' : 'Sound Gajahan'} Aktif Live`
                                      : job.phase === 'dismantling_at_site'
                                        ? `Tahap 5/7 · Kru Membongkar Sound, ACC & Panggung ke ${tSpec?.shortTag ?? 'Truk'}`
                                        : job.phase === 'returning_to_gudang'
                                          ? `Tahap 6/7 · ${tSpec?.shortTag ?? 'Truk'} Perjalanan Pulang ke Parkiran Gudang`
                                          : `Tahap 7/7 · Kru Menurunkan & Menata Alat Kembali ke Gudang`}
                            </div>
                            <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                              {job.title}
                            </h3>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              Klien: {job.clientName} · {job.locationLabel}
                              {job.bbmTolCost ? ` · Solar & Tol ${formatRupiah(job.bbmTolCost)}` : ''} ·{' '}
                              <span className="text-emerald-300 font-semibold">
                                Dikerjakan Otomatis oleh {job.receivedByCrewName}
                              </span>
                            </p>
                          </div>

                          <div className="text-right font-mono-tech tabular-nums">
                            <div className="text-xs font-bold text-emerald-400">
                              Kontrak {formatRupiah(job.feeTotal)}
                            </div>
                            <div className="text-[11px] text-amber-300">
                              Hak Owner ({job.ownerSharePct}%):{' '}
                              {formatRupiah(Math.round((job.feeTotal * job.ownerSharePct) / 100))}
                            </div>
                            {onWarpToVenueSlot && (
                              <button
                                onClick={() => {
                                  onWarpToVenueSlot(job.venueSlotIndex);
                                  onClose();
                                }}
                                className="mt-1.5 inline-flex items-center gap-1 rounded border border-amber-400/70 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950 transition-colors"
                              >
                                <MapPin className="h-3 w-3" />
                                <span>Lihat {slotSpec?.shortCity ?? `Arena #${job.venueSlotIndex + 1}`}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Progress Details */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                            <div className="text-[10px] text-zinc-400 uppercase">
                              Progres Alat &amp; Panggung
                            </div>
                            <div className="font-mono-tech text-sm font-bold text-sky-300 tabular-nums mt-0.5">
                              {job.phase === 'loading'
                                ? `${job.loadedCount} / ${job.gearIds.length} Dimuat ke Truk`
                                : job.phase === 'transit_to_site'
                                  ? `${job.gearIds.length} Unit di Bak Terbuka (Otw)`
                                  : job.phase === 'rigging_at_site'
                                    ? `Panggung ${job.stageRigStep * 25}% · Alat ${job.riggedCount}/${job.gearIds.length}`
                                    : job.phase === 'on_job'
                                      ? `Panggung 100% + ${job.gearIds.length} Alat Aktif`
                                      : job.phase === 'dismantling_at_site'
                                        ? `Bongkar ${job.dismantledCount}/${job.gearIds.length} ke Truk`
                                        : job.phase === 'returning_to_gudang'
                                          ? `${job.gearIds.length} Unit di Truk (Pulang)`
                                          : `${job.unloadedCount} / ${job.gearIds.length} Kembali ke Gudang`}
                            </div>
                          </div>
                          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                            <div className="text-[10px] text-zinc-400 uppercase">Durasi Kontrak Hari</div>
                            <div className="font-mono-tech text-sm font-bold text-amber-300 tabular-nums mt-0.5">
                              Hari ke-{job.currentJobDay} dari {job.durationDays} Hari
                            </div>
                          </div>
                          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                            <div className="text-[10px] text-zinc-400 uppercase">Paket Sound</div>
                            <div className="text-xs font-semibold text-emerald-300 mt-0.5">
                              {job.soundRigLabel} ({job.gearIds.length} Unit Alat Asli)
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/40 bg-zinc-900/80 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-emerald-300 uppercase">
                      Kru Gudang Sedang Menyiapkan Keberangkatan 4 Armada Truk Secara Otomatis...
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Anda tidak perlu menekan tombol apa pun. Kru Gudang langsung memuat alat sesuai paket (Line Array / Gajahan) ke Truk BPA dan berangkat otomatis.
                    </p>
                  </div>
                </div>
              )}

              {/* Jadwal & Antrean Kontrak Job Sesuai Hari & Total Pendapatan */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Job Sesuai Hari ({dayInfo.weekdayName}) &amp; Reputasi Omzet ({revTier.tierName})
                  </div>
                  <div className="font-mono-tech text-[10.5px] text-sky-300">
                    {revTier.nextThreshold
                      ? `Target Naik Tier: ${formatRupiah(revTier.nextThreshold)}`
                      : 'Tier Tertinggi Aktif (+25% Tarif)'}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {scheduledOffers.map((offer) => {
                    const ownerCut = Math.round((offer.feeTotal * offer.ownerSharePct) / 100);
                    const kasCut = offer.feeTotal - ownerCut;
                    const isCurrentJob = jobsList.some((j) => j.offerId === offer.id);
                    const isLineArray = offer.soundRigType === 'line_array';
                    const canStartNow = jobsList.length < TRUCK_FLEET_SPECS.length && !isCurrentJob;
                    return (
                      <div
                        key={offer.id}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 space-y-2.5 ${
                          isCurrentJob
                            ? 'border-amber-400 bg-amber-950/20'
                            : offer.isFeaturedToday
                              ? 'border-emerald-500/60 bg-zinc-900/95'
                              : 'border-zinc-800 bg-zinc-900/80'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className="inline-flex flex-wrap items-center gap-1 rounded border border-emerald-500/40 bg-emerald-950/50 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                  <span className="uppercase text-sky-300">
                                    [{offer.genre.toUpperCase()}]
                                  </span>
                                  <span
                                    className={isLineArray ? 'text-cyan-300' : 'text-amber-300'}
                                  >
                                    · {offer.soundRigLabel}
                                  </span>
                                </span>
                                {offer.province && (
                                  <span
                                    className={`rounded border px-1.5 py-0.5 font-mono-tech text-[9.5px] font-bold tabular-nums ${
                                      offer.province === 'Jatim'
                                        ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                                        : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                    }`}
                                  >
                                    {offer.province.toUpperCase()} · {offer.cityName ?? ''} {offer.distanceKm ? `(${offer.distanceKm} km)` : ''}
                                  </span>
                                )}
                                {offer.isFeaturedToday && (
                                  <span className="rounded bg-emerald-500/20 border border-emerald-400/60 px-1.5 py-0.5 font-mono-tech text-[9.5px] font-bold text-emerald-300">
                                    RAMAI HARI {dayInfo.weekdayName.toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <h4 className="text-sm font-bold text-white">{offer.title}</h4>
                              <p className="text-[11px] text-zinc-400">
                                {offer.clientName} · {offer.locationLabel} · Kru: {offer.receivedByCrewName ?? 'Bang Adit'}
                              </p>
                            </div>
                            <span
                              className={`rounded-md border px-2 py-1 font-mono-tech text-[11px] font-bold tabular-nums shrink-0 ${
                                isCurrentJob
                                  ? 'border-amber-400 bg-amber-500 text-zinc-950'
                                  : 'border-sky-500/40 bg-sky-950/60 text-sky-300'
                              }`}
                            >
                              {isCurrentJob ? `SEDANG JALAN (${offer.durationDays}H)` : `${offer.durationDays} Hari`}
                            </span>
                          </div>

                          <p className="text-xs text-zinc-300">{offer.gearSummary}</p>
                          {offer.bbmTolCost ? (
                            <div className="font-mono-tech text-[10px] text-sky-300 tabular-nums">
                              Estimasi Solar &amp; Tol Trans-Jawa: {formatRupiah(offer.bbmTolCost)} · Paket ACC + Distro + Sound Asli
                            </div>
                          ) : null}

                          <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 p-2 font-mono-tech text-[11px] tabular-nums">
                            <div>
                              <div className="text-[9.5px] text-zinc-500">TARIF HARI INI</div>
                              <div className="font-bold text-zinc-100">
                                {formatRupiah(offer.feeTotal)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9.5px] text-zinc-500">KAS BPA (65%)</div>
                              <div className="font-bold text-emerald-400">{formatRupiah(kasCut)}</div>
                            </div>
                            <div>
                              <div className="text-[9.5px] text-zinc-500">
                                SAYA ({offer.ownerSharePct}%)
                              </div>
                              <div className="font-bold text-amber-300">{formatRupiah(ownerCut)}</div>
                            </div>
                          </div>

                          {canStartNow && (
                            <button
                              onClick={() => onStartRentalJob(offer)}
                              className="flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-500/20 px-3 text-[11px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950 transition-colors"
                            >
                              <Truck className="h-3.5 w-3.5 shrink-0" />
                              <span>Berangkatkan Armada Truk Sekarang</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Status Real-Time 26 Unit Alat Gudang (Read-Only Monitoring) */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70">
                <button
                  onClick={() => setShowManualGear((p) => !p)}
                  className="flex min-h-[44px] w-full items-center justify-between px-3.5 py-2 text-left text-xs font-bold text-zinc-200 hover:bg-zinc-800/60"
                >
                  <span className="flex items-center gap-2">
                    <PackageCheck className="h-4 w-4 text-sky-400" />
                    <span>
                      Daftar Status Otomatis {gudangGearBoxes.length} Unit Alat Gudang & Markas
                    </span>
                  </span>
                  <span className="font-mono-tech text-[11px] text-zinc-400 tabular-nums">
                    {inGudangCount} di Gudang · {loadedOnTruckCount} di Truk · {deployedAtSiteCount}{' '}
                    di Lokasi · {showManualGear ? 'Tutup' : 'Lihat Daftar'}
                  </span>
                </button>

                {showManualGear && (
                  <div className="border-t border-zinc-800 p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gudangGearBoxes.map((box) => {
                      const onTruck = Boolean(box.loadedOnTruckId);
                      const atSite = !onTruck && box.position[0] > 30;
                      return (
                        <div
                          key={box.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-zinc-100">
                              {box.name}
                            </div>
                            <div className="text-[10.5px] text-zinc-400">
                              {onTruck
                                ? 'Dimuat Kru di Bak Truk Gudang BPA'
                                : atSite
                                  ? 'Dipasang Kru di Panggung Lokasi Job'
                                  : 'Standby di Rak Gudang / Markas BPA'}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded px-2 py-0.5 font-mono-tech text-[10px] font-bold ${
                              onTruck
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : atSite
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                            }`}
                          >
                            {onTruck ? 'DI TRUK' : atSite ? 'DI LOKASI' : 'DI GUDANG'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 2: GAJI BULANAN, SAYA & ISTRI ==================== */}
          {activeTab === 'payroll' && (
            <div className="space-y-4">
              {/* Owner + Wife Cards Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Owner Salary Card */}
                <div className="rounded-xl border border-amber-500/45 bg-zinc-900/90 p-3.5 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-400">
                        Gaji & Penghasilan Owner (Saya)
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                        Bangto · Pimpinan BPA Audio
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Terima gaji bulanan dari Kas BPA + komisi 35% setiap job rental truk selesai.
                      </p>
                    </div>
                    <div className="text-right font-mono-tech tabular-nums shrink-0">
                      <div className="text-[10px] text-zinc-400">DOMPET SAYA</div>
                      <div className="text-sm font-bold text-amber-300">
                        {formatRupiah(payroll.ownerBalance)}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        Total: {formatRupiah(payroll.ownerTotalEarned)}
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={ownerSalaryClaimed || payroll.kasSaldo < ownerMonthlyAmount}
                    onClick={onClaimOwnerMonthlySalary}
                    className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors ${
                      ownerSalaryClaimed
                        ? 'border border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                        : 'bg-amber-500 text-zinc-950 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-500'
                    }`}
                  >
                    {ownerSalaryClaimed ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Gaji Bulan {payroll.simMonth} Sudah Diambil</span>
                      </>
                    ) : (
                      <>
                        <Coins className="h-4 w-4" />
                        <span>
                          Ambil Gaji Bulanan Saya ({formatRupiah(ownerMonthlyAmount)})
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* Wife in Rumah Bangto Card */}
                {wifeMember && (
                  <div className="rounded-xl border border-rose-500/40 bg-zinc-900/90 p-3.5 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-300">
                          Rumah Tangga · Di Dalam Rumah Bangto
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                          {wifeMember.name}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {statusById[wifeMember.id]?.locationLabel ?? wifeMember.taskSummary}
                        </p>
                      </div>
                      <div className="text-right font-mono-tech tabular-nums shrink-0">
                        <div className="text-[10px] text-zinc-400">NAFKAH / BLN</div>
                        <div className="text-sm font-bold text-rose-300">
                          {formatRupiah(WIFE_MONTHLY_ALLOWANCE)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const st = statusById[wifeMember.id];
                          if (st) {
                            onWarpToPerson(st.position, wifeMember.name);
                            onClose();
                          }
                        }}
                        className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs font-bold text-zinc-200 hover:border-amber-400 hover:text-amber-300 whitespace-nowrap"
                      >
                        <Home className="h-4 w-4" />
                        <span>Pulang Temui Istri</span>
                      </button>

                      <button
                        disabled={
                          wifeAllowancePaid || payroll.ownerBalance < WIFE_MONTHLY_ALLOWANCE
                        }
                        onClick={onSendWifeAllowance}
                        className={`flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                          wifeAllowancePaid
                            ? 'border border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                            : 'bg-rose-500 text-white hover:bg-rose-400 disabled:bg-zinc-800 disabled:text-zinc-500'
                        }`}
                      >
                        <Heart className="h-4 w-4" />
                        <span>
                          {wifeAllowancePaid
                            ? `Belanja Bln ${payroll.simMonth} Lunas`
                            : 'Beri Uang Belanja'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 6 Gudang Crew Monthly Payroll Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5">
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">
                    6 Kru Tetap Gudang & Truk BPA (Tidak Masuk Lapangan)
                  </h3>
                  <p className="font-mono-tech text-[11px] text-zinc-400 tabular-nums">
                    Belum gajian bulan ini: {unpaidGudangCrew.length} / {gudangCrew.length} kru ·
                    Total tagihan: {formatRupiah(totalUnpaidMonthly)}
                  </p>
                </div>

                <button
                  disabled={unpaidGudangCrew.length === 0 || payroll.kasSaldo < totalUnpaidMonthly}
                  onClick={onPayAllCrewMonthly}
                  className="flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 whitespace-nowrap"
                >
                  <Wallet className="h-4 w-4" />
                  <span>
                    {unpaidGudangCrew.length === 0
                      ? `Semua Kru Sudah Gajian Bln ${payroll.simMonth}`
                      : `Bayar Gaji Bulanan Semua (${formatRupiah(totalUnpaidMonthly)})`}
                  </span>
                </button>
              </div>

              {/* Crew Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {gudangCrew.map((member) => {
                  const st = statusById[member.id];
                  const paidMonth = payroll.paidMonthsByCrewId[member.id] ?? 0;
                  const isPaidThisMonth = paidMonth >= payroll.simMonth;
                  const sal = member.monthlySalary ?? member.dailyWage * 22;
                  const crewOffer = rentalJobOffers.find((o) => o.receivedByCrewId === member.id);
                  return (
                    <div
                      key={member.id}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-white truncate">{member.name}</h4>
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                                isPaidThisMonth
                                  ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-amber-950/70 text-amber-300 border border-amber-500/40'
                              }`}
                            >
                              {isPaidThisMonth
                                ? `Lunas Bln ${payroll.simMonth}`
                                : `Belum Bln ${payroll.simMonth}`}
                            </span>
                          </div>
                          <div className="text-xs font-medium text-sky-300 mt-0.5">
                            {member.roleTitle}
                          </div>
                          <div className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                            {st?.locationLabel ?? member.taskSummary}
                          </div>
                        </div>

                        <div className="text-right font-mono-tech tabular-nums shrink-0">
                          <div className="text-xs font-bold text-emerald-400">
                            {formatRupiah(sal)}/bln
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            Diterima: {formatRupiah(payroll.totalReceivedById[member.id] ?? 0)}
                          </div>
                        </div>
                      </div>

                      {crewOffer && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-sky-500/35 bg-zinc-950 px-2.5 py-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase text-sky-300">
                              Order Masuk ke {member.name.split(' ')[0]} ({crewOffer.durationDays}{' '}
                              Hari)
                            </div>
                            <div className="truncate text-xs font-semibold text-zinc-100">
                              {crewOffer.title} · {formatRupiah(crewOffer.feeTotal)}
                            </div>
                          </div>
                          <button
                            disabled={jobsList.length >= TRUCK_FLEET_SPECS.length}
                            onClick={() => {
                              onStartRentalJob(crewOffer);
                              setActiveTab('jobs');
                            }}
                            className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-md bg-sky-500 px-2.5 text-[11px] font-bold text-zinc-950 hover:bg-sky-400 disabled:bg-zinc-800 disabled:text-zinc-500 whitespace-nowrap"
                          >
                            <Truck className="h-3.5 w-3.5" />
                            <span>
                              {jobsList.length >= TRUCK_FLEET_SPECS.length
                                ? '4 Truk Sibuk'
                                : 'Terima Job'}
                            </span>
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            if (st) {
                              onWarpToPerson(st.position, member.name);
                              onClose();
                            }
                          }}
                          disabled={!st}
                          className="flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 text-[11px] font-bold text-zinc-200 hover:border-amber-400 hover:text-amber-300 disabled:opacity-40 whitespace-nowrap"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>Ke Gudang</span>
                        </button>

                        <button
                          disabled={isPaidThisMonth || payroll.kasSaldo < sal}
                          onClick={() => onPayCrewMonthly(member.id)}
                          className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500 px-3 text-xs font-bold text-zinc-950 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 whitespace-nowrap"
                        >
                          <span>{isPaidThisMonth ? 'Sudah Gajian' : 'Bayar Bulanan'}</span>
                        </button>

                        <button
                          disabled={payroll.kasSaldo < 50_000}
                          onClick={() => onPayPerson(member.id, 'bonus')}
                          className="flex min-h-[40px] items-center justify-center rounded-lg border border-amber-500/50 bg-amber-950/30 px-2.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500 hover:text-zinc-950 disabled:opacity-40 whitespace-nowrap"
                        >
                          +Bonus 50rb
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: TETANGGA DESA (LUAR LAPANGAN) ==================== */}
          {activeTab === 'neighbors' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5 text-xs text-zinc-300">
                Semua tetangga tinggal dan beraktivitas di sekitar warung, mushola, pos ronda, dan
                jalan desa — area lapangan sound tetap steril tanpa orang.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {neighbors.map((member) => {
                  const st = statusById[member.id];
                  return (
                    <div
                      key={member.id}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <h4 className="text-sm font-bold text-white">{member.name}</h4>
                        <div className="text-[11px] font-medium text-amber-300 mt-0.5">
                          {member.roleTitle}
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">
                          {st?.locationLabel ?? member.taskSummary}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            if (st) {
                              onWarpToPerson(st.position, member.name);
                              onClose();
                            }
                          }}
                          disabled={!st}
                          className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 text-xs font-bold text-zinc-200 hover:border-amber-400 hover:text-amber-300 disabled:opacity-40"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>Datangi</span>
                        </button>
                        <button
                          disabled={payroll.ownerBalance < 50_000}
                          onClick={() => onTreatNeighbor(member.id)}
                          className="flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-sky-500/50 bg-sky-950/40 px-2.5 text-[11px] font-bold text-sky-300 hover:bg-sky-500 hover:text-zinc-950 disabled:opacity-40 whitespace-nowrap"
                        >
                          <span>Sapa 50rb</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 4: RIWAYAT TRANSAKSI & TOP-UP KAS ==================== */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="text-xs text-zinc-300">
                  Isi ulang modal Kas Gudang BPA atau pantau seluruh pemasukan & pengeluaran gaji:
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onTopUpKas(5_000_000, 'Setoran Modal Kas Gudang BPA')}
                    className="flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-500/50 bg-emerald-950/50 px-3 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-zinc-950"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>+Kas Rp 5 Jt</span>
                  </button>
                  <button
                    onClick={() => onTopUpKas(15_000_000, 'Investasi Operasional Sound BPA')}
                    className="flex min-h-[38px] items-center gap-1 rounded-lg border border-sky-500/50 bg-sky-950/50 px-3 text-xs font-bold text-sky-300 hover:bg-sky-500 hover:text-zinc-950"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>+Kas Rp 15 Jt</span>
                  </button>
                </div>
              </div>

              {payroll.history.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-xs text-zinc-500">
                  Belum ada catatan transaksi bulan ini. Mulai job rental truk atau bayar gaji kru.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {payroll.history.map((item) => {
                    const isIncome =
                      item.kind === 'topup' ||
                      item.kind === 'job_kas' ||
                      item.kind === 'owner_komisi' ||
                      item.kind === 'owner_gaji';
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-100 truncate">
                            {item.personName}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">{item.note}</div>
                        </div>
                        <div className="text-right shrink-0 font-mono-tech tabular-nums">
                          <div
                            className={`font-bold ${
                              item.kind === 'owner_komisi' || item.kind === 'owner_gaji'
                                ? 'text-amber-300'
                                : isIncome
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                            }`}
                          >
                            {isIncome ? '+' : '-'}
                            {formatRupiah(item.amount)}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {new Date(item.timestamp).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
