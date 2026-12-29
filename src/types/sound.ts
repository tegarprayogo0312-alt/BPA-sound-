export type AudioSourceMode = 'mp3';

export type TimeOfDayMode = 'pagi' | 'siang' | 'sore' | 'malam';

export type WeatherMode = 'cerah' | 'mendung' | 'hujan';

export type SpeakerBoxType =
  | 'sub_double'
  | 'low_mid'
  | 'mid_bass_wbin'
  | 'high_horn_top'
  | 'monitor_wedge'
  | 'side_fill'
  | 'bpa_top'
  | 'bpa_sub'
  | 'sound_truck'
  | 'power_genset'
  | 'power_distro'
  | 'flightcase_crew'
  | 'tent_pole_cagak'
  | 'power_amp_rack'
  | 'acc_rack'
  | 'amp_crest_9200'
  | 'amp_crown_2400'
  | 'amp_crown_3600vz'
  | 'amp_crown_5000vz'
  | 'amp_crown_5002vz'
  | 'orkes_kendang_drum'
  | 'orkes_korg_pa700'
  | 'orkes_tamborin_simbal'
  | 'orkes_gitar_sunburst'
  | 'orkes_gitar_bass'
  | 'orkes_gitar_merah'
  | 'orkes_suling_bag'
  | 'amp_combo_peavey_kb'
  | 'amp_combo_peavey_6505'
  | 'amp_combo_marshall'
  | 'amp_combo_laney_rb2'
  | 'amp_combo_ashley_fs20'
  | 'amp_combo_yamaha_kb300'
  | 'amp_combo_mackie_thump15'
  | 'bpa_line_array_sub'
  | 'bpa_line_array_top'
  | 'bpa_peavey_kb300'
  | 'bpa_combo_6505'
  | 'bpa_combo_marshall'
  | 'bpa_combo_laney'
  | 'bpa_combo_ashley'
  | 'bpa_combo_yamaha'
  | 'bpa_combo_mackie'
  | 'dnb_sub'
  | 'dnb_line_array'
  | 'dnb_amp_rack';

export interface SpeakerBoxItem {
  id: string;
  type: SpeakerBoxType;
  name: string;
  side: 'left' | 'right' | 'stage';
  position: [number, number, number]; // x, y (bottom pivot), z
  rotationY: number; // radians
  dimensions: [number, number, number]; // width, height, depth
  rackGroup?: string;
  powerOn?: boolean;
  isOpen?: boolean;
  takenItems?: string[];
  loadedOnTruckId?: string;
  loadedOffset?: [number, number, number];
  tarpOpen?: boolean;
  rearDoorOpen?: boolean;
  health?: number;
  serviceFault?: string;
}

export type ServiceCategory = 'power' | 'speaker' | 'genset' | 'mixer_kabel';

export interface ServiceLogEntry {
  id: string;
  targetId: string;
  targetName: string;
  category: ServiceCategory;
  actionLabel: string;
  beforeHealth: number;
  afterHealth: number;
  timestamp: number;
}

export interface EquipmentHealthRecord {
  health: number; // 0 to 100
  fault: string | null;
  lastServicedAt?: number;
}

export const GEQ_FREQUENCIES = [
  25, 40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000,
] as const;

export interface DspCrossoverState {
  subHpfHz: number; // 28 - 55 Hz (Subsonic rumble guard)
  subLpfHz: number; // 65 - 140 Hz (Sub/Mid-High crossover)
  midHighSplitHz: number; // 900 - 2600 Hz (Mid/Horn voicing split)
  subGainDb: number; // -12 to +6 dB
  midGainDb: number; // -12 to +6 dB
  highGainDb: number; // -12 to +6 dB
  subMute: boolean;
  midHighMute: boolean;
  monMute: boolean;
  geqBands: number[]; // 15 bands (-9 to +9 dB)
}

export type CekSoundPattern = 'battle_bass' | 'koplo_kendang' | 'jedag_jedug' | 'sub_sweep';

export type DmxShowMode = 'auto_musik' | 'strobo' | 'pelangi' | 'warm' | 'off';

export interface DmxLightingState {
  mode: DmxShowMode;
  intensity: number; // 0.3 to 1.5
  videotronOn: boolean;
  co2BurstUntil: number; // performance.now() ms
  pyroBurstUntil: number; // performance.now() ms
}

export interface AudioEffectsState {
  subHoregBoost: number; // 0.0 to 2.0 (Subwoofer chest-thump enhancer)
  outdoorReverb: number; // 0.0 to 1.0 (Open-air courtyard acoustic echo)
  slapDelay: number; // 0.0 to 1.0 (Live vocal/stage slapback delay)
  bassShakeEnabled: boolean; // Physical camera vibration on sub peaks
  hdPhotoTextureEnabled: boolean; // Photogrammetric HD texture mapping from reference photo
  subOctaver?: number; // 0.0 to 1.0 (V20 Pro Sub-Harmonic 45Hz Punch)
  stereoWidth?: number; // 0.5 to 1.6 (V20 Pro Stereo Field Width)
  compThresholdDb?: number; // -36 to 0 dB (Master Bus Compressor threshold)
  compRatio?: number; // 1 to 12 (Master Bus Compressor ratio)
  limiterCeilingDb?: number; // -12 to -0.5 dB (Master Brickwall Limiter ceiling)
  gateThreshold?: number; // 0.0 to 0.12 (Noise Gate RMS threshold; 0 = bypass)
  fxReturnLevel?: number; // 0.0 to 1.5 (Master FX Return gain for Reverb + Delay)
}

export interface CustomMixerPreset {
  slot: 1 | 2 | 3;
  name: string;
  channels: MixerChannel[];
  masterL: number;
  masterR: number;
  audioFx: AudioEffectsState;
  savedAt: number;
}

export type GraphicsProfile =
  | 'ultra'
  | 'high'
  | 'medium'
  | 'low'
  | 'auto'
  | 'cinematic'
  | 'balanced';

export type Dlss5Mode = 'auto' | 'quality' | 'balanced' | 'performance' | 'off';

export type TargetFpsCap = 30 | 45 | 60;

export interface Mp3TrackState {
  fileName: string | null;
  isLoaded: boolean;
  isPlaying: boolean;
  isDecoding?: boolean;
  currentTime: number;
  duration: number;
  playlistIndex?: number;
  playlistCount?: number;
}

export interface MixerChannel {
  id: number;
  name: string;
  shortName: string;
  color: string;
  fader: number; // 0.0 to 1.0 (0.75 = 0dB unity)
  gain: number; // 0.0 to 1.0
  eqHigh: number; // -12 to +12 dB
  eqMid: number; // -12 to +12 dB
  eqLow: number; // -12 to +12 dB
  pan: number; // -1 (L) to +1 (R)
  monSend: number; // 0.0 to 1.0 (send to stage monitors)
  mute: boolean;
  solo: boolean;
  meter: number; // 0.0 to 1.0 real-time signal level
}

export interface RackUnitState {
  id: string;
  name: string;
  model: string;
  power: boolean;
  gainA: number; // 0 to 1
  gainB: number; // 0 to 1
  mutedA: boolean;
  mutedB: boolean;
  tempC: number;
  meterA: number;
  meterB: number;
  clip: boolean;
  protect?: boolean;
  wattDraw?: number;
}

export interface PowerGridTelemetry {
  voltage: number;
  freqHz: number;
  loadWatts: number;
  loadAmps: number;
  loadPercent: number;
  mcbTripped: boolean;
  protectCount: number;
  overloadWarning: boolean;
}

export interface CableConnection {
  id: string;
  name: string;
  type: 'XLR' | 'SPEAKON' | 'SNAKE' | 'USB_RTA';
  color: string;
  fromLabel: string;
  toLabel: string;
  connected: boolean;
  pickedUp: boolean;
  pickupPos: [number, number, number];
  targetPos: [number, number, number];
  looseEndPos?: [number, number, number];
  unpluggedEnd?: 'source' | 'dest';
}

export type VideotronVideoFitMode = 'cover' | 'contain' | 'fill';

export interface StageVideoUiState {
  hasVideo: boolean;
  fileName: string | null;
  isPlaying: boolean;
  isMuted: boolean;
  fitMode: VideotronVideoFitMode;
  resolutionLabel?: string;
}

export type StudioGearId =
  | 'foh_mixer'
  | 'foh_acc_rack'
  | 'foh_laptop'
  | 'studio_lighting_desk'
  | 'foh_table';

export interface StudioGearTransform {
  x: number;
  z: number;
  rotY: number;
}

export interface StudioSwitchesState {
  workLightsOn: boolean;
  onAirSignOn: boolean;
  dmxConsolePowerOn: boolean;
  mixerLampOn: boolean;
  phantom48vOn: boolean;
  hazeMachineOn: boolean;
}

export type InteractableCategory =
  | 'fader'
  | 'knob'
  | 'button'
  | 'mixer_body'
  | 'mixer_power'
  | 'laptop'
  | 'rack_unit'
  | 'amp_power'
  | 'distro_power'
  | 'cable'
  | 'cable_plug'
  | 'cable_socket'
  | 'cable_ramp'
  | 'barricade_gate'
  | 'speaker_box'
  | 'hardcase_lid'
  | 'hardcase_item'
  | 'stage_stairs'
  | 'coffee_cigarette'
  | 'house_prop'
  | 'truck_tarp'
  | 'truck_tailgate'
  | 'gudang_shutter'
  | 'studio_shutter'
  | 'gudang_servis'
  | 'pabrik_panel'
  | 'pabrik_door'
  | 'npc_person'
  | 'videotron_screen'
  | 'studio_switch'
  | 'studio_gear'
  | 'studio_crew';

export interface HoveredInteractable {
  id: string;
  title: string;
  subtitle: string;
  category: InteractableCategory;
  channelIndex?: number;
  rackUnitId?: string;
  cableId?: string;
  plugEnd?: 'source' | 'dest';
  speakerBoxId?: string;
  hardcaseItemKey?: string;
  studioGearId?: StudioGearId;
  switchKey?: string;
  valueText?: string;
  distance: number;
}

export type CameraPresetId =
  | 'foh'
  | 'mixer'
  | 'rack'
  | 'laptop'
  | 'stage'
  | 'stack_l'
  | 'stack_r'
  | 'truck_genset'
  | 'markas_bpa'
  | 'rumah_bangto'
  | 'pabrik_bpa'
  | 'drone_show';

export type CrewDivision =
  | 'gudang'
  | 'rumah'
  | 'tetangga'
  | 'parkiran'
  | 'venue'
  | 'desa'
  | 'pabrik_s1'
  | 'pabrik_s2'
  | 'pabrik_s3';

export type FactoryShiftId = 1 | 2 | 3;

export type FactoryShiftControlMode = 'auto' | 's1' | 's2' | 's3' | 'lembur_all';

export interface CrewMemberInfo {
  id: string;
  name: string;
  gender: 'male' | 'female';
  division: CrewDivision;
  shift?: FactoryShiftId;
  roleTitle: string;
  taskSummary: string;
  dailyWage: number;
  monthlySalary?: number;
}

export interface CrewLiveStatus {
  id: string;
  locationLabel: string;
  isWalking: boolean;
  position: [number, number, number];
}

export interface PayrollRecordEntry {
  id: string;
  personId: string;
  personName: string;
  amount: number;
  kind: 'gaji' | 'bonus' | 'topup' | 'job_kas' | 'owner_gaji' | 'owner_komisi' | 'nafkah';
  note: string;
  timestamp: number;
}

export interface PayrollLedgerState {
  kasSaldo: number;
  totalSpent: number;
  paidCountById: Record<string, number>;
  totalReceivedById: Record<string, number>;
  lastPaidAtById: Record<string, number>;
  history: PayrollRecordEntry[];
  simDay: number;
  simMonth: number;
  paidMonthsByCrewId: Record<string, number>;
  ownerBalance: number;
  ownerMonthlySalary: number;
  ownerTotalEarned: number;
  totalGrossRevenue: number;
  completedJobCount: number;
  ownerPaidMonths: Record<number, boolean>;
  wifeAllowancePaidMonths: Record<number, boolean>;
}

export type RentalJobPhase =
  | 'idle'
  | 'loading'
  | 'transit_to_site'
  | 'rigging_at_site'
  | 'on_job'
  | 'dismantling_at_site'
  | 'returning_to_gudang'
  | 'unloading';

export type RentalJobGenre = 'electone' | 'orkes' | 'hadroh' | 'campursari' | 'pop' | 'pernikahan';

export type RentalRigType = 'line_array' | 'gajahan' | 'hybrid';

export interface RentalJobOffer {
  id: string;
  genre: RentalJobGenre;
  soundRigType: RentalRigType;
  soundRigLabel: string;
  title: string;
  clientName: string;
  locationLabel: string;
  province?: 'Jateng' | 'Jatim';
  cityName?: string;
  distanceKm?: number;
  bbmTolCost?: number;
  preferredVenueSlot?: 0 | 1 | 2 | 3;
  durationDays: number;
  feeTotal: number;
  ownerSharePct: number;
  gearIds: string[];
  altGearIds?: string[];
  gearSummary: string;
  receivedByCrewId?: string;
  receivedByCrewName?: string;
  includesStageRig?: boolean;
  preferredWeekdays?: number[];
  dayCategoryLabel?: string;
  minTotalRevenue?: number;
}

export interface ActiveRentalJob {
  offerId: string;
  genre: RentalJobGenre;
  soundRigType: RentalRigType;
  soundRigLabel: string;
  title: string;
  clientName: string;
  locationLabel: string;
  province?: 'Jateng' | 'Jatim';
  cityName?: string;
  distanceKm?: number;
  bbmTolCost?: number;
  assignedTruckId: string;
  venueSlotIndex: 0 | 1 | 2 | 3;
  stageRigStep: 0 | 1 | 2 | 3 | 4;
  durationDays: number;
  currentJobDay: number;
  phase: RentalJobPhase;
  feeTotal: number;
  ownerSharePct: number;
  gearIds: string[];
  loadedCount: number;
  riggedCount?: number;
  dismantledCount?: number;
  unloadedCount: number;
  truckAway: boolean;
  departElapsed: number;
  returnElapsed: number;
  dayTickElapsed: number;
  stepTimer: number;
  receivedByCrewId?: string;
  receivedByCrewName?: string;
  includesStageRig?: boolean;
  originalPositions: Record<string, { position: [number, number, number]; rotationY: number }>;
}

export type FactoryProductId =
  | 'sub_double'
  | 'low_mid'
  | 'mid_bass_wbin'
  | 'high_horn_top'
  | 'bpa_sub'
  | 'bpa_top'
  | 'side_fill'
  | 'monitor_wedge'
  | 'bpa_line_array_sub'
  | 'bpa_line_array_top'
  | 'power_amp_rack'
  | 'acc_rack'
  | 'amp_crown_5002vz'
  | 'amp_crown_5000vz'
  | 'amp_crown_3600vz'
  | 'amp_crown_2400'
  | 'amp_crest_9200'
  | 'power_distro'
  | 'power_genset'
  | 'flightcase_crew'
  | 'bpa_peavey_kb300'
  | 'bpa_combo_marshall'
  | 'bpa_combo_mackie'
  | 'bpa_combo_ashley'
  | 'bpa_combo_yamaha'
  | 'bpa_combo_6505'
  | 'bpa_combo_laney';

export type FactoryProductCategory =
  | 'foh_lapangan'
  | 'line_array_mon'
  | 'power_genset'
  | 'ampli_hardcase';

export interface FactoryProductSpec {
  id: FactoryProductId;
  name: string;
  category: FactoryProductCategory;
  sourceZone?: 'lapangan' | 'gudang' | 'keduanya';
  boxType: SpeakerBoxType;
  side: 'left' | 'right' | 'stage';
  lineName: string;
  buildSeconds: number;
  sellPrice: number;
  specsNote: string;
}

export type FactoryPickupStatus = 'waiting_truck' | 'loading' | 'departing';

export interface FactoryPickupOrder {
  id: string;
  productId: FactoryProductId;
  productName: string;
  qty: number;
  totalPrice: number;
  status: FactoryPickupStatus;
  buyerName: string;
  createdAt: number;
}

export interface FactoryLogEntry {
  id: string;
  productId: FactoryProductId;
  productName: string;
  shiftLabel: string;
  action: 'produced' | 'sold' | 'deployed' | 'pickup_queued';
  amount: number;
  timestamp: number;
}

export interface FactoryProductionState {
  shiftControlMode: FactoryShiftControlMode;
  activeProductId: FactoryProductId;
  productionProgress: number;
  isLineRunning: boolean;
  stockByProduct: Record<string, number>;
  pendingPickups: FactoryPickupOrder[];
  totalProduced: number;
  totalSoldRevenue: number;
  logs: FactoryLogEntry[];
}

export type ShopCatalogId =
  | 'desa_alfamart'
  | 'desa_indomaret'
  | 'desa_pertashop_bengkel'
  | 'desa_pasar_kuliner'
  | 'desa_angkringan_mbah_karyo'
  | 'desa_puskesmas'
  | 'desa_agen_brilink'
  | 'desa_balai_desa'
  | 'desa_masjid_agung'
  | 'desa_toko_bangunan'
  | 'house_kitchen'
  | 'jateng_jatim_gerbang_tol';

export type ShopItemCategory =
  | 'food'
  | 'drink'
  | 'fuel'
  | 'service'
  | 'medicine'
  | 'topup'
  | 'material'
  | 'prayer'
  | 'toll'
  | 'permit'
  | 'gear'
  | 'bill';

export interface ShopItemEffects {
  energy?: number;
  hunger?: number;
  thirst?: number;
  health?: number;
  hygiene?: number;
  mood?: number;
  truckFuel?: number;
  truckCondition?: number;
  truckWashCleanliness?: number;
  truckOilHealth?: number;
  eTollAdd?: number;
  kasToOwner?: number;
  ownerToKas?: number;
  permitGrant?: boolean;
  materialTriplek?: number;
  rainCoat?: boolean;
  prayerMark?: boolean;
  plnTokenAdd?: number;
  pdamPay?: boolean;
  internetPay?: boolean;
}

export interface ShopItemSpec {
  id: string;
  name: string;
  desc: string;
  price: number;
  category: ShopItemCategory;
  effects: ShopItemEffects;
  usableInBag?: boolean;
  soundType?: 'click' | 'water' | 'coin' | 'engine';
}

export interface ShopCatalogSpec {
  id: ShopCatalogId;
  title: string;
  subtitle: string;
  badge: string;
  accentColor: 'red' | 'blue' | 'rose' | 'amber' | 'teal' | 'emerald' | 'sky' | 'indigo';
  items: ShopItemSpec[];
}

export interface LifeSimState {
  energy: number;
  hunger: number;
  thirst: number;
  health: number;
  hygiene: number;
  mood: number;
  truckFuel: number;
  truckCondition: number;
  truckWashCleanliness: number;
  truckOilHealth: number;
  truckKmDriven: number;
  eTollBalance: number;
  inventory: Record<string, number>;
  tolPassCount: number;
  permitActive: boolean;
  triplekStock: number;
  hasRaincoat: boolean;
  sholatTodayCount: number;
  plnTokenPct: number;
  pdamActive: boolean;
  internetActive: boolean;
  lastBillPaidDay: number;
}

export interface Ets2CityNode {
  id: string;
  name: string;
  shortName: string;
  province: 'Jateng' | 'Jatim' | 'Markas' | 'Batas';
  x: number;
  z: number;
  yaw: number;
  platePrefix: string;
  distanceKm: number;
  tollRoute: string;
  tollFare: number;
  description: string;
  venueSlotIndex?: 0 | 1 | 2 | 3;
  shopId?: ShopCatalogId;
}

