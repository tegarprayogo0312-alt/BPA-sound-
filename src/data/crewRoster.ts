import type { CrewMemberInfo, PayrollLedgerState, RentalJobOffer } from '../types/sound';

export const INITIAL_KAS_SALDO = 35_000_000;
export const OWNER_MONTHLY_SALARY = 7_500_000;
export const WIFE_MONTHLY_ALLOWANCE = 3_500_000;

export const CREW_AND_VILLAGE_ROSTER: CrewMemberInfo[] = [
  // 1. KRU GUDANG & TRUK BPA (6 Orang — HANYA di Gudang & Parkiran Truk, TIDAK masuk lapangan)
  {
    id: 'npc_mas_dimas',
    name: 'Mas Dimas',
    gender: 'male',
    division: 'gudang',
    roleTitle: 'Kepala Teknis & Servis Gudang',
    taskSummary: 'Servis power amp di meja bengkel Gudang, cek rack box & bantu muat ke truk BPA',
    dailyWage: 250_000,
    monthlySalary: 4_800_000,
  },
  {
    id: 'npc_mbak_sari',
    name: 'Mbak Sari',
    gender: 'female',
    division: 'gudang',
    roleTitle: 'Admin Stok & Logistik Gudang',
    taskSummary: 'Mendata alat Gudang BPA yang keluar masuk & mengawasi muatan di pintu bak truk',
    dailyWage: 200_000,
    monthlySalary: 4_200_000,
  },
  {
    id: 'npc_mbak_nisa',
    name: 'Mbak Nisa',
    gender: 'female',
    division: 'gudang',
    roleTitle: 'Kru Kabel & Konektor Gudang',
    taskSummary: 'Merakit kabel Speakon & XLR di meja kerja Gudang serta menyiapkan gulungan kabel job',
    dailyWage: 175_000,
    monthlySalary: 3_800_000,
  },
  {
    id: 'npc_mbak_rina',
    name: 'Mbak Rina',
    gender: 'female',
    division: 'gudang',
    roleTitle: 'Admin Jadwal & Pembukuan Job (Lt.2)',
    taskSummary: 'Mencatat order rental multi-hari, gaji bulanan kru & setoran kas di Gudang Lantai 2',
    dailyWage: 220_000,
    monthlySalary: 4_400_000,
  },
  {
    id: 'npc_bang_adit',
    name: 'Bang Adit',
    gender: 'male',
    division: 'gudang',
    roleTitle: 'Driver Truk Sound Canter BPA',
    taskSummary: 'Menyiapkan truk Canter di Parkiran Gudang & menyetir pulang-pergi saat ada job sewa',
    dailyWage: 210_000,
    monthlySalary: 4_500_000,
  },
  {
    id: 'npc_mas_riko',
    name: 'Mas Riko',
    gender: 'male',
    division: 'gudang',
    roleTitle: 'Helper Bongkar Muat Gudang - Truk',
    taskSummary: 'Membongkar dan memasang speaker & amplifier dari dalam Gudang BPA ke bak truk',
    dailyWage: 160_000,
    monthlySalary: 3_600_000,
  },
  {
    id: 'npc_mas_dika',
    name: 'Mas Dika',
    gender: 'male',
    division: 'gudang',
    roleTitle: 'Kru Rigging Panggung & Muat Armada',
    taskSummary: 'Merakit panggung rigging, truss tenda & menata backline instrumen di lokasi job',
    dailyWage: 175_000,
    monthlySalary: 3_900_000,
  },
  {
    id: 'npc_mas_toni',
    name: 'Mas Toni',
    gender: 'male',
    division: 'gudang',
    roleTitle: 'Kru Sound System & Driver Armada #2',
    taskSummary: 'Menyetir armada kedua & menata tower Line Array / Gajahan serta kabel Speakon',
    dailyWage: 190_000,
    monthlySalary: 4_100_000,
  },

  // 2. ISTRI DI RUMAH BANGTO (1 Orang — di dalam Rumah & Teras Rumah BPA)
  {
    id: 'npc_istri_bangto',
    name: 'Ibu Siti (Istri Bangto)',
    gender: 'female',
    division: 'rumah',
    roleTitle: 'Istri & Pengurus Rumah Tangga BPA',
    taskSummary: 'Menyiapkan masakan di dapur, merapikan ruang tamu & bersantai di teras Rumah Bangto',
    dailyWage: 0,
    monthlySalary: WIFE_MONTHLY_ALLOWANCE,
  },

  // 3. TETANGGA & WARGA DESA (9 Orang — HANYA di luar area lapangan cek sound)
  {
    id: 'npc_mbak_yanti',
    name: 'Mbak Yanti',
    gender: 'female',
    division: 'tetangga',
    roleTitle: 'Tetangga & Pemilik Warung Makan Timur',
    taskSummary: 'Memasak lauk hangat di Warung Timur & menyapa warga sekitar jalan timur desa',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_mas_hendra',
    name: 'Mas Hendra',
    gender: 'male',
    division: 'tetangga',
    roleTitle: 'Tetangga & Klien Hajatan Timur',
    taskSummary: 'Ngopi santai di teras Warung Timur & mengobrol dengan tetangga sekitar rumah timur',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_mbak_vina',
    name: 'Mbak Vina',
    gender: 'female',
    division: 'tetangga',
    roleTitle: 'Tetangga Warung Kopi Timur Utara',
    taskSummary: 'Menjaga Warung Kopi Timur Utara & berbelanja keperluan harian ke Warung Utara',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_mbak_lestari',
    name: 'Mbak Lestari',
    gender: 'female',
    division: 'tetangga',
    roleTitle: 'Tetangga Pemilik Warung Utara',
    taskSummary: 'Menyiapkan hidangan di Warung Makan Utara di belakang batas jalan utara kampung',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_bu_dewi',
    name: 'Bu Dewi',
    gender: 'female',
    division: 'tetangga',
    roleTitle: 'Tetangga Jalan Utara & Mushola',
    taskSummary: 'Berbelanja sayur di Warung Utara lalu berjalan di jalan pinggir desa sebelah utara',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_pak_haji',
    name: 'Pak Haji Ahmad',
    gender: 'male',
    division: 'tetangga',
    roleTitle: 'Tetangga & Takmir Mushola Desa',
    taskSummary: 'Membaca kitab di teras Mushola Desa & sering memesan sound BPA untuk pengajian',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_pak_rt',
    name: 'Pak RT Bambang',
    gender: 'male',
    division: 'tetangga',
    roleTitle: 'Ketua RT & Pos Ronda Desa Timur',
    taskSummary: 'Menjaga Pos Kamling RT & berpatroli keliling jalan pinggir desa di luar lapangan',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_ibu_wati',
    name: 'Ibu Wati',
    gender: 'female',
    division: 'tetangga',
    roleTitle: 'Tetangga Warung Kopi Selatan',
    taskSummary: 'Menyeduh kopi tubruk di Warung Selatan & berbincang dengan tetangga seberang jalan',
    dailyWage: 0,
    monthlySalary: 0,
  },
  {
    id: 'npc_pakde_slamet',
    name: 'Pakde Slamet',
    gender: 'male',
    division: 'tetangga',
    roleTitle: 'Tetangga Jalan Barat & Kios',
    taskSummary: 'Mengobrol di sekitar Kios Barat & halaman rumah selatan di luar pagar lapangan',
    dailyWage: 0,
    monthlySalary: 0,
  },
];

export const CREW_BY_ID: Record<string, CrewMemberInfo> = Object.fromEntries(
  CREW_AND_VILLAGE_ROSTER.map((m) => [m.id, m])
);

export interface TruckFleetSpec {
  id: string;
  label: string;
  shortTag: string;
  specialty: string;
  homePos: [number, number, number];
  homeRotY: number;
}

export const TRUCK_FLEET_SPECS: TruckFleetSpec[] = [
  {
    id: 'box_truck_bpa',
    label: 'Truk BPA #1 · Canter Terpal Utama',
    shortTag: 'Truk #1',
    specialty: 'Paket Line Array & Touring',
    homePos: [-19.35, 0.0, -8.8],
    homeRotY: -Math.PI / 2,
  },
  {
    id: 'box_truck_bpa_2',
    label: 'Truk BPA #2 · Armada Horeg Gajahan',
    shortTag: 'Truk #2',
    specialty: 'Paket Gajahan 2x18" & Orkes',
    homePos: [-19.35, 0.0, 4.4],
    homeRotY: -Math.PI / 2,
  },
  {
    id: 'box_truck_bpa_3',
    label: 'Truk BPA #3 · Armada Rigging Hajatan',
    shortTag: 'Truk #3',
    specialty: 'Paket Electone & Campursari',
    homePos: [-19.35, 0.0, 8.1],
    homeRotY: -Math.PI / 2,
  },
  {
    id: 'box_truck_bpa_4',
    label: 'Truk BPA #4 · Armada Sholawat & Festival',
    shortTag: 'Truk #4',
    specialty: 'Paket Line Array Vokal & Hybrid',
    homePos: [-19.35, 0.0, 11.8],
    homeRotY: -Math.PI / 2,
  },
];

export interface JobVenueSlotSpec {
  index: 0 | 1 | 2 | 3;
  label: string;
  shortCity: string;
  province: 'Jateng' | 'Jatim';
  distanceKm: number;
  tollRoute: string;
  platePrefix: string;
  stagePos: [number, number, number];
  truckPos: [number, number, number];
  truckRotY: number;
  roadZ: number;
}

export const JOB_VENUE_SLOTS: JobVenueSlotSpec[] = [
  {
    index: 0,
    label: 'Alun-Alun Purworejo – Magelang – Purwokerto (Jateng Barat)',
    shortCity: 'PURWOREJO · JATENG',
    province: 'Jateng',
    distanceKm: 132,
    tollRoute: 'Jalur Selatan Purworejo – Magelang – Purwokerto',
    platePrefix: 'AA',
    stagePos: [-94.0, 0, -1.5],
    truckPos: [-102.2, 0, -4.0],
    truckRotY: -Math.PI / 2,
    roadZ: 16.5,
  },
  {
    index: 1,
    label: 'Solo – Semarang – Kudus Pantura (Jateng Timur)',
    shortCity: 'SOLO–SMG · JATENG',
    province: 'Jateng',
    distanceKm: 118,
    tollRoute: 'Tol Solo–Semarang KM 432–508',
    platePrefix: 'AD',
    stagePos: [98.0, 0, -1.5],
    truckPos: [89.8, 0, -4.0],
    truckRotY: -Math.PI / 2,
    roadZ: -15.5,
  },
  {
    index: 2,
    label: 'Stadion Brawijaya Kediri – Madiun – Blitar (Jatim Tengah)',
    shortCity: 'KEDIRI · JATIM',
    province: 'Jatim',
    distanceKm: 146,
    tollRoute: 'Tol Ngawi–Madiun–Kertosono KM 612',
    platePrefix: 'AG',
    stagePos: [150.0, 0, -1.5],
    truckPos: [140.5, 0, -1.5],
    truckRotY: -Math.PI / 2,
    roadZ: 16.5,
  },
  {
    index: 3,
    label: 'Lapangan Rampal Malang – Surabaya – Banyuwangi (Jatim Timur)',
    shortCity: 'MALANG–SBY · JATIM',
    province: 'Jatim',
    distanceKm: 242,
    tollRoute: 'Tol Pandaan–Malang / Waru KM 748',
    platePrefix: 'N',
    stagePos: [222.0, 0, -1.5],
    truckPos: [212.2, 0, -1.5],
    truckRotY: -Math.PI / 2,
    roadZ: -15.5,
  },
];

// Paket Line Array Utama (Set A — Lengkap Rak ACC Klark Teknik + Power Crown/Crest + Distro + Genset)
export const LINE_ARRAY_SET_A_IDS: string[] = [
  'box_gudang_la_sub_l1',
  'box_gudang_la_sub_l2',
  'box_gudang_la_sub_r1',
  'box_gudang_la_sub_r2',
  'box_gudang_la_top_1',
  'box_gudang_la_top_2',
  'box_gudang_la_top_3',
  'box_gudang_la_top_4',
  'box_gudang_mon_1',
  'box_gudang_mon_2',
  'box_gudang_fc_mixer',
  'box_gudang_acc_rack_1',
  'box_gudang_combo_ashley',
  'box_gudang_combo_yamaha',
  'box_gudang_combo_6505',
  'box_gudang_combo_marshall',
  'box_gudang_combo_laney',
  'box_flightcase_power_base',
  'box_power_5002vz',
  'box_power_5000vz',
  'box_power_3600vz',
  'box_power_2400',
  'box_power_crest9200',
  'box_gudang_distro_1',
  'box_gudang_genset_1',
];

// Paket Line Array Vokal & Majelis (Set B — independen dengan Rak ACC #2 + Power Set B + Distro #2)
export const LINE_ARRAY_SET_B_IDS: string[] = [
  'box_gudang_la_sub_2l',
  'box_gudang_la_sub_2r',
  'box_gudang_la_top_5',
  'box_gudang_la_top_6',
  'box_gudang_la_top_7',
  'box_gudang_la_top_8',
  'box_gudang_mon_3',
  'box_gudang_mon_4',
  'box_gudang_fc_kabel',
  'box_gudang_acc_rack_2',
  'box_gudang_combo_mackie',
  'box_gudang_kb300_demo',
  'box_gudang_power_base_2',
  'box_gudang_power_amp_2a',
  'box_gudang_power_amp_2b',
  'box_gudang_distro_2',
  'box_gudang_genset_2',
];

// Paket Sound Gajahan Horeg Full Power (Sub Gajahan 2x18 + Top + Sub Double + Horn + Rak ACC + Power + Distro)
export const GAJAHAN_FULL_GEAR_IDS: string[] = [
  'box_gudang_gajahan_sub_l1',
  'box_gudang_gajahan_sub_l2',
  'box_gudang_gajahan_sub_r1',
  'box_gudang_gajahan_sub_r2',
  'box_gudang_gajahan_top_1',
  'box_gudang_gajahan_top_2',
  'box_gudang_gajahan_top_3',
  'box_gudang_gajahan_top_4',
  'box_gudang_horeg_sub_l',
  'box_gudang_horeg_sub_r',
  'box_gudang_horeg_top_l',
  'box_gudang_horeg_top_r',
  'box_gudang_mon_1',
  'box_gudang_mon_2',
  'box_gudang_fc_mixer',
  'box_gudang_acc_rack_1',
  'box_gudang_combo_kb300',
  'box_gudang_combo_6505',
  'box_gudang_combo_marshall',
  'box_gudang_combo_laney',
  'box_flightcase_power_base',
  'box_power_5002vz',
  'box_power_5000vz',
  'box_power_3600vz',
  'box_power_2400',
  'box_power_crest9200',
  'box_gudang_distro_1',
  'box_gudang_genset_1',
];

// Paket Sound Gajahan Ringkas (Electone / Organ Tunggal — Lengkap Rak ACC #2 + Distro #2 + Power Set B)
export const GAJAHAN_RINGKAS_GEAR_IDS: string[] = [
  'box_gudang_gajahan_sub_l1',
  'box_gudang_gajahan_sub_r1',
  'box_gudang_gajahan_top_1',
  'box_gudang_gajahan_top_3',
  'box_gudang_sidefill_1',
  'box_gudang_bpa_top_1',
  'box_gudang_mon_3',
  'box_gudang_mon_4',
  'box_gudang_fc_kabel',
  'box_gudang_acc_rack_2',
  'box_gudang_combo_ashley',
  'box_gudang_combo_yamaha',
  'box_gudang_combo_kb300',
  'box_gudang_power_base_2',
  'box_gudang_power_amp_2a',
  'box_gudang_power_amp_2b',
  'box_gudang_distro_2',
  'box_gudang_genset_2',
];

// Paket Sound Gajahan Klasik Campursari (Lengkap Rak ACC + Distro + Power + Genset)
export const GAJAHAN_CAMPURSARI_GEAR_IDS: string[] = [
  'box_gudang_gajahan_sub_l1',
  'box_gudang_gajahan_sub_l2',
  'box_gudang_gajahan_sub_r1',
  'box_gudang_gajahan_sub_r2',
  'box_gudang_gajahan_top_1',
  'box_gudang_gajahan_top_2',
  'box_gudang_gajahan_top_3',
  'box_gudang_gajahan_top_4',
  'box_gudang_sidefill_1',
  'box_gudang_bpa_top_1',
  'box_gudang_mon_1',
  'box_gudang_mon_2',
  'box_gudang_fc_mixer',
  'box_gudang_acc_rack_2',
  'box_gudang_combo_yamaha',
  'box_gudang_combo_kb300',
  'box_gudang_combo_laney',
  'box_gudang_distro_1',
  'box_gudang_power_base_2',
  'box_gudang_power_amp_2a',
  'box_gudang_power_amp_2b',
  'box_gudang_genset_3',
];

// Paket Hybrid Touring Pop Festival (Line Array Utama + Side-Fill Gajahan + Rak ACC)
export const HYBRID_POP_GEAR_IDS: string[] = [
  ...LINE_ARRAY_SET_A_IDS,
  'box_gudang_sidefill_1',
  'box_gudang_bpa_top_1',
  'box_gudang_combo_mackie',
  'box_gudang_combo_kb300',
];

// Paket d&b audiotechnik Fullset System (4x SL-SUB + 6x GSL8 + 2x Rack D80 + Rak ACC FOH + Distro + Genset)
export const DNB_FULLSET_GEAR_IDS: string[] = [
  'box_gudang_dnb_sub_l1',
  'box_gudang_dnb_sub_l2',
  'box_gudang_dnb_sub_r1',
  'box_gudang_dnb_sub_r2',
  'box_gudang_dnb_top_1',
  'box_gudang_dnb_top_2',
  'box_gudang_dnb_top_3',
  'box_gudang_dnb_top_4',
  'box_gudang_dnb_top_5',
  'box_gudang_dnb_top_6',
  'box_gudang_dnb_rack_1',
  'box_gudang_dnb_rack_2',
  'box_gudang_mon_1',
  'box_gudang_mon_2',
  'box_gudang_fc_mixer',
  'box_gudang_acc_rack_1',
  'box_gudang_distro_1',
  'box_gudang_combo_ashley',
  'box_gudang_combo_yamaha',
  'box_gudang_combo_6505',
  'box_gudang_combo_marshall',
  'box_gudang_combo_laney',
  'box_gudang_genset_4',
];

// Backward-compatible exports for callers
export const ALL_GUDANG_GEAR_IDS = GAJAHAN_FULL_GEAR_IDS;
export const ELECTONE_GUDANG_GEAR_IDS = GAJAHAN_RINGKAS_GEAR_IDS;
export const HADROH_GUDANG_GEAR_IDS = LINE_ARRAY_SET_B_IDS;
export const CAMPURSARI_GUDANG_GEAR_IDS = GAJAHAN_CAMPURSARI_GEAR_IDS;

export const RENTAL_JOB_OFFERS: RentalJobOffer[] = [
  {
    id: 'job_orkes_2h',
    genre: 'orkes',
    soundRigType: 'gajahan',
    soundRigLabel: 'GAJAHAN HOREG FULL',
    title: 'Orkes Dangdut Koplo & Battle Sound Kediri [Gajahan Horeg]',
    clientName: 'Panitia Pesta Rakyat Stadion Brawijaya Kediri',
    locationLabel: 'Kediri, Jawa Timur · 146 km (Tol Ngawi–Kertosono) · 2 Hari',
    province: 'Jatim',
    cityName: 'Kediri',
    distanceKm: 146,
    bbmTolCost: 1_850_000,
    preferredVenueSlot: 2,
    durationDays: 2,
    feeTotal: 26_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_riko_driver',
    receivedByCrewName: 'Mas Riko (Driver & Rigging)',
    includesStageRig: true,
    preferredWeekdays: [4, 5, 6],
    dayCategoryLabel: 'Tur Jatim Jumat–Minggu',
    minTotalRevenue: 0,
    gearIds: GAJAHAN_FULL_GEAR_IDS,
    altGearIds: GAJAHAN_CAMPURSARI_GEAR_IDS,
    gearSummary:
      'Panggung Rigging + Tenda FOH + Rak ACC Klark Teknik + Distro 3-Phase + 4 Sub Gajahan 2x18" + 4 Top + 2 Sub Double + 2 Horn + Power Crown/Crest + Genset 120kVA',
  },
  {
    id: 'job_pop_3h',
    genre: 'pop',
    soundRigType: 'line_array',
    soundRigLabel: 'd&b FULLSET SYSTEM',
    title: 'Konser Musik Nasional Rampal Malang [d&b audiotechnik Fullset]',
    clientName: 'EO Jatim Fest & Komunitas Musik Malang–Surabaya',
    locationLabel: 'Malang, Jawa Timur · 242 km (Tol Trans-Jawa Jatim) · 3 Hari',
    province: 'Jatim',
    cityName: 'Malang',
    distanceKm: 242,
    bbmTolCost: 2_950_000,
    preferredVenueSlot: 3,
    durationDays: 3,
    feeTotal: 39_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_adit_mandor',
    receivedByCrewName: 'Bang Adit (Mandor Gudang)',
    includesStageRig: true,
    preferredWeekdays: [5, 6, 0],
    dayCategoryLabel: 'Konser Besar Jatim Weekend',
    minTotalRevenue: 0,
    gearIds: DNB_FULLSET_GEAR_IDS,
    altGearIds: HYBRID_POP_GEAR_IDS,
    gearSummary:
      'Panggung Konser Full + Tenda FOH + Rak ACC Klark Teknik + Distro + 6 GSL8 Line Array d&b DIGANTUNG + 4 SL-SUB d&b + 2 Rack Ampli D80 + Backline + Genset 150kVA',
  },
  {
    id: 'job_hadroh_1h',
    genre: 'hadroh',
    soundRigType: 'line_array',
    soundRigLabel: 'LINE ARRAY VOKAL',
    title: 'Majelis Sholawat Akbar Simpang Lima Semarang [Line Array]',
    clientName: 'Majelis Sholawat & Takmir Masjid Raya Jawa Tengah',
    locationLabel: 'Semarang, Jawa Tengah · 118 km (Tol Semarang–Solo) · 1 Hari',
    province: 'Jateng',
    cityName: 'Semarang',
    distanceKm: 118,
    bbmTolCost: 1_420_000,
    preferredVenueSlot: 1,
    durationDays: 1,
    feeTotal: 17_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_toni_loader',
    receivedByCrewName: 'Mas Toni (Kru Gudang)',
    includesStageRig: true,
    preferredWeekdays: [3, 4, 1],
    dayCategoryLabel: 'Pengajian Akbar Jateng',
    minTotalRevenue: 0,
    gearIds: LINE_ARRAY_SET_B_IDS,
    altGearIds: LINE_ARRAY_SET_A_IDS,
    gearSummary:
      'Panggung Karpet Majelis + Tenda FOH + Rak ACC Klark Teknik #2 + Distro #2 + 4 Line Array DIGANTUNG + 2 Sub Line Array + 2 Monitor + Power Rack + Genset 100kVA',
  },
  {
    id: 'job_campursari_2h',
    genre: 'campursari',
    soundRigType: 'gajahan',
    soundRigLabel: 'GAJAHAN KLASIK',
    title: 'Wayang Kulit & Campursari Alun-Alun Solo [Gajahan Klasik]',
    clientName: 'Paguyuban Seni Surakarta & Keraton Event Solo',
    locationLabel: 'Solo / Surakarta, Jawa Tengah · 65 km (Tol Solo–Ngawi) · 2 Hari',
    province: 'Jateng',
    cityName: 'Solo',
    distanceKm: 65,
    bbmTolCost: 850_000,
    preferredVenueSlot: 1,
    durationDays: 2,
    feeTotal: 23_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_adit_mandor',
    receivedByCrewName: 'Bang Adit (Mandor Gudang)',
    includesStageRig: true,
    preferredWeekdays: [2, 5, 6],
    dayCategoryLabel: 'Budaya Jateng Rabu & Weekend',
    minTotalRevenue: 0,
    gearIds: GAJAHAN_CAMPURSARI_GEAR_IDS,
    altGearIds: GAJAHAN_RINGKAS_GEAR_IDS,
    gearSummary:
      'Panggung Rigging + Tenda FOH + Rak ACC Klark Teknik #2 + Distro + Gamelan Saron & Gong Ageng + 4 Sub & 4 Top Gajahan + Side-Fill + Power Rack + Genset 120kVA',
  },
  {
    id: 'job_electone_1h',
    genre: 'pernikahan',
    soundRigType: 'gajahan',
    soundRigLabel: 'GAJAHAN MANTEN',
    title: 'Resepsi Pernikahan & Organ Tunggal Madiun–Ngawi [Full Dekor]',
    clientName: 'Keluarga Besar H. Santoso Madiun–Ngawi',
    locationLabel: 'Madiun / Ngawi, Jawa Timur · 112 km (Exit Tol Madiun) · 1 Hari',
    province: 'Jatim',
    cityName: 'Madiun',
    distanceKm: 112,
    bbmTolCost: 1_280_000,
    preferredVenueSlot: 2,
    durationDays: 1,
    feeTotal: 18_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_dika_loader',
    receivedByCrewName: 'Mas Dika (Kru Bongkar Muat)',
    includesStageRig: true,
    preferredWeekdays: [0, 1, 2, 6],
    dayCategoryLabel: 'Resepsi Nikah Lintas Jateng–Jatim',
    minTotalRevenue: 0,
    gearIds: GAJAHAN_RINGKAS_GEAR_IDS,
    altGearIds: LINE_ARRAY_SET_B_IDS,
    gearSummary:
      'Dekorasi Pelaminan Gebyok + Tenda Tarub Putih-Emas + Janur Kuning + Gerbang Bunga + Karpet Merah + Kursi Tamu & Prasmanan + Electone + Sound Gajahan',
  },
  {
    id: 'job_surabaya_pop_2h',
    genre: 'pop',
    soundRigType: 'line_array',
    soundRigLabel: 'LINE ARRAY TOURING',
    title: 'Surabaya Music Expo & Band Festival [Line Array Set A]',
    clientName: 'Promotor Event Kota Pahlawan Surabaya',
    locationLabel: 'Surabaya, Jawa Timur · 264 km (Tol Trans-Jawa Waru) · 2 Hari',
    province: 'Jatim',
    cityName: 'Surabaya',
    distanceKm: 264,
    bbmTolCost: 3_150_000,
    preferredVenueSlot: 3,
    durationDays: 2,
    feeTotal: 34_000_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_riko_driver',
    receivedByCrewName: 'Mas Riko (Driver & Rigging)',
    includesStageRig: true,
    preferredWeekdays: [4, 5, 6, 0],
    dayCategoryLabel: 'Tur Surabaya Akhir Pekan',
    minTotalRevenue: 0,
    gearIds: LINE_ARRAY_SET_A_IDS,
    altGearIds: DNB_FULLSET_GEAR_IDS,
    gearSummary:
      'Panggung Festival + Tenda FOH + Rak ACC Klark Teknik + Distro 3-Phase + 4 Line Array DIGANTUNG + 4 Sub Line Array + Full Backline Band + Power Crown/Crest + Genset',
  },
  {
    id: 'job_magelang_hadroh_1h',
    genre: 'hadroh',
    soundRigType: 'line_array',
    soundRigLabel: 'LINE ARRAY VOKAL',
    title: 'Sholawat & Pengajian Kebangsaan Magelang [Line Array Set B]',
    clientName: 'Panitia Pengajian Akbar Alun-Alun Magelang',
    locationLabel: 'Magelang, Jawa Tengah · 94 km (Jalur Bawen–Magelang) · 1 Hari',
    province: 'Jateng',
    cityName: 'Magelang',
    distanceKm: 94,
    bbmTolCost: 1_150_000,
    preferredVenueSlot: 1,
    durationDays: 1,
    feeTotal: 16_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_toni_loader',
    receivedByCrewName: 'Mas Toni (Kru Gudang)',
    includesStageRig: true,
    preferredWeekdays: [0, 2, 3, 4],
    dayCategoryLabel: 'Pengajian Jateng Tengah Pekan',
    minTotalRevenue: 0,
    gearIds: LINE_ARRAY_SET_B_IDS,
    altGearIds: LINE_ARRAY_SET_A_IDS,
    gearSummary:
      'Panggung Karpet Majelis + Tenda FOH + Rak ACC Klark Teknik #2 + Distro #2 + 4 Line Array DIGANTUNG + 2 Sub + 2 Monitor + Power Rack + Genset 100kVA',
  },
  {
    id: 'job_blitar_orkes_2h',
    genre: 'orkes',
    soundRigType: 'gajahan',
    soundRigLabel: 'GAJAHAN HOREG FULL',
    title: 'Karnaval Sound Horeg & Orkes Blitar Raya [Gajahan Full]',
    clientName: 'Paguyuban Sound System & Karang Taruna Blitar',
    locationLabel: 'Blitar, Jawa Timur · 182 km (Lintas Kediri–Blitar) · 2 Hari',
    province: 'Jatim',
    cityName: 'Blitar',
    distanceKm: 182,
    bbmTolCost: 2_180_000,
    preferredVenueSlot: 2,
    durationDays: 2,
    feeTotal: 28_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_dika_loader',
    receivedByCrewName: 'Mas Dika (Kru Bongkar Muat)',
    includesStageRig: true,
    preferredWeekdays: [1, 4, 5, 6],
    dayCategoryLabel: 'Horeg Blitar Jatim',
    minTotalRevenue: 0,
    gearIds: GAJAHAN_FULL_GEAR_IDS,
    altGearIds: GAJAHAN_CAMPURSARI_GEAR_IDS,
    gearSummary:
      'Panggung Rigging + Tenda FOH + Rak ACC Klark Teknik + Distro 3-Phase + 4 Sub Gajahan + 4 Top + 2 Sub Double + 2 Horn Array + Power Rack + Genset 120kVA',
  },
  {
    id: 'job_tegal_purwokerto_2h',
    genre: 'campursari',
    soundRigType: 'hybrid',
    soundRigLabel: 'HYBRID LINE + SUB',
    title: 'Festival Pesisir Tegal – Purwokerto Pantura [Hybrid Touring]',
    clientName: 'Panitia Pesta Nelayan & Budaya Banyumas Jateng',
    locationLabel: 'Tegal & Purwokerto, Jawa Tengah · 285 km (Tol Pejagan) · 2 Hari',
    province: 'Jateng',
    cityName: 'Tegal / Purwokerto',
    distanceKm: 285,
    bbmTolCost: 2_650_000,
    preferredVenueSlot: 0,
    durationDays: 2,
    feeTotal: 29_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_riko_driver',
    receivedByCrewName: 'Mas Riko (Driver & Rigging)',
    includesStageRig: true,
    preferredWeekdays: [1, 3, 5],
    dayCategoryLabel: 'Tur Pantura Barat Jateng',
    minTotalRevenue: 0,
    gearIds: HYBRID_POP_GEAR_IDS,
    altGearIds: LINE_ARRAY_SET_A_IDS,
    gearSummary:
      'Panggung Rigging + Tenda FOH + Rak ACC Klark Teknik + Distro + Line Array + Side-Fill Gajahan + Backline Lengkap + Genset 120kVA',
  },
  {
    id: 'job_banyuwangi_timur_3h',
    genre: 'pop',
    soundRigType: 'line_array',
    soundRigLabel: 'd&b FULLSET SYSTEM',
    title: 'Konser Gandrung Banyuwangi – Ketapang Ujung Timur [d&b Fullset]',
    clientName: 'Dinas Pariwisata & EO Probowangi Jawa Timur',
    locationLabel: 'Banyuwangi, Jawa Timur · 390 km (Tol Trans-Jawa Timur) · 3 Hari',
    province: 'Jatim',
    cityName: 'Banyuwangi',
    distanceKm: 390,
    bbmTolCost: 4_150_000,
    preferredVenueSlot: 3,
    durationDays: 3,
    feeTotal: 46_000_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_adit_mandor',
    receivedByCrewName: 'Bang Adit (Mandor Gudang)',
    includesStageRig: true,
    preferredWeekdays: [4, 5, 6, 0],
    dayCategoryLabel: 'Ekspedisi Ujung Timur Jatim',
    minTotalRevenue: 0,
    gearIds: DNB_FULLSET_GEAR_IDS,
    altGearIds: GAJAHAN_FULL_GEAR_IDS,
    gearSummary:
      'Panggung Konser Besar + Tenda FOH + Rak ACC Klark Teknik + Distro + 6 GSL8 Line Array d&b DIGANTUNG + 4 SL-SUB d&b + 2 Rack Ampli D80 + Genset 150kVA',
  },
  {
    id: 'job_purworejo_kebumen_2h',
    genre: 'orkes',
    soundRigType: 'gajahan',
    soundRigLabel: 'GAJAHAN HOREG',
    title: 'Hajatan Akbar Alun-Alun Purworejo – Kutoarjo [Gajahan Horeg]',
    clientName: 'Panitia Pesta Rakyat Purworejo & Kebumen Jateng',
    locationLabel: 'Purworejo – Kutoarjo, Jawa Tengah · 132 km (Jalur Selatan) · 2 Hari',
    province: 'Jateng',
    cityName: 'Purworejo',
    distanceKm: 132,
    bbmTolCost: 1_550_000,
    preferredVenueSlot: 0,
    durationDays: 2,
    feeTotal: 25_000_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_riko_driver',
    receivedByCrewName: 'Mas Riko (Driver & Rigging)',
    includesStageRig: true,
    preferredWeekdays: [2, 4, 6],
    dayCategoryLabel: 'Tur Selatan Jateng (Purworejo)',
    minTotalRevenue: 0,
    gearIds: GAJAHAN_FULL_GEAR_IDS,
    altGearIds: HYBRID_POP_GEAR_IDS,
    gearSummary:
      'Panggung Rigging + Tenda FOH + Rak ACC Klark Teknik + Distro 3-Phase + 4 Sub Gajahan + 4 Top + 2 Sub Double + 2 Horn Array + Power Rack + Genset 120kVA',
  },
  {
    id: 'job_pernikahan_purworejo_2h',
    genre: 'pernikahan',
    soundRigType: 'gajahan',
    soundRigLabel: 'GAJAHAN MANTEN VIP',
    title: 'Resepsi Pernikahan Adat Jawa Purworejo – Magelang [Full Dekor + Pelaminan]',
    clientName: 'Keluarga Besar Bpk. Hartono & Ibu Sri · Purworejo',
    locationLabel: 'Purworejo – Magelang, Jawa Tengah · 132 km (Jalur Selatan) · 2 Hari',
    province: 'Jateng',
    cityName: 'Purworejo',
    distanceKm: 132,
    bbmTolCost: 1_550_000,
    preferredVenueSlot: 0,
    durationDays: 2,
    feeTotal: 29_500_000,
    ownerSharePct: 35,
    receivedByCrewId: 'crew_riko_driver',
    receivedByCrewName: 'Mas Riko (Driver & Rigging)',
    includesStageRig: true,
    preferredWeekdays: [0, 5, 6],
    dayCategoryLabel: 'Resepsi Nikah Adat Jawa (Full Dekor)',
    minTotalRevenue: 0,
    gearIds: GAJAHAN_FULL_GEAR_IDS,
    altGearIds: GAJAHAN_RINGKAS_GEAR_IDS,
    gearSummary:
      'Dekorasi Pelaminan Gebyok & Kursi Manten + Tenda Tarub Putih-Emas + Janur Kuning + Gerbang Bunga + Karpet Merah + Kursi Tamu & Meja Prasmanan + Kotak Amplop + Sound Gajahan',
  },
];

export const INDONESIAN_WEEKDAYS = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export const INDONESIAN_WEEKDAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export function getSimDayInfo(simDay: number, simMonth: number) {
  const absDay = Math.max(0, (Math.max(1, simMonth) - 1) * 30 + (Math.max(1, simDay) - 1));
  const weekdayIndex = absDay % 7;
  const weekdayName = INDONESIAN_WEEKDAYS[weekdayIndex];
  const weekdayShort = INDONESIAN_WEEKDAYS_SHORT[weekdayIndex];
  const isWeekend = weekdayIndex === 4 || weekdayIndex === 5 || weekdayIndex === 6;
  const rateMultiplier =
    weekdayIndex === 5 || weekdayIndex === 6 ? 1.2 : weekdayIndex === 4 ? 1.12 : 1.0;
  const dayTypeLabel =
    weekdayIndex === 5 || weekdayIndex === 6
      ? 'Akhir Pekan (Tarif +20%)'
      : weekdayIndex === 4
        ? 'Hari Jumat Ramai (+12%)'
        : weekdayIndex === 3
          ? 'Malam Jumat / Sholawat'
          : 'Hari Kerja Reguler';
  return {
    absDay,
    weekdayIndex,
    weekdayName,
    weekdayShort,
    isWeekend,
    rateMultiplier,
    dayTypeLabel,
  };
}

export function getRevenueTierInfo(totalGrossRevenue: number) {
  const rev = Math.max(0, totalGrossRevenue);
  if (rev >= 250_000_000) {
    return {
      tierName: 'VENDOR UTAMA VIP',
      bonusMultiplier: 1.25,
      bonusPct: 25,
      nextThreshold: null,
    };
  }
  if (rev >= 100_000_000) {
    return {
      tierName: 'VENDOR PRO BERPENGALAMAN',
      bonusMultiplier: 1.12,
      bonusPct: 12,
      nextThreshold: 250_000_000,
    };
  }
  if (rev >= 35_000_000) {
    return {
      tierName: 'VENDOR LARIS DESA',
      bonusMultiplier: 1.05,
      bonusPct: 5,
      nextThreshold: 100_000_000,
    };
  }
  return {
    tierName: 'VENDOR RINTISAN BPA',
    bonusMultiplier: 1.0,
    bonusPct: 0,
    nextThreshold: 35_000_000,
  };
}

export function computeDailyOfferFee(
  baseFee: number,
  simDay: number,
  simMonth: number,
  totalGrossRevenue: number,
  isPreferredToday: boolean
): number {
  const dayInfo = getSimDayInfo(simDay, simMonth);
  const revTier = getRevenueTierInfo(totalGrossRevenue);
  const matchBoost = isPreferredToday ? 1.06 : 1.0;
  const raw = baseFee * dayInfo.rateMultiplier * revTier.bonusMultiplier * matchBoost;
  return Math.round(raw / 100_000) * 100_000;
}

export function getScheduledOffersForDay(
  simDay: number,
  simMonth: number,
  totalGrossRevenue: number
): (RentalJobOffer & { isFeaturedToday: boolean; adjustedFeeTotal: number })[] {
  const { weekdayIndex } = getSimDayInfo(simDay, simMonth);
  const mapped = RENTAL_JOB_OFFERS.map((offer) => {
    const isFeaturedToday = Boolean(offer.preferredWeekdays?.includes(weekdayIndex));
    const adjustedFeeTotal = computeDailyOfferFee(
      offer.feeTotal,
      simDay,
      simMonth,
      totalGrossRevenue,
      isFeaturedToday
    );
    return {
      ...offer,
      feeTotal: adjustedFeeTotal,
      adjustedFeeTotal,
      isFeaturedToday,
    };
  });
  return mapped.sort((a, b) => {
    if (a.isFeaturedToday !== b.isFeaturedToday) return a.isFeaturedToday ? -1 : 1;
    return b.adjustedFeeTotal - a.adjustedFeeTotal;
  });
}

export function pickDailyJobOffer(
  simDay: number,
  simMonth: number,
  totalGrossRevenue: number,
  cursor: number,
  activeOfferIds: Set<string>
): RentalJobOffer {
  const scheduled = getScheduledOffersForDay(simDay, simMonth, totalGrossRevenue);
  const featured = scheduled.filter((o) => o.isFeaturedToday);
  const pool = featured.length >= 2 ? featured : scheduled;
  const unused = pool.filter((o) => !activeOfferIds.has(o.id));
  const candidates = unused.length > 0 ? unused : scheduled.filter((o) => !activeOfferIds.has(o.id));
  const finalPool = candidates.length > 0 ? candidates : scheduled;
  return finalPool[cursor % finalPool.length] ?? scheduled[0];
}

export function createDefaultPayrollState(): PayrollLedgerState {
  return {
    kasSaldo: INITIAL_KAS_SALDO,
    totalSpent: 0,
    paidCountById: {},
    totalReceivedById: {},
    lastPaidAtById: {},
    history: [],
    simDay: 1,
    simMonth: 1,
    paidMonthsByCrewId: {},
    ownerBalance: 5_000_000,
    ownerMonthlySalary: OWNER_MONTHLY_SALARY,
    ownerTotalEarned: 5_000_000,
    totalGrossRevenue: 0,
    completedJobCount: 0,
    ownerPaidMonths: {},
    wifeAllowancePaidMonths: {},
  };
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}
