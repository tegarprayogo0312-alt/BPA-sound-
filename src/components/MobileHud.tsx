import React, { useEffect, useRef, useState } from 'react';
import {
  Sliders,
  Server,
  Volume2,
  VolumeX,
  Hand,
  Eye,
  ChevronDown,
  ChevronUp,
  Compass,
  Image as ImageIcon,
  ArrowUpCircle,
  Sun,
  Moon,
  CloudRain,
  Sunrise,
  Sunset,
  Cloud,
  Upload,
  Music,
  Sparkles,
  Box,
  Plus,
  Trash2,
  RotateCw,
  Copy,
  RotateCcw,
  Move,
  X,
  GripHorizontal,
  Minimize2,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Truck,
  Flame,
  Coffee,
  Lightbulb,
  Camera,
  LogOut,
  LayoutGrid,
  Radio,
  MapPin,
  Clock,
  Zap,
  Play,
  Pause,
  Square,
  Folder,
  FolderOpen,
  Speaker,
  Undo2,
  Save,
  Check,
  Share2,
  CloudUpload,
  LogIn,
  Wind,
  DoorOpen,
  DoorClosed,
  Wrench,
  Users,
  Wallet,
  Factory,
  ArrowUpDown,
  Download,
  Map as MapIcon,
  Calendar,
  Coins,
  Navigation,
  Backpack,
  SkipBack,
  SkipForward,
  Gauge,
} from 'lucide-react';
import { PWAInstallButton, PromoGalleryModal } from './PwaControls';
import { BUILD_FOOTER_LABEL, EDITION_TAG, IS_V10_EDITION } from '../config/appEdition';
import {
  ActiveRentalJob,
  AudioEffectsState,
  AudioSourceMode,
  CableConnection,
  CameraPresetId,
  CekSoundPattern,
  Dlss5Mode,
  DmxLightingState,
  DmxShowMode,
  Ets2CityNode,
  FactoryShiftId,
  GraphicsProfile,
  HoveredInteractable,
  LifeSimState,
  MixerChannel,
  Mp3TrackState,
  PowerGridTelemetry,
  ShopCatalogId,
  SpeakerBoxItem,
  SpeakerBoxType,
  StageVideoUiState,
  StudioSwitchesState,
  TargetFpsCap,
  TimeOfDayMode,
  VideotronVideoFitMode,
  WeatherMode,
} from '../types/sound';
import {
  JOB_VENUE_SLOTS,
  TRUCK_FLEET_SPECS,
  formatRupiah,
  getRevenueTierInfo,
  getSimDayInfo,
} from '../data/crewRoster';
import { ETS2_JATENG_JATIM_CITIES } from '../data/lifeAndMapData';
import { soundEngine } from '../audio/SoundEngine';

interface MobileHudProps {
  playerZone: string;
  isOnStage: boolean;
  hovered: HoveredInteractable | null;
  heldCable: CableConnection | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  isCekSound?: boolean;
  onToggleCekSound?: () => void;
  sourceMode: AudioSourceMode;
  onChangeSource: (mode: AudioSourceMode) => void;
  onOpenMixer: () => void;
  onOpenRack: () => void;
  onTriggerInteract: () => void;
  onToggleStageClimb: () => void;
  onSelectPreset: (preset: CameraPresetId) => void;
  onJoystickMove: (dx: number, dy: number) => void;
  selectedChannel: MixerChannel;
  onQuickFaderChange: (val: number) => void;
  showRefPhoto: boolean;
  onToggleRefPhoto: () => void;
  timeOfDay: TimeOfDayMode;
  onChangeTimeOfDay: (mode: TimeOfDayMode) => void;
  autoTime?: boolean;
  onToggleAutoTime?: () => void;
  weather: WeatherMode;
  onChangeWeather: (mode: WeatherMode) => void;
  autoWeather?: boolean;
  onToggleAutoWeather?: () => void;
  clockLabel?: string;
  mp3State: Mp3TrackState;
  onUploadMp3: (file: File) => void;
  onUploadMp3Files?: (files: FileList | File[]) => void;
  onNextMp3?: () => void;
  onPrevMp3?: () => void;
  onSeekMp3?: (sec: number) => void;
  onStopMp3?: () => void;
  audioFx: AudioEffectsState;
  onUpdateAudioFx: (patch: Partial<AudioEffectsState>) => void;
  // Speaker Box Editor props
  selectedBox: SpeakerBoxItem | null;
  isCarryingBox?: boolean;
  onToggleCarryBox?: () => void;
  moveWholeRack?: boolean;
  onToggleMoveWholeRack?: () => void;
  onSelectBox: (id: string | null) => void;
  onMoveSelectedBox: (dx: number, dy: number, dz: number) => void;
  onRotateSelectedBox: () => void;
  onStraightenSelectedBox?: () => void;
  onScaleSelectedBox: (scaleFactor: number) => void;
  onDuplicateSelectedBox: () => void;
  onDeleteSelectedBox: () => void;
  onAddSpeakerBox: (type: SpeakerBoxType, side: 'left' | 'right' | 'stage') => void;
  onResetSpeakerBoxes: () => void;
  onClearOrkesInstruments?: () => void;
  onClearStageAmps?: () => void;
  onApplyOrkesPhotoPreset?: () => void;
  backupCount?: number;
  savedCustomCount?: number;
  onRestorePreviousBoxes?: () => void;
  onSaveCustomLayout?: () => void;
  onLoadCustomLayout?: () => void;
  onGetExportLayoutCode?: () => string;
  onImportLayoutCode?: (raw: string) => boolean;
  orkesCounts?: Partial<Record<SpeakerBoxType, number>>;
  totalBoxesCount: number;
  // Tukang Sound & Truck Driving props
  isSmoking: boolean;
  onToggleSmoking: () => void;
  onPuffCigarette: () => void;
  onSipCoffee: () => void;
  isDrivingTruck: boolean;
  onToggleDriveTruck: () => void;
  truckCamMode: 'cabin' | 'chase';
  onToggleTruckCamMode: () => void;
  truckHeadlightsOn: boolean;
  onToggleTruckHeadlights: () => void;
  onTruckHorn: () => void;
  onTruckDriveControl: (throttle: number, steer: number) => void;
  truckCargoCount?: number;
  truckTarpOpen?: boolean;
  truckRearDoorOpen?: boolean;
  onLoadBoxToTruck?: () => void;
  onUnloadBoxFromTruck?: () => void;
  onToggleTruckTarp?: (truckId?: string) => void;
  onToggleTruckRearDoor?: (truckId?: string) => void;
  onUnloadAllFromTruck?: (truckId?: string) => void;
  gensetPowerOn?: boolean;
  onToggleGensetPower?: () => void;
  gensetAudioEnabled?: boolean;
  onToggleGensetAudio?: () => void;
  ambientAudioEnabled?: boolean;
  onToggleAmbientAudio?: () => void;
  gudangDoorOpen?: boolean;
  onToggleGudangDoor?: () => void;
  studioDoorOpen?: boolean;
  onToggleStudioDoor?: () => void;
  onOpenWorkshop?: (focusTargetId?: string) => void;
  faultyEquipmentCount?: number;
  onOpenCrewPayroll?: (personId?: string | null) => void;
  unpaidCrewCount?: number;
  kasSaldo?: number;
  simDay?: number;
  simMonth?: number;
  ownerBalance?: number;
  totalGrossRevenue?: number;
  completedJobCount?: number;
  activeRentalJob?: ActiveRentalJob | null;
  activeRentalJobs?: ActiveRentalJob[];
  onWarpToVenueSlot?: (slotIndex: 0 | 1 | 2 | 3) => void;
  onTeleportToCoords?: (x: number, z: number, yaw?: number) => void;
  getMapLiveSnapshot?: () => {
    playerX: number;
    playerZ: number;
    playerYaw: number;
    trucks: { id: string; name: string; x: number; z: number; rotY: number }[];
    gensets: { id: string; name: string; x: number; z: number }[];
  };
  onAdvanceSimDay?: () => void;
  onOpenFactory?: () => void;
  activeFactoryShift?: FactoryShiftId | 'all';
  factoryDoorOpen?: boolean;
  onToggleFactoryDoor?: () => void;
  factoryLiftFloor?: 1 | 2 | 3;
  onSelectFactoryLiftFloor?: (floor: 1 | 2 | 3) => void;
  factoryStockTotal?: number;
  powerGrid?: PowerGridTelemetry;
  onResetMcb?: () => void;
  cloudUserEmail?: string | null;
  isCloudOwner?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  cloudRevision?: number | null;
  cloudErrorMsg?: string | null;
  onCloudSignIn?: () => void;
  onCloudSignOut?: () => void;
  onSyncLayoutToCloud?: (publishPublic: boolean) => void;
  graphicsProfile?: GraphicsProfile;
  onChangeGraphicsProfile?: (profile: GraphicsProfile) => void;
  dlssMode?: Dlss5Mode;
  onChangeDlssMode?: (mode: Dlss5Mode) => void;
  targetFps?: TargetFpsCap;
  onChangeTargetFps?: (fps: TargetFpsCap) => void;
  cinemaMode?: boolean;
  onToggleCinemaMode?: () => void;
  // V20 Super Premium Stage FX & Pro Controls
  dmxState?: DmxLightingState;
  onUpdateDmxState?: (patch: Partial<DmxLightingState>) => void;
  onTriggerCo2Burst?: () => void;
  onTriggerPyroBurst?: () => void;
  cekPattern?: CekSoundPattern;
  onChangeCekPattern?: (pattern: CekSoundPattern) => void;
  onApplyV20MegaStagePreset?: () => void;
  stageVideoState?: StageVideoUiState;
  onPickStageVideo?: () => void;
  onToggleStageVideoPlay?: () => void;
  onToggleStageVideoMute?: () => void;
  onSetStageVideoFitMode?: (mode: VideotronVideoFitMode) => void;
  onClearStageVideo?: () => void;
  studioSwitches?: StudioSwitchesState;
  onToggleStudioSwitch?: (switchKey: string) => void;
  studioGearMoveMode?: boolean;
  onToggleStudioGearMoveMode?: () => void;
  onJumpStudioCamera?: (view: 'cam1' | 'cam2' | 'lighting' | 'switchboard') => void;
  lifeSim?: LifeSimState;
  activeGpsCityId?: string;
  gpsDistanceM?: number;
  truckSpeedKmh?: number;
  onOpenLifeModal?: (shopId?: ShopCatalogId | null, tab?: 'shop' | 'bag' | 'bills' | 'gps') => void;
  onSetGpsCity?: (city: Ets2CityNode) => void;
  onTollFastTravelCity?: (city: Ets2CityNode) => void;
  onExportFullBackup?: () => void;
  onImportFullBackup?: (file: File) => void;
  onOpenV40Hub?: (tab?: 'branding' | 'battle' | 'multiplayer' | 'leaderboard' | 'audio') => void;
  soundBrandName?: string;
  onPlayBasuriQuick?: () => void;
  onPlayAirBrakeQuick?: () => void;
  activeBattleRunning?: boolean;
  activeRoomCode?: string | null;
}

type GearFolderId = 'instruments' | 'stage_amps' | 'gudang_bpa' | 'speakers' | 'power_rig';

interface GearFolderItem {
  type: SpeakerBoxType;
  side: 'left' | 'right' | 'stage';
  label: string;
}

const GEAR_FOLDERS: {
  id: GearFolderId;
  title: string;
  badge: string;
  items: GearFolderItem[];
}[] = [
  {
    id: 'instruments',
    title: 'Alat Musik Orkes',
    badge: 'Tanpa Mic',
    items: [
      { type: 'orkes_kendang_drum', side: 'stage', label: 'Kendang & Drum BPA' },
      { type: 'orkes_korg_pa700', side: 'stage', label: 'Keyboard KORG Pa700' },
      { type: 'orkes_tamborin_simbal', side: 'stage', label: 'Tamborin & Simbal' },
      { type: 'orkes_suling_bag', side: 'stage', label: 'Tas & Suling Bambu' },
      { type: 'orkes_gitar_sunburst', side: 'stage', label: 'Gitar Sunburst' },
      { type: 'orkes_gitar_bass', side: 'stage', label: 'Gitar Bass Hitam' },
      { type: 'orkes_gitar_merah', side: 'stage', label: 'Gitar Lead Merah' },
    ],
  },
  {
    id: 'stage_amps',
    title: 'Ampli Panggung',
    badge: '7 Unit Asli',
    items: [
      { type: 'amp_combo_peavey_kb', side: 'stage', label: 'Peavey KB/A Horn' },
      { type: 'amp_combo_peavey_6505', side: 'stage', label: 'Peavey 6505+' },
      { type: 'amp_combo_marshall', side: 'stage', label: 'Marshall MG100DFX' },
      { type: 'amp_combo_laney_rb2', side: 'stage', label: 'Laney RB2 Bass' },
      { type: 'amp_combo_ashley_fs20', side: 'stage', label: 'Ashley FS-20' },
      { type: 'amp_combo_yamaha_kb300', side: 'stage', label: 'Yamaha KB300' },
      { type: 'amp_combo_mackie_thump15', side: 'stage', label: 'Mackie Thump15' },
    ],
  },
  {
    id: 'gudang_bpa',
    title: 'Stok Gudang BPA',
    badge: 'Line Array, d&b & Combo',
    items: [
      { type: 'dnb_sub', side: 'left', label: 'd&b SL-SUB / B22' },
      { type: 'dnb_line_array', side: 'left', label: 'd&b GSL8 Line Array' },
      { type: 'dnb_amp_rack', side: 'left', label: 'd&b Rack 3x D80 Amp' },
      { type: 'bpa_line_array_sub', side: 'left', label: 'Line Array Sub [BPA]' },
      { type: 'bpa_line_array_top', side: 'left', label: 'Line Array Top [BPA]' },
      { type: 'bpa_peavey_kb300', side: 'left', label: 'Peavey KB300 [BPA]' },
      { type: 'bpa_combo_6505', side: 'left', label: 'Peavey 6505+ [BPA]' },
      { type: 'bpa_combo_marshall', side: 'left', label: 'Marshall MG100 [BPA]' },
      { type: 'bpa_combo_laney', side: 'left', label: 'Laney RB2 [BPA]' },
      { type: 'bpa_combo_ashley', side: 'left', label: 'Ashley FS-20 [BPA]' },
      { type: 'bpa_combo_yamaha', side: 'left', label: 'Yamaha KB300 [BPA]' },
      { type: 'bpa_combo_mackie', side: 'left', label: 'Mackie Thump15 [BPA]' },
    ],
  },
  {
    id: 'speakers',
    title: 'Speaker & FOH',
    badge: 'PA System',
    items: [
      { type: 'side_fill', side: 'stage', label: 'Side-Fill [BPA]' },
      { type: 'bpa_top', side: 'stage', label: 'Box Top [BPA] 2x12"' },
      { type: 'bpa_sub', side: 'stage', label: 'Box Sub [BPA] 2x18"' },
      { type: 'monitor_wedge', side: 'stage', label: 'Monitor Vokal' },
      { type: 'sub_double', side: 'left', label: 'Subwoofer Kiri' },
      { type: 'sub_double', side: 'right', label: 'Subwoofer Kanan' },
      { type: 'low_mid', side: 'left', label: 'Box Low-Mid' },
      { type: 'mid_bass_wbin', side: 'left', label: 'Box W-Bin Mid' },
      { type: 'high_horn_top', side: 'right', label: 'Horn High-Top' },
    ],
  },
  {
    id: 'power_rig',
    title: 'Power, Rack & Rigging',
    badge: 'FOH & Kru',
    items: [
      { type: 'sound_truck', side: 'left', label: 'Truk [BPA BANGTO]' },
      { type: 'power_genset', side: 'right', label: 'Genset 150kVA' },
      { type: 'power_amp_rack', side: 'right', label: 'Rak Power Lengkap' },
      { type: 'amp_crest_9200', side: 'right', label: 'Crest Pro 9200' },
      { type: 'amp_crown_5002vz', side: 'right', label: 'Crown 5002VZ' },
      { type: 'amp_crown_5000vz', side: 'right', label: 'Crown 5000VZ' },
      { type: 'amp_crown_3600vz', side: 'right', label: 'Crown 3600VZ' },
      { type: 'amp_crown_2400', side: 'right', label: 'Crown 2400' },
      { type: 'acc_rack', side: 'right', label: 'Rak ACC Klark' },
      { type: 'power_distro', side: 'right', label: 'Distro Listrik' },
      { type: 'flightcase_crew', side: 'left', label: 'Hardcase Kru' },
      { type: 'tent_pole_cagak', side: 'left', label: 'Cagak Tenda' },
    ],
  },
];

export const MobileHud: React.FC<MobileHudProps> = ({
  playerZone,
  isOnStage,
  hovered,
  isPlaying,
  onTogglePlay,
  isCekSound = false,
  onToggleCekSound,
  onChangeSource,
  onOpenMixer,
  onOpenRack,
  onTriggerInteract,
  onToggleStageClimb,
  onSelectPreset,
  onJoystickMove,
  selectedChannel,
  onQuickFaderChange,
  showRefPhoto,
  onToggleRefPhoto,
  timeOfDay,
  onChangeTimeOfDay,
  autoTime = false,
  onToggleAutoTime,
  weather,
  onChangeWeather,
  autoWeather = false,
  onToggleAutoWeather,
  clockLabel = '',
  mp3State,
  onUploadMp3,
  onUploadMp3Files,
  onNextMp3,
  onPrevMp3,
  onSeekMp3,
  onStopMp3,
  audioFx,
  onUpdateAudioFx,
  selectedBox,
  isCarryingBox = false,
  onToggleCarryBox,
  moveWholeRack = true,
  onToggleMoveWholeRack,
  onSelectBox,
  onMoveSelectedBox,
  onRotateSelectedBox,
  onStraightenSelectedBox,
  onScaleSelectedBox,
  onDuplicateSelectedBox,
  onDeleteSelectedBox,
  onAddSpeakerBox,
  onResetSpeakerBoxes,
  onClearOrkesInstruments,
  onClearStageAmps,
  onApplyOrkesPhotoPreset,
  backupCount = 0,
  savedCustomCount = 0,
  onRestorePreviousBoxes,
  onSaveCustomLayout,
  onLoadCustomLayout,
  onGetExportLayoutCode,
  onImportLayoutCode,
  orkesCounts = {},
  totalBoxesCount,
  isSmoking,
  onToggleSmoking,
  onPuffCigarette,
  onSipCoffee,
  isDrivingTruck,
  onToggleDriveTruck,
  truckCamMode,
  onToggleTruckCamMode,
  truckHeadlightsOn,
  onToggleTruckHeadlights,
  onTruckHorn,
  onTruckDriveControl,
  truckCargoCount = 0,
  truckTarpOpen = false,
  truckRearDoorOpen = false,
  onLoadBoxToTruck,
  onUnloadBoxFromTruck,
  onToggleTruckTarp,
  onToggleTruckRearDoor,
  onUnloadAllFromTruck,
  gensetPowerOn = true,
  onToggleGensetPower,
  gensetAudioEnabled = true,
  onToggleGensetAudio,
  ambientAudioEnabled = true,
  onToggleAmbientAudio,
  gudangDoorOpen = true,
  onToggleGudangDoor,
  studioDoorOpen = true,
  onToggleStudioDoor,
  onOpenWorkshop,
  faultyEquipmentCount = 0,
  onOpenCrewPayroll,
  unpaidCrewCount = 0,
  kasSaldo = 25_000_000,
  simDay = 1,
  simMonth = 1,
  ownerBalance = 5_000_000,
  totalGrossRevenue = 0,
  completedJobCount = 0,
  activeRentalJob = null,
  activeRentalJobs = [],
  onWarpToVenueSlot,
  onTeleportToCoords,
  getMapLiveSnapshot,
  onAdvanceSimDay,
  onOpenFactory,
  activeFactoryShift = 1,
  factoryDoorOpen = true,
  onToggleFactoryDoor,
  factoryLiftFloor = 1,
  onSelectFactoryLiftFloor,
  factoryStockTotal = 0,
  powerGrid,
  onResetMcb,
  cloudUserEmail = null,
  isCloudOwner = false,
  cloudSyncStatus = 'idle',
  cloudRevision = null,
  cloudErrorMsg = null,
  onCloudSignIn,
  onCloudSignOut,
  onSyncLayoutToCloud,
  graphicsProfile = 'auto',
  onChangeGraphicsProfile,
  dlssMode = 'auto',
  onChangeDlssMode,
  targetFps = 60,
  onChangeTargetFps,
  onToggleCinemaMode,
  dmxState,
  onUpdateDmxState,
  onTriggerCo2Burst,
  onTriggerPyroBurst,
  cekPattern = 'battle_bass',
  onChangeCekPattern,
  onApplyV20MegaStagePreset,
  stageVideoState,
  onPickStageVideo,
  onToggleStageVideoPlay,
  onToggleStageVideoMute,
  onSetStageVideoFitMode,
  onClearStageVideo,
  studioSwitches,
  onToggleStudioSwitch,
  studioGearMoveMode = false,
  onToggleStudioGearMoveMode,
  onJumpStudioCamera,
  lifeSim,
  activeGpsCityId = 'solo_alun',
  gpsDistanceM = 0,
  truckSpeedKmh = 0,
  onOpenLifeModal,
  onSetGpsCity,
  onTollFastTravelCity,
  onExportFullBackup,
  onImportFullBackup,
  onOpenV40Hub,
  soundBrandName,
  onPlayBasuriQuick,
  onPlayAirBrakeQuick,
  activeBattleRunning = false,
  activeRoomCode = null,
}) => {
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('bpa_sim_v3_hud');
      if (!raw) return true;
      const parsed = JSON.parse(raw) as { hudCollapsed?: boolean };
      return parsed.hudCollapsed ?? true;
    } catch {
      return true;
    }
  });
  const [boxBuilderOpen, setBoxBuilderOpen] = useState(false);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [activeMenuFolder, setActiveMenuFolder] = useState<GearFolderId | null>('stage_amps');
  const [activeBoxFolder, setActiveBoxFolder] = useState<GearFolderId | 'all'>('stage_amps');
  const [justSavedLayout, setJustSavedLayout] = useState(false);
  const [justRestoredLayout, setJustRestoredLayout] = useState(false);
  const [layoutCodeModalOpen, setLayoutCodeModalOpen] = useState(false);
  const [exportedCodeText, setExportedCodeText] = useState('');
  const [importCodeText, setImportCodeText] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [mp3PillMinimized, setMp3PillMinimized] = useState(false);
  const [crewPillMinimized, setCrewPillMinimized] = useState(false);
  const exportTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Draggable & Resizable state for "Edit Box Terpilih" floating Android panel
  const [panelOffset, setPanelOffset] = useState({ x: 0, y: 0 });
  const [panelSizeMode, setPanelSizeMode] = useState<'mini' | 'normal' | 'large'>(() => {
    try {
      const raw = localStorage.getItem('bpa_sim_v3_hud');
      if (!raw) return 'normal';
      const parsed = JSON.parse(raw) as { panelSizeMode?: 'mini' | 'normal' | 'large' };
      return parsed.panelSizeMode ?? 'normal';
    } catch {
      return 'normal';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        'bpa_sim_v3_hud',
        JSON.stringify({ hudCollapsed, panelSizeMode })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [hudCollapsed, panelSizeMode]);
  const panelDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const mp3InputRef = useRef<HTMLInputElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [mapClickMode, setMapClickMode] = useState<'teleport' | 'gps'>('teleport');
  const [mapSnap, setMapSnap] = useState<{
    playerX: number;
    playerZ: number;
    playerYaw: number;
    trucks: { id: string; name: string; x: number; z: number; rotY: number }[];
    gensets: { id: string; name: string; x: number; z: number }[];
  } | null>(null);
  const joyTouchId = useRef<number | null>(null);

  useEffect(() => {
    if (!fullMapOpen || !getMapLiveSnapshot) return;
    setMapSnap(getMapLiveSnapshot());
    const id = window.setInterval(() => {
      setMapSnap(getMapLiveSnapshot());
    }, 320);
    return () => window.clearInterval(id);
  }, [fullMapOpen, getMapLiveSnapshot]);

  const dayInfo = getSimDayInfo(simDay, simMonth);
  const revTier = getRevenueTierInfo(totalGrossRevenue);

  const updateStick = (clientX: number, clientY: number) => {
    if (!joyBaseRef.current) return;
    const rect = joyBaseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setJoyKnob({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    joyTouchId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const showBoxToolbar = boxBuilderOpen || selectedBox !== null;

  const uiScaleValue =
    panelSizeMode === 'mini' ? 0.85 : panelSizeMode === 'large' ? 1.12 : 1.0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Hidden MP3 File Picker (supports single or multi-file playlist queue) */}
      <input
        ref={mp3InputRef}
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

      {/* TOP BAR CONTRACT: 3 Clean Zones — Responsive Anti-Clip on Mobile Landscape & Desktop */}
      <header className="pointer-events-auto flex items-center justify-between gap-1.5 sm:gap-2 border-b border-amber-200/12 bg-[#080a0f]/94 shadow-[0_6px_28px_rgba(0,0,0,0.55)] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pt-[max(0.35rem,env(safe-area-inset-top))] pb-1.5 overflow-hidden">
        {/* Zone 1: Brand Title (clean 1-line wordmark without cramped pill clutter) */}
        <div className="flex items-center gap-1.5 shrink-0 min-w-0">
          <img
            src="/bpa-uptodown-icon-512.png"
            alt="BPA Icon"
            className="h-5 w-5 rounded border border-amber-300/75 object-cover shrink-0 shadow-[0_0_10px_rgba(245,158,11,0.28)]"
          />
          <span className="font-display text-[11px] sm:text-xs font-bold tracking-[0.06em] text-amber-300 whitespace-nowrap">
            BPA SOUND
            <span className="hidden 2xl:inline"> SIMULATOR</span>
          </span>
          <span className="rounded border border-amber-400/50 bg-amber-400/15 px-1 py-0.2 font-mono-tech text-[9px] font-extrabold text-amber-300 shrink-0">
            {EDITION_TAG}
          </span>
          <span className="hidden 2xl:inline text-zinc-600">·</span>
          <span className="hidden 2xl:inline font-mono-tech text-[10px] text-zinc-300/90 whitespace-nowrap truncate max-w-[180px]">
            {playerZone}
          </span>
        </div>

        {/* Zone 2: Clean Single-Line Viewpoint Navigation Links — zero clipping at 1280px & above */}
        <nav className="hidden xl:flex flex-1 min-w-0 items-center justify-center gap-2.5 2xl:gap-3.5 px-2 text-xs font-medium text-zinc-300/90 overflow-hidden">
          {(
            [
              { id: 'foh', label: 'FOH', full: 'Kamera FOH', alwaysXl: true },
              { id: 'mixer', label: 'Mixer', full: 'Meja Mixer', alwaysXl: true },
              { id: 'rack', label: 'Rack', full: 'Rack & Kabel', alwaysXl: true },
              { id: 'stack_l', label: 'Stack L', full: 'Stack Kiri', alwaysXl: true },
              { id: 'stack_r', label: 'Stack R', full: 'Stack Kanan', alwaysXl: true },
              { id: 'stage', label: 'Panggung', full: 'Panggung', alwaysXl: true },
              { id: 'drone_show', label: 'Studio', full: 'Sudut Studio', alwaysXl: false },
              { id: 'truck_genset', label: 'Truk', full: 'Truk & Genset', alwaysXl: true },
              { id: 'markas_bpa', label: 'Markas', full: 'Markas & Gudang', alwaysXl: true },
              { id: 'pabrik_bpa', label: 'Arena Job', full: 'Lokasi Job Kru', alwaysXl: false },
              { id: 'rumah_bangto', label: 'Rumah', full: 'Dalam Rumah', alwaysXl: false },
            ] as { id: CameraPresetId; label: string; full: string; alwaysXl: boolean }[]
          ).map((p) => (
            <button
              key={p.id}
              onClick={() => onSelectPreset(p.id)}
              className={`${p.alwaysXl ? 'inline-flex' : 'hidden 2xl:inline-flex'} hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 py-0.5`}
            >
              <span className="2xl:hidden">{p.label}</span>
              <span className="hidden 2xl:inline">{p.full}</span>
            </button>
          ))}
        </nav>

        {/* Zone 3: Compact Scroll-Safe Action Strip — PUTAR MP3 Always 100% Visible */}
        <div className="flex items-center justify-end gap-1 sm:gap-1.5 min-w-0 shrink overflow-x-auto no-scrollbar">
          {onChangeGraphicsProfile && (
            <button
              onClick={() => {
                const cycleOrder: GraphicsProfile[] = ['auto', 'ultra', 'high', 'medium', 'low'];
                const curIdx = cycleOrder.indexOf(
                  graphicsProfile === 'balanced'
                    ? 'low'
                    : graphicsProfile === 'cinematic'
                      ? 'ultra'
                      : graphicsProfile
                );
                const next = cycleOrder[(curIdx + 1) % cycleOrder.length];
                onChangeGraphicsProfile(next);
              }}
              className={`flex items-center gap-1 rounded-lg border px-1.5 sm:px-2 py-1 font-mono-tech text-[9.5px] sm:text-[10px] font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                graphicsProfile === 'ultra' || graphicsProfile === 'cinematic'
                  ? 'border-amber-300/60 bg-amber-500/18 text-amber-200 hover:bg-amber-500/30'
                  : graphicsProfile === 'high' || graphicsProfile === 'auto'
                    ? 'border-sky-400/45 bg-sky-950/55 text-sky-200 hover:bg-sky-900/65'
                    : graphicsProfile === 'medium'
                      ? 'border-emerald-400/45 bg-emerald-950/55 text-emerald-200 hover:bg-emerald-900/65'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
              title="Grafis Real-Life Ultra HD + Super-Res Otomatis (Auto / Ultra / High / Med / Hemat)"
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">
                {graphicsProfile === 'ultra' || graphicsProfile === 'cinematic'
                  ? 'ULTRA HD'
                  : graphicsProfile === 'high'
                    ? 'HIGH'
                    : graphicsProfile === 'medium'
                      ? 'MED'
                      : graphicsProfile === 'auto'
                        ? 'AUTO HD'
                        : 'HEMAT'}
              </span>
            </button>
          )}

          {onToggleCinemaMode && (
            <button
              onClick={onToggleCinemaMode}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-1.5 sm:px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-amber-300/60 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
              title="Mode Sinematik (Sembunyikan HUD untuk Tampilan Realistis Penuh)"
            >
              <Camera className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden 2xl:inline">Bersih</span>
            </button>
          )}

          {onOpenCrewPayroll && (
            <button
              onClick={() => onOpenCrewPayroll(null)}
              className="flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-950/55 px-1.5 sm:px-2 py-1 font-mono-tech text-[10px] font-semibold text-emerald-200 hover:bg-emerald-900/70 transition-colors whitespace-nowrap shrink-0"
              title={`${dayInfo.weekdayName} H${simDay} (${dayInfo.dayTypeLabel}) · Total Pendapatan ${formatRupiah(totalGrossRevenue)} · ${revTier.tierName}`}
            >
              <Calendar className="h-3 w-3 text-amber-300 shrink-0 hidden sm:inline" />
              <span className="tabular-nums">
                {dayInfo.weekdayShort} H{simDay}
              </span>
              <span className="text-emerald-500/70">·</span>
              <span className="text-amber-300 tabular-nums">
                {(totalGrossRevenue / 1_000_000).toFixed(1)}Jt
              </span>
            </button>
          )}

          {lifeSim && onOpenLifeModal && (
            <button
              onClick={() => onOpenLifeModal(null, 'bag')}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 font-mono-tech text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                lifeSim.energy < 25 || lifeSim.hunger < 25 || lifeSim.thirst < 25 || lifeSim.health < 35
                  ? 'border-rose-500/80 bg-rose-950/70 text-rose-200 hover:bg-rose-500 hover:text-zinc-950'
                  : 'border-amber-400/45 bg-amber-950/60 text-amber-200 hover:bg-amber-400 hover:text-zinc-950'
              }`}
              title={`Energi ${Math.round(lifeSim.energy)}% · Kenyang ${Math.round(lifeSim.hunger)}% · Haus ${Math.round(lifeSim.thirst)}% · Mood ${Math.round(lifeSim.mood ?? 80)}% · Solar ${Math.round(lifeSim.truckFuel)}%`}
            >
              <Backpack className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">
                {Math.round(lifeSim.energy)}% · {Math.round(lifeSim.hunger)}% · {Math.round(lifeSim.mood ?? 80)}%
              </span>
            </button>
          )}

          <button
            onClick={() => setFullMapOpen(true)}
            className="flex items-center gap-1 rounded-lg border border-sky-400/45 bg-sky-950/60 px-2 py-1 text-[10.5px] sm:text-[11px] font-semibold text-sky-200 hover:bg-sky-400 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
            title="Buka Peta Full Map Jateng–Jatim & Teleport"
          >
            <MapIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Peta</span>
          </button>

          {onOpenV40Hub && (
            <button
              onClick={() => onOpenV40Hub(activeBattleRunning ? 'battle' : activeRoomCode ? 'multiplayer' : 'branding')}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] sm:text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                activeBattleRunning
                  ? 'border-rose-400 bg-rose-600 text-white'
                  : activeRoomCode
                    ? 'border-emerald-400 bg-emerald-600 text-zinc-950'
                    : 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500 hover:text-zinc-950'
              }`}
              title={soundBrandName ? `V40 Hub · ${soundBrandName}` : 'Buka Menu V40 (Branding, Battle, Multiplayer, Basuri)'}
            >
              <span>{activeRoomCode ? `HT:${activeRoomCode}` : activeBattleRunning ? 'BATTLE' : 'V40'}</span>
            </button>
          )}

          <PWAInstallButton compact />

          {powerGrid && (
            <button
              onClick={powerGrid.mcbTripped ? () => onResetMcb?.() : onOpenRack}
              className={`hidden xl:flex items-center gap-1 rounded-lg border px-2 py-1 font-mono-tech text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                powerGrid.mcbTripped
                  ? 'border-red-500 bg-red-600 text-white'
                  : powerGrid.protectCount > 0 || powerGrid.overloadWarning
                  ? 'border-amber-500/80 bg-amber-950/70 text-amber-300'
                  : 'border-white/12 bg-zinc-900/90 text-emerald-400 hover:bg-zinc-800'
              }`}
              title="Voltase Techcron AC-802A & Beban Daya Genset"
            >
              <Zap className="h-3 w-3 shrink-0" />
              <span>
                {powerGrid.mcbTripped
                  ? 'MCB TRIP'
                  : `${Math.round(powerGrid.voltage)}V · ${(powerGrid.loadWatts / 1000).toFixed(1)}kW`}
              </span>
            </button>
          )}

          <button
            onClick={onToggleRefPhoto}
            className={`hidden xl:flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              showRefPhoto
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-white/12 bg-zinc-900/90 text-zinc-300 hover:bg-zinc-800'
            }`}
            title="Foto Referensi Asli"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span className="hidden 2xl:inline">Foto Asli</span>
          </button>

          <button
            onClick={() => {
              soundEngine.primeHardwareAudioOnGesture();
              soundEngine.unlock().catch(() => {});
              if (!mp3State.isLoaded) {
                mp3InputRef.current?.click();
              } else {
                onTogglePlay();
              }
            }}
            className={`flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[10.5px] sm:text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_12px_rgba(245,158,11,0.28)] ${
              mp3State.isPlaying && mp3State.isLoaded
                ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                : 'bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 hover:from-amber-300 hover:to-amber-400'
            }`}
          >
            {!mp3State.isLoaded ? (
              <>
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span>MP3</span>
              </>
            ) : mp3State.isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current shrink-0" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                <span>PUTAR</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* COMPACT TOP-LEFT CREW PROGRESS STRIP (Tucked in corner so center stage stays 100% clear) */}
      {(() => {
        const liveJob = activeRentalJobs[0] ?? activeRentalJob;
        if (!liveJob || isDrivingTruck) return null;
        const totalGear = Math.max(1, liveJob.gearIds.length);
        let stepText = '';
        let pct = 0;
        const slotInfo = JOB_VENUE_SLOTS[liveJob.venueSlotIndex];
        const cityShort = liveJob.cityName ?? slotInfo?.shortCity ?? `Arena #${liveJob.venueSlotIndex + 1}`;
        const distTag = liveJob.distanceKm ?? slotInfo?.distanceKm;
        if (liveJob.phase === 'loading') {
          stepText = `Muat Truk (${liveJob.loadedCount}/${totalGear})`;
          pct = Math.round((liveJob.loadedCount / totalGear) * 100);
        } else if (liveJob.phase === 'transit_to_site') {
          stepText = `Konvoi ${cityShort}${distTag ? ` (${distTag}km)` : ''}`;
          pct = Math.min(100, Math.round(((liveJob.stepTimer ?? 0) / 11) * 100));
        } else if (liveJob.phase === 'rigging_at_site') {
          if (liveJob.includesStageRig && liveJob.stageRigStep < 4) {
            const labels =
              liveJob.genre === 'pernikahan'
                ? ['Karpet 1/4', 'Tarub 2/4', 'Pelaminan 3/4', 'Kursi 4/4']
                : ['Dek 1/4', 'Truss 2/4', 'Atap 3/4', 'LED 4/4'];
            stepText = `Kru ${labels[liveJob.stageRigStep] ?? labels[3]}`;
            pct = Math.round((liveJob.stageRigStep / 4) * 50);
          } else {
            const r = liveJob.riggedCount ?? 0;
            stepText = `Tata Sound (${r}/${totalGear})`;
            pct = Math.round(
              (liveJob.includesStageRig ? 50 : 0) +
                (r / totalGear) * (liveJob.includesStageRig ? 50 : 100)
            );
          }
        } else if (liveJob.phase === 'on_job') {
          stepText = `LIVE ${cityShort} H${liveJob.currentJobDay}/${liveJob.durationDays}`;
          pct = 100;
        } else if (liveJob.phase === 'dismantling_at_site') {
          const d = liveJob.dismantledCount ?? 0;
          if (d < totalGear) {
            stepText = `Bongkar (${d}/${totalGear})`;
            pct = Math.round((d / totalGear) * (liveJob.includesStageRig ? 50 : 100));
          } else {
            stepText = `Kemas Rig (${liveJob.stageRigStep}/4)`;
            pct = Math.round(50 + ((4 - liveJob.stageRigStep) / 4) * 50);
          }
        } else if (liveJob.phase === 'returning_to_gudang') {
          stepText = `Pulang ${cityShort}`;
          pct = Math.min(100, Math.round(((liveJob.stepTimer ?? 0) / 11) * 100));
        } else {
          stepText = `Gudang (${liveJob.unloadedCount}/${totalGear})`;
          pct = Math.round((liveJob.unloadedCount / totalGear) * 100);
        }

        const goToCrew = () => {
          if (liveJob.phase === 'loading' || liveJob.phase === 'unloading') {
            onSelectPreset('markas_bpa');
          } else if (onWarpToVenueSlot) {
            onWarpToVenueSlot(liveJob.venueSlotIndex);
          } else {
            onSelectPreset('pabrik_bpa');
          }
        };

        if (crewPillMinimized) {
          return (
            <button
              onClick={() => setCrewPillMinimized(false)}
              className="pointer-events-auto self-start ml-[max(0.5rem,env(safe-area-inset-left))] mt-1 flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-zinc-950/75 px-2 py-1 text-[10px] font-bold text-emerald-300 shadow hover:bg-zinc-900"
              title="Tampilkan Status Kru"
            >
              <Truck className="h-3 w-3 shrink-0" />
              <span className="font-mono-tech tabular-nums">{pct}%</span>
            </button>
          );
        }

        return (
          <div className="pointer-events-auto self-start ml-[max(0.5rem,env(safe-area-inset-left))] mt-1 flex w-auto max-w-[235px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-zinc-950/75 px-2 py-1 shadow-lg">
            <Truck className="h-3 w-3 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5 text-[9.5px]">
                <span className="truncate font-semibold text-zinc-100">{stepText}</span>
                <span className="shrink-0 font-mono-tech font-bold text-emerald-300 tabular-nums">
                  {pct}%
                </span>
              </div>
              <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.03, pct / 100)})` }}
                />
              </div>
            </div>
            <button
              onClick={goToCrew}
              className="shrink-0 rounded border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200 hover:bg-emerald-500 hover:text-zinc-950 transition-colors"
            >
              Pantau
            </button>
            <button
              onClick={() => setCrewPillMinimized(true)}
              className="shrink-0 rounded p-0.5 text-zinc-400 hover:text-white"
              title="Perkecil"
            >
              <Minimize2 className="h-2.5 w-2.5" />
            </button>
          </div>
        );
      })()}

      {/* REFERENCE PHOTO COMPARISON OVERLAY (Top-Right PiP when active) */}
      {showRefPhoto && (
        <div className="pointer-events-auto absolute right-3 top-12 z-30 w-72 sm:w-96 max-h-[76vh] overflow-y-auto rounded-xl border border-amber-500/60 bg-zinc-950 shadow-2xl">
          <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-3 py-1.5 text-[11px] font-semibold text-amber-400">
            <span>Foto Referensi Asli (Box FOH &amp; Side-Fill BPA)</span>
            <button onClick={onToggleRefPhoto} className="text-zinc-400 hover:text-white">
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1 bg-zinc-900 p-1.5">
            <img
              src="/assets/aistudio/1000392814-removebg-preview__1__ddbedfed.png"
              alt="Foto Referensi Box FOH Kanan-Kiri"
              referrerPolicy="no-referrer"
              className="h-36 sm:h-48 w-full rounded bg-zinc-950 object-contain p-1"
            />
            <img
              src="/assets/aistudio/image_adeefb0e.webp"
              alt="Foto Referensi Side-Fill BPA"
              referrerPolicy="no-referrer"
              className="h-36 sm:h-48 w-full rounded bg-zinc-950 object-contain p-1"
            />
          </div>
          <div className="bg-zinc-950 px-3 py-1.5 text-[10px] text-zinc-300">
            Box FOH Utama Kanan-Kiri 4-Susun, Side-Fill <b>[BPA]</b>, Mackie 32·8, Rak ACC Klark Teknik, Power Crest Pro 9200 &amp; Crown Macro-Tech, Truk BPA Canter Putih-Biru, Rumah &amp; Gudang Markas BPA.
          </div>
        </div>
      )}

      {/* CENTER FIRST-PERSON AIM RETICLE (Transparent direct tap/click — zero text popups) */}
      <div className="relative flex flex-1 items-center justify-center">
        {!isDrivingTruck && (
          <div
            className={`flex h-5 w-5 items-center justify-center rounded-full border transition-transform duration-150 ${
              hovered
                ? 'scale-125 border-amber-400/80 bg-amber-400/10'
                : 'border-white/40 bg-transparent'
            }`}
          >
            <div
              className={`h-1.5 w-1.5 rounded-full ${
                hovered ? 'bg-amber-400/90' : 'bg-white/70'
              }`}
            />
          </div>
        )}

        {powerGrid && (powerGrid.mcbTripped || powerGrid.protectCount > 0 || powerGrid.overloadWarning) && (
          <div className="pointer-events-auto absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-lg border border-red-500/80 bg-zinc-950/95 px-3 py-1.5 text-xs shadow-xl whitespace-nowrap">
            <Zap
              className={`h-4 w-4 shrink-0 ${
                powerGrid.mcbTripped || powerGrid.protectCount > 0 ? 'text-red-400' : 'text-amber-400'
              }`}
            />
            <span
              className={`font-mono-tech font-bold ${
                powerGrid.mcbTripped || powerGrid.protectCount > 0 ? 'text-red-300' : 'text-amber-300'
              }`}
            >
              {powerGrid.mcbTripped
                ? 'MCB TECHCRON TRIP! OVERLOAD GENSET'
                : powerGrid.protectCount > 0
                ? `POWER PROTECT AKTIF (${powerGrid.protectCount} UNIT) · ${Math.round(powerGrid.voltage)}V`
                : `TEGANGAN DROP ${Math.round(powerGrid.voltage)}V · BEBAN ${powerGrid.loadPercent}%`}
            </span>
            {powerGrid.mcbTripped && (
              <button
                onClick={() => onResetMcb?.()}
                className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-red-500"
              >
                RESET MCB
              </button>
            )}
            {onOpenWorkshop && (powerGrid.protectCount > 0 || powerGrid.mcbTripped) && (
              <button
                onClick={() => onOpenWorkshop()}
                className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-zinc-950 hover:bg-amber-400"
              >
                SERVIS DI GUDANG
              </button>
            )}
          </div>
        )}
      </div>

      {/* COMPACT NON-BLOCKING TRUCK DRIVING HUD + ETS2 ROUTE ADVISOR */}
      {isDrivingTruck && (
        <div className="pointer-events-none flex w-full items-end justify-between gap-2 px-3 pb-2.5">
          {/* Bottom-Left: ETS2 Route Advisor + Steering Controls */}
          <div className="pointer-events-auto flex flex-col items-start gap-1.5">
            {(() => {
              const gpsCity =
                ETS2_JATENG_JATIM_CITIES.find((c) => c.id === activeGpsCityId) ??
                ETS2_JATENG_JATIM_CITIES[5];
              const fuelPct = lifeSim ? Math.round(lifeSim.truckFuel) : 100;
              const eTollVal = lifeSim ? lifeSim.eTollBalance : 0;
              return (
                <div className="rounded-xl border border-sky-500/50 bg-zinc-950/92 px-2.5 py-1.5 shadow-xl max-w-[260px]">
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] font-bold">
                    <span className="text-sky-300 truncate">
                      GPS → {gpsCity.shortName}
                    </span>
                    <span className="text-amber-300 shrink-0 tabular-nums">
                      {gpsDistanceM}m
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 font-mono-tech text-[9.5px] text-zinc-300 tabular-nums whitespace-nowrap">
                    <span className="font-bold text-white">{Math.round(truckSpeedKmh)} km/h</span>
                    <span className="text-zinc-600">·</span>
                    <span className={fuelPct < 20 ? 'text-red-400 font-bold' : 'text-rose-300'}>
                      Solar {fuelPct}%
                    </span>
                    <span className="text-zinc-600">·</span>
                    <span className="text-emerald-300">
                      e-Toll {(eTollVal / 1000).toFixed(0)}rb
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    {onOpenLifeModal && (
                      <button
                        onClick={() => onOpenLifeModal(null, 'gps')}
                        className="rounded border border-sky-500/40 bg-sky-950/70 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-200 hover:bg-sky-500 hover:text-zinc-950"
                      >
                        Rute Tol
                      </button>
                    )}
                    {onOpenLifeModal && (
                      <button
                        onClick={() => onOpenLifeModal(null, 'bag')}
                        className="rounded border border-amber-500/40 bg-amber-950/70 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950"
                      >
                        Tas &amp; SPBU
                      </button>
                    )}
                    <button
                      onClick={() => setFullMapOpen(true)}
                      className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-[9.5px] font-bold text-zinc-200 hover:bg-zinc-800"
                    >
                      Peta Full
                    </button>
                  </div>
                </div>
              );
            })()}
            <span className="rounded bg-zinc-950/90 border border-amber-500/40 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-amber-300 whitespace-nowrap">
              {truckCargoCount > 0 ? `TRUK BPA · ${truckCargoCount} MUATAN` : 'TRUK BPA · WASD'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onPointerDown={() => onTruckDriveControl(0, 1)}
                onPointerUp={() => onTruckDriveControl(0, 0)}
                onPointerLeave={() => onTruckDriveControl(0, 0)}
                onPointerCancel={() => onTruckDriveControl(0, 0)}
                className="flex h-11 w-14 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950/90 text-xs font-bold text-white shadow-lg active:bg-amber-500 active:text-zinc-950 touch-none whitespace-nowrap"
              >
                ◄ Kiri
              </button>
              <button
                onPointerDown={() => onTruckDriveControl(0, -1)}
                onPointerUp={() => onTruckDriveControl(0, 0)}
                onPointerLeave={() => onTruckDriveControl(0, 0)}
                onPointerCancel={() => onTruckDriveControl(0, 0)}
                className="flex h-11 w-14 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950/90 text-xs font-bold text-white shadow-lg active:bg-amber-500 active:text-zinc-950 touch-none whitespace-nowrap"
              >
                Kanan ►
              </button>
            </div>
          </div>

          {/* Bottom-Right: Compact Utility Row + Gas / Brake Pedals */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1">
              {onToggleTruckRearDoor && (
                <button
                  onClick={() => onToggleTruckRearDoor()}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold shadow whitespace-nowrap ${
                    truckRearDoorOpen
                      ? 'border-sky-400 bg-sky-500 text-zinc-950'
                      : 'border-zinc-700 bg-zinc-950/90 text-zinc-200 hover:bg-zinc-900'
                  }`}
                  title="Buka atau Tutup Pintu Bak Belakang Truk"
                >
                  <Truck className="h-3 w-3" />
                  <span>{truckRearDoorOpen ? 'Tutup Pintu' : 'Buka Pintu'}</span>
                </button>
              )}
              {onToggleTruckTarp && (
                <button
                  onClick={() => onToggleTruckTarp()}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold shadow whitespace-nowrap ${
                    truckTarpOpen
                      ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                      : 'border-zinc-700 bg-zinc-950/90 text-zinc-200 hover:bg-zinc-900'
                  }`}
                  title="Buka atau Tutup Terpal Bak Truk"
                >
                  <Box className="h-3 w-3" />
                  <span>{truckTarpOpen ? 'Tutup Terpal' : 'Buka Terpal'}</span>
                </button>
              )}
              <button
                onClick={onTruckHorn}
                className="flex items-center gap-1 rounded-lg bg-amber-500 px-2 py-1 text-[10px] font-bold text-zinc-950 hover:bg-amber-400 shadow whitespace-nowrap"
                title="Klakson Telolet"
              >
                <Volume2 className="h-3 w-3" />
                <span>Telolet</span>
              </button>
              {onPlayBasuriQuick && (
                <button
                  onClick={onPlayBasuriQuick}
                  className="flex items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950 shadow whitespace-nowrap"
                  title="Klakson Basuri V3"
                >
                  <span>Basuri</span>
                </button>
              )}
              {onPlayAirBrakeQuick && (
                <button
                  onClick={onPlayAirBrakeQuick}
                  className="flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-zinc-950/90 px-2 py-1 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500 hover:text-zinc-950 shadow whitespace-nowrap"
                  title="Suara Rem Angin Truk"
                >
                  <span>Rem Angin</span>
                </button>
              )}
              <button
                onClick={onToggleTruckHeadlights}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold shadow whitespace-nowrap ${
                  truckHeadlightsOn
                    ? 'border-amber-400 bg-zinc-950/90 text-amber-300'
                    : 'border-zinc-700 bg-zinc-950/90 text-zinc-400'
                }`}
              >
                <Lightbulb className="h-3 w-3" />
                <span>{truckHeadlightsOn ? 'Lampu' : 'Off'}</span>
              </button>
              <button
                onClick={onToggleTruckCamMode}
                className="flex items-center gap-1 rounded-lg border border-sky-500/50 bg-zinc-950/90 px-2 py-1 text-[10px] font-bold text-sky-300 hover:bg-zinc-900 shadow whitespace-nowrap"
              >
                <Camera className="h-3 w-3" />
                <span>{truckCamMode === 'cabin' ? 'Kabin' : 'Luar'}</span>
              </button>
              <button
                onClick={onToggleDriveTruck}
                className="flex items-center gap-1 rounded-lg bg-red-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-red-500 shadow whitespace-nowrap"
              >
                <LogOut className="h-3 w-3" />
                <span>Turun</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onPointerDown={() => onTruckDriveControl(-1, 0)}
                onPointerUp={() => onTruckDriveControl(0, 0)}
                onPointerLeave={() => onTruckDriveControl(0, 0)}
                onPointerCancel={() => onTruckDriveControl(0, 0)}
                className="flex h-11 w-16 items-center justify-center rounded-xl bg-rose-600/95 text-xs font-bold text-white shadow-lg active:bg-rose-500 touch-none whitespace-nowrap"
              >
                ▼ REM
              </button>
              <button
                onPointerDown={() => onTruckDriveControl(1, 0)}
                onPointerUp={() => onTruckDriveControl(0, 0)}
                onPointerLeave={() => onTruckDriveControl(0, 0)}
                onPointerCancel={() => onTruckDriveControl(0, 0)}
                className="flex h-11 w-16 items-center justify-center rounded-xl bg-emerald-600/95 text-xs font-bold text-white shadow-lg active:bg-emerald-500 touch-none whitespace-nowrap"
              >
                ▲ GAS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAGGABLE & RESIZABLE ANDROID SPEAKER BOX EDITOR ("Edit Box Terpilih bisa digeser-geser, perkecil & perbesar") */}
      {showBoxToolbar && !isDrivingTruck && (
        <div
          style={{
            transform: `translate3d(${panelOffset.x}px, ${panelOffset.y}px, 0) scale(${uiScaleValue})`,
            transformOrigin: 'center bottom',
          }}
          className="pointer-events-auto mx-auto mb-2 w-full max-w-4xl px-3 transition-transform duration-75"
        >
          <div className="flex flex-col gap-2 rounded-xl border border-amber-500/75 bg-zinc-950/95 p-2.5 sm:p-3 shadow-2xl">
            {/* DRAG HANDLE HEADER BAR + UI MINIMIZE / RESIZE CONTROLS */}
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                panelDragRef.current = {
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: panelOffset.x,
                  origY: panelOffset.y,
                };
              }}
              onPointerMove={(e) => {
                if (panelDragRef.current && panelDragRef.current.pointerId === e.pointerId) {
                  const dx = e.clientX - panelDragRef.current.startX;
                  const dy = e.clientY - panelDragRef.current.startY;
                  setPanelOffset({
                    x: Math.max(-360, Math.min(360, panelDragRef.current.origX + dx)),
                    y: Math.max(-340, Math.min(180, panelDragRef.current.origY + dy)),
                  });
                }
              }}
              onPointerUp={() => {
                panelDragRef.current = null;
              }}
              onPointerCancel={() => {
                panelDragRef.current = null;
              }}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-1.5 cursor-grab active:cursor-grabbing touch-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex items-center gap-1 rounded bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 shrink-0">
                  <GripHorizontal className="h-3.5 w-3.5" />
                  <span>GESER PANEL</span>
                </div>
                <Box className="h-4 w-4 text-amber-400 shrink-0" />
                <span className="font-display text-xs sm:text-sm font-bold text-amber-400 uppercase truncate">
                  {selectedBox
                    ? `Edit Box: ${selectedBox.name} (${Math.round((((selectedBox.rotationY * 180) / Math.PI) % 360 + 360) % 360)}°)`
                    : `Rakitan Box & Unit (${totalBoxesCount} Unit)`}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {selectedBox && (selectedBox.rackGroup || selectedBox.type.startsWith('amp_')) && (
                  <button
                    onClick={() => onToggleMoveWholeRack?.()}
                    className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                      moveWholeRack
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700 border border-zinc-600'
                    }`}
                    title="Geser / Duplikat sekaligus 1 Rack atau hanya 1 Unit"
                  >
                    <span>{moveWholeRack ? 'Mode: 1 Rack' : 'Mode: 1 Unit'}</span>
                  </button>
                )}

                {/* Resize Panel UI: Perkecil / Normal / Perbesar */}
                <button
                  onClick={() =>
                    setPanelSizeMode((prev) => (prev === 'mini' ? 'normal' : 'mini'))
                  }
                  className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                    panelSizeMode === 'mini'
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                  }`}
                  title="Perkecil Tampilan Panel Edit Box"
                >
                  <Minimize2 className="h-3 w-3" />
                  <span>{panelSizeMode === 'mini' ? 'Mode Normal' : 'Perkecil Panel'}</span>
                </button>

                <button
                  onClick={() =>
                    setPanelSizeMode((prev) => (prev === 'large' ? 'normal' : 'large'))
                  }
                  className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                    panelSizeMode === 'large'
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                  }`}
                  title="Perbesar Tampilan Panel Edit Box"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>{panelSizeMode === 'large' ? 'Ukuran Normal' : 'Perbesar Panel'}</span>
                </button>

                {(panelOffset.x !== 0 || panelOffset.y !== 0) && (
                  <button
                    onClick={() => setPanelOffset({ x: 0, y: 0 })}
                    className="rounded bg-zinc-800 px-2 py-1 text-[10px] font-medium text-zinc-300 hover:bg-zinc-700 whitespace-nowrap"
                  >
                    Tengah
                  </button>
                )}

                {(backupCount > 0 || savedCustomCount > 0) && onRestorePreviousBoxes && (
                  <button
                    onClick={() => {
                      onRestorePreviousBoxes();
                      setJustRestoredLayout(true);
                      window.setTimeout(() => setJustRestoredLayout(false), 1600);
                    }}
                    className="flex items-center gap-1 rounded bg-sky-600/30 border border-sky-400/60 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-600/50 whitespace-nowrap"
                    title="Kembalikan susunan alat & box sebelumnya"
                  >
                    <Undo2 className="h-3 w-3" />
                    <span className="hidden sm:inline">Kembalikan</span>
                  </button>
                )}

                <button
                  onClick={onResetSpeakerBoxes}
                  className="flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-[10px] font-medium text-zinc-300 hover:bg-zinc-700 whitespace-nowrap"
                  title="Kembalikan Susunan Box Sesuai Foto Asli"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Reset Asli</span>
                </button>

                <button
                  onClick={() => {
                    onSelectBox(null);
                    setBoxBuilderOpen(false);
                  }}
                  className="rounded bg-zinc-800 p-1 text-zinc-400 hover:bg-red-600 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Selected Box Controls: Move / Stack / Scale (Perkecil & Perbesar Box) / Rotate / Duplicate / Delete */}
            {selectedBox && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mr-1">
                    <Move className="h-3 w-3 text-amber-400" /> Posisi:
                  </span>
                  <button
                    onClick={() => onMoveSelectedBox(-0.45, 0, 0)}
                    className="rounded bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700 whitespace-nowrap"
                  >
                    ◄ Kiri
                  </button>
                  <button
                    onClick={() => onMoveSelectedBox(0.45, 0, 0)}
                    className="rounded bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700 whitespace-nowrap"
                  >
                    Kanan ►
                  </button>
                  <button
                    onClick={() => onMoveSelectedBox(0, 0, -0.45)}
                    className="rounded bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700 whitespace-nowrap"
                  >
                    ▲ Maju
                  </button>
                  <button
                    onClick={() => onMoveSelectedBox(0, 0, 0.45)}
                    className="rounded bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700 whitespace-nowrap"
                  >
                    ▼ Mundur
                  </button>
                  <button
                    onClick={() =>
                      onMoveSelectedBox(
                        0,
                        selectedBox.dimensions[1] < 0.35 ? 0.16 : 0.56,
                        0
                      )
                    }
                    className="rounded bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-zinc-700 whitespace-nowrap"
                  >
                    ⬆ Naik
                  </button>
                  <button
                    onClick={() =>
                      onMoveSelectedBox(
                        0,
                        selectedBox.dimensions[1] < 0.35 ? -0.16 : -0.56,
                        0
                      )
                    }
                    className="rounded bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-zinc-700 whitespace-nowrap"
                  >
                    ⬇ Turun
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedBox.type === 'sound_truck' && (
                    <>
                      <button
                        onClick={onToggleDriveTruck}
                        className="flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-zinc-950 hover:bg-amber-400 whitespace-nowrap"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        <span>Kendarai / Setir Truk</span>
                      </button>
                      {onToggleTruckRearDoor && (
                        <button
                          onClick={() => onToggleTruckRearDoor(selectedBox.id)}
                          className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold whitespace-nowrap ${
                            selectedBox.rearDoorOpen
                              ? 'border-sky-400 bg-sky-500/20 text-sky-300 hover:bg-sky-500/35'
                              : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                          }`}
                        >
                          <Truck className="h-3 w-3" />
                          <span>
                            {selectedBox.rearDoorOpen
                              ? 'Tutup Pintu Belakang'
                              : 'Buka Pintu Belakang'}
                          </span>
                        </button>
                      )}
                      {onToggleTruckTarp && (
                        <button
                          onClick={() => onToggleTruckTarp(selectedBox.id)}
                          className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold whitespace-nowrap ${
                            selectedBox.tarpOpen
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35'
                              : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                          }`}
                        >
                          <Box className="h-3 w-3" />
                          <span>{selectedBox.tarpOpen ? 'Tutup Terpal Bak' : 'Buka Terpal Bak'}</span>
                        </button>
                      )}
                      {truckCargoCount > 0 && onUnloadAllFromTruck && (
                        <button
                          onClick={() => onUnloadAllFromTruck(selectedBox.id)}
                          className="flex items-center gap-1 rounded border border-sky-500/60 bg-sky-600/25 px-2 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-600/40 whitespace-nowrap"
                        >
                          <Truck className="h-3 w-3" />
                          <span>Bongkar Muatan ({truckCargoCount})</span>
                        </button>
                      )}
                    </>
                  )}

                  {selectedBox.type !== 'sound_truck' && onToggleCarryBox && (
                    <button
                      onClick={onToggleCarryBox}
                      className={`flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                        isCarryingBox
                          ? 'border-amber-300 bg-amber-500 text-zinc-950 hover:bg-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                          : 'border-amber-500/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/35'
                      }`}
                      title="Angkut / bawa alat ini sambil berjalan ke panggung, gudang, atau truk"
                    >
                      <Hand className="h-3.5 w-3.5" />
                      <span>{isCarryingBox ? 'Taruh Sini' : 'Bawa Jalan'}</span>
                    </button>
                  )}

                  {selectedBox.type !== 'sound_truck' &&
                    selectedBox.type !== 'flightcase_crew' &&
                    selectedBox.type !== 'tent_pole_cagak' &&
                    !selectedBox.type.startsWith('orkes_') &&
                    onOpenWorkshop && (
                      <button
                        onClick={() => onOpenWorkshop(`box:${selectedBox.id}`)}
                        className="flex items-center gap-1 rounded border border-emerald-500/60 bg-emerald-950/50 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-900/60 whitespace-nowrap"
                        title="Cek kondisi dan servis unit ini di meja bengkel Gudang BPA"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        <span>Servis di Gudang</span>
                      </button>
                    )}

                  {selectedBox.type !== 'sound_truck' &&
                    (selectedBox.loadedOnTruckId ? (
                      onUnloadBoxFromTruck && (
                        <button
                          onClick={onUnloadBoxFromTruck}
                          className="flex items-center gap-1 rounded border border-sky-400/70 bg-sky-600/30 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-600/45 whitespace-nowrap"
                        >
                          <Truck className="h-3.5 w-3.5" />
                          <span>
                            {selectedBox.type === 'power_genset'
                              ? 'Lepas Gandeng Truk'
                              : 'Turunkan dari Truk'}
                          </span>
                        </button>
                      )
                    ) : (
                      onLoadBoxToTruck && (
                        <button
                          onClick={onLoadBoxToTruck}
                          className="flex items-center gap-1 rounded border border-emerald-400/70 bg-emerald-600/25 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-600/40 whitespace-nowrap"
                        >
                          <Truck className="h-3.5 w-3.5" />
                          <span>
                            {selectedBox.type === 'power_genset'
                              ? 'Gandeng Belakang Truk'
                              : 'Muat ke Bak Truk'}
                          </span>
                        </button>
                      )
                    ))}

                  {/* Scale Selected 3D Speaker Box (Perkecil / Perbesar Box) */}
                  <button
                    onClick={() => onScaleSelectedBox(0.9)}
                    className="flex items-center gap-1 rounded bg-amber-500/20 border border-amber-500/40 px-2 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/35 whitespace-nowrap"
                    title="Perkecil Ukuran Box Speaker 3D"
                  >
                    <ZoomOut className="h-3 w-3" />
                    <span>Perkecil Box (-)</span>
                  </button>
                  <button
                    onClick={() => onScaleSelectedBox(1.1)}
                    className="flex items-center gap-1 rounded bg-amber-500/20 border border-amber-500/40 px-2 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/35 whitespace-nowrap"
                    title="Perbesar Ukuran Box Speaker 3D"
                  >
                    <ZoomIn className="h-3 w-3" />
                    <span>Perbesar Box (+)</span>
                  </button>

                  <button
                    onClick={onRotateSelectedBox}
                    className="flex items-center gap-1 rounded bg-sky-600/25 border border-sky-500/40 px-2 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-600/40 whitespace-nowrap"
                  >
                    <RotateCw className="h-3 w-3" />
                    <span>Putar 45°</span>
                  </button>
                  <button
                    onClick={() => onStraightenSelectedBox?.()}
                    className="flex items-center gap-1 rounded bg-indigo-600/25 border border-indigo-400/50 px-2 py-1 text-[11px] font-bold text-indigo-200 hover:bg-indigo-600/40 whitespace-nowrap"
                    title="Luruskan Box ke 0°"
                  >
                    <span>Luruskan 0°</span>
                  </button>
                  <button
                    onClick={onDuplicateSelectedBox}
                    className="flex items-center gap-1 rounded bg-emerald-600/25 border border-emerald-500/40 px-2 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-600/40 whitespace-nowrap"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Duplikat</span>
                  </button>
                  <button
                    onClick={onDeleteSelectedBox}
                    className="flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-500 whitespace-nowrap"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            )}

            {/* Add New Equipment Organized Per Folder (Hidden when panel is in 'mini' mode) */}
            {panelSizeMode !== 'mini' && (
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 mr-1 whitespace-nowrap">
                    <FolderOpen className="h-3 w-3" /> Folder Alat:
                  </span>
                  {GEAR_FOLDERS.map((folder) => (
                    <button
                      key={folder.id}
                      onClick={() => setActiveBoxFolder(folder.id)}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                        activeBoxFolder === folder.id
                          ? 'border-amber-400 bg-amber-500 text-zinc-950'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-amber-400/70'
                      }`}
                    >
                      {folder.title}
                    </button>
                  ))}
                  <button
                    onClick={() => setActiveBoxFolder('all')}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                      activeBoxFolder === 'all'
                        ? 'border-amber-400 bg-amber-500 text-zinc-950'
                        : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-amber-400/70'
                    }`}
                  >
                    Semua
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(activeBoxFolder === 'all'
                    ? GEAR_FOLDERS.flatMap((f) => f.items)
                    : GEAR_FOLDERS.find((f) => f.id === activeBoxFolder)?.items ?? []
                  ).map((item, idx) => {
                    const qty = orkesCounts[item.type] ?? 0;
                    return (
                      <button
                        key={`${item.type}_${idx}`}
                        onClick={() => onAddSpeakerBox(item.type, item.side)}
                        className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:border-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap"
                      >
                        + {item.label}
                        {qty > 0 ? ` (${qty})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ANDROID TOUCH JOYSTICK (LEFT) + COMPACT ACTION BUTTONS (RIGHT) + COLLAPSIBLE BOTTOM DOCK (Hidden while driving) */}
      {!isDrivingTruck && (
        <div className="relative flex flex-col items-center pb-[max(0.375rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          <div className="flex w-full items-end justify-between pb-1">
            {/* LEFT VIRTUAL JOYSTICK FOR WALKING */}
            <div className="pointer-events-auto flex flex-col items-center gap-0.5">
              <div
                ref={joyBaseRef}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  joyTouchId.current = e.pointerId;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateStick(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (joyTouchId.current === e.pointerId) {
                    updateStick(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={resetStick}
                onPointerCancel={resetStick}
                className="relative flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-full border border-white/25 bg-zinc-950/45 shadow-inner cursor-pointer touch-none"
              >
                <span className="absolute top-1 font-mono-tech text-[7.5px] text-white/45">MAJU</span>
                <span className="absolute bottom-1 font-mono-tech text-[7.5px] text-white/45">MUNDUR</span>
                <span className="absolute left-1.5 font-mono-tech text-[7.5px] text-white/45">L</span>
                <span className="absolute right-1.5 font-mono-tech text-[7.5px] text-white/45">R</span>

                <div
                  style={{
                    transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/70 bg-zinc-900/70 shadow-md"
                >
                  <Compass className="h-4 w-4 text-amber-400/90" />
                </div>
              </div>
            </div>

            {/* RIGHT COLLAPSIBLE "MENU MODE" DRAWER + SINGLE TRIGGER BUTTON */}
            <div className="pointer-events-auto relative flex flex-col items-end gap-1.5">
              {actionMenuOpen && (
                <div className="flex flex-col gap-2 rounded-xl border border-zinc-700/90 bg-zinc-950/95 p-2 shadow-2xl w-[285px] sm:w-[300px] max-h-[70vh] overflow-y-auto">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        onToggleCekSound?.();
                      }}
                      className={`col-span-2 flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        isCekSound
                          ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                          : 'border-emerald-500/60 bg-zinc-900/95 text-emerald-300 hover:bg-zinc-800'
                      }`}
                    >
                      <Radio className="h-3.5 w-3.5 shrink-0" />
                      <span>{isCekSound ? 'Stop Cek Sound Bass' : 'Cek Sound Bass Horeg'}</span>
                    </button>

                    {/* PENGATURAN GRAFIS & TARGET FPS (ANTI LAG SEMUA HP) */}
                    {(onChangeGraphicsProfile || onChangeTargetFps) && (
                      <div className="col-span-2 rounded-lg border border-sky-500/45 bg-sky-950/25 p-2 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                            <Gauge className="h-3 w-3 text-amber-300 shrink-0" />
                            <span>Pengaturan Grafis &amp; FPS</span>
                          </span>
                          <span className="font-mono-tech text-[9px] text-emerald-300">
                            {targetFps} FPS
                          </span>
                        </div>
                        {onChangeGraphicsProfile && (
                          <div className="grid grid-cols-5 gap-1">
                            {(
                              [
                                { id: 'auto', label: 'Auto' },
                                { id: 'ultra', label: 'Ultra' },
                                { id: 'high', label: 'High' },
                                { id: 'medium', label: 'Med' },
                                { id: 'low', label: 'Hemat' },
                              ] as { id: GraphicsProfile; label: string }[]
                            ).map((g) => {
                              const isActive =
                                graphicsProfile === g.id ||
                                (g.id === 'low' && graphicsProfile === 'balanced') ||
                                (g.id === 'ultra' && graphicsProfile === 'cinematic');
                              return (
                                <button
                                  key={g.id}
                                  onClick={() => onChangeGraphicsProfile(g.id)}
                                  className={`rounded py-1 text-[9.5px] font-bold border transition-colors ${
                                    isActive
                                      ? 'border-amber-300 bg-amber-400 text-zinc-950'
                                      : 'border-zinc-700 bg-zinc-900/90 text-zinc-300 hover:border-sky-400'
                                  }`}
                                >
                                  {g.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {onChangeDlssMode && (
                          <div className="flex flex-col gap-1 pt-1 border-t border-sky-500/20">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9.5px] font-bold uppercase tracking-wider text-cyan-300">
                                Optimasi Grafis Otomatis
                              </span>
                              <span className="font-mono-tech text-[8.5px] font-bold text-emerald-300">
                                {dlssMode === 'off'
                                  ? 'OFF'
                                  : dlssMode === 'auto'
                                    ? 'AUTO ON'
                                    : dlssMode.toUpperCase()}
                              </span>
                            </div>
                            <div className="grid grid-cols-5 gap-1">
                              {(
                                [
                                  { id: 'auto', label: 'Auto' },
                                  { id: 'quality', label: 'Qual' },
                                  { id: 'balanced', label: 'Bal' },
                                  { id: 'performance', label: 'Perf' },
                                  { id: 'off', label: 'Off' },
                                ] as { id: Dlss5Mode; label: string }[]
                              ).map((d) => (
                                <button
                                  key={d.id}
                                  onClick={() => onChangeDlssMode(d.id)}
                                  className={`rounded py-1 text-[9px] font-bold border transition-colors ${
                                    dlssMode === d.id
                                      ? 'border-cyan-300 bg-cyan-400 text-zinc-950'
                                      : 'border-zinc-700 bg-zinc-900/90 text-zinc-300 hover:border-cyan-400'
                                  }`}
                                >
                                  {d.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {onChangeTargetFps && (
                          <div className="grid grid-cols-3 gap-1">
                            {([30, 45, 60] as TargetFpsCap[]).map((fps) => (
                              <button
                                key={fps}
                                onClick={() => onChangeTargetFps(fps)}
                                className={`rounded py-0.5 font-mono-tech text-[9.5px] font-bold border transition-colors ${
                                  targetFps === fps
                                    ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-emerald-400'
                                }`}
                              >
                                {fps} FPS {fps === 30 ? '(Stabil)' : fps === 60 ? '(Halus)' : ''}
                              </button>
                            ))}
                          </div>
                        )}
                        {(onExportFullBackup || onImportFullBackup) && (
                          <div className="grid grid-cols-2 gap-1 pt-1 border-t border-sky-500/25">
                            <input
                              ref={backupFileInputRef}
                              type="file"
                              accept=".json,application/json"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f && onImportFullBackup) onImportFullBackup(f);
                                e.target.value = '';
                              }}
                            />
                            {onExportFullBackup && (
                              <button
                                onClick={onExportFullBackup}
                                className="flex items-center justify-center gap-1 rounded border border-emerald-500/50 bg-emerald-950/50 py-1 text-[9.5px] font-bold text-emerald-300 hover:bg-emerald-900/60"
                                title="Ekspor seluruh progress, mixer, rack & layout ke file .JSON"
                              >
                                <Download className="h-3 w-3 shrink-0" />
                                <span>Backup Save</span>
                              </button>
                            )}
                            {onImportFullBackup && (
                              <button
                                onClick={() => backupFileInputRef.current?.click()}
                                className="flex items-center justify-center gap-1 rounded border border-amber-500/50 bg-amber-950/50 py-1 text-[9.5px] font-bold text-amber-300 hover:bg-amber-900/60"
                                title="Pulihkan seluruh data game dari file backup .JSON"
                              >
                                <Upload className="h-3 w-3 shrink-0" />
                                <span>Pulihkan Save</span>
                              </button>
                            )}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-0.5 text-[8.5px] font-mono-tech text-zinc-400">
                          <span>{BUILD_FOOTER_LABEL}</span>
                          <span>BANGTO PRO AUDIO</span>
                        </div>
                      </div>
                    )}

                    {/* SUPER PREMIUM STAGE & SHOW FX PANEL */}
                    {dmxState && onUpdateDmxState && (
                      <div className="col-span-2 rounded-lg border border-fuchsia-500/50 bg-fuchsia-950/25 p-2 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                            <Sparkles className="h-3 w-3 text-amber-300 shrink-0" />
                            <span>
                              {IS_V10_EDITION
                                ? 'Kontrol Lampu DMX Panggung'
                                : `${EDITION_TAG} Stage Show & DMX FX`}
                            </span>
                          </span>
                          {!IS_V10_EDITION && (
                            <button
                              onClick={() =>
                                onUpdateDmxState({ videotronOn: !dmxState.videotronOn })
                              }
                              className={`rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold border ${
                                dmxState.videotronOn
                                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                                  : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                              }`}
                            >
                              Videotron: {dmxState.videotronOn ? 'ON' : 'OFF'}
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-5 gap-1">
                          {(
                            [
                              { id: 'auto_musik', label: 'Auto' },
                              { id: 'pelangi', label: 'Pelangi' },
                              { id: 'strobo', label: 'Strobo' },
                              { id: 'warm', label: 'Warm' },
                              { id: 'off', label: 'Mati' },
                            ] as { id: DmxShowMode; label: string }[]
                          ).map((m) => (
                            <button
                              key={m.id}
                              onClick={() => onUpdateDmxState({ mode: m.id })}
                              className={`rounded py-1 text-[9.5px] font-bold border transition-colors ${
                                dmxState.mode === m.id
                                  ? 'border-amber-300 bg-amber-400 text-zinc-950'
                                  : 'border-zinc-700 bg-zinc-900/90 text-zinc-300 hover:border-fuchsia-400'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>

                        {!IS_V10_EDITION && (onTriggerCo2Burst || onTriggerPyroBurst) && (
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              onClick={() => onTriggerCo2Burst?.()}
                              className="flex items-center justify-center gap-1 rounded border border-sky-400/60 bg-sky-500/20 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/35"
                            >
                              <Wind className="h-3 w-3 shrink-0" />
                              <span>Sembur CO2 Cryo</span>
                            </button>
                            <button
                              onClick={() => onTriggerPyroBurst?.()}
                              className="flex items-center justify-center gap-1 rounded border border-amber-400/60 bg-amber-500/20 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500/35"
                            >
                              <Flame className="h-3 w-3 shrink-0" />
                              <span>Pyro Spark {EDITION_TAG}</span>
                            </button>
                          </div>
                        )}

                        {!IS_V10_EDITION && onChangeCekPattern && (
                          <div className="grid grid-cols-4 gap-1">
                            {(
                              [
                                { id: 'battle_bass', label: 'Battle' },
                                { id: 'koplo_kendang', label: 'Koplo' },
                                { id: 'jedag_jedug', label: 'DJ Horeg' },
                                { id: 'sub_sweep', label: 'Sweep' },
                              ] as { id: CekSoundPattern; label: string }[]
                            ).map((cp) => (
                              <button
                                key={cp.id}
                                onClick={() => onChangeCekPattern?.(cp.id)}
                                className={`rounded py-0.5 text-[9px] font-bold border transition-colors ${
                                  cekPattern === cp.id
                                    ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                {cp.label}
                              </button>
                            ))}
                          </div>
                        )}

                        {onApplyV20MegaStagePreset && (
                          <button
                            onClick={() => {
                              onApplyV20MegaStagePreset();
                              setActionMenuOpen(false);
                            }}
                            className="flex items-center justify-center gap-1.5 rounded border border-amber-300/70 bg-gradient-to-r from-amber-500 to-rose-500 px-2 py-1 text-[10px] font-extrabold text-zinc-950 hover:opacity-95"
                          >
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span>Preset {EDITION_TAG} d&amp;b Konser Lengkap</span>
                          </button>
                        )}

                        {/* CUSTOM STAGE VIDEO (9m x 3m LED SCREEN) */}
                        {onPickStageVideo && (
                          <div className="mt-1 rounded border border-cyan-400/40 bg-zinc-950/75 p-1.5 flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9.5px] font-bold text-cyan-300 truncate">
                                {stageVideoState?.hasVideo
                                  ? `Video: ${stageVideoState.fileName ?? 'Aktif'}`
                                  : 'Video Sendiri di Layar Panggung (9×3m)'}
                              </span>
                              <button
                                onClick={() => onPickStageVideo()}
                                className="rounded border border-cyan-400/70 bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-200 hover:bg-cyan-500/35 shrink-0"
                              >
                                {stageVideoState?.hasVideo ? 'Ganti Video' : 'Pilih Video'}
                              </button>
                            </div>
                            {stageVideoState?.hasVideo && (
                              <>
                                <div className="grid grid-cols-3 gap-1">
                                  <button
                                    onClick={() => onToggleStageVideoPlay?.()}
                                    className="rounded border border-emerald-400/50 bg-emerald-500/15 py-0.5 text-[9px] font-bold text-emerald-200"
                                  >
                                    {stageVideoState.isPlaying ? 'Pause' : 'Play'}
                                  </button>
                                  <button
                                    onClick={() => onToggleStageVideoMute?.()}
                                    className="rounded border border-amber-400/50 bg-amber-500/15 py-0.5 text-[9px] font-bold text-amber-200"
                                  >
                                    {stageVideoState.isMuted ? 'Suara OFF' : 'Suara ON'}
                                  </button>
                                  <button
                                    onClick={() => onClearStageVideo?.()}
                                    className="rounded border border-rose-500/50 bg-rose-500/15 py-0.5 text-[9px] font-bold text-rose-200"
                                  >
                                    Hapus
                                  </button>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                  {(
                                    [
                                      { id: 'cover', label: 'Pas Penuh' },
                                      { id: 'contain', label: 'Utuh Asli' },
                                      { id: 'fill', label: 'Regang 9×3m' },
                                    ] as { id: VideotronVideoFitMode; label: string }[]
                                  ).map((fm) => (
                                    <button
                                      key={fm.id}
                                      onClick={() => onSetStageVideoFitMode?.(fm.id)}
                                      className={`rounded py-0.5 text-[8.5px] font-bold border ${
                                        stageVideoState.fitMode === fm.id
                                          ? 'border-amber-300 bg-amber-400 text-zinc-950'
                                          : 'border-zinc-700 bg-zinc-900 text-zinc-300'
                                      }`}
                                    >
                                      {fm.label}
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        {/* STUDIO PRODUCTION: GESER MIXER/RAK/LIGHTING + SAKLAR + KAMERAMEN */}
                        {studioSwitches && onToggleStudioSwitch && (
                          <div className="rounded border border-sky-500/40 bg-sky-950/25 p-1.5 flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9.5px] font-bold text-sky-300">
                                Studio Crew, Saklar &amp; Geser Gear
                              </span>
                              {onToggleStudioGearMoveMode && (
                                <button
                                  onClick={() => {
                                    onToggleStudioGearMoveMode();
                                    setActionMenuOpen(false);
                                  }}
                                  className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold border ${
                                    studioGearMoveMode
                                      ? 'border-emerald-300 bg-emerald-400 text-zinc-950'
                                      : 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                                  }`}
                                >
                                  {studioGearMoveMode ? 'Geser: AKTIF' : 'Geser Mixer/Rak'}
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-1">
                              <button
                                onClick={() => onToggleStudioSwitch('workLightsOn')}
                                className={`rounded py-0.5 text-[9px] font-bold border ${
                                  studioSwitches.workLightsOn
                                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                Lampu Studio: {studioSwitches.workLightsOn ? 'ON' : 'GELAP'}
                              </button>
                              <button
                                onClick={() => onToggleStudioSwitch('dmxConsolePowerOn')}
                                className={`rounded py-0.5 text-[9px] font-bold border ${
                                  studioSwitches.dmxConsolePowerOn
                                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                Console DMX: {studioSwitches.dmxConsolePowerOn ? 'ON' : 'OFF'}
                              </button>
                              <button
                                onClick={() => onToggleStudioSwitch('onAirSignOn')}
                                className={`rounded py-0.5 text-[9px] font-bold border ${
                                  studioSwitches.onAirSignOn
                                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                Sign ON-AIR: {studioSwitches.onAirSignOn ? 'ON' : 'OFF'}
                              </button>
                              <button
                                onClick={() => onToggleStudioSwitch('hazeMachineOn')}
                                className={`rounded py-0.5 text-[9px] font-bold border ${
                                  studioSwitches.hazeMachineOn
                                    ? 'border-purple-400/60 bg-purple-500/20 text-purple-200'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                Mesin Haze: {studioSwitches.hazeMachineOn ? 'ON' : 'OFF'}
                              </button>
                              <button
                                onClick={() => onToggleStudioSwitch('mixerLampOn')}
                                className={`rounded py-0.5 text-[9px] font-bold border ${
                                  studioSwitches.mixerLampOn
                                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                Lampu Mixer: {studioSwitches.mixerLampOn ? 'ON' : 'OFF'}
                              </button>
                              <button
                                onClick={() => onToggleStudioSwitch('phantom48vOn')}
                                className={`rounded py-0.5 text-[9px] font-bold border ${
                                  studioSwitches.phantom48vOn
                                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                Phantom +48V: {studioSwitches.phantom48vOn ? 'ON' : 'OFF'}
                              </button>
                            </div>

                            {onJumpStudioCamera && (
                              <div className="grid grid-cols-4 gap-1">
                                <button
                                  onClick={() => {
                                    onJumpStudioCamera('cam1');
                                    setActionMenuOpen(false);
                                  }}
                                  className="rounded border border-zinc-700 bg-zinc-900 py-0.5 text-[8.5px] font-bold text-zinc-200 hover:border-cyan-400"
                                >
                                  Cam 1
                                </button>
                                <button
                                  onClick={() => {
                                    onJumpStudioCamera('cam2');
                                    setActionMenuOpen(false);
                                  }}
                                  className="rounded border border-zinc-700 bg-zinc-900 py-0.5 text-[8.5px] font-bold text-zinc-200 hover:border-cyan-400"
                                >
                                  Cam 2
                                </button>
                                <button
                                  onClick={() => {
                                    onJumpStudioCamera('lighting');
                                    setActionMenuOpen(false);
                                  }}
                                  className="rounded border border-zinc-700 bg-zinc-900 py-0.5 text-[8.5px] font-bold text-zinc-200 hover:border-amber-400"
                                >
                                  Lighting
                                </button>
                                <button
                                  onClick={() => {
                                    onJumpStudioCamera('switchboard');
                                    setActionMenuOpen(false);
                                  }}
                                  className="rounded border border-zinc-700 bg-zinc-900 py-0.5 text-[8.5px] font-bold text-zinc-200 hover:border-emerald-400"
                                >
                                  Saklar
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      onClick={() => {
                        setActionMenuOpen(false);
                        onToggleDriveTruck();
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/60 bg-zinc-900/95 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-zinc-800 whitespace-nowrap"
                    >
                      <Truck className="h-3.5 w-3.5 shrink-0" />
                      <span>Setir Truk</span>
                    </button>

                    <button
                      onClick={onPuffCigarette}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        isSmoking
                          ? 'border-orange-500/80 bg-zinc-900/95 text-orange-300 hover:bg-zinc-800'
                          : 'border-zinc-700 bg-zinc-900/95 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                      <span>Rokok</span>
                    </button>

                    <button
                      onClick={() => {
                        setBoxBuilderOpen((prev) => !prev);
                        setActionMenuOpen(false);
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        showBoxToolbar
                          ? 'border-amber-400 bg-amber-500 text-zinc-950'
                          : 'border-amber-500/50 bg-zinc-900/95 text-amber-300 hover:bg-zinc-800'
                      }`}
                    >
                      <Box className="h-3.5 w-3.5 shrink-0" />
                      <span>Rakitan Box</span>
                    </button>

                    <button
                      onClick={() => {
                        soundEngine.unlock().catch(() => {});
                        setActionMenuOpen(false);
                        mp3InputRef.current?.click();
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/60 bg-zinc-900/95 px-2.5 py-1.5 text-[11px] font-bold text-sky-300 hover:bg-zinc-800 whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <span>Lagu MP3</span>
                    </button>

                    <button
                      onClick={() => {
                        onToggleStageClimb();
                        setActionMenuOpen(false);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900/95 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-amber-400 whitespace-nowrap"
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{isOnStage ? 'Turun' : 'Panggung'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setActionMenuOpen(false);
                        onOpenMixer();
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900/95 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-100 hover:border-amber-400 whitespace-nowrap"
                    >
                      <Sliders className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>Mixer FOH</span>
                    </button>

                    <button
                      onClick={() => {
                        setActionMenuOpen(false);
                        onOpenRack();
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900/95 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-100 hover:border-emerald-400 whitespace-nowrap"
                    >
                      <Server className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>Rack & Kabel</span>
                    </button>

                    <button
                      onClick={() => {
                        onTriggerInteract();
                        setActionMenuOpen(false);
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        hovered
                          ? 'border-amber-400 bg-amber-500 text-zinc-950'
                          : 'border-zinc-700 bg-zinc-900/95 text-zinc-200 hover:bg-zinc-800'
                      }`}
                    >
                      <Hand className="h-3.5 w-3.5 shrink-0" />
                      <span>Interaksi</span>
                    </button>

                    {onToggleGensetPower && (
                      <button
                        onClick={onToggleGensetPower}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          gensetPowerOn
                            ? 'border-emerald-500/70 bg-emerald-950/50 text-emerald-300 hover:bg-emerald-900/60'
                            : 'border-red-500/70 bg-red-950/60 text-red-300 hover:bg-red-900/70'
                        }`}
                      >
                        <Zap className="h-3.5 w-3.5 shrink-0" />
                        <span>{gensetPowerOn ? 'Genset ON' : 'Genset OFF'}</span>
                      </button>
                    )}

                    {onToggleGensetAudio && (
                      <button
                        onClick={onToggleGensetAudio}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          gensetAudioEnabled
                            ? 'border-amber-500/60 bg-zinc-900/95 text-amber-300 hover:bg-zinc-800'
                            : 'border-zinc-700 bg-zinc-900/95 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        {gensetAudioEnabled ? (
                          <Volume2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{gensetAudioEnabled ? 'Suara Genset' : 'Genset Mute'}</span>
                      </button>
                    )}

                    {onToggleAmbientAudio && (
                      <button
                        onClick={onToggleAmbientAudio}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          ambientAudioEnabled
                            ? 'border-sky-500/60 bg-sky-950/40 text-sky-300 hover:bg-sky-900/50'
                            : 'border-zinc-700 bg-zinc-900/95 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        {ambientAudioEnabled ? (
                          <Wind className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{ambientAudioEnabled ? 'Suara Alam ON' : 'Alam Mute'}</span>
                      </button>
                    )}

                    {onToggleGudangDoor && (
                      <button
                        onClick={onToggleGudangDoor}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          gudangDoorOpen
                            ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                            : 'border-amber-500/60 bg-amber-950/40 text-amber-300 hover:bg-amber-900/50'
                        }`}
                      >
                        {gudangDoorOpen ? (
                          <DoorOpen className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <DoorClosed className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{gudangDoorOpen ? 'Pintu Gudang: Buka' : 'Pintu Gudang: Tutup'}</span>
                      </button>
                    )}

                    {onToggleStudioDoor && (
                      <button
                        onClick={onToggleStudioDoor}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          studioDoorOpen
                            ? 'border-sky-500/60 bg-sky-950/40 text-sky-300 hover:bg-sky-900/50'
                            : 'border-amber-500/60 bg-amber-950/40 text-amber-300 hover:bg-amber-900/50'
                        }`}
                      >
                        {studioDoorOpen ? (
                          <DoorOpen className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <DoorClosed className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{studioDoorOpen ? 'Pintu Studio: Buka' : 'Pintu Studio: Tutup'}</span>
                      </button>
                    )}

                    {onOpenWorkshop && (
                      <button
                        onClick={() => {
                          onOpenWorkshop();
                          setActionMenuOpen(false);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-950/50 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-900/60 transition-colors whitespace-nowrap"
                      >
                        <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>
                          {faultyEquipmentCount > 0
                            ? `Servis Gudang (${faultyEquipmentCount})`
                            : 'Servis Gudang'}
                        </span>
                      </button>
                    )}

                    {onOpenLifeModal && (
                      <button
                        onClick={() => {
                          onOpenLifeModal(null, 'bills');
                          setActionMenuOpen(false);
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/60 bg-emerald-950/50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-900/60 transition-colors whitespace-nowrap"
                      >
                        <Backpack className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>Tagihan &amp; Armada</span>
                      </button>
                    )}

                    {(() => {
                      const jobsList =
                        activeRentalJobs.length > 0
                          ? activeRentalJobs
                          : activeRentalJob
                            ? [activeRentalJob]
                            : [];
                      return (
                        <div className="col-span-2 rounded-lg border border-emerald-500/60 bg-emerald-950/35 p-2 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              <Truck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              <span>Otomatis Kru &amp; Armada 4 Truk</span>
                            </span>
                            <span className="rounded border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase text-emerald-200 tabular-nums">
                              {jobsList.length > 0
                                ? `${jobsList.length}/4 Truk Jalan · B${simMonth} H${simDay}`
                                : `SIAGA 4 TRUK · B${simMonth} H${simDay}`}
                            </span>
                          </div>

                          {jobsList.length > 0 && (
                            <div className="flex flex-col gap-1 max-h-44 overflow-y-auto pr-0.5">
                              {jobsList.map((job) => {
                                const tSpec = TRUCK_FLEET_SPECS.find(
                                  (t) => t.id === job.assignedTruckId
                                );
                                const isLineArray = job.soundRigType === 'line_array';
                                const rigBadgeText = isLineArray ? 'LINE ARRAY' : 'GAJAHAN';
                                const totalGear = Math.max(1, job.gearIds.length);
                                const rigStepDesc =
                                  job.genre === 'pernikahan'
                                    ? job.stageRigStep === 0
                                      ? 'Tahap 1/4: Gelar Karpet Merah & Alas Pelaminan'
                                      : job.stageRigStep === 1
                                        ? 'Tahap 2/4: Pasang Tenda Tarub Putih-Emas & Tiang Kain'
                                        : job.stageRigStep === 2
                                          ? 'Tahap 3/4: Dekor Gebyok, Kursi Pengantin & Janur Kuning'
                                          : 'Tahap 4/4: Tata Kursi Tamu, Prasmanan, Kotak Amplop & Sound'
                                    : job.stageRigStep === 0
                                      ? 'Tahap 1/4: Pasang Dek Panggung'
                                      : job.stageRigStep === 1
                                        ? 'Tahap 2/4: Dirikan Tiang Truss'
                                        : job.stageRigStep === 2
                                          ? 'Tahap 3/4: Kerek Atap & Tenda FOH'
                                          : 'Tahap 4/4: Pasang Backdrop & Par LED';
                                const slotSpec = JOB_VENUE_SLOTS[job.venueSlotIndex];
                                const cityLabel = job.cityName ?? slotSpec?.shortCity ?? `Arena #${job.venueSlotIndex + 1}`;
                                const provTag = job.province ?? slotSpec?.province ?? 'Jateng';
                                const distKm = job.distanceKm ?? slotSpec?.distanceKm;
                                let phaseLabel = '';
                                let progressPct = 0;
                                if (job.phase === 'loading') {
                                  phaseLabel = `Muat Alat & ACC ke Bak Truk (${job.loadedCount}/${totalGear})`;
                                  progressPct = Math.round((job.loadedCount / totalGear) * 100);
                                } else if (job.phase === 'transit_to_site') {
                                  phaseLabel = `Konvoi ke ${cityLabel}${distKm ? ` (${distKm} km)` : ''} · ${totalGear} Alat`;
                                  progressPct = Math.min(100, Math.round(((job.stepTimer ?? 0) / 11) * 100));
                                } else if (job.phase === 'rigging_at_site') {
                                  if (job.includesStageRig && job.stageRigStep < 4) {
                                    phaseLabel = rigStepDesc;
                                    progressPct = Math.round((job.stageRigStep / 4) * 50);
                                  } else {
                                    const rigged = job.riggedCount ?? 0;
                                    phaseLabel = `Menata Sound & ACC FOH (${rigged}/${totalGear})`;
                                    progressPct = Math.round(
                                      (job.includesStageRig ? 50 : 0) +
                                        (rigged / totalGear) * (job.includesStageRig ? 50 : 100)
                                    );
                                  }
                                } else if (job.phase === 'on_job') {
                                  phaseLabel = `LIVE ${cityLabel} · H${job.currentJobDay}/${job.durationDays}`;
                                  progressPct = 100;
                                } else if (job.phase === 'dismantling_at_site') {
                                  const dism = job.dismantledCount ?? 0;
                                  if (dism < totalGear) {
                                    phaseLabel = `Bongkar Sound & ACC ke Truk (${dism}/${totalGear})`;
                                    progressPct = Math.round((dism / totalGear) * (job.includesStageRig ? 50 : 100));
                                  } else {
                                    phaseLabel =
                                      job.genre === 'pernikahan'
                                        ? `Bongkar Dekor Pelaminan & Tarub (Sisa ${job.stageRigStep}/4)`
                                        : `Turunkan Rigging Panggung (Sisa ${job.stageRigStep}/4)`;
                                    progressPct = Math.round(50 + ((4 - job.stageRigStep) / 4) * 50);
                                  }
                                } else if (job.phase === 'returning_to_gudang') {
                                  phaseLabel = `Konvoi Pulang dari ${cityLabel} ke Gudang`;
                                  progressPct = Math.min(100, Math.round(((job.stepTimer ?? 0) / 11) * 100));
                                } else {
                                  phaseLabel = `Bongkar & Tata ke Rak Gudang (${job.unloadedCount}/${totalGear})`;
                                  progressPct = Math.round((job.unloadedCount / totalGear) * 100);
                                }

                                return (
                                  <div
                                    key={`${job.assignedTruckId}-${job.venueSlotIndex}`}
                                    className="rounded border border-zinc-800 bg-zinc-950/90 px-2 py-1.5 text-[10px] flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1 flex-wrap">
                                        <span className="rounded bg-sky-500/20 border border-sky-400/40 px-1 py-0.2 font-mono-tech text-[8.5px] font-bold text-sky-300">
                                          {tSpec?.shortTag ?? 'Truk'}
                                        </span>
                                        <span
                                          className={`rounded border px-1 py-0.2 font-mono-tech text-[8.5px] font-bold ${
                                            isLineArray
                                              ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                                              : 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                          }`}
                                        >
                                          {rigBadgeText}
                                        </span>
                                        <span
                                          className={`rounded border px-1 py-0.2 font-mono-tech text-[8.5px] font-bold ${
                                            provTag === 'Jatim'
                                              ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                                              : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                          }`}
                                        >
                                          {provTag.toUpperCase()}
                                        </span>
                                        <span className="font-bold text-white truncate">
                                          {job.genre.toUpperCase()} · {job.title}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between gap-2 font-mono-tech text-[9px] text-amber-300 tabular-nums mt-0.5">
                                        <span className="truncate">{phaseLabel}</span>
                                        <span className="shrink-0 text-emerald-300 font-bold">
                                          {progressPct}%
                                        </span>
                                      </div>
                                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                                        <div
                                          className="h-full rounded-full bg-emerald-400 transition-transform duration-200 origin-left"
                                          style={{ transform: `scaleX(${Math.max(0.03, progressPct / 100)})` }}
                                        />
                                      </div>
                                    </div>
                                    {onWarpToVenueSlot && (
                                      <button
                                        onClick={() => {
                                          onWarpToVenueSlot(job.venueSlotIndex);
                                          setActionMenuOpen(false);
                                        }}
                                        className="shrink-0 rounded border border-amber-400/60 bg-amber-500/20 px-1.5 py-1 text-[9px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950 transition-colors whitespace-nowrap"
                                        title={`Terbang ke ${cityLabel}`}
                                      >
                                        Lokasi
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-1">
                            <button
                              onClick={() => {
                                if (onWarpToVenueSlot) {
                                  onWarpToVenueSlot(jobsList[0]?.venueSlotIndex ?? 0);
                                } else {
                                  onSelectPreset('pabrik_bpa');
                                }
                                setActionMenuOpen(false);
                              }}
                              className="flex items-center justify-center gap-1 rounded border border-amber-400/70 bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950 transition-colors whitespace-nowrap"
                            >
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span>Lihat Lokasi Job 3D</span>
                            </button>
                            <button
                              onClick={() => {
                                onSelectPreset('markas_bpa');
                                setActionMenuOpen(false);
                              }}
                              className="flex items-center justify-center gap-1 rounded border border-sky-400/70 bg-sky-500/20 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500 hover:text-zinc-950 transition-colors whitespace-nowrap"
                            >
                              <Truck className="h-3 w-3 shrink-0" />
                              <span>Lihat Gudang 3D</span>
                            </button>
                          </div>

                          {onOpenCrewPayroll && (
                            <button
                              onClick={() => {
                                onOpenCrewPayroll(null);
                                setActionMenuOpen(false);
                              }}
                              className="flex items-center justify-between gap-2 rounded border border-emerald-400/70 bg-emerald-500 px-2.5 py-1.5 text-[10.5px] font-bold text-zinc-950 hover:bg-emerald-400 transition-colors whitespace-nowrap"
                              title="Buka detail 4 armada truk, Line Array vs Gajahan & gaji bulanan"
                            >
                              <span className="flex items-center gap-1.5">
                                <Wallet className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                  {unpaidCrewCount > 0
                                    ? `Panel 4 Truk & Gaji (${unpaidCrewCount} Belum Lunas)`
                                    : 'Panel Job Otomatis & Gaji Bulanan'}
                                </span>
                              </span>
                              <span className="font-mono-tech text-[9.5px] font-extrabold">
                                Kas Rp {(kasSaldo / 1_000_000).toFixed(1)} Jt
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    <button
                      onClick={() => {
                        setShowPromoModal(true);
                        setActionMenuOpen(false);
                      }}
                      className="col-span-2 flex items-center justify-between gap-2 rounded-lg border border-amber-400/70 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30 transition-colors whitespace-nowrap"
                      title="Download desain ikon resmi 512x512 PNG untuk Uptodown & kit promo"
                    >
                      <span className="flex items-center gap-1.5">
                        <Download className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>Icon Uptodown (512×512 PNG) &amp; Kit Promo</span>
                      </span>
                      <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-zinc-950">
                        SIAP UPLOAD
                      </span>
                    </button>

                  </div>

                  {/* Folder Peralatan Panggung & Sound System (Tertata Per Folder, Pasang 1 per 1) */}
                  <div className="border-t border-zinc-800 pt-1.5 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                        <FolderOpen className="h-2.5 w-2.5" />
                        <span>Folder Peralatan (1 per 1)</span>
                      </span>
                      {onApplyOrkesPhotoPreset && (
                        <button
                          onClick={onApplyOrkesPhotoPreset}
                          className="rounded border border-emerald-500/50 bg-emerald-950/50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 hover:bg-emerald-900/60 transition-colors"
                          title="Susun otomatis seluruh alat & ampli di panggung sesuai foto Orkes"
                        >
                          Tata Ulang Foto
                        </button>
                      )}
                    </div>

                    {/* Tombol Kembalikan Alat & Simpan Susunan Panggung */}
                    <div className="grid grid-cols-2 gap-1">
                      {onRestorePreviousBoxes && (
                        <button
                          onClick={() => {
                            onRestorePreviousBoxes();
                            setJustRestoredLayout(true);
                            window.setTimeout(() => setJustRestoredLayout(false), 1600);
                          }}
                          disabled={backupCount === 0 && savedCustomCount === 0}
                          className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                            justRestoredLayout
                              ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                              : backupCount > 0 || savedCustomCount > 0
                              ? 'border-sky-400/80 bg-sky-950/70 text-sky-200 hover:bg-sky-900/80'
                              : 'border-zinc-800 bg-zinc-900/40 text-zinc-500 cursor-not-allowed'
                          }`}
                          title="Kembalikan susunan alat, ampli, & box yang sebelumnya terhapus/berubah"
                        >
                          {justRestoredLayout ? (
                            <Check className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Undo2 className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>
                            {justRestoredLayout
                              ? 'Kembali!'
                              : backupCount > 0
                              ? `Kembalikan Alat (${backupCount})`
                              : savedCustomCount > 0
                              ? 'Kembalikan Simpanan'
                              : 'Kembalikan Alat'}
                          </span>
                        </button>
                      )}

                      {onSaveCustomLayout && (
                        <button
                          onClick={() => {
                            onSaveCustomLayout();
                            setJustSavedLayout(true);
                            window.setTimeout(() => setJustSavedLayout(false), 1600);
                          }}
                          className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                            justSavedLayout
                              ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                              : 'border-amber-500/60 bg-amber-950/40 text-amber-200 hover:bg-amber-900/50'
                          }`}
                          title="Simpan permanen susunan alat & speaker saat ini agar tidak hilang"
                        >
                          {justSavedLayout ? (
                            <Check className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Save className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>
                            {justSavedLayout
                              ? `Tersimpan (${totalBoxesCount})`
                              : 'Simpan Susunan'}
                          </span>
                        </button>
                      )}

                      {savedCustomCount > 0 && onLoadCustomLayout && (
                        <button
                          onClick={() => {
                            onLoadCustomLayout();
                            setJustRestoredLayout(true);
                            window.setTimeout(() => setJustRestoredLayout(false), 1600);
                          }}
                          className="col-span-2 flex items-center justify-center gap-1 rounded-lg border border-emerald-500/50 bg-emerald-950/40 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-900/50 transition-colors whitespace-nowrap"
                          title="Muat langsung susunan yang pernah kamu Simpan Susunan"
                        >
                          <Undo2 className="h-3 w-3 shrink-0" />
                          <span>Muat Susunan Tersimpan ({savedCustomCount} Unit)</span>
                        </button>
                      )}

                      {/* Cloud Sync Firebase (Update Susunan Otomatis antar Link Preview & Publish) */}
                      <div className="col-span-2 rounded-lg border border-sky-500/35 bg-sky-950/25 p-1.5 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-1 text-[9.5px]">
                          <span className="flex items-center gap-1 font-bold text-sky-300 truncate">
                            <Cloud className="h-3 w-3 shrink-0" />
                            <span>
                              {cloudUserEmail
                                ? cloudUserEmail
                                : 'Cloud Sync (Anti Hilang & Auto Update)'}
                            </span>
                          </span>
                          {cloudRevision !== null && (
                            <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1 py-0.2 text-[8.5px] font-bold text-emerald-300 shrink-0">
                              Rev #{cloudRevision}
                            </span>
                          )}
                        </div>
                        {cloudUserEmail ? (
                          <div className="flex items-center gap-1">
                            {onSyncLayoutToCloud && (
                              <button
                                onClick={() => onSyncLayoutToCloud(Boolean(isCloudOwner))}
                                disabled={cloudSyncStatus === 'syncing'}
                                className={`flex-1 flex items-center justify-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                                  cloudSyncStatus === 'syncing'
                                    ? 'border-sky-400/50 bg-sky-900/60 text-sky-200'
                                    : cloudSyncStatus === 'synced'
                                    ? 'border-emerald-400/70 bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/40'
                                    : 'border-sky-400/70 bg-sky-600/30 text-sky-100 hover:bg-sky-500/40'
                                }`}
                              >
                                <CloudUpload className="h-3 w-3 shrink-0" />
                                <span>
                                  {cloudSyncStatus === 'syncing'
                                    ? 'Menyimpan ke Cloud...'
                                    : isCloudOwner
                                    ? 'Update Live Semua Link'
                                    : 'Simpan Backup Cloud'}
                                </span>
                              </button>
                            )}
                            {onCloudSignOut && (
                              <button
                                onClick={onCloudSignOut}
                                className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[9.5px] font-semibold text-zinc-300 hover:bg-zinc-800"
                                title="Keluar akun Google Cloud"
                              >
                                Keluar
                              </button>
                            )}
                          </div>
                        ) : (
                          onCloudSignIn && (
                            <button
                              onClick={onCloudSignIn}
                              className="flex items-center justify-center gap-1.5 rounded-md border border-sky-400/60 bg-sky-500/20 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/35 transition-colors whitespace-nowrap"
                            >
                              <LogIn className="h-3 w-3 shrink-0" />
                              <span>Login Google (Simpan &amp; Sync Cloud)</span>
                            </button>
                          )
                        )}
                        {cloudSyncStatus === 'error' && cloudErrorMsg && (
                          <span className="text-[9px] text-red-400 truncate" title={cloudErrorMsg}>
                            {cloudErrorMsg}
                          </span>
                        )}
                      </div>

                      {onGetExportLayoutCode && (
                        <button
                          onClick={() => {
                            const code = onGetExportLayoutCode();
                            setExportedCodeText(code);
                            setImportCodeText('');
                            setImportStatus('idle');
                            setCodeCopied(false);
                            setLayoutCodeModalOpen(true);
                            setActionMenuOpen(false);
                            if (navigator.clipboard?.writeText) {
                              navigator.clipboard
                                .writeText(code)
                                .then(() => setCodeCopied(true))
                                .catch(() => {});
                            }
                          }}
                          className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-500/15 px-2 py-1.5 text-[10.5px] font-bold text-amber-300 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
                          title="Salin kode susunan panggung untuk dijadikan tampilan awal web permanen"
                        >
                          <Share2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Jadikan Awal Web (Salin Kode)</span>
                        </button>
                      )}
                    </div>

                    {GEAR_FOLDERS.map((folder) => {
                      const isOpen = activeMenuFolder === folder.id;
                      const folderTotal = folder.items.reduce(
                        (sum, item) => sum + (orkesCounts[item.type] ?? 0),
                        0
                      );
                      const FolderIcon = isOpen ? FolderOpen : Folder;
                      const AccentIcon =
                        folder.id === 'instruments'
                          ? Music
                          : folder.id === 'stage_amps'
                          ? Volume2
                          : folder.id === 'speakers'
                          ? Speaker
                          : Server;

                      return (
                        <div
                          key={folder.id}
                          className="rounded-lg border border-zinc-800 bg-zinc-900/70 overflow-hidden"
                        >
                          <button
                            onClick={() =>
                              setActiveMenuFolder((prev) => (prev === folder.id ? null : folder.id))
                            }
                            className={`w-full flex items-center justify-between px-2 py-1.5 text-left transition-colors ${
                              isOpen ? 'bg-zinc-800/90 text-amber-300' : 'text-zinc-200 hover:bg-zinc-800/50'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 text-[10.5px] font-bold">
                              <FolderIcon className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                              <AccentIcon className="h-3 w-3 text-emerald-400 shrink-0" />
                              <span>{folder.title}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono-tech text-[8.5px] text-zinc-300">
                                {folderTotal > 0 ? `Terpasang: ${folderTotal}` : folder.badge}
                              </span>
                              {isOpen ? (
                                <ChevronUp className="h-3 w-3 text-zinc-400" />
                              ) : (
                                <ChevronDown className="h-3 w-3 text-zinc-400" />
                              )}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="p-1.5 border-t border-zinc-800/80 grid grid-cols-2 gap-1 bg-zinc-950/50">
                              {folder.items.map((item, idx) => {
                                const qty = orkesCounts[item.type] ?? 0;
                                return (
                                  <button
                                    key={`${item.type}_${idx}`}
                                    onClick={() => onAddSpeakerBox(item.type, item.side)}
                                    className={`flex items-center justify-between rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors ${
                                      qty > 0
                                        ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200 hover:border-emerald-400'
                                        : 'border-zinc-700/80 bg-zinc-900 text-zinc-200 hover:border-amber-400 hover:text-amber-200'
                                    }`}
                                  >
                                    <span className="truncate">{item.label}</span>
                                    <span className="ml-1 shrink-0 font-mono-tech text-[9px] text-amber-400">
                                      {qty > 0 ? `×${qty}` : '+'}
                                    </span>
                                  </button>
                                );
                              })}

                              {folder.id === 'instruments' && onClearOrkesInstruments && (
                                <button
                                  onClick={onClearOrkesInstruments}
                                  className="flex items-center justify-center gap-1 rounded-md border border-red-500/40 bg-red-950/30 px-2 py-1 text-[10px] font-semibold text-red-300 hover:bg-red-900/40"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                  <span>Lepas Alat</span>
                                </button>
                              )}

                              {folder.id === 'stage_amps' && onClearStageAmps && (
                                <button
                                  onClick={onClearStageAmps}
                                  className="flex items-center justify-center gap-1 rounded-md border border-red-500/40 bg-red-950/30 px-2 py-1 text-[10px] font-semibold text-red-300 hover:bg-red-900/40"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                  <span>Lepas Ampli</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Mobile Quick Location Warp */}
                  <div className="border-t border-zinc-800 pt-1.5">
                    <div className="mb-1 flex items-center gap-1 px-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                      <MapPin className="h-2.5 w-2.5 text-amber-400" />
                      <span>Lokasi Cepat</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'foh', label: 'FOH' },
                          { id: 'mixer', label: 'Mixer' },
                          { id: 'stage', label: 'Panggung' },
                          { id: 'drone_show', label: 'Sudut Studio' },
                          { id: 'truck_genset', label: 'Truk' },
                          { id: 'markas_bpa', label: 'Markas' },
                          { id: 'pabrik_bpa', label: 'Lokasi Job' },
                          { id: 'rumah_bangto', label: 'Dlm Rumah' },
                        ] as { id: CameraPresetId; label: string }[]
                      ).map((loc) => (
                        <button
                          key={loc.id}
                          onClick={() => {
                            onSelectPreset(loc.id);
                            setActionMenuOpen(false);
                          }}
                          className="rounded-md border border-zinc-700/80 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-amber-400 hover:text-amber-300"
                        >
                          {loc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">


                {onToggleFactoryDoor &&
                  (playerZone.includes('PABRIK') || hovered?.category === 'pabrik_door') && (
                    <button
                      onClick={onToggleFactoryDoor}
                      className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-xl transition-colors whitespace-nowrap ${
                        factoryDoorOpen
                          ? 'border-sky-500/80 bg-sky-950/90 text-sky-300 hover:bg-sky-900'
                          : 'border-amber-500/80 bg-amber-950/90 text-amber-300 hover:bg-amber-900'
                      }`}
                    >
                      {factoryDoorOpen ? (
                        <DoorOpen className="h-4 w-4 shrink-0" />
                      ) : (
                        <DoorClosed className="h-4 w-4 shrink-0" />
                      )}
                      <span>{factoryDoorOpen ? 'Tutup Pintu Pabrik' : 'Buka Pintu Pabrik'}</span>
                    </button>
                  )}

                {onOpenWorkshop &&
                  (playerZone.includes('GUDANG') ||
                    playerZone.includes('MARKAS') ||
                    hovered?.category === 'gudang_servis') && (
                    <button
                      onClick={() => onOpenWorkshop()}
                      className="flex items-center gap-1.5 rounded-xl border border-amber-500/80 bg-zinc-950/95 px-3 py-2 text-xs font-bold text-amber-300 shadow-xl hover:bg-amber-500 hover:text-zinc-950 transition-colors whitespace-nowrap"
                    >
                      <Wrench className="h-4 w-4 shrink-0" />
                      <span>
                        {faultyEquipmentCount > 0
                          ? `Meja Servis (${faultyEquipmentCount})`
                          : 'Meja Servis Gudang'}
                      </span>
                    </button>
                  )}


                {onToggleGudangDoor &&
                  (playerZone.includes('GUDANG') ||
                    playerZone.includes('MARKAS') ||
                    hovered?.category === 'gudang_shutter') && (
                    <button
                      onClick={onToggleGudangDoor}
                      className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-xl transition-colors whitespace-nowrap ${
                        gudangDoorOpen
                          ? 'border-emerald-500/80 bg-emerald-950/90 text-emerald-300 hover:bg-emerald-900'
                          : 'border-amber-500/80 bg-amber-950/90 text-amber-300 hover:bg-amber-900'
                      }`}
                    >
                      {gudangDoorOpen ? (
                        <DoorOpen className="h-4 w-4 shrink-0" />
                      ) : (
                        <DoorClosed className="h-4 w-4 shrink-0" />
                      )}
                      <span>{gudangDoorOpen ? 'Tutup Pintu Gudang' : 'Buka Pintu Gudang'}</span>
                    </button>
                  )}

                {onToggleStudioDoor &&
                  (playerZone.includes('STUDIO') ||
                    hovered?.category === 'studio_shutter') && (
                    <button
                      onClick={onToggleStudioDoor}
                      className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-xl transition-colors whitespace-nowrap ${
                        studioDoorOpen
                          ? 'border-sky-500/80 bg-sky-950/90 text-sky-300 hover:bg-sky-900'
                          : 'border-amber-500/80 bg-amber-950/90 text-amber-300 hover:bg-amber-900'
                      }`}
                    >
                      {studioDoorOpen ? (
                        <DoorOpen className="h-4 w-4 shrink-0" />
                      ) : (
                        <DoorClosed className="h-4 w-4 shrink-0" />
                      )}
                      <span>{studioDoorOpen ? 'Tutup Pintu Studio' : 'Buka Pintu Studio'}</span>
                    </button>
                  )}

                <button
                  onClick={() => setActionMenuOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold shadow-xl transition-colors whitespace-nowrap ${
                    actionMenuOpen
                      ? 'border-amber-400 bg-amber-500 text-zinc-950'
                      : 'border-amber-500/70 bg-zinc-950/90 text-amber-300 hover:bg-zinc-900'
                  }`}
                >
                  {actionMenuOpen ? (
                    <>
                      <X className="h-4 w-4 shrink-0" />
                      <span>Tutup Menu</span>
                    </>
                  ) : (
                    <>
                      <LayoutGrid className="h-4 w-4 shrink-0" />
                      <span>Menu Mode</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* UNIFIED COMPACT BOTTOM MP3 MINI-PLAYER + COLLAPSIBLE CONTROL DOCK */}
          <div className="pointer-events-auto flex flex-col items-center gap-1 w-full max-w-4xl">
            {mp3State.isLoaded && (
              mp3PillMinimized ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-zinc-950/75 px-2.5 py-1 shadow-lg">
                  <button
                    onClick={onTogglePlay}
                    className={`flex h-5 w-5 items-center justify-center rounded font-bold ${
                      mp3State.isPlaying ? 'bg-emerald-500 text-zinc-950' : 'bg-amber-500 text-zinc-950'
                    }`}
                  >
                    {mp3State.isPlaying ? (
                      <Pause className="h-2.5 w-2.5 fill-current" />
                    ) : (
                      <Play className="h-2.5 w-2.5 fill-current" />
                    )}
                  </button>
                  <button
                    onClick={() => setMp3PillMinimized(false)}
                    className="flex items-center gap-1 font-mono-tech text-[10px] text-sky-300 hover:text-white"
                  >
                    <Music className="h-3 w-3" />
                    <span className="tabular-nums">
                      {`${Math.floor(mp3State.currentTime / 60)}:${String(Math.floor(mp3State.currentTime % 60)).padStart(2, '0')} / ${Math.floor((mp3State.duration || 0) / 60)}:${String(Math.floor((mp3State.duration || 0) % 60)).padStart(2, '0')}`}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="flex w-[min(74vw,430px)] items-center gap-1 rounded-xl border border-sky-400/30 bg-zinc-950/78 px-2 py-1 shadow-xl">
                  <button
                    onClick={() => onPrevMp3?.()}
                    className="flex h-6 w-5 shrink-0 items-center justify-center rounded-md border border-zinc-700/80 bg-zinc-900/90 text-zinc-300 hover:bg-sky-600 hover:text-white transition-colors"
                    title="Lagu Sebelumnya (Prev)"
                  >
                    <SkipBack className="h-2.5 w-2.5 fill-current" />
                  </button>

                  <button
                    onClick={onTogglePlay}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-bold transition-colors ${
                      mp3State.isPlaying
                        ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                        : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                    }`}
                    title={mp3State.isPlaying ? 'Pause MP3' : 'Putar MP3'}
                  >
                    {mp3State.isPlaying ? (
                      <Pause className="h-3 w-3 fill-current" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" />
                    )}
                  </button>

                  <button
                    onClick={() => onStopMp3?.()}
                    className="flex h-6 w-5 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900/90 text-zinc-300 hover:bg-red-600 hover:text-white transition-colors"
                    title="Stop"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                  </button>

                  <button
                    onClick={() => onNextMp3?.()}
                    className="flex h-6 w-5 shrink-0 items-center justify-center rounded-md border border-zinc-700/80 bg-zinc-900/90 text-zinc-300 hover:bg-sky-600 hover:text-white transition-colors"
                    title="Lagu Berikutnya (Next)"
                  >
                    <SkipForward className="h-2.5 w-2.5 fill-current" />
                  </button>

                  <div className="flex min-w-0 flex-1 flex-col px-0.5">
                    <div className="flex items-center justify-between gap-1.5 text-[9.5px]">
                      <span className="truncate font-medium text-zinc-100">
                        {(mp3State.playlistCount ?? 0) > 1
                          ? `[${(mp3State.playlistIndex ?? 0) + 1}/${mp3State.playlistCount}] ${mp3State.fileName}`
                          : mp3State.fileName}
                      </span>
                      <span className="font-mono-tech shrink-0 text-sky-400 tabular-nums">
                        {`${Math.floor(mp3State.currentTime / 60)}:${String(Math.floor(mp3State.currentTime % 60)).padStart(2, '0')}/${Math.floor((mp3State.duration || 0) / 60)}:${String(Math.floor((mp3State.duration || 0) % 60)).padStart(2, '0')}`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={mp3State.duration || 100}
                      step={0.5}
                      value={mp3State.currentTime}
                      onChange={(e) => onSeekMp3?.(parseFloat(e.target.value))}
                      className="mt-0.5 h-1 w-full cursor-pointer accent-sky-400"
                    />
                  </div>

                  <button
                    onClick={() => {
                      soundEngine.primeHardwareAudioOnGesture();
                      soundEngine.unlock().catch(() => {});
                      mp3InputRef.current?.click();
                    }}
                    className="shrink-0 rounded border border-sky-500/40 bg-sky-600/20 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-300 hover:bg-sky-600 hover:text-white transition-colors"
                    title="Ganti Lagu MP3 (Bisa Pilih Banyak Lagu)"
                  >
                    Ganti
                  </button>

                  <button
                    onClick={() => setMp3PillMinimized(true)}
                    className="shrink-0 rounded p-0.5 text-zinc-400 hover:text-white"
                    title="Perkecil MP3"
                  >
                    <Minimize2 className="h-3 w-3" />
                  </button>
                </div>
              )
            )}

            <button
              onClick={() => setHudCollapsed(!hudCollapsed)}
              className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-zinc-700/70 bg-zinc-950/75 px-2.5 py-0.5 text-[9.5px] font-medium text-zinc-300 hover:text-white whitespace-nowrap"
            >
              <Eye className="h-3 w-3 text-amber-400" />
              <span>
                {hudCollapsed
                  ? `Panel Waktu & Cuaca${clockLabel ? ` · ${clockLabel}` : ''}`
                  : 'Tutup Panel'}
              </span>
              {hudCollapsed ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>

            {!hudCollapsed && (
              <div className="flex w-full flex-col gap-2 rounded-xl border border-zinc-700/80 bg-zinc-950/95 px-4 py-2.5 shadow-2xl">
              {/* Row 1: Time of Day | Weather | Tukang Sound (Rokok & Kopi) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] font-semibold text-zinc-400 mr-1 whitespace-nowrap">
                    Waktu:
                  </span>
                  <button
                    onClick={() => onToggleAutoTime?.()}
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      autoTime
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-700'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    <span>Auto{clockLabel ? ` (${clockLabel})` : ''}</span>
                  </button>
                  {(
                    [
                      { id: 'pagi', label: 'Pagi', icon: Sunrise },
                      { id: 'siang', label: 'Siang', icon: Sun },
                      { id: 'sore', label: 'Sore', icon: Sunset },
                      { id: 'malam', label: 'Malam', icon: Moon },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        onClick={() => onChangeTimeOfDay(t.id)}
                        className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          timeOfDay === t.id
                            ? autoTime
                              ? 'bg-amber-500/80 text-zinc-950 font-bold'
                              : 'bg-amber-500 text-zinc-950 font-bold'
                            : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] font-semibold text-zinc-400 mr-1 whitespace-nowrap">
                    Cuaca:
                  </span>
                  <button
                    onClick={() => onToggleAutoWeather?.()}
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      autoWeather
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-700'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    <span>Auto</span>
                  </button>
                  {(
                    [
                      { id: 'cerah', label: 'Cerah', icon: Sun },
                      { id: 'mendung', label: 'Mendung', icon: Cloud },
                      { id: 'hujan', label: 'Hujan + Petir', icon: CloudRain },
                    ] as const
                  ).map((w) => {
                    const Icon = w.icon;
                    return (
                      <button
                        key={w.id}
                        onClick={() => onChangeWeather(w.id)}
                        className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          weather === w.id
                            ? autoWeather
                              ? 'bg-sky-500/80 text-zinc-950 font-bold'
                              : 'bg-sky-500 text-zinc-950 font-bold'
                            : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{w.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tukang Sound: Rokok Kretek, Ngopi, & Warung Kopi */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={onToggleSmoking}
                    className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      isSmoking
                        ? 'bg-orange-500 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <Flame className="h-3 w-3" />
                    <span>{isSmoking ? 'Rokok ON' : 'Rokok OFF'}</span>
                  </button>

                  <button
                    onClick={onSipCoffee}
                    className="flex items-center gap-1 rounded-md bg-amber-900/60 border border-amber-700/60 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-800/70 transition-colors whitespace-nowrap"
                  >
                    <Coffee className="h-3 w-3 text-amber-400" />
                    <span>Ngopi Hitam</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Fader Cepat + Bass Horeg Boost + Pure MP3 Player Deck */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-[180px] flex-1">
                  <span className="font-mono-tech text-xs font-bold text-amber-400 whitespace-nowrap">
                    CH {selectedChannel.id} ({selectedChannel.shortName}):
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={selectedChannel.fader}
                    onChange={(e) => onQuickFaderChange(parseFloat(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                  />
                  <span className="font-mono-tech text-[11px] text-zinc-300 w-9 text-right">
                    {Math.round(selectedChannel.fader * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-2 min-w-[155px]">
                  <span className="flex items-center gap-1 font-mono-tech text-[11px] font-bold text-rose-400 whitespace-nowrap">
                    <Sparkles className="h-3 w-3" /> HOREG:
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1.8}
                    step={0.05}
                    value={audioFx.subHoregBoost}
                    onChange={(e) =>
                      onUpdateAudioFx({ subHoregBoost: parseFloat(e.target.value) })
                    }
                    className="h-1.5 w-20 cursor-pointer accent-rose-500"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      soundEngine.primeHardwareAudioOnGesture();
                      soundEngine.unlock().catch(() => {});
                      mp3InputRef.current?.click();
                    }}
                    className="flex items-center gap-1.5 rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-500 transition-colors whitespace-nowrap"
                  >
                    <Upload className="h-3 w-3 shrink-0" />
                    <span>{mp3State.isLoaded ? 'Ganti Lagu MP3' : 'Pilih Lagu MP3'}</span>
                  </button>

                  {mp3State.isLoaded ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onPrevMp3?.()}
                        className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 hover:bg-sky-600 hover:text-white"
                        title="Lagu Sebelumnya"
                      >
                        <SkipBack className="h-3 w-3 fill-current" />
                      </button>
                      <button
                        onClick={() => {
                          onChangeSource('mp3');
                          onTogglePlay();
                        }}
                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap max-w-[165px] truncate ${
                          mp3State.isPlaying
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'bg-amber-500 text-zinc-950'
                        }`}
                      >
                        {mp3State.isPlaying ? (
                          <Pause className="h-3 w-3 shrink-0 fill-current" />
                        ) : (
                          <Play className="h-3 w-3 shrink-0 fill-current" />
                        )}
                        <span className="truncate">
                          {mp3State.isPlaying ? `Pause · ${mp3State.fileName}` : `Play · ${mp3State.fileName}`}
                        </span>
                      </button>
                      <button
                        onClick={() => onStopMp3?.()}
                        className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 hover:bg-red-600 hover:text-white"
                        title="Stop MP3"
                      >
                        <Square className="h-3 w-3 fill-current" />
                      </button>
                      <button
                        onClick={() => onNextMp3?.()}
                        className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 hover:bg-sky-600 hover:text-white"
                        title="Lagu Berikutnya"
                      >
                        <SkipForward className="h-3 w-3 fill-current" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-zinc-400 font-mono-tech whitespace-nowrap">
                      Belum ada musik (Play MP3 sendiri)
                    </span>
                  )}
                </div>
              </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL EXPORT / IMPORT KODE TATA LETAK WEB PERMANEN */}
      {layoutCodeModalOpen && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
          <div className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-amber-500/60 bg-zinc-950 p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-amber-400" />
                <span className="font-display text-xs sm:text-sm font-bold text-amber-300 uppercase">
                  Jadikan Tampilan Awal Permanen
                </span>
              </div>
              <button
                onClick={() => setLayoutCodeModalOpen(false)}
                className="rounded-lg bg-zinc-900 p-1 text-zinc-400 hover:bg-red-600 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 text-[11px] leading-relaxed text-zinc-200">
              <p className="font-semibold text-amber-300">
                Susunan saat ini ({totalBoxesCount} unit) sudah tersimpan di browser ini.
              </p>
              <p className="mt-1 text-zinc-300">
                Supaya susunan ini ditanam permanen sebagai tampilan awal semua link web:
                <br />
                <b>1.</b> Tekan <b>Salin Kode</b> di bawah.
                <br />
                <b>2.</b> Tempel (Paste) &amp; kirim kode tersebut ke chat ini.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <textarea
                ref={exportTextareaRef}
                readOnly
                value={exportedCodeText}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
                rows={4}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 p-2 font-mono-tech text-[10px] text-emerald-300 focus:border-amber-400 focus:outline-none"
              />
              <button
                onClick={() => {
                  const ta = exportTextareaRef.current;
                  if (ta) {
                    ta.focus();
                    ta.select();
                  }
                  if (navigator.clipboard?.writeText) {
                    navigator.clipboard
                      .writeText(exportedCodeText)
                      .then(() => setCodeCopied(true))
                      .catch(() => {
                        try {
                          document.execCommand('copy');
                          setCodeCopied(true);
                        } catch {
                          // fallback: user already has text selected
                        }
                      });
                  } else {
                    try {
                      document.execCommand('copy');
                      setCodeCopied(true);
                    } catch {
                      // ignore
                    }
                  }
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                  codeCopied
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                }`}
              >
                {codeCopied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Kode Tersalin! Kirim ke Chat</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Salin Kode Tata Letak</span>
                  </>
                )}
              </button>
            </div>

            {onImportLayoutCode && (
              <div className="border-t border-zinc-800 pt-2.5 flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Muat / Tempel Kode Tata Letak (Opsional)
                </span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={importCodeText}
                    onChange={(e) => {
                      setImportCodeText(e.target.value);
                      setImportStatus('idle');
                    }}
                    placeholder="Tempel kode BPA_LAYOUT:... di sini"
                    className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono-tech text-[10px] text-zinc-100 placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      const ok = onImportLayoutCode(importCodeText);
                      setImportStatus(ok ? 'ok' : 'err');
                      if (ok) {
                        window.setTimeout(() => setLayoutCodeModalOpen(false), 900);
                      }
                    }}
                    className="rounded-lg border border-sky-500/60 bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-500 whitespace-nowrap"
                  >
                    Pasang
                  </button>
                </div>
                {importStatus === 'ok' && (
                  <span className="text-[10px] font-semibold text-emerald-400">
                    Susunan berhasil dipasang!
                  </span>
                )}
                {importStatus === 'err' && (
                  <span className="text-[10px] font-semibold text-red-400">
                    Format kode tidak valid. Pastikan salin seluruh kode BPA_LAYOUT:...
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {fullMapOpen && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4">
          <div className="flex w-full max-w-5xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-sky-500/50 bg-zinc-950 text-zinc-100 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-sky-400" />
                <div>
                  <h3 className="font-display text-xs sm:text-sm font-bold text-sky-300 uppercase tracking-wide">
                    PETA ETS2 FULL JATENG – FULL JATIM (TEGAL ↔ BANYUWANGI)
                  </h3>
                  <p className="font-mono-tech text-[10px] text-zinc-400 tabular-nums">
                    {dayInfo.weekdayName} H{simDay}/30 (Bln {simMonth}) · Omzet{' '}
                    <span className="text-emerald-400 font-bold">{formatRupiah(totalGrossRevenue)}</span>
                    {lifeSim ? ` · e-Toll ${formatRupiah(lifeSim.eTollBalance)} · Solar ${Math.round(lifeSim.truckFuel)}%` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setMapClickMode((prev) => (prev === 'teleport' ? 'gps' : 'teleport'))}
                  className={`min-h-[36px] rounded-lg border px-2.5 py-1 font-mono-tech text-[10px] font-bold transition-colors whitespace-nowrap ${
                    mapClickMode === 'gps'
                      ? 'border-sky-400 bg-sky-500 text-zinc-950'
                      : 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                  }`}
                >
                  Mode Klik: {mapClickMode === 'gps' ? 'Set GPS Kota' : 'Teleport'}
                </button>
                <button
                  onClick={() => setFullMapOpen(false)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-red-600 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {/* Interactive ETS2 Top-Down Map (-142..+262 X by -60..+60 Z) */}
              <div className="relative w-full overflow-hidden rounded-xl border border-zinc-800 bg-[#132418]">
                <svg
                  viewBox="-142 -60 404 120"
                  className="w-full h-auto cursor-crosshair select-none"
                  onClick={(e) => {
                    if (!onTeleportToCoords) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const worldX = -142 + ((e.clientX - rect.left) / rect.width) * 404;
                    const worldZ = -60 + ((e.clientY - rect.top) / rect.height) * 120;
                    onTeleportToCoords(worldX, worldZ, 0);
                    setFullMapOpen(false);
                  }}
                >
                  {/* Full Jateng + Jatim Province Terrain */}
                  <rect x="-142" y="-60" width="250" height="120" fill="#183020" />
                  <rect x="108" y="-60" width="154" height="120" fill="#1c2a1d" />
                  <rect x="-12" y="-12" width="24" height="24" fill="#2b4130" rx="1" />
                  <rect x="36" y="-13" width="48" height="27" fill="#243828" rx="1" />

                  {/* Provincial Region Header Badges */}
                  <rect x="-136" y="-58" width="240" height="5.5" fill="#065f46" fillOpacity="0.88" stroke="#34d399" strokeWidth="0.4" rx="1" />
                  <text x="-16" y="-54.3" textAnchor="middle" fill="#ecfdf5" fontSize="2.75" fontWeight="bold">
                    JATENG FULL: BREBES · TEGAL · CILACAP · PURWOKERTO · WONOSOBO · PURWOREJO · MAGELANG · MARKAS BPA · SOLO · SEMARANG · KUDUS · SRAGEN
                  </text>
                  <rect x="111" y="-58" width="146" height="5.5" fill="#881337" fillOpacity="0.88" stroke="#fb7185" strokeWidth="0.4" rx="1" />
                  <text x="184" y="-54.3" textAnchor="middle" fill="#ffe4e6" fontSize="3.1" fontWeight="bold">
                    PROVINSI JAWA TIMUR (FULL JATIM: MADIUN · TUBAN · KEDIRI · BLITAR · MALANG · SURABAYA SURAMADU · BANYUWANGI)
                  </text>

                  {/* Full East-West Highway Network: Pantura Utara, Tol Utara, Tol Selatan, Lintas Selatan */}
                  <rect x="-132" y="-47.6" width="382" height="3.2" fill="#334155" />
                  <rect x="-132" y="-16.8" width="382" height="2.6" fill="#475569" />
                  <rect x="-132" y="15.2" width="382" height="2.6" fill="#475569" />
                  <rect x="-132" y="44.4" width="382" height="3.2" fill="#334155" />

                  {/* Highway Dashed Center Markings */}
                  <line x1="-130" y1="-46.0" x2="248" y2="-46.0" stroke="#fde68a" strokeWidth="0.35" strokeDasharray="3.2 2.4" />
                  <line x1="-130" y1="-15.5" x2="248" y2="-15.5" stroke="#e2e8f0" strokeWidth="0.28" strokeDasharray="3.0 2.0" />
                  <line x1="-130" y1="16.5" x2="248" y2="16.5" stroke="#e2e8f0" strokeWidth="0.28" strokeDasharray="3.0 2.0" />
                  <line x1="-130" y1="46.0" x2="248" y2="46.0" stroke="#fde68a" strokeWidth="0.35" strokeDasharray="3.2 2.4" />

                  {/* North-South Highway Connectors */}
                  {[-124, -108, -84, -74, -64, -21, 16, 34.5, 48, 59.5, 85, 108, 134, 162, 176, 202, 242].map((cx) => (
                    <rect key={cx} x={cx - 1.5} y="-47.5" width="3.0" height="95.0" fill="#334155" />
                  ))}

                  {/* Provincial Border Line at x = 108 */}
                  <line x1="108" y1="-52" x2="108" y2="54" stroke="#fbbf24" strokeWidth="0.7" strokeDasharray="2.8 1.6" />

                  {/* Suramadu Bridge Symbol at Surabaya (x=202, z=-46) */}
                  <rect x="195" y="-50" width="14" height="8" fill="#0369a1" fillOpacity="0.45" stroke="#38bdf8" strokeWidth="0.45" rx="0.8" />

                  {/* Markas BPA Core Box */}
                  <g
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPreset('markas_bpa');
                      setFullMapOpen(false);
                    }}
                  >
                    <rect x="-42" y="-12.5" width="12" height="25" fill="#0ea5e9" fillOpacity="0.42" stroke="#38bdf8" strokeWidth="0.55" rx="0.9" />
                    <text x="-36" y="-1.5" textAnchor="middle" fill="#e0f2fe" fontSize="2.7" fontWeight="bold">MARKAS</text>
                    <text x="-36" y="2.2" textAnchor="middle" fill="#fde68a" fontSize="2.4" fontWeight="bold">BPA</text>
                  </g>

                  {/* 4 Job Arenas Highlight */}
                  {JOB_VENUE_SLOTS.map((slot) => {
                    const activeAtSlot = activeRentalJobs.find((j) => j.venueSlotIndex === slot.index);
                    const isLA = activeAtSlot?.soundRigType === 'line_array';
                    return (
                      <g
                        key={slot.index}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          onWarpToVenueSlot?.(slot.index);
                          setFullMapOpen(false);
                        }}
                      >
                        <rect
                          x={slot.stagePos[0] - 8.5}
                          y={slot.stagePos[2] - 4.5}
                          width="17"
                          height="9"
                          fill={activeAtSlot ? (isLA ? '#0891b2' : '#d97706') : '#1e293b'}
                          fillOpacity="0.6"
                          stroke={activeAtSlot ? '#fbbf24' : '#64748b'}
                          strokeWidth="0.5"
                          rx="0.9"
                        />
                      </g>
                    );
                  })}

                  {/* Active GPS Dashed Route Line from Player to Target City */}
                  {(() => {
                    const targetCity = ETS2_JATENG_JATIM_CITIES.find((c) => c.id === activeGpsCityId);
                    if (!mapSnap || !targetCity) return null;
                    return (
                      <line
                        x1={mapSnap.playerX}
                        y1={mapSnap.playerZ}
                        x2={targetCity.x}
                        y2={targetCity.z}
                        stroke="#38bdf8"
                        strokeWidth="0.95"
                        strokeDasharray="2.5 1.5"
                      />
                    );
                  })()}

                  {/* All 16 Clickable ETS2 City Nodes */}
                  {ETS2_JATENG_JATIM_CITIES.map((city) => {
                    const isGps = activeGpsCityId === city.id;
                    const fillCol =
                      city.province === 'Jatim'
                        ? '#e11d48'
                        : city.province === 'Batas'
                          ? '#d97706'
                          : city.province === 'Markas'
                            ? '#0284c7'
                            : '#059669';
                    return (
                      <g
                        key={city.id}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (mapClickMode === 'gps' && onSetGpsCity) {
                            onSetGpsCity(city);
                          } else {
                            onTeleportToCoords?.(city.x, city.z, city.yaw);
                            setFullMapOpen(false);
                          }
                        }}
                      >
                        <circle
                          cx={city.x}
                          cy={city.z}
                          r={isGps ? 4.4 : 3.2}
                          fill={fillCol}
                          stroke={isGps ? '#38bdf8' : '#ffffff'}
                          strokeWidth={isGps ? 1.1 : 0.6}
                        />
                        <rect
                          x={city.x - 13}
                          y={city.z - 8.8}
                          width="26"
                          height="4.4"
                          fill="#09090b"
                          fillOpacity="0.88"
                          stroke={isGps ? '#38bdf8' : '#52525b'}
                          strokeWidth="0.35"
                          rx="0.8"
                        />
                        <text
                          x={city.x}
                          y={city.z - 5.7}
                          textAnchor="middle"
                          fill={isGps ? '#7dd3fc' : '#f8fafc'}
                          fontSize="2.5"
                          fontWeight="bold"
                        >
                          {city.shortName}
                        </text>
                      </g>
                    );
                  })}

                  {/* Live 4 Armada Trucks */}
                  {mapSnap?.trucks.map((t, idx) => (
                    <g key={t.id} transform={`translate(${t.x}, ${t.z}) rotate(${(-t.rotY * 180) / Math.PI})`}>
                      <rect x="-2.2" y="-4.2" width="4.4" height="8.4" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.55" rx="0.6" />
                      <text x="0" y="1.0" textAnchor="middle" fill="#09090b" fontSize="2.4" fontWeight="bold">
                        T{idx + 1}
                      </text>
                    </g>
                  ))}

                  {/* Live Player Position + Heading */}
                  {mapSnap && (
                    <g
                      transform={`translate(${mapSnap.playerX}, ${mapSnap.playerZ}) rotate(${(-mapSnap.playerYaw * 180) / Math.PI})`}
                    >
                      <path d="M 0,0 L -4.2,-8.5 A 8.8,8.8 0 0,1 4.2,-8.5 Z" fill="#34d399" fillOpacity="0.42" />
                      <circle cx="0" cy="0" r="2.6" fill="#34d399" stroke="#ffffff" strokeWidth="0.7" />
                    </g>
                  )}
                </svg>
              </div>

              {/* Fasilitas Hidup & Belanja 1-Tap */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Fasilitas Kehidupan &amp; Belanja 24 Jam
                  </span>
                  {onOpenLifeModal && (
                    <button
                      onClick={() => {
                        setFullMapOpen(false);
                        onOpenLifeModal(null, 'bag');
                      }}
                      className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500 hover:text-zinc-950"
                    >
                      Buka Tas Ransel &amp; Status Hidup
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">
                  {(
                    [
                      { label: 'Alfamart 24H', shop: 'desa_alfamart', x: 34.0, z: 12.6, yaw: Math.PI },
                      { label: 'Indomaret Kopi', shop: 'desa_indomaret', x: 44.8, z: 12.6, yaw: Math.PI },
                      { label: 'SPBU & Bengkel', shop: 'desa_pertashop_bengkel', x: 56.2, z: 12.6, yaw: Math.PI },
                      { label: 'KM 519 Sragen', shop: 'desa_pertashop_bengkel', x: 96.0, z: 16.5, yaw: -Math.PI / 2 },
                      { label: 'Pasar & Bakso', shop: 'desa_pasar_kuliner', x: 50.4, z: -12.6, yaw: 0 },
                      { label: 'Angkringan', shop: 'desa_angkringan_mbah_karyo', x: 24.5, z: 18.2, yaw: 0 },
                      { label: 'Puskesmas 24H', shop: 'desa_puskesmas', x: 80.6, z: 12.6, yaw: Math.PI },
                      { label: 'Agen BriLink', shop: 'desa_agen_brilink', x: -34.0, z: -13.2, yaw: 0 },
                      { label: 'Balai Desa', shop: 'desa_balai_desa', x: 68.4, z: 12.6, yaw: Math.PI },
                      { label: 'Masjid Agung', shop: 'desa_masjid_agung', x: 36.2, z: -10.5, yaw: 0 },
                      { label: 'TB Sinar Baja', shop: 'desa_toko_bangunan', x: -38.0, z: 12.6, yaw: Math.PI },
                      { label: 'Dapur Rumah', shop: 'house_kitchen', x: -36.5, z: 7.2, yaw: -Math.PI / 2 },
                    ] as { label: string; shop: ShopCatalogId; x: number; z: number; yaw: number }[]
                  ).map((fac) => (
                    <button
                      key={fac.label}
                      onClick={() => {
                        if (onOpenLifeModal) {
                          setFullMapOpen(false);
                          onOpenLifeModal(fac.shop, 'shop');
                        } else {
                          onTeleportToCoords?.(fac.x, fac.z, fac.yaw);
                          setFullMapOpen(false);
                        }
                      }}
                      className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-left text-[10.5px] font-bold text-zinc-200 hover:border-amber-400 hover:text-amber-300 transition-colors truncate"
                    >
                      {fac.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 16 Kota ETS2 Jateng – Jatim Fast Jump / Set GPS */}
              <div className="space-y-2">
                <div className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Kota &amp; Gerbang Tol Full Map Jawa Tengah – Jawa Timur ({ETS2_JATENG_JATIM_CITIES.length} Tujuan)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {ETS2_JATENG_JATIM_CITIES.map((city) => {
                    const isGps = activeGpsCityId === city.id;
                    const slotJob =
                      city.venueSlotIndex !== undefined
                        ? activeRentalJobs.find((j) => j.venueSlotIndex === city.venueSlotIndex)
                        : undefined;
                    return (
                      <div
                        key={city.id}
                        className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                          isGps
                            ? 'border-sky-400 bg-sky-950/35'
                            : slotJob
                              ? 'border-amber-400/60 bg-amber-950/25'
                              : 'border-zinc-800 bg-zinc-900/90'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-tech text-[11px] font-bold text-white truncate">
                              {city.shortName}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono-tech text-[9px] font-bold shrink-0 tabular-nums ${
                                city.province === 'Jatim'
                                  ? 'bg-rose-500/20 text-rose-200'
                                  : city.province === 'Batas'
                                    ? 'bg-amber-500/20 text-amber-200'
                                    : city.province === 'Markas'
                                      ? 'bg-sky-500/20 text-sky-200'
                                      : 'bg-emerald-500/20 text-emerald-200'
                              }`}
                            >
                              {city.province} · {city.distanceKm} KM
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-zinc-200 truncate mt-0.5">
                            {slotJob ? slotJob.title : city.name}
                          </div>
                          <div className="text-[9.5px] text-zinc-400 truncate">
                            {city.tollRoute} · Plat {city.platePrefix}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              onSetGpsCity?.(city);
                            }}
                            className={`flex-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors ${
                              isGps
                                ? 'border-sky-400 bg-sky-500 text-zinc-950'
                                : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                            }`}
                          >
                            {isGps ? 'GPS Aktif' : 'Set GPS'}
                          </button>
                          <button
                            onClick={() => {
                              if (onTollFastTravelCity && city.tollFare > 0 && isDrivingTruck) {
                                onTollFastTravelCity(city);
                              } else {
                                onTeleportToCoords?.(city.x, city.z, city.yaw);
                              }
                              setFullMapOpen(false);
                            }}
                            className="flex-1 rounded-lg bg-amber-500 px-2 py-1 text-[10px] font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
                          >
                            Teleport
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-[10px] text-zinc-400 text-center">
                Tip: Klik kota di peta untuk langsung Set GPS atau Teleport, atau klik fasilitas desa untuk belanja &amp; isi solar truk!
              </p>
            </div>
          </div>
        </div>
      )}

      {showPromoModal && <PromoGalleryModal onClose={() => setShowPromoModal(false)} />}
    </div>
  );
};
