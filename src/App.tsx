import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  ActiveRentalJob,
  AudioEffectsState,
  AudioSourceMode,
  CableConnection,
  CameraPresetId,
  CekSoundPattern,
  CrewLiveStatus,
  CustomMixerPreset,
  Dlss5Mode,
  DmxLightingState,
  DspCrossoverState,
  EquipmentHealthRecord,
  Ets2CityNode,
  FactoryLogEntry,
  FactoryPickupOrder,
  FactoryProductId,
  FactoryProductionState,
  FactoryShiftControlMode,
  FactoryShiftId,
  GEQ_FREQUENCIES,
  GraphicsProfile,
  HoveredInteractable,
  LifeSimState,
  MixerChannel,
  Mp3TrackState,
  PayrollLedgerState,
  PayrollRecordEntry,
  PowerGridTelemetry,
  RackUnitState,
  RentalJobOffer,
  RentalRigType,
  ServiceLogEntry,
  ShopCatalogId,
  ShopItemSpec,
  SpeakerBoxItem,
  SpeakerBoxType,
  StageVideoUiState,
  StudioGearId,
  StudioGearTransform,
  StudioSwitchesState,
  TargetFpsCap,
  TimeOfDayMode,
  VideotronVideoFitMode,
  WeatherMode,
} from './types/sound';
import { soundEngine } from './audio/SoundEngine';
import { buildBpaSoundScene, BuiltSceneHandles } from './scene/SceneBuilder';
import { createGta6PostPipeline, Gta6PostPipelineHandles } from './scene/Gta6PostPipeline';
import { MobileHud } from './components/MobileHud';
import { MixerModal } from './components/MixerModal';
import { RackModal } from './components/RackModal';
import { WorkshopServiceModal, type WorkshopTargetItem } from './components/WorkshopServiceModal';
import { CrewPayrollModal } from './components/CrewPayrollModal';
import { FactoryModal } from './components/FactoryModal';
import { LifeSimModal, type LifeSimTabId } from './components/LifeSimModal';
import { OfflineIndicator, PrivacyPolicyContent, PromoGalleryModal } from './components/PwaControls';
import {
  ALL_GUDANG_GEAR_IDS,
  CREW_AND_VILLAGE_ROSTER,
  CREW_BY_ID,
  JOB_VENUE_SLOTS,
  OWNER_MONTHLY_SALARY,
  RENTAL_JOB_OFFERS,
  TRUCK_FLEET_SPECS,
  WIFE_MONTHLY_ALLOWANCE,
  createDefaultPayrollState,
  formatRupiah,
  pickDailyJobOffer,
} from './data/crewRoster';
import {
  FACTORY_BUYER_NAMES,
  FACTORY_PRODUCT_BY_ID,
  createDefaultFactoryState,
  resolveActiveShiftForTime,
} from './data/factoryCatalog';
import {
  ETS2_JATENG_JATIM_CITIES,
  LIFE_SHOPS,
  LIFE_SIM_STORAGE_KEY,
  createDefaultLifeSimState,
  ALL_BAG_ITEMS_MAP,
} from './data/lifeAndMapData';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  fetchPersonalStageLayout,
  isCloudOwnerUser,
  loadUserFactoryFromCloud,
  loadUserPayrollFromCloud,
  saveStageLayoutToCloud,
  saveUserFactoryToCloud,
  saveUserPayrollToCloud,
  subscribePublicStageLayout,
  testFirestoreConnection,
} from './cloud/stageCloudSync';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  IS_V10_EDITION,
  VIDEOTRON_IDLE_LABEL,
} from './config/appEdition';
import {
  getLocalStats,
  getOnboardingDone,
  loadSoundBrand,
  recordLocalStats,
  saveSoundBrand,
  setOnboardingDone,
  type BattleOpponent,
  type BattleSoundState,
  type MultiplayerMessageDoc,
  type MultiplayerPlayerDoc,
  type MultiplayerRoomDoc,
  type SoundBrandConfig,
  type V40HubTabId,
} from './types/v40';
import { basuriAndSfx, computeLiveSplDb } from './audio/BasuriAndSfx';
import {
  leaveMultiplayerRoom,
  sendRoomMessage,
  subscribeRoomMessages,
  subscribeRoomPlayers,
  updatePlayerPresence,
} from './cloud/v40Cloud';
import { V40HubModal } from './components/V40HubModal';
import { V40FloatingBar } from './components/V40FloatingBar';
import { V40OnboardingModal } from './components/V40OnboardingModal';

const INITIAL_SPEAKER_BOXES: SpeakerBoxItem[] = [
  // Left Main Stack (4 Tiers matching uploaded FOH PA Stack, positioned beside 11.6m Orkes stage)
  {
    id: 'box_l_sub',
    type: 'sub_double',
    name: 'Subwoofer Double 18" 8-Port Kiri (Tier 1)',
    side: 'left',
    position: [-7.25, 0.0, -4.25],
    rotationY: 0,
    dimensions: [1.82, 1.56, 0.98],
  },
  {
    id: 'box_l_lowmid',
    type: 'low_mid',
    name: 'Box Low-Mid Grille Kiri (Tier 2)',
    side: 'left',
    position: [-7.25, 1.56, -4.25],
    rotationY: 0,
    dimensions: [1.53, 0.68, 0.88],
  },
  {
    id: 'box_l_wbin',
    type: 'mid_bass_wbin',
    name: 'Box Mid-Bass W-Bin Flare Kiri (Tier 3)',
    side: 'left',
    position: [-7.25, 2.24, -4.25],
    rotationY: 0,
    dimensions: [1.82, 1.04, 0.94],
  },
  {
    id: 'box_l_tophorn',
    type: 'high_horn_top',
    name: 'Horn Array 6-Box High-Top Kiri (Tier 4)',
    side: 'left',
    position: [-7.25, 3.28, -4.25],
    rotationY: 0,
    dimensions: [1.86, 0.98, 0.72],
  },

  // Right Main Stack (4 Tiers matching uploaded FOH PA Stack, positioned beside 11.6m Orkes stage)
  {
    id: 'box_r_sub',
    type: 'sub_double',
    name: 'Subwoofer Double 18" 8-Port Kanan (Tier 1)',
    side: 'right',
    position: [7.25, 0.0, -4.25],
    rotationY: 0,
    dimensions: [1.82, 1.56, 0.98],
  },
  {
    id: 'box_r_lowmid',
    type: 'low_mid',
    name: 'Box Low-Mid Grille Kanan (Tier 2)',
    side: 'right',
    position: [7.25, 1.56, -4.25],
    rotationY: 0,
    dimensions: [1.53, 0.68, 0.88],
  },
  {
    id: 'box_r_wbin',
    type: 'mid_bass_wbin',
    name: 'Box Mid-Bass W-Bin Flare Kanan (Tier 3)',
    side: 'right',
    position: [7.25, 2.24, -4.25],
    rotationY: 0,
    dimensions: [1.82, 1.04, 0.94],
  },
  {
    id: 'box_r_tophorn',
    type: 'high_horn_top',
    name: 'Horn Array 6-Box High-Top Kanan (Tier 4)',
    side: 'right',
    position: [7.25, 3.28, -4.25],
    rotationY: 0,
    dimensions: [1.86, 0.98, 0.72],
  },

  // 4 Front Vocal Floor Monitor Wedges on the Wide Orkes Stage Deck (y = 1.205)
  {
    id: 'box_mon_1',
    type: 'monitor_wedge',
    name: 'Monitor Vokal Depan #1',
    side: 'stage',
    position: [-3.6, 1.205, -4.25],
    rotationY: 0,
    dimensions: [0.52, 0.34, 0.44],
  },
  {
    id: 'box_mon_2',
    type: 'monitor_wedge',
    name: 'Monitor Vokal Depan #2',
    side: 'stage',
    position: [-1.2, 1.205, -4.25],
    rotationY: 0,
    dimensions: [0.52, 0.34, 0.44],
  },
  {
    id: 'box_mon_3',
    type: 'monitor_wedge',
    name: 'Monitor Vokal Depan #3',
    side: 'stage',
    position: [1.2, 1.205, -4.25],
    rotationY: 0,
    dimensions: [0.52, 0.34, 0.44],
  },
  {
    id: 'box_mon_4',
    type: 'monitor_wedge',
    name: 'Monitor Vokal Depan #4',
    side: 'stage',
    position: [3.6, 1.205, -4.25],
    rotationY: 0,
    dimensions: [0.52, 0.34, 0.44],
  },

  // Authentic Stage Left & Stage Right [BPA] Side-Fill Stacks on Wide Orkes Stage Wings
  {
    id: 'box_sidefill_l',
    type: 'side_fill',
    name: 'Side-Fill [BPA] Panggung Kiri (2x12" Top + 2x18" Sub)',
    side: 'stage',
    position: [-5.05, 1.205, -6.05],
    rotationY: 0.28,
    dimensions: [0.76, 1.82, 0.65],
  },
  {
    id: 'box_sidefill_r',
    type: 'side_fill',
    name: 'Side-Fill [BPA] Panggung Kanan (2x12" Top + 2x18" Sub)',
    side: 'stage',
    position: [5.05, 1.205, -6.05],
    rotationY: -0.28,
    dimensions: [0.76, 1.82, 0.65],
  },

  // Authentic Live Orkes Stage Arrangement (Photo-Matched Layout, Zero Mics)
  // Audience Left Wing: Suling, Dual KORG Pa700 Keyboards, & Keyboard Amps
  {
    id: 'box_orkes_suling_bag',
    type: 'orkes_suling_bag',
    name: 'Tas & Suling Bambu Dangdut',
    side: 'stage',
    position: [-4.25, 1.205, -5.35],
    rotationY: 0.32,
    dimensions: [0.76, 0.94, 0.46],
  },
  {
    id: 'box_orkes_korg_1',
    type: 'orkes_korg_pa700',
    name: 'Keyboard KORG Pa700 Arranger #1',
    side: 'stage',
    position: [-3.45, 1.205, -5.85],
    rotationY: Math.PI + 0.22,
    dimensions: [1.08, 0.88, 0.44],
  },
  {
    id: 'box_orkes_korg_2',
    type: 'orkes_korg_pa700',
    name: 'Keyboard KORG Pa700 Arranger #2',
    side: 'stage',
    position: [-2.25, 1.205, -5.55],
    rotationY: Math.PI + 0.14,
    dimensions: [1.08, 0.88, 0.44],
  },
  {
    id: 'box_amp_peavey_kb',
    type: 'amp_combo_peavey_kb',
    name: 'Ampli Peavey KB/A Horn',
    side: 'stage',
    position: [-4.1, 1.205, -7.75],
    rotationY: 0.18,
    dimensions: [0.58, 0.72, 0.42],
  },
  {
    id: 'box_amp_yamaha_kb300',
    type: 'amp_combo_yamaha_kb300',
    name: 'Ampli Keyboard Yamaha KB300',
    side: 'stage',
    position: [-3.1, 1.205, -7.9],
    rotationY: 0.1,
    dimensions: [0.88, 0.62, 0.38],
  },

  // Center Rear Riser: Kendang & Drum Koplo BPA + Mackie Thump15 Monitor
  {
    id: 'box_orkes_kendang_drum',
    type: 'orkes_kendang_drum',
    name: 'Set Kendang & Drum Koplo BPA',
    side: 'stage',
    position: [0.0, 1.465, -8.5],
    rotationY: 0,
    dimensions: [2.2, 1.38, 1.15],
  },
  {
    id: 'box_amp_mackie_thump15',
    type: 'amp_combo_mackie_thump15',
    name: 'Speaker Aktif Mackie Thump15 (Monitor Drum)',
    side: 'stage',
    position: [1.82, 1.465, -8.2],
    rotationY: -0.68,
    dimensions: [0.44, 0.72, 0.42],
  },

  // Center & Audience Right: 3 Electric Guitars, Guitar/Bass Amps, & Tamborin Simbal
  {
    id: 'box_orkes_gitar_sunburst',
    type: 'orkes_gitar_sunburst',
    name: 'Gitar Melodi Sunburst Strat',
    side: 'stage',
    position: [-0.55, 1.205, -5.55],
    rotationY: 0.06,
    dimensions: [0.42, 1.06, 0.36],
  },
  {
    id: 'box_orkes_gitar_merah',
    type: 'orkes_gitar_merah',
    name: 'Gitar Lead Merah Ibanez',
    side: 'stage',
    position: [1.35, 1.205, -5.6],
    rotationY: -0.08,
    dimensions: [0.42, 1.06, 0.36],
  },
  {
    id: 'box_orkes_gitar_bass',
    type: 'orkes_gitar_bass',
    name: 'Gitar Bass Hitam 4-Senar',
    side: 'stage',
    position: [2.75, 1.205, -5.75],
    rotationY: -0.14,
    dimensions: [0.42, 1.16, 0.36],
  },
  {
    id: 'box_orkes_tamborin_simbal',
    type: 'orkes_tamborin_simbal',
    name: 'Stand Tamborin & Simbal Meinl',
    side: 'stage',
    position: [3.85, 1.205, -5.35],
    rotationY: -0.18,
    dimensions: [0.68, 1.18, 0.56],
  },
  {
    id: 'box_amp_peavey_6505',
    type: 'amp_combo_peavey_6505',
    name: 'Ampli Gitar Peavey 6505+',
    side: 'stage',
    position: [2.62, 1.205, -7.9],
    rotationY: -0.06,
    dimensions: [0.55, 0.62, 0.34],
  },
  {
    id: 'box_amp_marshall',
    type: 'amp_combo_marshall',
    name: 'Ampli Gitar Marshall MG100DFX',
    side: 'stage',
    position: [3.28, 1.205, -7.85],
    rotationY: -0.1,
    dimensions: [0.56, 0.58, 0.32],
  },
  {
    id: 'box_amp_ashley_fs20',
    type: 'amp_combo_ashley_fs20',
    name: 'Ampli Combo Ashley FS-20',
    side: 'stage',
    position: [3.96, 1.205, -7.75],
    rotationY: -0.15,
    dimensions: [0.58, 0.6, 0.34],
  },
  {
    id: 'box_amp_laney_rb2',
    type: 'amp_combo_laney_rb2',
    name: 'Ampli Bass Laney RB2',
    side: 'stage',
    position: [4.58, 1.205, -7.45],
    rotationY: -0.22,
    dimensions: [0.46, 0.45, 0.32],
  },

  // 4 Armada Truk Sound BPA at Gudang Parking Lot (clear of SUV -4.3 & Motor Canopy -2.3..+2.3)
  {
    id: 'box_truck_bpa',
    type: 'sound_truck',
    name: 'Truk BPA #1 · Canter Terpal Utama (Line Array & Touring)',
    side: 'left',
    position: [-19.35, 0.0, -8.8],
    rotationY: -Math.PI / 2,
    dimensions: [2.35, 2.85, 5.8],
  },
  {
    id: 'box_truck_bpa_2',
    type: 'sound_truck',
    name: 'Truk BPA #2 · Armada Horeg Gajahan 2x18"',
    side: 'left',
    position: [-19.35, 0.0, 4.4],
    rotationY: -Math.PI / 2,
    dimensions: [2.35, 2.85, 5.8],
  },
  {
    id: 'box_truck_bpa_3',
    type: 'sound_truck',
    name: 'Truk BPA #3 · Armada Rigging Hajatan & Campursari',
    side: 'left',
    position: [-19.35, 0.0, 8.1],
    rotationY: -Math.PI / 2,
    dimensions: [2.35, 2.85, 5.8],
  },
  {
    id: 'box_truck_bpa_4',
    type: 'sound_truck',
    name: 'Truk BPA #4 · Armada Line Array Vokal & Festival',
    side: 'left',
    position: [-19.35, 0.0, 11.8],
    rotationY: -Math.PI / 2,
    dimensions: [2.35, 2.85, 5.8],
  },
  {
    id: 'box_genset_bpa',
    type: 'power_genset',
    name: 'Genset Silent 150 kVA [BPA POWER] Trailer',
    side: 'right',
    position: [8.3, 0.0, 2.0],
    rotationY: -0.28,
    dimensions: [1.38, 1.72, 2.75],
  },
  {
    id: 'box_distro_bpa',
    type: 'power_distro',
    name: 'Panel Distro Listrik 3-Phase & AVR Stabilizer',
    side: 'right',
    position: [7.5, 0.0, -1.2],
    rotationY: -0.22,
    dimensions: [0.85, 1.15, 0.72],
  },
  {
    id: 'box_flightcase_1',
    type: 'flightcase_crew',
    name: 'Hardcase Box Peralatan & Kabel [BPA CREW]',
    side: 'left',
    position: [-7.6, 0.0, -1.2],
    rotationY: 0.25,
    dimensions: [1.15, 0.88, 0.72],
  },

  // Individual Movable & Stackable Power Amplifier Staging Stack outside Gudang Markas BPA
  {
    id: 'box_flightcase_power_base',
    type: 'flightcase_crew',
    name: 'Base Hardcase Power Gudang Markas BPA',
    side: 'left',
    position: [-27.4, 0.0, -5.2],
    rotationY: Math.PI / 2,
    dimensions: [0.68, 0.68, 0.62],
    rackGroup: 'rack_markas_power',
  },
  {
    id: 'box_power_5002vz',
    type: 'amp_crown_5002vz',
    name: 'Power Crown Macro-Tech 5002VZ (Subwoofer)',
    side: 'left',
    position: [-27.4, 0.68, -5.2],
    rotationY: Math.PI / 2,
    dimensions: [0.54, 0.2, 0.52],
    rackGroup: 'rack_markas_power',
  },
  {
    id: 'box_power_5000vz',
    type: 'amp_crown_5000vz',
    name: 'Power Crown Macro-Tech 5000VZ (Subwoofer)',
    side: 'left',
    position: [-27.4, 0.88, -5.2],
    rotationY: Math.PI / 2,
    dimensions: [0.54, 0.18, 0.52],
    rackGroup: 'rack_markas_power',
  },
  {
    id: 'box_power_3600vz',
    type: 'amp_crown_3600vz',
    name: 'Power Crown Macro-Tech 3600VZ (Low-Mid)',
    side: 'left',
    position: [-27.4, 1.06, -5.2],
    rotationY: Math.PI / 2,
    dimensions: [0.54, 0.16, 0.5],
    rackGroup: 'rack_markas_power',
  },
  {
    id: 'box_power_2400',
    type: 'amp_crown_2400',
    name: 'Power Crown Macro-Tech 2400 (Monitor)',
    side: 'left',
    position: [-27.4, 1.22, -5.2],
    rotationY: Math.PI / 2,
    dimensions: [0.54, 0.14, 0.5],
    rackGroup: 'rack_markas_power',
  },
  {
    id: 'box_power_crest9200',
    type: 'amp_crest_9200',
    name: 'Power Crest Audio Pro 9200 Series (Mid-High)',
    side: 'left',
    position: [-27.4, 1.36, -5.2],
    rotationY: Math.PI / 2,
    dimensions: [0.54, 0.15, 0.5],
    rackGroup: 'rack_markas_power',
  },
  // Permanent FOH Power Layout: Left Column = 4x Crown Macro-Tech, Right Column = 4x Crest Audio Pro 9200 (1 rack moves together)
  {
    id: 'box_foh_crown_5002vz',
    type: 'amp_crown_5002vz',
    name: 'Rack Crown FOH #1: Macro-Tech 5002VZ',
    side: 'right',
    position: [1.49, 0.82, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.19, 0.52],
    rackGroup: 'rack_foh_crown',
  },
  {
    id: 'box_foh_crown_5000vz',
    type: 'amp_crown_5000vz',
    name: 'Rack Crown FOH #2: Macro-Tech 5000VZ',
    side: 'right',
    position: [1.49, 1.01, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.17, 0.52],
    rackGroup: 'rack_foh_crown',
  },
  {
    id: 'box_foh_crown_3600vz',
    type: 'amp_crown_3600vz',
    name: 'Rack Crown FOH #3: Macro-Tech 3600VZ',
    side: 'right',
    position: [1.49, 1.18, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.15, 0.5],
    rackGroup: 'rack_foh_crown',
  },
  {
    id: 'box_foh_crown_2400',
    type: 'amp_crown_2400',
    name: 'Rack Crown FOH #4: Macro-Tech 2400',
    side: 'right',
    position: [1.49, 1.33, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.14, 0.5],
    rackGroup: 'rack_foh_crown',
  },
  {
    id: 'box_foh_crest_9200_1',
    type: 'amp_crest_9200',
    name: 'Rack Crest FOH #1: Crest Audio Pro 9200',
    side: 'right',
    position: [2.09, 0.82, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.17, 0.5],
    rackGroup: 'rack_foh_crest',
  },
  {
    id: 'box_foh_crest_9200_2',
    type: 'amp_crest_9200',
    name: 'Rack Crest FOH #2: Crest Audio Pro 9200',
    side: 'right',
    position: [2.09, 0.99, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.165, 0.5],
    rackGroup: 'rack_foh_crest',
  },
  {
    id: 'box_foh_crest_9200_3',
    type: 'amp_crest_9200',
    name: 'Rack Crest FOH #3: Crest Audio Pro 9200',
    side: 'right',
    position: [2.09, 1.155, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.16, 0.5],
    rackGroup: 'rack_foh_crest',
  },
  {
    id: 'box_foh_crest_9200_4',
    type: 'amp_crest_9200',
    name: 'Rack Crest FOH #4: Crest Audio Pro 9200',
    side: 'right',
    position: [2.09, 1.315, 9.0],
    rotationY: 0,
    dimensions: [0.54, 0.155, 0.5],
    rackGroup: 'rack_foh_crest',
  },

  // Modular Movable & Carryable Equipment inside Gudang Markas BPA (Lantai 1)
  {
    id: 'box_gudang_la_sub_l1',
    type: 'bpa_line_array_sub',
    name: 'Line Array Sub Dual 18" Kiri Bawah [BPA]',
    side: 'left',
    position: [-35.75, 0.26, -7.963],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.56, 0.9],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_la_sub_l2',
    type: 'bpa_line_array_sub',
    name: 'Line Array Sub Dual 18" Kiri Atas [BPA]',
    side: 'left',
    position: [-35.75, 0.832, -7.963],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.56, 0.9],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_la_sub_r1',
    type: 'bpa_line_array_sub',
    name: 'Line Array Sub Dual 18" Kanan Bawah [BPA]',
    side: 'left',
    position: [-35.75, 0.26, -9.137],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.56, 0.9],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_la_sub_r2',
    type: 'bpa_line_array_sub',
    name: 'Line Array Sub Dual 18" Kanan Atas [BPA]',
    side: 'left',
    position: [-35.75, 0.832, -9.137],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.56, 0.9],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_la_top_1',
    type: 'bpa_line_array_top',
    name: 'Line Array Top Module #1 [BPA]',
    side: 'left',
    position: [-35.63, 1.44, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_la_top_2',
    type: 'bpa_line_array_top',
    name: 'Line Array Top Module #2 [BPA]',
    side: 'left',
    position: [-35.63, 1.792, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_la_top_3',
    type: 'bpa_line_array_top',
    name: 'Line Array Top Module #3 [BPA]',
    side: 'left',
    position: [-35.63, 2.144, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_la_top_4',
    type: 'bpa_line_array_top',
    name: 'Line Array Top Module #4 [BPA]',
    side: 'left',
    position: [-35.63, 2.496, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa',
  },
  {
    id: 'box_gudang_combo_ashley',
    type: 'bpa_combo_ashley',
    name: 'Ampli Ashley FS-20 BPA (Gudang)',
    side: 'left',
    position: [-35.93, 0.24, -1.85],
    rotationY: Math.PI,
    dimensions: [0.64, 0.58, 0.36],
    rackGroup: 'gudang_combo_wall_bpa',
  },
  {
    id: 'box_gudang_combo_yamaha',
    type: 'bpa_combo_yamaha',
    name: 'Ampli Yamaha KB300 BPA (Gudang)',
    side: 'left',
    position: [-36.8, 0.24, -1.85],
    rotationY: Math.PI,
    dimensions: [1.06, 0.58, 0.38],
    rackGroup: 'gudang_combo_wall_bpa',
  },
  {
    id: 'box_gudang_combo_mackie',
    type: 'bpa_combo_mackie',
    name: 'Speaker Mackie Thump15 BPA (Gudang)',
    side: 'left',
    position: [-37.6, 0.24, -1.85],
    rotationY: Math.PI,
    dimensions: [0.5, 0.76, 0.4],
    rackGroup: 'gudang_combo_wall_bpa',
  },
  {
    id: 'box_gudang_combo_kb300',
    type: 'bpa_peavey_kb300',
    name: 'Ampli Peavey KB300 Horn BPA (Gudang Rak)',
    side: 'left',
    position: [-35.93, 0.82, -1.85],
    rotationY: Math.PI,
    dimensions: [0.6, 0.66, 0.38],
    rackGroup: 'gudang_combo_wall_bpa',
  },
  {
    id: 'box_gudang_combo_6505',
    type: 'bpa_combo_6505',
    name: 'Ampli Peavey 6505+ BPA (Gudang)',
    side: 'left',
    position: [-36.53, 0.82, -1.85],
    rotationY: Math.PI,
    dimensions: [0.52, 0.54, 0.32],
    rackGroup: 'gudang_combo_wall_bpa',
  },
  {
    id: 'box_gudang_combo_marshall',
    type: 'bpa_combo_marshall',
    name: 'Ampli Marshall MG100DFX BPA (Gudang)',
    side: 'left',
    position: [-37.07, 0.82, -1.85],
    rotationY: Math.PI,
    dimensions: [0.52, 0.52, 0.32],
    rackGroup: 'gudang_combo_wall_bpa',
  },
  {
    id: 'box_gudang_combo_laney',
    type: 'bpa_combo_laney',
    name: 'Ampli Bass Laney RB2 BPA (Gudang)',
    side: 'left',
    position: [-37.6, 1.0, -1.85],
    rotationY: Math.PI,
    dimensions: [0.46, 0.42, 0.3],
    rackGroup: 'gudang_combo_wall_bpa',
  },
  {
    id: 'box_gudang_kb300_demo',
    type: 'bpa_peavey_kb300',
    name: 'Ampli Peavey KB300 BPA Demo Unit (Gudang)',
    side: 'left',
    position: [-33.82, 0.32, -10.58],
    rotationY: -0.52,
    dimensions: [0.6, 0.66, 0.38],
  },
  {
    id: 'box_gudang_sidefill_1',
    type: 'bpa_sub',
    name: 'Cadangan Box Sub BPA 2x18" (Gudang)',
    side: 'left',
    position: [-37.15, 0.16, -7.05],
    rotationY: Math.PI / 2,
    dimensions: [0.76, 1.1, 0.85],
  },
  {
    id: 'box_gudang_bpa_top_1',
    type: 'bpa_top',
    name: 'Cadangan Box Top BPA 2x12" (Gudang)',
    side: 'left',
    position: [-37.15, 0.16, -5.85],
    rotationY: Math.PI / 2,
    dimensions: [0.75, 1.05, 0.76],
  },
  {
    id: 'box_gudang_mon_1',
    type: 'monitor_wedge',
    name: 'Monitor Panggung Cadangan #1 (Gudang)',
    side: 'left',
    position: [-36.95, 0.16, -4.85],
    rotationY: Math.PI / 2,
    dimensions: [0.52, 0.34, 0.44],
  },
  {
    id: 'box_gudang_mon_2',
    type: 'monitor_wedge',
    name: 'Monitor Panggung Cadangan #2 (Gudang)',
    side: 'left',
    position: [-36.95, 0.16, -3.95],
    rotationY: Math.PI / 2,
    dimensions: [0.52, 0.34, 0.44],
  },
  {
    id: 'box_gudang_mon_3',
    type: 'monitor_wedge',
    name: 'Monitor Panggung Cadangan #3 (Gudang)',
    side: 'left',
    position: [-36.95, 0.16, -3.15],
    rotationY: Math.PI / 2,
    dimensions: [0.52, 0.34, 0.44],
  },
  {
    id: 'box_gudang_mon_4',
    type: 'monitor_wedge',
    name: 'Monitor Panggung Cadangan #4 (Gudang)',
    side: 'left',
    position: [-36.95, 0.16, -2.45],
    rotationY: Math.PI / 2,
    dimensions: [0.52, 0.34, 0.44],
  },

  // Line Array Set B (Independen untuk Job Hadroh/Pop Paralel)
  {
    id: 'box_gudang_la_sub_2l',
    type: 'bpa_line_array_sub',
    name: 'Line Array Set B Sub Dual 18" Kiri [BPA]',
    side: 'left',
    position: [-34.1, 0.26, -7.96],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.56, 0.9],
    rackGroup: 'gudang_line_array_bpa_2',
  },
  {
    id: 'box_gudang_la_sub_2r',
    type: 'bpa_line_array_sub',
    name: 'Line Array Set B Sub Dual 18" Kanan [BPA]',
    side: 'left',
    position: [-34.1, 0.26, -9.14],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.56, 0.9],
    rackGroup: 'gudang_line_array_bpa_2',
  },
  {
    id: 'box_gudang_la_top_5',
    type: 'bpa_line_array_top',
    name: 'Line Array Set B Top #5 [BPA]',
    side: 'left',
    position: [-34.0, 0.88, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa_2',
  },
  {
    id: 'box_gudang_la_top_6',
    type: 'bpa_line_array_top',
    name: 'Line Array Set B Top #6 [BPA]',
    side: 'left',
    position: [-34.0, 1.24, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa_2',
  },
  {
    id: 'box_gudang_la_top_7',
    type: 'bpa_line_array_top',
    name: 'Line Array Set B Top #7 [BPA]',
    side: 'left',
    position: [-34.0, 1.6, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa_2',
  },
  {
    id: 'box_gudang_la_top_8',
    type: 'bpa_line_array_top',
    name: 'Line Array Set B Top #8 [BPA]',
    side: 'left',
    position: [-34.0, 1.96, -8.55],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.34, 0.56],
    rackGroup: 'gudang_line_array_bpa_2',
  },

  // Paket Sound Gajahan Horeg Lengkap (4x Sub Gajahan 2x18" + 4x Top 2x12" + 2x Double 18" + 2x Horn Array)
  {
    id: 'box_gudang_gajahan_sub_l1',
    type: 'bpa_sub',
    name: 'Gajahan Sub 2x18" Kiri #1 [BPA]',
    side: 'left',
    position: [-38.7, 0.16, -9.2],
    rotationY: Math.PI / 2,
    dimensions: [0.78, 1.08, 0.86],
    rackGroup: 'gudang_gajahan_l',
  },
  {
    id: 'box_gudang_gajahan_sub_l2',
    type: 'bpa_sub',
    name: 'Gajahan Sub 2x18" Kiri #2 [BPA]',
    side: 'left',
    position: [-38.7, 1.26, -9.2],
    rotationY: Math.PI / 2,
    dimensions: [0.78, 1.08, 0.86],
    rackGroup: 'gudang_gajahan_l',
  },
  {
    id: 'box_gudang_gajahan_sub_r1',
    type: 'bpa_sub',
    name: 'Gajahan Sub 2x18" Kanan #1 [BPA]',
    side: 'left',
    position: [-38.7, 0.16, -7.9],
    rotationY: Math.PI / 2,
    dimensions: [0.78, 1.08, 0.86],
    rackGroup: 'gudang_gajahan_r',
  },
  {
    id: 'box_gudang_gajahan_sub_r2',
    type: 'bpa_sub',
    name: 'Gajahan Sub 2x18" Kanan #2 [BPA]',
    side: 'left',
    position: [-38.7, 1.26, -7.9],
    rotationY: Math.PI / 2,
    dimensions: [0.78, 1.08, 0.86],
    rackGroup: 'gudang_gajahan_r',
  },
  {
    id: 'box_gudang_gajahan_top_1',
    type: 'bpa_top',
    name: 'Gajahan Top 2x12" Kiri #1 [BPA]',
    side: 'left',
    position: [-38.7, 2.36, -9.2],
    rotationY: Math.PI / 2,
    dimensions: [0.76, 1.02, 0.76],
    rackGroup: 'gudang_gajahan_l',
  },
  {
    id: 'box_gudang_gajahan_top_2',
    type: 'bpa_top',
    name: 'Gajahan Top 2x12" Kiri #2 [BPA]',
    side: 'left',
    position: [-38.7, 2.36, -7.9],
    rotationY: Math.PI / 2,
    dimensions: [0.76, 1.02, 0.76],
    rackGroup: 'gudang_gajahan_r',
  },
  {
    id: 'box_gudang_gajahan_top_3',
    type: 'bpa_top',
    name: 'Gajahan Top 2x12" Kanan #1 [BPA]',
    side: 'left',
    position: [-38.7, 0.16, -6.5],
    rotationY: Math.PI / 2,
    dimensions: [0.76, 1.02, 0.76],
  },
  {
    id: 'box_gudang_gajahan_top_4',
    type: 'bpa_top',
    name: 'Gajahan Top 2x12" Kanan #2 [BPA]',
    side: 'left',
    position: [-38.7, 1.22, -6.5],
    rotationY: Math.PI / 2,
    dimensions: [0.76, 1.02, 0.76],
  },
  {
    id: 'box_gudang_horeg_sub_l',
    type: 'sub_double',
    name: 'Gajahan Double 18" 8-Port Horeg Kiri [BPA]',
    side: 'left',
    position: [-38.7, 0.16, -4.9],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.78, 0.88],
  },
  {
    id: 'box_gudang_horeg_sub_r',
    type: 'sub_double',
    name: 'Gajahan Double 18" 8-Port Horeg Kanan [BPA]',
    side: 'left',
    position: [-38.7, 0.94, -4.9],
    rotationY: Math.PI / 2,
    dimensions: [1.12, 0.78, 0.88],
  },
  {
    id: 'box_gudang_horeg_top_l',
    type: 'high_horn_top',
    name: 'Horn Array Gajahan Kiri [BPA]',
    side: 'left',
    position: [-38.7, 0.16, -3.5],
    rotationY: Math.PI / 2,
    dimensions: [0.84, 0.92, 0.68],
  },
  {
    id: 'box_gudang_horeg_top_r',
    type: 'high_horn_top',
    name: 'Horn Array Gajahan Kanan [BPA]',
    side: 'left',
    position: [-38.7, 1.08, -3.5],
    rotationY: Math.PI / 2,
    dimensions: [0.84, 0.92, 0.68],
  },

  // Flightcase Mixer FOH, Flightcase Kabel, Distro, Power Stack #2 & 2 Gensets Gudang BPA
  {
    id: 'box_gudang_fc_mixer',
    type: 'flightcase_crew',
    name: 'Flightcase Mixer Digital FOH & DLMS [BPA]',
    side: 'left',
    position: [-34.2, 0.16, -3.5],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.88, 0.72],
  },
  {
    id: 'box_gudang_fc_kabel',
    type: 'flightcase_crew',
    name: 'Flightcase Kabel Snake, Speakon & Lighting [BPA]',
    side: 'left',
    position: [-34.2, 0.16, -2.55],
    rotationY: Math.PI / 2,
    dimensions: [1.15, 0.88, 0.72],
  },
  {
    id: 'box_gudang_distro_1',
    type: 'power_distro',
    name: 'Panel Distro 3-Phase & AVR #1 [Gudang BPA]',
    side: 'left',
    position: [-27.4, 0.0, -3.9],
    rotationY: Math.PI / 2,
    dimensions: [0.85, 1.15, 0.72],
  },
  {
    id: 'box_gudang_distro_2',
    type: 'power_distro',
    name: 'Panel Distro 3-Phase & AVR #2 [Gudang BPA]',
    side: 'left',
    position: [-27.4, 0.0, -4.85],
    rotationY: Math.PI / 2,
    dimensions: [0.85, 1.15, 0.72],
  },
  {
    id: 'box_gudang_acc_rack_1',
    type: 'acc_rack',
    name: 'Rak ACC FOH Klark Teknik EQ/DLMS #1 [Gudang BPA]',
    side: 'left',
    position: [-33.0, 0.16, -3.5],
    rotationY: Math.PI / 2,
    dimensions: [0.64, 0.92, 0.58],
  },
  {
    id: 'box_gudang_acc_rack_2',
    type: 'acc_rack',
    name: 'Rak ACC FOH Klark Teknik EQ/DLMS #2 [Gudang BPA]',
    side: 'left',
    position: [-33.0, 0.16, -2.65],
    rotationY: Math.PI / 2,
    dimensions: [0.64, 0.92, 0.58],
  },
  {
    id: 'box_gudang_power_base_2',
    type: 'flightcase_crew',
    name: 'Base Hardcase Power Set B Gudang BPA',
    side: 'left',
    position: [-27.4, 0.0, -6.5],
    rotationY: Math.PI / 2,
    dimensions: [0.68, 0.68, 0.62],
    rackGroup: 'rack_markas_power_2',
  },
  {
    id: 'box_gudang_power_amp_2a',
    type: 'amp_crown_5002vz',
    name: 'Power Crown 5002VZ Set B (Gudang BPA)',
    side: 'left',
    position: [-27.4, 0.68, -6.5],
    rotationY: Math.PI / 2,
    dimensions: [0.54, 0.2, 0.52],
    rackGroup: 'rack_markas_power_2',
  },
  {
    id: 'box_gudang_power_amp_2b',
    type: 'amp_crest_9200',
    name: 'Power Crest Pro 9200 Set B (Gudang BPA)',
    side: 'left',
    position: [-27.4, 0.88, -6.5],
    rotationY: Math.PI / 2,
    dimensions: [0.54, 0.16, 0.5],
    rackGroup: 'rack_markas_power_2',
  },
  {
    id: 'box_gudang_genset_1',
    type: 'power_genset',
    name: 'Genset Silent 120 kVA #1 [Armada Gudang BPA]',
    side: 'left',
    position: [-29.2, 0.0, -10.8],
    rotationY: Math.PI / 2,
    dimensions: [1.38, 1.72, 2.75],
  },
  {
    id: 'box_gudang_genset_2',
    type: 'power_genset',
    name: 'Genset Silent 100 kVA #2 [Armada Gudang BPA]',
    side: 'left',
    position: [-27.4, 0.0, -10.8],
    rotationY: Math.PI / 2,
    dimensions: [1.38, 1.72, 2.75],
  },
  {
    id: 'box_gudang_genset_3',
    type: 'power_genset',
    name: 'Genset Silent 120 kVA #3 [Trailer Belakang Truk BPA]',
    side: 'left',
    position: [-29.2, 0.0, -12.5],
    rotationY: Math.PI / 2,
    dimensions: [1.38, 1.72, 2.75],
  },
  {
    id: 'box_gudang_genset_4',
    type: 'power_genset',
    name: 'Genset Silent 150 kVA #4 [Trailer Belakang Truk d&b]',
    side: 'left',
    position: [-27.4, 0.0, -12.5],
    rotationY: Math.PI / 2,
    dimensions: [1.38, 1.72, 2.75],
  },
  // d&b audiotechnik Fullset System (4x SL-SUB + 6x GSL8 Line Array + 2x D80 Touring Amp Rack)
  {
    id: 'box_gudang_dnb_sub_l1',
    type: 'dnb_sub',
    name: 'd&b SL-SUB Cardioid Dual 21" Kiri #1 [BPA]',
    side: 'left',
    position: [-35.75, 0.16, -6.05],
    rotationY: Math.PI / 2,
    dimensions: [1.18, 0.62, 0.96],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_sub_l2',
    type: 'dnb_sub',
    name: 'd&b SL-SUB Cardioid Dual 21" Kiri #2 [BPA]',
    side: 'left',
    position: [-35.75, 0.79, -6.05],
    rotationY: Math.PI / 2,
    dimensions: [1.18, 0.62, 0.96],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_sub_r1',
    type: 'dnb_sub',
    name: 'd&b SL-SUB Cardioid Dual 21" Kanan #1 [BPA]',
    side: 'left',
    position: [-35.75, 0.16, -4.75],
    rotationY: Math.PI / 2,
    dimensions: [1.18, 0.62, 0.96],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_sub_r2',
    type: 'dnb_sub',
    name: 'd&b SL-SUB Cardioid Dual 21" Kanan #2 [BPA]',
    side: 'left',
    position: [-35.75, 0.79, -4.75],
    rotationY: Math.PI / 2,
    dimensions: [1.18, 0.62, 0.96],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_top_1',
    type: 'dnb_line_array',
    name: 'd&b GSL8 Line Array Kiri #1 [BPA]',
    side: 'left',
    position: [-35.65, 1.42, -6.05],
    rotationY: Math.PI / 2,
    dimensions: [1.14, 0.36, 0.58],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_top_2',
    type: 'dnb_line_array',
    name: 'd&b GSL8 Line Array Kanan #2 [BPA]',
    side: 'left',
    position: [-35.65, 1.42, -4.75],
    rotationY: Math.PI / 2,
    dimensions: [1.14, 0.36, 0.58],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_top_3',
    type: 'dnb_line_array',
    name: 'd&b GSL8 Line Array Kiri #3 [BPA]',
    side: 'left',
    position: [-35.65, 1.79, -6.05],
    rotationY: Math.PI / 2,
    dimensions: [1.14, 0.36, 0.58],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_top_4',
    type: 'dnb_line_array',
    name: 'd&b GSL8 Line Array Kanan #4 [BPA]',
    side: 'left',
    position: [-35.65, 1.79, -4.75],
    rotationY: Math.PI / 2,
    dimensions: [1.14, 0.36, 0.58],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_top_5',
    type: 'dnb_line_array',
    name: 'd&b GSL8 Line Array Kiri #5 [BPA]',
    side: 'left',
    position: [-35.65, 2.16, -6.05],
    rotationY: Math.PI / 2,
    dimensions: [1.14, 0.36, 0.58],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_top_6',
    type: 'dnb_line_array',
    name: 'd&b GSL8 Line Array Kanan #6 [BPA]',
    side: 'left',
    position: [-35.65, 2.16, -4.75],
    rotationY: Math.PI / 2,
    dimensions: [1.14, 0.36, 0.58],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_rack_1',
    type: 'dnb_amp_rack',
    name: 'Rack Touring 3x d&b D80 + DS10 Kiri [BPA]',
    side: 'left',
    position: [-34.15, 0.16, -6.25],
    rotationY: Math.PI / 2,
    dimensions: [0.64, 1.05, 0.68],
    rackGroup: 'gudang_dnb_fullset',
  },
  {
    id: 'box_gudang_dnb_rack_2',
    type: 'dnb_amp_rack',
    name: 'Rack Touring 3x d&b D80 + DS10 Kanan [BPA]',
    side: 'left',
    position: [-34.15, 0.16, -5.45],
    rotationY: Math.PI / 2,
    dimensions: [0.64, 1.05, 0.68],
    rackGroup: 'gudang_dnb_fullset',
  },
];

const GUDANG_FLEET_GEAR_IDS: string[] = INITIAL_SPEAKER_BOXES.filter(
  (b) =>
    b.id.startsWith('box_gudang_') ||
    b.id === 'box_flightcase_power_base' ||
    b.id.startsWith('box_power_')
).map((b) => b.id);

const TRUCK_HOME_BY_ID = new Map(TRUCK_FLEET_SPECS.map((t) => [t.id, t]));
const VENUE_SLOT_BY_INDEX = new Map(JOB_VENUE_SLOTS.map((s) => [s.index, s]));

function computeTruckBedOffset(
  idx: number,
  truckDims: [number, number, number]
): [number, number, number] {
  const scaleW = truckDims[0] / 2.35;
  const scaleH = truckDims[1] / 2.85;
  const scaleD = truckDims[2] / 5.8;
  const col = idx % 2;
  const row = Math.floor((idx % 6) / 2);
  const layer = Math.floor(idx / 6);
  return [
    (col === 0 ? -0.5 : 0.5) * scaleW,
    (0.76 + layer * 0.58) * scaleH,
    (0.56 - row * 1.2) * scaleD,
  ];
}

function computeGensetTrailerOffset(
  trailerIdx: number,
  truckDims: [number, number, number]
): [number, number, number] {
  const scaleD = truckDims[2] / 5.8;
  // Tow pintle ring on truck sits at z = -truckDims[2]*0.5 - 0.21*scaleD;
  // Genset front coupler hitchEye sits at local z = +1.985 on a 2.75m trailer.
  const zPos = -truckDims[2] * 0.5 - 0.21 * scaleD - 1.985 - trailerIdx * 3.55;
  return [0, 0.0, zPos];
}

function computeSitePositionForBox(
  boxId: string,
  boxType: SpeakerBoxType,
  stagePos: [number, number, number],
  rigType: RentalRigType,
  counters: Record<string, number>
): { position: [number, number, number]; rotationY: number } {
  const [sx, , sz] = stagePos;
  const nextCount = (key: string) => {
    const val = counters[key] ?? 0;
    counters[key] = val + 1;
    return val;
  };

  if (boxType === 'bpa_line_array_sub') {
    const n = nextCount('la_sub');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    // Subwoofers ground-stacked directly underneath the flown Line Array bumper!
    return {
      position: [sx + (isLeft ? -6.55 : 6.55), tier * 0.565, sz + 2.25],
      rotationY: 0,
    };
  }
  if (boxType === 'bpa_line_array_top') {
    const n = nextCount('la_top');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    // Flown downward from overhead steel bumper (y = 4.32m) directly above the subwoofers
    return {
      position: [sx + (isLeft ? -6.55 : 6.55), 3.92 - tier * 0.355, sz + 2.25],
      rotationY: isLeft ? 0.12 : -0.12,
    };
  }
  if (boxType === 'dnb_sub') {
    const n = nextCount('dnb_sub');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    // d&b SL-SUB / B22 ground-stacked directly below the flown GSL8 bumper
    return {
      position: [sx + (isLeft ? -6.55 : 6.55), tier * 0.625, sz + 2.25],
      rotationY: 0,
    };
  }
  if (boxType === 'dnb_line_array') {
    const n = nextCount('dnb_top');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    // d&b GSL8 elements flown downward from the flying steel bumper & chain hoists above subs
    return {
      position: [sx + (isLeft ? -6.55 : 6.55), 3.9 - tier * 0.375, sz + 2.25],
      rotationY: isLeft ? 0.12 : -0.12,
    };
  }
  if (boxType === 'dnb_amp_rack') {
    const n = nextCount('dnb_rack');
    return {
      position: [sx + (n % 2 === 0 ? -5.65 : 5.65), 0.0, sz + 0.35 + Math.floor(n / 2) * 0.85],
      rotationY: n % 2 === 0 ? 0.12 : -0.12,
    };
  }
  if (boxType === 'bpa_sub') {
    const n = nextCount('gaj_sub');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    if (rigType === 'line_array' || rigType === 'hybrid') {
      return {
        position: [sx + (isLeft ? -5.25 : 5.25), tier * 1.09, sz + 2.2],
        rotationY: isLeft ? 0.14 : -0.14,
      };
    }
    return {
      position: [sx + (isLeft ? -6.75 : 6.75), tier * 1.09, sz + 2.25],
      rotationY: 0,
    };
  }
  if (boxType === 'bpa_top') {
    const n = nextCount('gaj_top');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    if (rigType === 'line_array' || rigType === 'hybrid') {
      return {
        position: [sx + (isLeft ? -5.25 : 5.25), 1.105 + tier * 1.03, sz + 2.2],
        rotationY: isLeft ? 0.14 : -0.14,
      };
    }
    return {
      position: [
        sx + (isLeft ? (tier === 0 ? -6.75 : -5.65) : tier === 0 ? 6.75 : 5.65),
        tier === 0 ? 2.18 : 0.0,
        sz + 2.25,
      ],
      rotationY: 0,
    };
  }
  if (boxType === 'sub_double') {
    const n = nextCount('horeg_sub');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    return {
      position: [sx + (isLeft ? -8.05 : 8.05), tier * 0.785, sz + 2.05],
      rotationY: 0,
    };
  }
  if (boxType === 'high_horn_top') {
    const n = nextCount('horeg_top');
    const isLeft = n % 2 === 0;
    const tier = Math.floor(n / 2);
    return {
      position: [sx + (isLeft ? -8.05 : 8.05), 0.79 + tier * 0.93, sz + 2.05],
      rotationY: 0,
    };
  }
  if (boxType === 'monitor_wedge') {
    const n = nextCount('mon');
    const offsets = [-3.1, -1.05, 1.05, 3.1];
    return {
      position: [sx + (offsets[n % offsets.length] ?? 0), 1.205, sz + 2.15],
      rotationY: Math.PI,
    };
  }
  if (boxType.startsWith('bpa_combo_') || boxType === 'bpa_peavey_kb300') {
    const n = nextCount('combo');
    const xs = [-4.1, -2.7, 2.7, 4.1, -3.5, 3.5, -1.6, 1.6];
    const onRiser = n >= 6;
    return {
      position: [
        sx + (xs[n % xs.length] ?? 0),
        onRiser ? 1.465 : 1.205,
        onRiser ? sz - 0.95 : sz - 0.35,
      ],
      rotationY: (xs[n % xs.length] ?? 0) < 0 ? 0.14 : -0.14,
    };
  }
  if (boxType === 'side_fill') {
    const n = nextCount('sidefill');
    const isLeft = n % 2 === 0;
    return {
      position: [sx + (isLeft ? -4.75 : 4.75), 1.205, sz + 0.65],
      rotationY: isLeft ? Math.PI * 0.42 : -Math.PI * 0.42,
    };
  }
  if (boxType === 'acc_rack') {
    const n = nextCount('acc_rack');
    // Authentic FOH placement: Klark Teknik EQ/DLMS ACC Rack sits right beside FOH Operator Console
    return {
      position: [sx - 1.58 - n * 0.72, 0.0, sz + 4.72],
      rotationY: 0.14,
    };
  }
  if (boxType === 'power_amp_rack') {
    const n = nextCount('amp_rack');
    return {
      position: [sx + 2.15 + n * 0.72, 0.0, sz + 4.72],
      rotationY: -0.1,
    };
  }
  // Power Amp Rack placed neatly beside Venue FOH Operator Desk (matching Gudang/FOH home layout)
  if (boxId === 'box_flightcase_power_base' || boxId === 'box_gudang_power_base_2') {
    return { position: [sx + 2.15, 0.0, sz + 4.72], rotationY: 0 };
  }
  if (boxId === 'box_power_5002vz' || boxId === 'box_gudang_power_amp_2a') {
    return { position: [sx + 2.15, 0.68, sz + 4.72], rotationY: 0 };
  }
  if (boxId === 'box_power_5000vz' || boxId === 'box_gudang_power_amp_2b') {
    return {
      position: [sx + 2.15, 0.88, sz + 4.72],
      rotationY: 0,
    };
  }
  if (boxId === 'box_power_3600vz') {
    return { position: [sx + 2.15, 1.06, sz + 4.72], rotationY: 0 };
  }
  if (boxId === 'box_power_2400') {
    return { position: [sx + 2.15, 1.22, sz + 4.72], rotationY: 0 };
  }
  if (boxId === 'box_power_crest9200') {
    return { position: [sx + 2.15, 1.36, sz + 4.72], rotationY: 0 };
  }
  if (boxType === 'power_distro') {
    return { position: [sx + 3.05, 0.0, sz + 4.72], rotationY: -0.18 };
  }
  if (boxType === 'power_genset') {
    const n = nextCount('genset');
    return { position: [sx + 7.75 + n * 1.6, 0.0, sz - 1.2], rotationY: -0.2 };
  }
  if (boxType === 'flightcase_crew') {
    const n = nextCount('fc');
    return {
      position: [sx - 2.48 - Math.floor(n / 2) * 0.88, 0.0, sz + 4.72 + (n % 2) * 0.88],
      rotationY: 0,
    };
  }
  const rem = nextCount('other');
  return {
    position: [sx + ((rem % 4) - 1.5) * 1.4, 0.0, sz + 4.4],
    rotationY: 0,
  };
}

const INITIAL_CHANNELS: MixerChannel[] = [
  {
    id: 1,
    name: 'Kick Sub Horeg',
    shortName: 'KICK',
    color: '#ef4444',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: 0,
    monSend: 0.35,
    mute: false,
    solo: false,
    meter: 0,
  },
  {
    id: 2,
    name: 'Snare & Hi-Hat',
    shortName: 'SNARE',
    color: '#f59e0b',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: -0.15,
    monSend: 0.35,
    mute: false,
    solo: false,
    meter: 0,
  },
  {
    id: 3,
    name: 'Bass Guitar Low',
    shortName: 'BASS',
    color: '#eab308',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: 0,
    monSend: 0.35,
    mute: false,
    solo: false,
    meter: 0,
  },
  {
    id: 4,
    name: 'Kendang / Perc',
    shortName: 'KNDG',
    color: '#10b981',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: 0.15,
    monSend: 0.35,
    mute: false,
    solo: false,
    meter: 0,
  },
  {
    id: 5,
    name: 'Synth / Keys',
    shortName: 'KEYS',
    color: '#06b6d4',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: -0.35,
    monSend: 0.35,
    mute: false,
    solo: false,
    meter: 0,
  },
  {
    id: 6,
    name: 'Guitar Lead',
    shortName: 'GTR',
    color: '#3b82f6',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: 0.35,
    monSend: 0.35,
    mute: false,
    solo: false,
    meter: 0,
  },
  {
    id: 7,
    name: 'Vocal Utama',
    shortName: 'VOC 1',
    color: '#a855f7',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: 0,
    monSend: 0.45,
    mute: false,
    solo: false,
    meter: 0,
  },
  {
    id: 8,
    name: 'Backing & Air FX',
    shortName: 'FX/BG',
    color: '#ec4899',
    fader: 0.75,
    gain: 0.5,
    eqHigh: 0,
    eqMid: 0,
    eqLow: 0,
    pan: 0,
    monSend: 0.35,
    mute: false,
    solo: false,
    meter: 0,
  },
];

const INITIAL_RACK_UNITS: RackUnitState[] = [
  {
    id: 'avr_top',
    name: 'Techcron AC-802A Power Distro',
    model: 'AC 224V/50Hz MCB Sequencer',
    power: true,
    gainA: 1,
    gainB: 1,
    mutedA: false,
    mutedB: false,
    tempC: 34,
    meterA: 0.5,
    meterB: 0.5,
    clip: false,
  },
  {
    id: 'dsp_lms',
    name: 'Klark Teknik DN9848 & DN7204',
    model: '4x8 Loudspeaker Processor & Delay',
    power: true,
    gainA: 0.75,
    gainB: 0.75,
    mutedA: false,
    mutedB: false,
    tempC: 38,
    meterA: 0.5,
    meterB: 0.5,
    clip: false,
  },
  {
    id: 'eq_graphic',
    name: 'Klark Teknik DN530/DN410/DN370',
    model: 'DN504 Comp, Quad Gate & Dual 30-Band EQ',
    power: true,
    gainA: 0.75,
    gainB: 0.75,
    mutedA: false,
    mutedB: false,
    tempC: 36,
    meterA: 0.45,
    meterB: 0.45,
    clip: false,
  },
  {
    id: 'amp_midhigh',
    name: 'Crest Audio Pro 9200 Series',
    model: 'High-Power Mid-High Tour Amplifier',
    power: true,
    gainA: 0.75,
    gainB: 0.75,
    mutedA: false,
    mutedB: false,
    tempC: 42,
    meterA: 0.5,
    meterB: 0.5,
    clip: false,
  },
  {
    id: 'amp_sub',
    name: 'Crown Macro-Tech 5000VZ & 5002VZ',
    model: 'Dual Heavy Subwoofer Amplifiers',
    power: true,
    gainA: 0.75,
    gainB: 0.75,
    mutedA: false,
    mutedB: false,
    tempC: 44,
    meterA: 0.55,
    meterB: 0.55,
    clip: false,
  },
  {
    id: 'amp_mon',
    name: 'Crown Macro-Tech 2400 & 3600VZ',
    model: 'Low-Mid & Stage Monitor Amplifiers',
    power: true,
    gainA: 0.75,
    gainB: 0.75,
    mutedA: false,
    mutedB: false,
    tempC: 40,
    meterA: 0.45,
    meterB: 0.45,
    clip: false,
  },
];

const INITIAL_CABLES: CableConnection[] = [
  {
    id: 'cable_snake_main',
    name: 'Kabel Multicore Snake FOH',
    type: 'SNAKE',
    color: '#f97316',
    fromLabel: 'Meja Mixer FOH',
    toLabel: 'Stage Box & Input Panggung',
    connected: true,
    pickedUp: false,
    pickupPos: [-0.74, 0.84, 8.6],
    targetPos: [-0.35, 1.24, -9.85],
  },
  {
    id: 'cable_xlr_rack',
    name: 'Kabel Master XLR L/R',
    type: 'XLR',
    color: '#ef4444',
    fromLabel: 'Mixer Master Out',
    toLabel: 'DLMS 4080 DSP Input',
    connected: true,
    pickedUp: false,
    pickupPos: [0.38, 0.88, 8.61],
    targetPos: [0.84, 1.05, 8.61],
  },
  {
    id: 'cable_speakon_left',
    name: 'Kabel Speakon Speaker Kiri',
    type: 'SPEAKON',
    color: '#38bdf8',
    fromLabel: 'Rack Amp Out L',
    toLabel: 'Tumpukan Speaker Kiri',
    connected: true,
    pickedUp: false,
    pickupPos: [1.48, 0.84, 8.53],
    targetPos: [-7.25, 0.25, -3.85],
  },
  {
    id: 'cable_speakon_right',
    name: 'Kabel Speakon Speaker Kanan',
    type: 'SPEAKON',
    color: '#38bdf8',
    fromLabel: 'Rack Amp Out R',
    toLabel: 'Tumpukan Speaker Kanan',
    connected: true,
    pickedUp: false,
    pickupPos: [1.56, 0.84, 8.53],
    targetPos: [7.25, 0.25, -3.85],
  },
  {
    id: 'cable_speakon_mon',
    name: 'Kabel Speakon 4 Monitor Panggung',
    type: 'SPEAKON',
    color: '#10b981',
    fromLabel: 'Amp Monitor Out',
    toLabel: '4 Wedge Monitor Panggung',
    connected: true,
    pickedUp: false,
    pickupPos: [1.38, 0.84, 8.53],
    targetPos: [0.0, 1.205, -4.35],
  },
];

const INITIAL_AUDIO_FX: AudioEffectsState = {
  subHoregBoost: 0.35,
  outdoorReverb: 0.42,
  slapDelay: 0.28,
  bassShakeEnabled: true,
  hdPhotoTextureEnabled: true,
  subOctaver: 0.35,
  stereoWidth: 1.15,
  compThresholdDb: -14,
  compRatio: 3,
  limiterCeilingDb: -1.5,
  gateThreshold: 0,
  fxReturnLevel: 1.0,
};

const INITIAL_DSP_STATE: DspCrossoverState = {
  subHpfHz: 32,
  subLpfHz: 100,
  midHighSplitHz: 1400,
  subGainDb: 0,
  midGainDb: 0,
  highGainDb: 0,
  subMute: false,
  midHighMute: false,
  monMute: false,
  geqBands: new Array(GEQ_FREQUENCIES.length).fill(0),
};

// Reusable math helpers outside render loop
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _centerNdc = new THREE.Vector2(0, 0);
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _dragIntersect = new THREE.Vector3();
const _cableDragPoint = new THREE.Vector3();
const _cableCamNormal = new THREE.Vector3();

const STORAGE_KEY_BOXES = 'bpa_sim_v3_boxes';
const STORAGE_KEY_BOXES_BACKUP = 'bpa_sim_v10_boxes_backup';
const STORAGE_KEY_BOXES_CUSTOM = 'bpa_sim_v10_boxes_custom';
const STORAGE_KEY_CHANNELS = 'bpa_sim_v3_channels';
const STORAGE_KEY_FX = 'bpa_sim_v3_fx';
const STORAGE_KEY_PREFS = 'bpa_sim_v3_prefs';
const STORAGE_KEY_DSP = 'bpa_sim_v11_dsp';
const STORAGE_KEY_CLOUD_REV = 'bpa_sim_v11_cloud_rev';
const STORAGE_KEY_WORKSHOP_HEALTH = 'bpa_sim_v12_workshop_health';
const STORAGE_KEY_WORKSHOP_LOGS = 'bpa_sim_v12_workshop_logs';
const STORAGE_KEY_PAYROLL = 'bpa_sim_v13_payroll';
const STORAGE_KEY_FACTORY = 'bpa_sim_v14_factory';
const STORAGE_KEY_RENTAL_JOB = 'bpa_sim_v18_rental_job';
const STORAGE_KEY_RENTAL_JOBS = 'bpa_sim_v19_rental_jobs';
const STORAGE_KEY_RACK = 'bpa_sim_v20_rack_units';
const STORAGE_KEY_CABLES = 'bpa_sim_v20_cables';
const STORAGE_KEY_DMX = 'bpa_sim_v20_dmx';
const STORAGE_KEY_MIXER_PRESETS = 'bpa_sim_v20_mixer_presets';

const INITIAL_BOX_BY_ID = new Map(INITIAL_SPEAKER_BOXES.map((b) => [b.id, b]));

interface SavedSimPrefs {
  masterL?: number;
  masterR?: number;
  mixerPowerOn?: boolean;
  autoTime?: boolean;
  autoWeather?: boolean;
  timeOfDay?: TimeOfDayMode;
  weather?: WeatherMode;
  isSmoking?: boolean;
  moveWholeRack?: boolean;
}

function isSameSelectedRack(
  box: SpeakerBoxItem,
  anchor: SpeakerBoxItem | undefined,
  moveWholeRack: boolean
): boolean {
  if (!anchor) return false;
  if (box.id === anchor.id) return true;
  if (!moveWholeRack) return false;
  if (anchor.rackGroup && box.rackGroup === anchor.rackGroup) return true;
  if (
    anchor.type.startsWith('amp_') &&
    box.type.startsWith('amp_') &&
    Math.hypot(box.position[0] - anchor.position[0], box.position[2] - anchor.position[2]) < 0.12
  ) {
    return true;
  }
  return false;
}

function computeCargoWorldTransform(
  truck: SpeakerBoxItem,
  offset: [number, number, number]
): { position: [number, number, number]; rotationY: number } {
  const sinR = Math.sin(truck.rotationY);
  const cosR = Math.cos(truck.rotationY);
  const [lx, ly, lz] = offset;
  return {
    position: [
      truck.position[0] + lx * cosR + lz * sinR,
      truck.position[1] + ly,
      truck.position[2] - lx * sinR + lz * cosR,
    ],
    rotationY: truck.rotationY,
  };
}

function syncLoadedCargoPositions(boxes: SpeakerBoxItem[]): SpeakerBoxItem[] {
  const trucksById = new Map<string, SpeakerBoxItem>();
  boxes.forEach((b) => {
    if (b.type === 'sound_truck') {
      trucksById.set(b.id, b);
    }
  });
  let changed = false;
  const next = boxes.map((b) => {
    if (!b.loadedOnTruckId) return b;
    const truck = trucksById.get(b.loadedOnTruckId);
    if (!truck) {
      changed = true;
      return {
        ...b,
        loadedOnTruckId: undefined,
        loadedOffset: undefined,
        position: [b.position[0], 0, b.position[2]] as [number, number, number],
      };
    }
    const off: [number, number, number] = b.loadedOffset ?? [0, 0.72, -0.8];
    const tf = computeCargoWorldTransform(truck, off);
    changed = true;
    return {
      ...b,
      position: tf.position,
      rotationY: tf.rotationY,
    };
  });
  return changed ? next : boxes;
}

function sanitizeSpeakerBoxesLayout(boxes: SpeakerBoxItem[]): SpeakerBoxItem[] {
  if (!Array.isArray(boxes) || boxes.length === 0) return boxes;
  const keptTrucks: SpeakerBoxItem[] = [];
  const hasKnownBuggyClone = boxes.some((b) => b.id === 'box_custom_1794628304164');

  const fleetIds = new Set(TRUCK_FLEET_SPECS.map((t) => t.id));
  const ordered = [...boxes].sort((a, b) => {
    const aFleet = fleetIds.has(a.id);
    const bFleet = fleetIds.has(b.id);
    if (aFleet && !bFleet) return -1;
    if (bFleet && !aFleet) return 1;
    return 0;
  });

  const dropIds = new Set<string>();
  for (const b of ordered) {
    if (b.type !== 'sound_truck') continue;
    if (b.id === 'box_custom_1794628304164') {
      dropIds.add(b.id);
      continue;
    }
    if (fleetIds.has(b.id)) {
      keptTrucks.push(b);
      continue;
    }
    const overlapsExisting = keptTrucks.some(
      (kt) => Math.hypot(kt.position[0] - b.position[0], kt.position[2] - b.position[2]) < 2.4
    );
    if (overlapsExisting) {
      dropIds.add(b.id);
    } else {
      keptTrucks.push(b);
    }
  }

  let changed = dropIds.size > 0;
  const cleaned = boxes
    .filter((b) => !dropIds.has(b.id))
    .map((b) => {
      if (
        b.id === 'box_truck_bpa' &&
        (hasKnownBuggyClone ||
          (Math.hypot(b.position[0] + 17.4, b.position[2] - 1.75) < 0.35 &&
            Math.abs(b.rotationY - 0.32) < 0.1))
      ) {
        changed = true;
        return {
          ...b,
          position: [-19.35, 0.0, -8.8] as [number, number, number],
          rotationY: -Math.PI / 2,
        };
      }
      return b;
    });

  // Ensure all 4 canonical Armada Trucks and all canonical Gudang Line Array / Gajahan gear exist
  const presentIds = new Set(cleaned.map((b) => b.id));
  const missingCanonical = INITIAL_SPEAKER_BOXES.filter(
    (b) =>
      !presentIds.has(b.id) &&
      (fleetIds.has(b.id) ||
        b.id.startsWith('box_gudang_') ||
        b.id === 'box_flightcase_power_base' ||
        b.id.startsWith('box_power_'))
  ).map((b) => ({
    ...b,
    position: [...b.position] as [number, number, number],
    dimensions: [...b.dimensions] as [number, number, number],
  }));

  if (missingCanonical.length > 0) {
    changed = true;
    cleaned.push(...missingCanonical);
  }

  return changed ? syncLoadedCargoPositions(cleaned) : boxes;
}

function getSurfaceFloorY(x: number, z: number, refFloorY: number = 0): number {
  if (Math.abs(x) <= 2.25 && z >= -9.55 && z <= -7.55) {
    return 1.465;
  }
  if (Math.abs(x) <= 5.45 && z >= -9.75 && z <= -3.85) {
    return 1.205;
  }
  for (const slot of JOB_VENUE_SLOTS) {
    const [cx, , cz] = slot.stagePos;
    if (Math.abs(x - cx) <= 5.45 && Math.abs(z - cz) <= 2.95) {
      return 1.205;
    }
  }
  if (x >= -51.1 && x <= -30.4 && z >= -12.15 && z <= -0.68 && refFloorY > 3.6) {
    return 4.68;
  }
  if (x >= -51.1 && x <= -30.5 && z >= -12.15 && z <= -0.85) {
    return 0.16;
  }
  if (x >= -41.5 && x <= -29.8 && z >= 1.65 && z <= 12.35) {
    return 0.28;
  }
  if (x >= 32.5 && x <= 84.5 && Math.abs(z) <= 13.5) {
    return 0.04;
  }
  return 0.0;
}

function loadSavedJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadBackupStack(): SpeakerBoxItem[][] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BOXES_BACKUP);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    // Handle both single SpeakerBoxItem[] and stack SpeakerBoxItem[][]
    if (Array.isArray(parsed[0])) {
      return parsed as SpeakerBoxItem[][];
    }
    return [parsed as SpeakerBoxItem[]];
  } catch {
    return [];
  }
}

function saveBackupStack(stack: SpeakerBoxItem[][]): void {
  try {
    localStorage.setItem(STORAGE_KEY_BOXES_BACKUP, JSON.stringify(stack.slice(-12)));
  } catch {
    // Ignore storage quota errors
  }
}

function getTimeOfDayFromClock(now: Date = new Date()): TimeOfDayMode {
  const hour = now.getHours();
  if (hour >= 5 && hour < 10) return 'pagi';
  if (hour >= 10 && hour < 15) return 'siang';
  if (hour >= 15 && hour < 18) return 'sore';
  return 'malam';
}

function getWeatherFromClock(now: Date = new Date()): WeatherMode {
  const hour = now.getHours();
  const min = now.getMinutes();
  const slot = hour * 2 + (min >= 30 ? 1 : 0); // 48 half-hour slots per day
  // Realistic tropical schedule by real-world clock
  if (slot === 13 || slot === 28 || slot === 31 || slot === 35 || slot === 42) {
    return 'mendung';
  }
  if (slot === 33 || slot === 34 || slot === 44 || slot === 4) {
    return 'hujan';
  }
  return 'cerah';
}

function formatClockHHMM(now: Date = new Date()): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneHandlesRef = useRef<BuiltSceneHandles | null>(null);
  const [webglErrorMsg, setWebglErrorMsg] = useState<string | null>(null);
  const [contextLostBanner, setContextLostBanner] = useState<boolean>(false);

  const [speakerBoxes, setSpeakerBoxes] = useState<SpeakerBoxItem[]>(() => {
    const loaded = loadSavedJson(STORAGE_KEY_BOXES, INITIAL_SPEAKER_BOXES);
    try {
      const migratedV8 = 'bpa_sim_v8_orkes_stage_0db';
      const migratedFohV9 = 'bpa_sim_v9_foh_tent_back';
      const migratedOrkesV10 = 'bpa_sim_v10_orkes_photo_layout';
      if (!localStorage.getItem(migratedV8)) {
        if (loaded.length > 0 && loadBackupStack().length === 0) {
          saveBackupStack([loaded]);
        }
        localStorage.setItem(migratedV8, '1');
        localStorage.setItem(migratedFohV9, '1');
        localStorage.setItem(migratedOrkesV10, '1');
        const initById = new Map(INITIAL_SPEAKER_BOXES.map((b) => [b.id, b]));
        const customExtras = loaded.filter((b) => !initById.has(b.id) && b.id !== 'box_foh_power_rack');
        return [...INITIAL_SPEAKER_BOXES, ...customExtras];
      }
      if (!localStorage.getItem(migratedOrkesV10)) {
        if (loaded.length > 0 && loadBackupStack().length === 0) {
          saveBackupStack([loaded]);
        }
        localStorage.setItem(migratedOrkesV10, '1');
        localStorage.setItem(migratedFohV9, '1');
        const nonOrkes = loaded.filter(
          (b) =>
            !b.type.startsWith('orkes_') &&
            !b.type.startsWith('amp_combo_') &&
            b.id !== 'box_sidefill_l' &&
            b.id !== 'box_sidefill_r' &&
            b.id !== 'box_mon_1' &&
            b.id !== 'box_mon_2' &&
            b.id !== 'box_mon_3' &&
            b.id !== 'box_mon_4'
        );
        const stageItems = INITIAL_SPEAKER_BOXES.filter(
          (b) =>
            b.type.startsWith('orkes_') ||
            b.type.startsWith('amp_combo_') ||
            b.id === 'box_sidefill_l' ||
            b.id === 'box_sidefill_r' ||
            b.id === 'box_mon_1' ||
            b.id === 'box_mon_2' ||
            b.id === 'box_mon_3' ||
            b.id === 'box_mon_4'
        );
        return [...nonOrkes, ...stageItems];
      }
      if (!localStorage.getItem(migratedFohV9)) {
        localStorage.setItem(migratedFohV9, '1');
        return loaded.map((b) =>
          b.rackGroup === 'rack_foh_crown' || b.rackGroup === 'rack_foh_crest'
            ? { ...b, position: [b.position[0], b.position[1], 9.0] }
            : b
        );
      }
      let currentBoxes = loaded;
      const migratedGudangV11 = 'bpa_sim_v11_gudang_movable';
      if (!localStorage.getItem(migratedGudangV11)) {
        localStorage.setItem(migratedGudangV11, '1');
        const existingIds = new Set(currentBoxes.map((b) => b.id));
        const gudangExtras = INITIAL_SPEAKER_BOXES.filter(
          (b) => b.id.startsWith('box_gudang_') && !existingIds.has(b.id)
        );
        if (gudangExtras.length > 0) {
          currentBoxes = [...currentBoxes, ...gudangExtras];
          localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(currentBoxes));
        }
      }
      const migratedParkiranV12 = 'bpa_sim_v12_gudang_parkiran';
      const migratedTruckV13 = 'bpa_sim_v13_clean_truck_parking';
      if (!localStorage.getItem(migratedParkiranV12)) {
        localStorage.setItem(migratedParkiranV12, '1');
        localStorage.setItem(migratedTruckV13, '1');
        const parkedBoxes = sanitizeSpeakerBoxesLayout(
          syncLoadedCargoPositions(
            currentBoxes.map((b) =>
              b.id === 'box_truck_bpa'
                ? { ...b, position: [-19.35, 0.0, -8.8] as [number, number, number], rotationY: -Math.PI / 2 }
                : b
            )
          )
        );
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(parkedBoxes));
        return parkedBoxes;
      }
      if (!localStorage.getItem(migratedTruckV13)) {
        localStorage.setItem(migratedTruckV13, '1');
        const cleaned = sanitizeSpeakerBoxesLayout(currentBoxes);
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(cleaned));
        return cleaned;
      }
      const migratedGudangRestoreV16 = 'bpa_sim_v17_gudang_full_restore';
      if (!localStorage.getItem(migratedGudangRestoreV16)) {
        localStorage.setItem(migratedGudangRestoreV16, '1');
        const existingMap = new Map(currentBoxes.map((b) => [b.id, b]));
        for (const gid of ALL_GUDANG_GEAR_IDS) {
          const initBox = INITIAL_BOX_BY_ID.get(gid);
          if (initBox) {
            existingMap.set(gid, {
              ...initBox,
              position: [...initBox.position] as [number, number, number],
              dimensions: [...initBox.dimensions] as [number, number, number],
              loadedOnTruckId: undefined,
              loadedOffset: undefined,
            });
          }
        }
        const truckInit = INITIAL_BOX_BY_ID.get('box_truck_bpa');
        if (truckInit) {
          existingMap.set('box_truck_bpa', {
            ...(existingMap.get('box_truck_bpa') ?? truckInit),
            position: [-19.35, 0.0, -8.8] as [number, number, number],
            rotationY: -Math.PI / 2,
            tarpOpen: false,
            rearDoorOpen: false,
          });
        }
        const restored = sanitizeSpeakerBoxesLayout(Array.from(existingMap.values()));
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(restored));
        return restored;
      }
      const migratedFleetV19 = 'bpa_sim_v19_fleet_4_trucks_gajahan';
      if (!localStorage.getItem(migratedFleetV19)) {
        localStorage.setItem(migratedFleetV19, '1');
        const existingMap = new Map(currentBoxes.map((b) => [b.id, b]));
        for (const gid of GUDANG_FLEET_GEAR_IDS) {
          const initBox = INITIAL_BOX_BY_ID.get(gid);
          if (initBox) {
            existingMap.set(gid, {
              ...initBox,
              position: [...initBox.position] as [number, number, number],
              dimensions: [...initBox.dimensions] as [number, number, number],
              loadedOnTruckId: undefined,
              loadedOffset: undefined,
            });
          }
        }
        for (const tSpec of TRUCK_FLEET_SPECS) {
          const tInit = INITIAL_BOX_BY_ID.get(tSpec.id);
          if (tInit) {
            existingMap.set(tSpec.id, {
              ...tInit,
              position: [...tSpec.homePos] as [number, number, number],
              rotationY: tSpec.homeRotY,
              tarpOpen: false,
              rearDoorOpen: false,
            });
          }
        }
        const restored = sanitizeSpeakerBoxesLayout(Array.from(existingMap.values()));
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(restored));
        return restored;
      }
      const migratedDnbGensetV20 = 'bpa_sim_v20_dnb_genset_tow';
      if (!localStorage.getItem(migratedDnbGensetV20)) {
        localStorage.setItem(migratedDnbGensetV20, '1');
        const existingMap = new Map(currentBoxes.map((b) => [b.id, b]));
        const newIds = [
          'box_gudang_genset_3',
          'box_gudang_genset_4',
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
        ];
        for (const gid of newIds) {
          const initBox = INITIAL_BOX_BY_ID.get(gid);
          if (initBox) {
            existingMap.set(gid, {
              ...initBox,
              position: [...initBox.position] as [number, number, number],
              dimensions: [...initBox.dimensions] as [number, number, number],
              loadedOnTruckId: undefined,
              loadedOffset: undefined,
            });
          }
        }
        const restored = sanitizeSpeakerBoxesLayout(Array.from(existingMap.values()));
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(restored));
        return restored;
      }
      const migratedAccV21 = 'bpa_sim_v21_gudang_acc_distro';
      if (!localStorage.getItem(migratedAccV21)) {
        localStorage.setItem(migratedAccV21, '1');
        const existingMap = new Map(currentBoxes.map((b) => [b.id, b]));
        const accIds = ['box_gudang_acc_rack_1', 'box_gudang_acc_rack_2', 'box_gudang_distro_2'];
        for (const gid of accIds) {
          const initBox = INITIAL_BOX_BY_ID.get(gid);
          if (initBox) {
            existingMap.set(gid, {
              ...initBox,
              position: [...initBox.position] as [number, number, number],
              dimensions: [...initBox.dimensions] as [number, number, number],
              loadedOnTruckId: undefined,
              loadedOffset: undefined,
            });
          }
        }
        const restored = sanitizeSpeakerBoxesLayout(Array.from(existingMap.values()));
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(restored));
        currentBoxes = restored;
      }
      const migratedRestoreInstrumentsV23 = 'bpa_sim_v23_restore_stage_instruments';
      if (
        localStorage.getItem('bpa_sim_v22_no_stage_instruments') &&
        !localStorage.getItem(migratedRestoreInstrumentsV23)
      ) {
        localStorage.setItem(migratedRestoreInstrumentsV23, '1');
        const existingIds = new Set(currentBoxes.map((b) => b.id));
        const restoredStageGear = INITIAL_SPEAKER_BOXES.filter(
          (b) =>
            (b.type.startsWith('orkes_') || b.type.startsWith('amp_combo_')) &&
            !existingIds.has(b.id)
        );
        const restored = sanitizeSpeakerBoxesLayout([...currentBoxes, ...restoredStageGear]);
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(restored));
        return restored;
      }
      return sanitizeSpeakerBoxesLayout(currentBoxes);
    } catch {
      // Ignore storage errors
    }
    return sanitizeSpeakerBoxesLayout(loaded);
  });
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [carriedBoxId, setCarriedBoxId] = useState<string | null>(null);
  const carriedRigRef = useRef<{
    anchorId: string;
    pickupYaw: number;
    members: { id: string; dx: number; dy: number; dz: number; rotY: number }[];
  } | null>(null);
  const [backupCount, setBackupCount] = useState<number>(() => loadBackupStack().length);
  const [savedCustomCount, setSavedCustomCount] = useState<number>(() => {
    const saved = loadSavedJson<SpeakerBoxItem[] | null>(STORAGE_KEY_BOXES_CUSTOM, null);
    return Array.isArray(saved) ? saved.length : 0;
  });

  const [channels, setChannels] = useState<MixerChannel[]>(() => {
    try {
      const migratedAudioV8 = 'bpa_sim_v8_0db_audio_ref';
      if (!localStorage.getItem(migratedAudioV8)) {
        localStorage.setItem(migratedAudioV8, '1');
        localStorage.setItem(STORAGE_KEY_CHANNELS, JSON.stringify(INITIAL_CHANNELS));
        localStorage.setItem(STORAGE_KEY_FX, JSON.stringify(INITIAL_AUDIO_FX));
        const curPrefs = loadSavedJson<SavedSimPrefs>(STORAGE_KEY_PREFS, {});
        localStorage.setItem(
          STORAGE_KEY_PREFS,
          JSON.stringify({ ...curPrefs, masterL: 0.75, masterR: 0.75 })
        );
        return INITIAL_CHANNELS;
      }
    } catch {
      // Ignore storage errors
    }
    return loadSavedJson(STORAGE_KEY_CHANNELS, INITIAL_CHANNELS);
  });
  const [savedPrefs] = useState<SavedSimPrefs>(() => {
    const loaded = loadSavedJson<SavedSimPrefs>(STORAGE_KEY_PREFS, {});
    try {
      const migratedPrefsKey = 'bpa_sim_v7_manual_daylight_default';
      if (!localStorage.getItem(migratedPrefsKey)) {
        localStorage.setItem(migratedPrefsKey, '1');
        return {
          ...loaded,
          autoTime: false,
          autoWeather: false,
          timeOfDay: 'siang',
          weather: 'cerah',
        };
      }
    } catch {
      // Ignore storage errors
    }
    return loaded;
  });
  const [selectedChannelIdx, setSelectedChannelIdx] = useState<number>(0);
  const [masterL, setMasterL] = useState<number>(() => savedPrefs.masterL ?? 0.75);
  const [masterR, setMasterR] = useState<number>(() => savedPrefs.masterR ?? 0.75);
  const [rackUnits, setRackUnits] = useState<RackUnitState[]>(() => {
    const saved = loadSavedJson<RackUnitState[] | null>(STORAGE_KEY_RACK, null);
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL_RACK_UNITS;
    const byId = new Map(saved.map((u) => [u.id, u]));
    return INITIAL_RACK_UNITS.map((base) => {
      const s = byId.get(base.id);
      if (!s) return base;
      return {
        ...base,
        power: typeof s.power === 'boolean' ? s.power : base.power,
        gainA: typeof s.gainA === 'number' && Number.isFinite(s.gainA) ? s.gainA : base.gainA,
        gainB: typeof s.gainB === 'number' && Number.isFinite(s.gainB) ? s.gainB : base.gainB,
        mutedA: typeof s.mutedA === 'boolean' ? s.mutedA : base.mutedA,
        mutedB: typeof s.mutedB === 'boolean' ? s.mutedB : base.mutedB,
        meterA: 0,
        meterB: 0,
        clip: false,
        protect: false,
      };
    });
  });
  const [mixerPowerOn, setMixerPowerOn] = useState<boolean>(() => savedPrefs.mixerPowerOn ?? true);
  const [customMixerPresets, setCustomMixerPresets] = useState<CustomMixerPreset[]>(() => {
    const loaded = loadSavedJson<CustomMixerPreset[]>(STORAGE_KEY_MIXER_PRESETS, []);
    return Array.isArray(loaded) ? loaded.filter((p) => p && (p.slot === 1 || p.slot === 2 || p.slot === 3)) : [];
  });
  const [cableRampOpen, setCableRampOpen] = useState<boolean>(false);
  const [openBarricadeGates, setOpenBarricadeGates] = useState<Record<string, boolean>>({
    barricade_gate_L_8: true,
    barricade_gate_R_8: true,
  });
  const [cables, setCables] = useState<CableConnection[]>(() => {
    const saved = loadSavedJson<CableConnection[] | null>(STORAGE_KEY_CABLES, null);
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL_CABLES;
    const byId = new Map(saved.map((c) => [c.id, c]));
    return INITIAL_CABLES.map((base) => {
      const s = byId.get(base.id);
      if (!s) return base;
      return {
        ...base,
        connected: typeof s.connected === 'boolean' ? s.connected : base.connected,
        pickedUp: false,
      };
    });
  });
  const [audioFx, setAudioFx] = useState<AudioEffectsState>(() => {
    const saved = loadSavedJson(STORAGE_KEY_FX, INITIAL_AUDIO_FX);
    const baseFx: AudioEffectsState = {
      ...INITIAL_AUDIO_FX,
      ...saved,
      subOctaver: saved.subOctaver ?? INITIAL_AUDIO_FX.subOctaver,
      stereoWidth: saved.stereoWidth ?? INITIAL_AUDIO_FX.stereoWidth,
      compThresholdDb: saved.compThresholdDb ?? INITIAL_AUDIO_FX.compThresholdDb,
      compRatio: saved.compRatio ?? INITIAL_AUDIO_FX.compRatio,
      limiterCeilingDb: saved.limiterCeilingDb ?? INITIAL_AUDIO_FX.limiterCeilingDb,
      gateThreshold: saved.gateThreshold ?? INITIAL_AUDIO_FX.gateThreshold,
      fxReturnLevel: saved.fxReturnLevel ?? INITIAL_AUDIO_FX.fxReturnLevel,
    };
    try {
      const migratedLiveFieldKey = 'bpa_sim_v20_live_lapangan_asli';
      if (!localStorage.getItem(migratedLiveFieldKey)) {
        localStorage.setItem(migratedLiveFieldKey, '1');
        const nextFx: AudioEffectsState = {
          ...baseFx,
          subHoregBoost: Math.max(baseFx.subHoregBoost ?? 0, INITIAL_AUDIO_FX.subHoregBoost),
          outdoorReverb: Math.max(baseFx.outdoorReverb ?? 0, INITIAL_AUDIO_FX.outdoorReverb),
          slapDelay: Math.max(baseFx.slapDelay ?? 0, INITIAL_AUDIO_FX.slapDelay),
          stereoWidth: Math.max(baseFx.stereoWidth ?? 1, INITIAL_AUDIO_FX.stereoWidth ?? 1.15),
        };
        localStorage.setItem(STORAGE_KEY_FX, JSON.stringify(nextFx));
        return nextFx;
      }
    } catch {
      // Ignore storage errors
    }
    return baseFx;
  });
  const [dspState, setDspState] = useState<DspCrossoverState>(() =>
    loadSavedJson(STORAGE_KEY_DSP, INITIAL_DSP_STATE)
  );

  const [autoTime, setAutoTime] = useState<boolean>(() => savedPrefs.autoTime ?? false);
  const [autoWeather, setAutoWeather] = useState<boolean>(() => savedPrefs.autoWeather ?? false);
  const [clockLabel, setClockLabel] = useState<string>(() => formatClockHHMM());
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayMode>(() =>
    savedPrefs.autoTime ? getTimeOfDayFromClock() : (savedPrefs.timeOfDay ?? 'siang')
  );
  const [weather, setWeather] = useState<WeatherMode>(() =>
    savedPrefs.autoWeather ? getWeatherFromClock() : (savedPrefs.weather ?? 'cerah')
  );
  const [mp3State, setMp3State] = useState<Mp3TrackState>({
    fileName: null,
    isLoaded: false,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isCekSound, setIsCekSound] = useState<boolean>(false);
  const [cekPattern, setCekPattern] = useState<CekSoundPattern>(() =>
    soundEngine.getCekSoundPattern()
  );
  const [dmxState, setDmxState] = useState<DmxLightingState>(() => {
    const saved = loadSavedJson<Partial<DmxLightingState> | null>(STORAGE_KEY_DMX, null);
    return {
      mode: saved?.mode ?? 'auto_musik',
      intensity:
        typeof saved?.intensity === 'number' && Number.isFinite(saved.intensity)
          ? Math.max(0.3, Math.min(1.5, saved.intensity))
          : 1.0,
      videotronOn: IS_V10_EDITION
        ? false
        : typeof saved?.videotronOn === 'boolean'
          ? saved.videotronOn
          : true,
      co2BurstUntil: 0,
      pyroBurstUntil: 0,
    };
  });
  const DEFAULT_STUDIO_GEAR_TRANSFORMS: Record<StudioGearId, StudioGearTransform> = {
    foh_mixer: { x: -0.18, z: 0.04, rotY: 0 },
    foh_acc_rack: { x: 0.86, z: -0.03, rotY: -0.02 },
    foh_laptop: { x: -1.48, z: -0.05, rotY: 0.08 },
    studio_lighting_desk: { x: 3.25, z: 8.95, rotY: -0.14 },
    foh_table: { x: 0, z: 9.0, rotY: 0 },
  };
  const [studioSwitches, setStudioSwitches] = useState<StudioSwitchesState>(() => {
    const saved = loadSavedJson<Partial<StudioSwitchesState> | null>(
      'bpa_v20_studio_switches',
      null
    );
    return {
      workLightsOn: saved?.workLightsOn ?? true,
      onAirSignOn: saved?.onAirSignOn ?? true,
      dmxConsolePowerOn: saved?.dmxConsolePowerOn ?? true,
      mixerLampOn: saved?.mixerLampOn ?? true,
      phantom48vOn: saved?.phantom48vOn ?? true,
      hazeMachineOn: saved?.hazeMachineOn ?? true,
    };
  });
  const [studioGearMoveMode, setStudioGearMoveMode] = useState<boolean>(false);
  const [selectedStudioGearId, setSelectedStudioGearId] = useState<StudioGearId | null>(null);
  const [studioGearTransforms, setStudioGearTransforms] = useState<
    Record<StudioGearId, StudioGearTransform>
  >(() => {
    const saved = loadSavedJson<Partial<Record<StudioGearId, StudioGearTransform>> | null>(
      'bpa_v20_studio_gear_pos',
      null
    );
    return {
      foh_mixer: saved?.foh_mixer ?? { x: -0.18, z: 0.04, rotY: 0 },
      foh_acc_rack: saved?.foh_acc_rack ?? { x: 0.86, z: -0.03, rotY: -0.02 },
      foh_laptop: saved?.foh_laptop ?? { x: -1.48, z: -0.05, rotY: 0.08 },
      studio_lighting_desk: saved?.studio_lighting_desk ?? { x: 3.25, z: 8.95, rotY: -0.14 },
      foh_table: saved?.foh_table ?? { x: 0, z: 9.0, rotY: 0 },
    };
  });
  const [stageVideoState, setStageVideoState] = useState<StageVideoUiState>({
    hasVideo: false,
    fileName: null,
    isPlaying: false,
    isMuted: true,
    fitMode: 'cover',
  });
  const [stageVideoPanelOpen, setStageVideoPanelOpen] = useState<boolean>(false);
  const stageVideoInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceMode, setSourceMode] = useState<AudioSourceMode>('mp3');
  const [mixerModalOpen, setMixerModalOpen] = useState<boolean>(false);
  const [rackModalOpen, setRackModalOpen] = useState<boolean>(false);
  const [rackModalTab, setRackModalTab] = useState<'rack' | 'dsp'>('rack');
  const [workshopOpen, setWorkshopOpen] = useState<boolean>(false);
  const [workshopFocusId, setWorkshopFocusId] = useState<string | null>(null);
  const [equipmentHealthMap, setEquipmentHealthMap] = useState<
    Record<string, EquipmentHealthRecord>
  >(() =>
    loadSavedJson<Record<string, EquipmentHealthRecord>>(STORAGE_KEY_WORKSHOP_HEALTH, {
      'rack:amp_sub': {
        health: 78,
        fault: 'Heatsink berdebu & thermal paste mulai kering',
      },
      'rack:amp_midhigh': {
        health: 84,
        fault: 'Kipas pendingin agak kotor',
      },
      'box:box_power_5002vz': {
        health: 76,
        fault: 'Elco PSU perlu pengecekan kapasitas',
      },
      'box:box_l_sub': {
        health: 86,
        fault: 'Konektor Speakon NL4 perlu dikencangkan',
      },
    })
  );
  const [serviceLogs, setServiceLogs] = useState<ServiceLogEntry[]>(() =>
    loadSavedJson<ServiceLogEntry[]>(STORAGE_KEY_WORKSHOP_LOGS, [])
  );
  const [crewPayrollOpen, setCrewPayrollOpen] = useState<boolean>(false);
  const [crewFocusId, setCrewFocusId] = useState<string | null>(null);
  const [crewLiveStatuses, setCrewLiveStatuses] = useState<CrewLiveStatus[]>([]);
  const [payrollState, setPayrollState] = useState<PayrollLedgerState>(() => {
    const fallback = createDefaultPayrollState();
    const loaded = loadSavedJson<Partial<PayrollLedgerState>>(STORAGE_KEY_PAYROLL, fallback);
    if (!loaded || typeof loaded.kasSaldo !== 'number') return fallback;
    return {
      ...fallback,
      kasSaldo: Math.max(0, loaded.kasSaldo),
      totalSpent: Math.max(0, loaded.totalSpent ?? 0),
      paidCountById: loaded.paidCountById ?? {},
      totalReceivedById: loaded.totalReceivedById ?? {},
      lastPaidAtById: loaded.lastPaidAtById ?? {},
      history: Array.isArray(loaded.history) ? loaded.history : [],
      simDay: Math.max(1, Math.min(30, loaded.simDay ?? fallback.simDay)),
      simMonth: Math.max(1, loaded.simMonth ?? fallback.simMonth),
      paidMonthsByCrewId: loaded.paidMonthsByCrewId ?? {},
      ownerBalance: Math.max(0, loaded.ownerBalance ?? fallback.ownerBalance),
      ownerMonthlySalary: loaded.ownerMonthlySalary ?? fallback.ownerMonthlySalary,
      ownerTotalEarned: Math.max(0, loaded.ownerTotalEarned ?? fallback.ownerTotalEarned),
      totalGrossRevenue: Math.max(0, loaded.totalGrossRevenue ?? fallback.totalGrossRevenue),
      completedJobCount: Math.max(0, loaded.completedJobCount ?? fallback.completedJobCount),
      ownerPaidMonths: loaded.ownerPaidMonths ?? {},
      wifeAllowancePaidMonths: loaded.wifeAllowancePaidMonths ?? {},
    };
  });
  const payrollStateRef = useRef<PayrollLedgerState>(payrollState);
  payrollStateRef.current = payrollState;
  const [activeRentalJobs, setActiveRentalJobs] = useState<ActiveRentalJob[]>(() => {
    const normalizeLoadedJob = (raw: unknown): ActiveRentalJob | null => {
      if (!raw || typeof raw !== 'object') return null;
      const r = raw as Partial<ActiveRentalJob>;
      if (!Array.isArray(r.gearIds) || r.gearIds.length === 0) return null;
      const validIds = r.gearIds.filter((id) => INITIAL_BOX_BY_ID.has(id));
      if (validIds.length === 0) return null;
      const slotIdx = (
        typeof r.venueSlotIndex === 'number' &&
        r.venueSlotIndex >= 0 &&
        r.venueSlotIndex <= 3
          ? r.venueSlotIndex
          : 0
      ) as 0 | 1 | 2 | 3;
      const assignedTruck =
        typeof r.assignedTruckId === 'string' && TRUCK_HOME_BY_ID.has(r.assignedTruckId)
          ? r.assignedTruckId
          : 'box_truck_bpa';
      const step: 0 | 1 | 2 | 3 | 4 =
        typeof r.stageRigStep === 'number'
          ? (Math.max(0, Math.min(4, r.stageRigStep)) as 0 | 1 | 2 | 3 | 4)
          : r.phase === 'on_job' || r.phase === 'dismantling_at_site'
            ? 4
            : 0;
      return {
        offerId: r.offerId ?? 'job_orkes_2h',
        genre: r.genre ?? 'orkes',
        soundRigType: r.soundRigType ?? 'gajahan',
        soundRigLabel: r.soundRigLabel ?? 'GAJAHAN HOREG',
        title: r.title ?? 'Job Sound System BPA',
        clientName: r.clientName ?? 'Panitia Acara Desa',
        locationLabel: r.locationLabel ?? 'Arena Acara Desa',
        assignedTruckId: assignedTruck,
        venueSlotIndex: slotIdx,
        stageRigStep: step,
        durationDays: Math.max(1, r.durationDays ?? 1),
        currentJobDay: Math.max(1, r.currentJobDay ?? 1),
        phase: r.phase ?? 'loading',
        feeTotal: r.feeTotal ?? 15_000_000,
        ownerSharePct: r.ownerSharePct ?? 35,
        gearIds: validIds,
        loadedCount: Math.max(0, Math.min(validIds.length, r.loadedCount ?? 0)),
        riggedCount: Math.max(0, Math.min(validIds.length, r.riggedCount ?? 0)),
        dismantledCount: Math.max(0, Math.min(validIds.length, r.dismantledCount ?? 0)),
        unloadedCount: Math.max(0, Math.min(validIds.length, r.unloadedCount ?? 0)),
        truckAway: Boolean(r.truckAway),
        departElapsed: r.departElapsed ?? 0,
        returnElapsed: r.returnElapsed ?? 0,
        dayTickElapsed: r.dayTickElapsed ?? 0,
        stepTimer: r.stepTimer ?? 0,
        receivedByCrewId: r.receivedByCrewId ?? 'crew_adit_mandor',
        receivedByCrewName: r.receivedByCrewName ?? 'Bang Adit (Mandor Gudang)',
        includesStageRig: r.includesStageRig ?? true,
        originalPositions: r.originalPositions ?? {},
      };
    };

    const multi = loadSavedJson<unknown[]>(STORAGE_KEY_RENTAL_JOBS, []);
    if (Array.isArray(multi) && multi.length > 0) {
      const cleaned = multi.map(normalizeLoadedJob).filter((j): j is ActiveRentalJob => j !== null);
      if (cleaned.length > 0) return cleaned;
    }
    const legacy = loadSavedJson<unknown>(STORAGE_KEY_RENTAL_JOB, null);
    const normLegacy = normalizeLoadedJob(legacy);
    return normLegacy ? [normLegacy] : [];
  });
  const activeRentalJobsRef = useRef<ActiveRentalJob[]>(activeRentalJobs);
  const activeRentalJob = activeRentalJobs[0] ?? null;
  const activeRentalJobRef = useRef<ActiveRentalJob | null>(activeRentalJob);
  const initialRigStep: 0 | 1 | 2 | 3 | 4 = activeRentalJob?.stageRigStep ?? 0;
  const [stageRigStep, setStageRigStep] = useState<0 | 1 | 2 | 3 | 4>(initialRigStep);
  const stageRigStepRef = useRef<0 | 1 | 2 | 3 | 4>(initialRigStep);
  const [crewAutoAcceptJob, setCrewAutoAcceptJob] = useState<boolean>(true);
  const crewAutoAcceptJobRef = useRef<boolean>(true);
  const autoOfferCursorRef = useRef<number>(0);
  const rentalMotionMapRef = useRef<
    Record<
      string,
      {
        mode: 'idle' | 'departing' | 'returning';
        progress: number;
        homePos: [number, number, number];
        truckPos: [number, number, number];
        roadZ: number;
      }
    >
  >({});
  if (Object.keys(rentalMotionMapRef.current).length === 0) {
    activeRentalJobs.forEach((job) => {
      if (job.phase === 'transit_to_site' || job.phase === 'returning_to_gudang') {
        const tSpec = TRUCK_HOME_BY_ID.get(job.assignedTruckId) ?? TRUCK_FLEET_SPECS[0];
        const vSlot = VENUE_SLOT_BY_INDEX.get(job.venueSlotIndex) ?? JOB_VENUE_SLOTS[0];
        rentalMotionMapRef.current[job.assignedTruckId] = {
          mode: job.phase === 'transit_to_site' ? 'departing' : 'returning',
          progress: 0,
          homePos: tSpec.homePos,
          truckPos: vSlot.truckPos,
          roadZ: vSlot.roadZ,
        };
      }
    });
  }
  const [gensetAudioEnabled, setGensetAudioEnabled] = useState<boolean>(false);
  const [ambientAudioEnabled, setAmbientAudioEnabled] = useState<boolean>(false);
  const [gudangDoorOpen, setGudangDoorOpen] = useState<boolean>(true);
  const [studioDoorOpen, setStudioDoorOpen] = useState<boolean>(true);
  const equipmentHealthRef = useRef(equipmentHealthMap);
  useEffect(() => {
    equipmentHealthRef.current = equipmentHealthMap;
  }, [equipmentHealthMap]);
  const [factoryOpen, setFactoryOpen] = useState<boolean>(false);
  const [factoryDoorOpen, setFactoryDoorOpen] = useState<boolean>(true);
  const [factoryLiftFloor, setFactoryLiftFloor] = useState<1 | 2 | 3>(1);
  const lastLiftFloorRef = useRef<1 | 2 | 3>(1);
  const [factoryState, setFactoryState] = useState<FactoryProductionState>(() => {
    const fallback = createDefaultFactoryState();
    const loaded = loadSavedJson<FactoryProductionState>(STORAGE_KEY_FACTORY, fallback);
    if (!loaded || typeof loaded.activeProductId !== 'string') return fallback;
    return {
      shiftControlMode: loaded.shiftControlMode ?? fallback.shiftControlMode,
      activeProductId: FACTORY_PRODUCT_BY_ID[loaded.activeProductId]
        ? loaded.activeProductId
        : fallback.activeProductId,
      productionProgress: Number.isFinite(loaded.productionProgress)
        ? loaded.productionProgress
        : fallback.productionProgress,
      isLineRunning:
        typeof loaded.isLineRunning === 'boolean' ? loaded.isLineRunning : fallback.isLineRunning,
      stockByProduct: {
        ...fallback.stockByProduct,
        ...(loaded.stockByProduct ?? {}),
      },
      pendingPickups: Array.isArray(loaded.pendingPickups) ? loaded.pendingPickups : [],
      totalProduced: Math.max(0, loaded.totalProduced ?? fallback.totalProduced),
      totalSoldRevenue: Math.max(0, loaded.totalSoldRevenue ?? 0),
      logs: Array.isArray(loaded.logs) ? loaded.logs : [],
    };
  });
  const [pickupToast, setPickupToast] = useState<string | null>(null);
  const [cinemaJoyKnob, setCinemaJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const cinemaJoyBaseRef = useRef<HTMLDivElement | null>(null);
  const cinemaJoyTouchIdRef = useRef<number | null>(null);
  const [autoExportAndPayroll, setAutoExportAndPayroll] = useState<boolean>(() =>
    loadSavedJson<boolean>('bpa_factory_auto_export_v1', true)
  );
  const [exportStats, setExportStats] = useState<{
    totalContainersExported: number;
    totalOwnerNetProfit: number;
    totalAutoPayrollPaid: number;
    lastDestination: string;
  }>(() =>
    loadSavedJson('bpa_factory_export_stats_v1', {
      totalContainersExported: 14,
      totalOwnerNetProfit: 68_400_000,
      totalAutoPayrollPaid: 19_200_000,
      lastDestination: 'Ekspor Jepang · Tokyo Dome Pro Audio Corp',
    })
  );
  useEffect(() => {
    try {
      localStorage.setItem('bpa_factory_auto_export_v1', JSON.stringify(autoExportAndPayroll));
    } catch {
      // ignore storage errors
    }
  }, [autoExportAndPayroll]);
  useEffect(() => {
    try {
      localStorage.setItem('bpa_factory_export_stats_v1', JSON.stringify(exportStats));
    } catch {
      // ignore storage errors
    }
  }, [exportStats]);
  const activeFactoryShift = resolveActiveShiftForTime(factoryState.shiftControlMode, timeOfDay);
  const [showRefPhoto, setShowRefPhoto] = useState<boolean>(false);
  const houseStateRef = useRef({ tvOn: true, lightsOn: true, faucetOn: false });
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [cloudRevision, setCloudRevision] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CLOUD_REV);
      const num = raw ? Number(raw) : NaN;
      return Number.isFinite(num) && num > 0 ? num : null;
    } catch {
      return null;
    }
  });
  const [cloudErrorMsg, setCloudErrorMsg] = useState<string | null>(null);

  // Tukang Sound (Rokok Kretek & Ngopi) + Truck Driving States
  const [isSmoking, setIsSmoking] = useState<boolean>(() => savedPrefs.isSmoking ?? false);
  const [moveWholeRack, setMoveWholeRack] = useState<boolean>(
    () => savedPrefs.moveWholeRack ?? true
  );
  const [isDrivingTruck, setIsDrivingTruck] = useState<boolean>(false);
  const drivenTruckIdRef = useRef<string | null>(null);
  const [truckCamMode, setTruckCamMode] = useState<'cabin' | 'chase'>('cabin');
  const [truckHeadlightsOn, setTruckHeadlightsOn] = useState<boolean>(
    () => getTimeOfDayFromClock() === 'malam'
  );

  // Simulator Kehidupan Asli Nyata & Rute ETS2 Jateng-Jatim
  const [lifeSim, setLifeSim] = useState<LifeSimState>(() => {
    const def = createDefaultLifeSimState();
    const loaded = loadSavedJson<Partial<LifeSimState>>(LIFE_SIM_STORAGE_KEY, def);
    return {
      ...def,
      ...loaded,
      mood: typeof loaded?.mood === 'number' ? loaded.mood : def.mood,
      truckWashCleanliness:
        typeof loaded?.truckWashCleanliness === 'number'
          ? loaded.truckWashCleanliness
          : def.truckWashCleanliness,
      truckOilHealth:
        typeof loaded?.truckOilHealth === 'number' ? loaded.truckOilHealth : def.truckOilHealth,
      truckKmDriven:
        typeof loaded?.truckKmDriven === 'number' ? loaded.truckKmDriven : def.truckKmDriven,
      hasRaincoat: typeof loaded?.hasRaincoat === 'boolean' ? loaded.hasRaincoat : def.hasRaincoat,
      sholatTodayCount:
        typeof loaded?.sholatTodayCount === 'number'
          ? loaded.sholatTodayCount
          : def.sholatTodayCount,
      plnTokenPct:
        typeof loaded?.plnTokenPct === 'number' ? loaded.plnTokenPct : def.plnTokenPct,
      pdamActive: typeof loaded?.pdamActive === 'boolean' ? loaded.pdamActive : def.pdamActive,
      internetActive:
        typeof loaded?.internetActive === 'boolean' ? loaded.internetActive : def.internetActive,
      lastBillPaidDay:
        typeof loaded?.lastBillPaidDay === 'number'
          ? loaded.lastBillPaidDay
          : def.lastBillPaidDay,
      inventory: {
        ...def.inventory,
        ...(loaded?.inventory ?? {}),
      },
    };
  });
  const lifeSimRef = useRef<LifeSimState>(lifeSim);
  useEffect(() => {
    lifeSimRef.current = lifeSim;
    try {
      localStorage.setItem(LIFE_SIM_STORAGE_KEY, JSON.stringify(lifeSim));
    } catch {
      // ignore storage quota errors
    }
  }, [lifeSim]);

  const [lifeModalOpen, setLifeModalOpen] = useState<boolean>(false);
  const [lifeModalShopId, setLifeModalShopId] = useState<ShopCatalogId | null>('desa_alfamart');
  const [lifeModalTab, setLifeModalTab] = useState<LifeSimTabId>('shop');
  const [activeGpsCityId, setActiveGpsCityId] = useState<string>('solo_alun');
  const activeGpsCityRef = useRef<string>('solo_alun');
  useEffect(() => {
    activeGpsCityRef.current = activeGpsCityId;
  }, [activeGpsCityId]);
  const [gpsDistanceM, setGpsDistanceM] = useState<number>(65);
  const [truckSpeedKmh, setTruckSpeedKmh] = useState<number>(0);
  const pendingFuelDrainRef = useRef<number>(0);
  const pendingTruckDistRef = useRef<number>(0);
  const lastLifeAlertAtRef = useRef<number>(0);
  const lastTollGatePassedRef = useRef<number>(0);
  const lastGpsDistUiRef = useRef<number>(-1);
  const lastSpeedUiRef = useRef<number>(-1);

  const [playerZone, setPlayerZone] = useState<string>('POSISI OPERATOR FOH');
  const [isOnStage, setIsOnStage] = useState<boolean>(false);
  const [hovered, setHovered] = useState<HoveredInteractable | null>(null);
  const [heldCableId, setHeldCableId] = useState<string | null>(null);
  const [powerGrid, setPowerGrid] = useState<PowerGridTelemetry>({
    voltage: 224,
    freqHz: 50.0,
    loadWatts: 480,
    loadAmps: 2.1,
    loadPercent: 3,
    mcbTripped: false,
    protectCount: 0,
    overloadWarning: false,
  });

  const [graphicsProfile, setGraphicsProfile] = useState<GraphicsProfile>(() => {
    try {
      const saved = localStorage.getItem('bpa_graphics_profile_v4');
      if (
        saved === 'ultra' ||
        saved === 'high' ||
        saved === 'medium' ||
        saved === 'low' ||
        saved === 'auto' ||
        saved === 'cinematic' ||
        saved === 'balanced'
      ) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'auto';
  });
  const [dlssMode, setDlssMode] = useState<Dlss5Mode>(() => {
    try {
      const saved = localStorage.getItem('bpa_dlss5_mode_v1');
      if (
        saved === 'auto' ||
        saved === 'quality' ||
        saved === 'balanced' ||
        saved === 'performance' ||
        saved === 'off'
      ) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'auto';
  });
  const [targetFps, setTargetFps] = useState<TargetFpsCap>(() => {
    try {
      const saved = Number(localStorage.getItem('bpa_target_fps_v20'));
      if (saved === 30 || saved === 45 || saved === 60) return saved;
    } catch {
      // ignore storage errors
    }
    return 60;
  });
  const [cinemaMode, setCinemaMode] = useState<boolean>(false);

  const handleChangeGraphicsProfile = useCallback((profile: GraphicsProfile) => {
    setGraphicsProfile(profile);
    try {
      localStorage.setItem('bpa_graphics_profile_v4', profile);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChangeDlssMode = useCallback((mode: Dlss5Mode) => {
    setDlssMode(mode);
    try {
      localStorage.setItem('bpa_dlss5_mode_v1', mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChangeTargetFps = useCallback((fps: TargetFpsCap) => {
    setTargetFps(fps);
    try {
      localStorage.setItem('bpa_target_fps_v20', String(fps));
    } catch {
      // ignore storage errors
    }
  }, []);

  // V40.0 Core State (Branding, Battle Sound, Multiplayer Convoy, Onboarding, Drone Orbit)
  const [soundBrand, setSoundBrand] = useState<SoundBrandConfig>(() => loadSoundBrand());
  const [v40HubOpen, setV40HubOpen] = useState<boolean>(false);
  const [v40InitialTab, setV40InitialTab] = useState<V40HubTabId>('branding');
  const [showV40Onboarding, setShowV40Onboarding] = useState<boolean>(() => !getOnboardingDone());
  const [droneOrbitActive, setDroneOrbitActive] = useState<boolean>(false);
  const [liveSplDb, setLiveSplDb] = useState<number>(52.4);
  const [v40Stats, setV40Stats] = useState<{ battlesWon: number; peakSpl: number }>(() =>
    getLocalStats(),
  );
  const [battleState, setBattleState] = useState<BattleSoundState | null>(null);
  const [activeRoom, setActiveRoom] = useState<MultiplayerRoomDoc | null>(null);
  const [roomPlayers, setRoomPlayers] = useState<MultiplayerPlayerDoc[]>([]);
  const [roomMessages, setRoomMessages] = useState<MultiplayerMessageDoc[]>([]);
  const v40Ref = useRef({
    droneOrbitActive: false,
    bassShakeEnabled: true,
    isBattleActive: false,
    droneAngle: 0.45,
    lastSplDb: 52.4,
    battleHypePct: 0,
  });

  const handleChangeSoundBrand = useCallback((next: SoundBrandConfig) => {
    setSoundBrand(next);
    saveSoundBrand(next);
    v40Ref.current.bassShakeEnabled = next.bassShakeEnabled;
  }, []);

  const handleOpenV40Hub = useCallback((tab: V40HubTabId = 'branding') => {
    setV40InitialTab(tab);
    setV40HubOpen(true);
  }, []);

  const handleFinishV40Onboarding = useCallback(() => {
    setOnboardingDone(true);
    setShowV40Onboarding(false);
  }, []);

  const handlePlayBasuriQuick = useCallback(() => {
    basuriAndSfx.playBasuri('basuri_v3');
    if (activeRoom && cloudUser) {
      void sendRoomMessage({
        user: cloudUser,
        roomId: activeRoom.id,
        brand: soundBrand,
        kind: 'horn',
        text: 'Membunyikan klakson BASURI V3!',
      });
    }
  }, [activeRoom, cloudUser, soundBrand]);

  const handlePlayAirBrakeQuick = useCallback(() => {
    basuriAndSfx.playAirBrake();
  }, []);

  const handleToggleDroneOrbit = useCallback(() => {
    setDroneOrbitActive((prev) => {
      const next = !prev;
      v40Ref.current.droneOrbitActive = next;
      return next;
    });
  }, []);

  const v40Notify = useCallback((msg: string, ms = 3200) => {
    setPickupToast(msg);
    window.setTimeout(() => {
      setPickupToast((prev) => (prev === msg ? null : prev));
    }, ms);
  }, []);

  const handleStartBattle = useCallback(
    (opponent: BattleOpponent) => {
      v40Ref.current.battleHypePct = 18;
      v40Ref.current.isBattleActive = true;
      setBattleState({
        active: true,
        opponent,
        timeLeftSec: 30,
        durationSec: 30,
        playerSplDb: v40Ref.current.lastSplDb,
        opponentSplDb: opponent.baseSplDb,
        playerPeakDb: v40Ref.current.lastSplDb,
        playerScore: 0,
        opponentScore: 0,
        hypePct: 18,
        result: 'none',
        rewardClaimed: false,
      });
      basuriAndSfx.playCrowdCheer(0.18);
      v40Notify(`Duel Battle Sound dimulai vs ${opponent.name}!`);
    },
    [v40Notify],
  );

  const handleStopBattle = useCallback(() => {
    v40Ref.current.isBattleActive = false;
    v40Ref.current.battleHypePct = 0;
    setBattleState(null);
  }, []);

  const handleSendQuickRadio = useCallback(
    (text: string) => {
      if (!activeRoom || !cloudUser) return;
      basuriAndSfx.playRadioChirp();
      void sendRoomMessage({
        user: cloudUser,
        roomId: activeRoom.id,
        brand: soundBrand,
        kind: 'radio',
        text,
      });
    },
    [activeRoom, cloudUser, soundBrand],
  );

  const handleLeaveRoom = useCallback(() => {
    if (!activeRoom || !cloudUser) {
      setActiveRoom(null);
      setRoomPlayers([]);
      setRoomMessages([]);
      return;
    }
    const targetRoomId = activeRoom.id;
    setActiveRoom(null);
    setRoomPlayers([]);
    setRoomMessages([]);
    void leaveMultiplayerRoom({ user: cloudUser, roomId: targetRoomId });
    v40Notify('Keluar dari ruang konvoi.');
  }, [activeRoom, cloudUser, v40Notify]);

  useEffect(() => {
    v40Ref.current.droneOrbitActive = droneOrbitActive;
    v40Ref.current.bassShakeEnabled = soundBrand.bassShakeEnabled;
    v40Ref.current.isBattleActive = Boolean(battleState?.active);
  }, [droneOrbitActive, soundBrand.bassShakeEnabled, battleState?.active]);

  // Lightweight live SPL meter sampling (every 650ms, never per-frame)
  useEffect(() => {
    const id = window.setInterval(() => {
      const boxes = stateRef.current.speakerBoxes;
      let subCount = 0;
      let laCount = 0;
      for (let i = 0; i < boxes.length; i += 1) {
        if (boxes[i].type.includes('sub')) subCount += 1;
        if (boxes[i].type.includes('line_array')) laCount += 1;
      }
      const spl = computeLiveSplDb({
        isPlaying: stateRef.current.isPlaying || stateRef.current.isCekSound,
        subCount,
        lineArrayCount: laCount,
        masterVolume: Math.max(stateRef.current.masterL, stateRef.current.masterR),
        boxStyle: soundBrand.boxStyle,
        bassLevel: stateRef.current.isCekSound ? 0.95 : 0.72,
        hypeBoostPct: v40Ref.current.battleHypePct,
      });
      v40Ref.current.lastSplDb = spl;
      setLiveSplDb(spl);
      setV40Stats((prev) =>
        spl > prev.peakSpl ? recordLocalStats(0, spl) : prev,
      );
    }, 650);
    return () => window.clearInterval(id);
  }, [soundBrand.boxStyle]);

  // Battle Sound 1s countdown & victory reward
  useEffect(() => {
    if (!battleState?.active) return;
    const timer = window.setInterval(() => {
      setBattleState((prev) => {
        if (!prev || !prev.active) return prev;
        const pSpl = v40Ref.current.lastSplDb;
        const oSpl = Math.round((prev.opponent.baseSplDb + (Math.random() - 0.45) * 9.5) * 10) / 10;
        const nextHype = Math.max(10, Math.min(100, v40Ref.current.battleHypePct * 0.92 + (pSpl > oSpl ? 5.5 : 1.5)));
        v40Ref.current.battleHypePct = nextHype;
        const nextTime = prev.timeLeftSec - 1;
        const pScore = prev.playerScore + pSpl;
        const oScore = prev.opponentScore + oSpl;
        const peak = Math.max(prev.playerPeakDb, pSpl);
        if (nextTime <= 0) {
          v40Ref.current.isBattleActive = false;
          const result: BattleSoundState['result'] =
            pScore > oScore + 15 ? 'win' : oScore > pScore + 15 ? 'lose' : 'draw';
          if (result === 'win' && !prev.rewardClaimed) {
            const reward = prev.opponent.rewardKas;
            setV40Stats(recordLocalStats(1, peak));
            setPayrollState((ps) => ({
              ...ps,
              kasSaldo: ps.kasSaldo + reward,
              totalGrossRevenue: (ps.totalGrossRevenue ?? 0) + reward,
              history: [
                {
                  id: `battle_${Date.now()}`,
                  personId: 'owner',
                  personName: 'Battle Sound V40',
                  amount: reward,
                  kind: 'job_kas' as const,
                  note: `Juara Duel vs ${prev.opponent.name}`,
                  timestamp: Date.now(),
                },
                ...ps.history,
              ].slice(0, 60),
            }));
            basuriAndSfx.playCashRegister();
            basuriAndSfx.playCrowdCheer(0.22);
            v40Notify(`MENANG! +Rp ${reward.toLocaleString('id-ID')} masuk Kas BPA!`);
          }
          return {
            ...prev,
            active: false,
            timeLeftSec: 0,
            playerSplDb: pSpl,
            opponentSplDb: oSpl,
            playerPeakDb: peak,
            playerScore: pScore,
            opponentScore: oScore,
            hypePct: nextHype,
            result,
            rewardClaimed: result === 'win',
          };
        }
        return {
          ...prev,
          timeLeftSec: nextTime,
          playerSplDb: pSpl,
          opponentSplDb: oSpl,
          playerPeakDb: peak,
          playerScore: pScore,
          opponentScore: oScore,
          hypePct: nextHype,
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [battleState?.active, v40Notify]);

  // Multiplayer room real-time listeners + throttled 6s presence heartbeat
  useEffect(() => {
    if (!activeRoom) {
      setRoomPlayers([]);
      setRoomMessages([]);
      return;
    }
    const unsubPlayers = subscribeRoomPlayers(activeRoom.id, setRoomPlayers);
    const unsubMsgs = subscribeRoomMessages(activeRoom.id, setRoomMessages);
    const heartbeat = window.setInterval(() => {
      if (!cloudUser) return;
      void updatePlayerPresence({
        user: cloudUser,
        roomId: activeRoom.id,
        brand: soundBrand,
        splDb: v40Ref.current.lastSplDb,
        posX: playerRef.current.pos.x,
        posZ: playerRef.current.pos.z,
      });
    }, 6000);
    return () => {
      unsubPlayers();
      unsubMsgs();
      window.clearInterval(heartbeat);
    };
  }, [activeRoom, cloudUser, soundBrand]);

  const shadowDirtyRef = useRef<boolean>(true);
  const lastZoneRef = useRef<string>('POSISI OPERATOR FOH');
  const lastOnStageRef = useRef<boolean>(false);
  const lastMp3SigRef = useRef<string>('');
  const lastPowerSigRef = useRef<string>('');

  const stateRef = useRef({
    speakerBoxes,
    selectedBoxId,
    carriedBoxId,
    moveWholeRack,
    channels,
    selectedChannelIdx,
    masterL,
    masterR,
    rackUnits,
    mixerPowerOn,
    cableRampOpen,
    openBarricadeGates,
    cables,
    audioFx,
    dspState,
    timeOfDay,
    weather,
    isPlaying,
    isCekSound,
    cekPattern,
    dmxState,
    isSmoking,
    isDrivingTruck,
    truckCamMode,
    truckHeadlightsOn,
    mixerModalOpen,
    rackModalOpen,
    gensetAudioEnabled,
    ambientAudioEnabled,
    gudangDoorOpen,
    studioDoorOpen,
    factoryDoorOpen,
    graphicsProfile,
    dlssMode,
    targetFps,
    pendingPickupCount: (factoryState.pendingPickups ?? []).length,
    studioSwitches,
    studioGearMoveMode,
    selectedStudioGearId,
    studioGearTransforms,
  });

  useEffect(() => {
    stateRef.current = {
      speakerBoxes,
      selectedBoxId,
      carriedBoxId,
      moveWholeRack,
      channels,
      selectedChannelIdx,
      masterL,
      masterR,
      rackUnits,
      mixerPowerOn,
      cableRampOpen,
      openBarricadeGates,
      cables,
      audioFx,
      dspState,
      timeOfDay,
      weather,
      isPlaying,
      isCekSound,
      cekPattern,
      dmxState,
      isSmoking,
      isDrivingTruck,
      truckCamMode,
      truckHeadlightsOn,
      mixerModalOpen,
      rackModalOpen,
      gensetAudioEnabled,
      ambientAudioEnabled,
      gudangDoorOpen,
      studioDoorOpen,
      factoryDoorOpen,
      graphicsProfile,
      dlssMode,
      targetFps,
      pendingPickupCount: (factoryState.pendingPickups ?? []).length,
      studioSwitches,
      studioGearMoveMode,
      selectedStudioGearId,
      studioGearTransforms,
    };
  }, [
    speakerBoxes,
    selectedBoxId,
    carriedBoxId,
    moveWholeRack,
    channels,
    selectedChannelIdx,
    masterL,
    masterR,
    rackUnits,
    mixerPowerOn,
    cableRampOpen,
    openBarricadeGates,
    cables,
    audioFx,
    dspState,
    timeOfDay,
    weather,
    isPlaying,
    isCekSound,
    cekPattern,
    dmxState,
    isSmoking,
    isDrivingTruck,
    truckCamMode,
    truckHeadlightsOn,
    mixerModalOpen,
    rackModalOpen,
    gensetAudioEnabled,
    ambientAudioEnabled,
    gudangDoorOpen,
    studioDoorOpen,
    factoryDoorOpen,
    graphicsProfile,
    dlssMode,
    targetFps,
    factoryState.pendingPickups,
    studioSwitches,
    studioGearMoveMode,
    selectedStudioGearId,
    studioGearTransforms,
  ]);

  // Sync Studio & Gudang roller shutter open/closed state with SoundEngine real-time room & wall-isolation acoustics
  useEffect(() => {
    soundEngine.setRoomDoorStates(studioDoorOpen, gudangDoorOpen);
  }, [studioDoorOpen, gudangDoorOpen]);

  // Dedicated audio-only sync effect (ignores VU meter ticks & unrelated 3D UI clicks to prevent Android MP3 stutter!)
  const lastAudioSyncSigRef = useRef<string>('');
  useEffect(() => {
    const subBoxesCount = speakerBoxes.filter(
      (b) => b.type === 'sub_double' || b.type === 'bpa_sub' || b.type === 'side_fill'
    ).length;
    const gensetList = speakerBoxes.filter((b) => b.type === 'power_genset');
    const gensetHardwareOn =
      gensetList.length === 0 || gensetList.some((b) => b.powerOn !== false);

    const chSig = channels
      .map(
        (c) =>
          `${c.fader.toFixed(3)},${c.gain.toFixed(3)},${c.eqLow.toFixed(2)},${c.eqMid.toFixed(2)},${c.eqHigh.toFixed(2)},${c.pan.toFixed(2)},${c.monSend.toFixed(2)},${c.mute ? 1 : 0}${c.solo ? 1 : 0}`
      )
      .join('|');
    const rackSig = rackUnits
      .map(
        (r) =>
          `${r.id}:${r.power ? 1 : 0},${r.gainA.toFixed(3)},${r.gainB.toFixed(3)},${r.mutedA ? 1 : 0},${r.mutedB ? 1 : 0},${r.protect ? 1 : 0}`
      )
      .join('|');
    const cableSig = cables.map((c) => (c.connected ? '1' : '0')).join('');
    const dspSig = `${dspState.subHpfHz}|${dspState.subLpfHz}|${dspState.midHighSplitHz}|${dspState.subGainDb}|${dspState.midGainDb}|${dspState.highGainDb}|${dspState.subMute ? 1 : 0}|${dspState.midHighMute ? 1 : 0}|${dspState.monMute ? 1 : 0}|${dspState.geqBands.join(',')}`;
    const fxSig = `${audioFx.subHoregBoost.toFixed(3)}|${audioFx.outdoorReverb.toFixed(3)}|${audioFx.slapDelay.toFixed(3)}|${(audioFx.subOctaver ?? 0).toFixed(3)}|${(audioFx.stereoWidth ?? 1).toFixed(3)}|${(audioFx.compThresholdDb ?? -14).toFixed(1)}|${(audioFx.compRatio ?? 3).toFixed(1)}|${(audioFx.limiterCeilingDb ?? -1.5).toFixed(1)}|${(audioFx.gateThreshold ?? 0).toFixed(3)}|${(audioFx.fxReturnLevel ?? 1).toFixed(2)}`;
    const nextSig = `${chSig}#${masterL.toFixed(3)}#${masterR.toFixed(3)}#${rackSig}#${cableSig}#${fxSig}#${mixerPowerOn ? 1 : 0}#${dspSig}#${subBoxesCount}#${gensetHardwareOn ? 1 : 0}`;
    if (nextSig === lastAudioSyncSigRef.current) return;
    lastAudioSyncSigRef.current = nextSig;

    const subScale = Math.max(0.2, subBoxesCount / 4);
    const effectiveFx: AudioEffectsState = {
      ...audioFx,
      subHoregBoost: audioFx.subHoregBoost * Math.min(1.65, subScale),
    };

    soundEngine.syncState(
      channels,
      masterL,
      masterR,
      rackUnits,
      cables,
      effectiveFx,
      mixerPowerOn,
      dspState,
      gensetHardwareOn
    );
  }, [
    channels,
    masterL,
    masterR,
    rackUnits,
    cables,
    audioFx,
    mixerPowerOn,
    dspState,
    speakerBoxes,
  ]);

  // Fast O(1) incremental 3D box sync + debounced storage write (eliminates 220ms stutter!)
  const boxSaveTimerRef = useRef<number | null>(null);
  const lastShadowBoxThrottleRef = useRef<number>(0);
  useEffect(() => {
    const nowMs = performance.now();
    const isDirectUserMove =
      selectedBoxId !== null ||
      stateRef.current.carriedBoxId !== null ||
      stateRef.current.isDrivingTruck;
    const shadowIntervalMs = isDirectUserMove ? 550 : 2400;
    if (nowMs - lastShadowBoxThrottleRef.current > shadowIntervalMs) {
      lastShadowBoxThrottleRef.current = nowMs;
      shadowDirtyRef.current = true;
    }
    if (sceneHandlesRef.current) {
      sceneHandlesRef.current.syncSpeakerBoxes(speakerBoxes, selectedBoxId, moveWholeRack);
    }
    if (boxSaveTimerRef.current !== null) {
      window.clearTimeout(boxSaveTimerRef.current);
    }
    boxSaveTimerRef.current = window.setTimeout(() => {
      boxSaveTimerRef.current = null;
      try {
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(stateRef.current.speakerBoxes));
      } catch {
        // Ignore storage quota errors
      }
    }, 1400);
  }, [speakerBoxes, selectedBoxId, moveWholeRack]);

  useEffect(() => {
    const flushBoxes = () => {
      if (boxSaveTimerRef.current !== null) {
        window.clearTimeout(boxSaveTimerRef.current);
        boxSaveTimerRef.current = null;
      }
      try {
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(stateRef.current.speakerBoxes));
      } catch {
        // Ignore storage quota errors
      }
    };
    window.addEventListener('pagehide', flushBoxes);
    window.addEventListener('beforeunload', flushBoxes);
    return () => {
      window.removeEventListener('pagehide', flushBoxes);
      window.removeEventListener('beforeunload', flushBoxes);
      flushBoxes();
    };
  }, []);

  // Only rebuild shadows when lighting/weather actually changes (NOT on mixer slider drags!)
  useEffect(() => {
    shadowDirtyRef.current = true;
  }, [timeOfDay, weather]);

  // Debounced persistence of mixer/prefs/dsp/rack/cables/dmx without stuttering UI sliders or 3D shadows
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY_FX, JSON.stringify(audioFx));
        localStorage.setItem(STORAGE_KEY_DSP, JSON.stringify(dspState));
        localStorage.setItem(STORAGE_KEY_RACK, JSON.stringify(rackUnits));
        localStorage.setItem(STORAGE_KEY_CABLES, JSON.stringify(cables));
        localStorage.setItem(
          STORAGE_KEY_DMX,
          JSON.stringify({
            mode: dmxState.mode,
            intensity: dmxState.intensity,
            videotronOn: dmxState.videotronOn,
          })
        );
        localStorage.setItem(
          STORAGE_KEY_PREFS,
          JSON.stringify({
            masterL,
            masterR,
            mixerPowerOn,
            autoTime,
            autoWeather,
            timeOfDay,
            weather,
            isSmoking,
            moveWholeRack,
          } satisfies SavedSimPrefs)
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    audioFx,
    dspState,
    rackUnits,
    cables,
    dmxState.mode,
    dmxState.intensity,
    dmxState.videotronOn,
    masterL,
    masterR,
    mixerPowerOn,
    autoTime,
    autoWeather,
    timeOfDay,
    weather,
    isSmoking,
    moveWholeRack,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MIXER_PRESETS, JSON.stringify(customMixerPresets));
    } catch {
      // Ignore storage quota errors
    }
  }, [customMixerPresets]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY_CHANNELS, JSON.stringify(channels));
      } catch {
        // Ignore storage quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [channels]);

  const handleSaveCustomMixerPreset = useCallback(
    (slot: 1 | 2 | 3) => {
      const nextPreset: CustomMixerPreset = {
        slot,
        name: `Memori M${slot}`,
        channels: channels.map((c) => ({ ...c, meter: 0 })),
        masterL,
        masterR,
        audioFx: { ...audioFx },
        savedAt: Date.now(),
      };
      setCustomMixerPresets((prev) => [
        ...prev.filter((p) => p.slot !== slot),
        nextPreset,
      ].sort((a, b) => a.slot - b.slot));
      setPickupToast(`Setting mixer disimpan ke Slot Memori M${slot}!`);
      window.setTimeout(() => setPickupToast(null), 2200);
    },
    [channels, masterL, masterR, audioFx]
  );

  const handleLoadCustomMixerPreset = useCallback(
    (slot: 1 | 2 | 3) => {
      const found = customMixerPresets.find((p) => p.slot === slot);
      if (!found) return;
      if (Array.isArray(found.channels) && found.channels.length === channels.length) {
        setChannels(found.channels.map((c) => ({ ...c, meter: 0 })));
      }
      setMasterL(found.masterL);
      setMasterR(found.masterR);
      setAudioFx({ ...INITIAL_AUDIO_FX, ...found.audioFx });
      setPickupToast(`Memori Mixer M${slot} berhasil dipanggil!`);
      window.setTimeout(() => setPickupToast(null), 2200);
    },
    [customMixerPresets, channels.length]
  );

  const handleExportFullSaveBackup = useCallback(() => {
    try {
      const snapshot: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('bpa_')) {
          const val = localStorage.getItem(key);
          if (val !== null) snapshot[key] = val;
        }
      }
      const payload = {
        app: BACKUP_APP_ID,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        data: snapshot,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `${BACKUP_APP_ID}_Backup_${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setPickupToast(`Backup penuh berhasil diekspor (${Object.keys(snapshot).length} data tersimpan)!`);
      window.setTimeout(() => setPickupToast(null), 2600);
    } catch {
      setPickupToast('Gagal membuat file backup — periksa ruang penyimpanan.');
      window.setTimeout(() => setPickupToast(null), 2600);
    }
  }, []);

  const handleImportFullSaveBackup = useCallback(async (file: File) => {
    try {
      if (file.size > 10 * 1024 * 1024) {
        setPickupToast('File backup terlalu besar (maksimal 10 MB).');
        window.setTimeout(() => setPickupToast(null), 2600);
        return;
      }
      const raw = await file.text();
      const parsed = JSON.parse(raw) as {
        app?: string;
        data?: Record<string, unknown>;
      };
      const isSupportedBackup =
        parsed?.app === 'BPA_SOUND_V20' || parsed?.app === 'BPA_SOUND_V10';
      if (!isSupportedBackup || !parsed.data || typeof parsed.data !== 'object') {
        setPickupToast('File bukan format backup resmi BPA SOUND.');
        window.setTimeout(() => setPickupToast(null), 2800);
        return;
      }
      let restoredCount = 0;
      Object.entries(parsed.data).forEach(([k, v]) => {
        if (k.startsWith('bpa_') && typeof v === 'string') {
          localStorage.setItem(k, v);
          restoredCount++;
        }
      });
      if (restoredCount === 0) {
        setPickupToast('Backup tidak berisi data game yang valid.');
        window.setTimeout(() => setPickupToast(null), 2600);
        return;
      }
      setPickupToast(`Berhasil memulihkan ${restoredCount} data save! Memuat ulang...`);
      window.setTimeout(() => window.location.reload(), 900);
    } catch {
      setPickupToast('File backup rusak atau bukan JSON valid.');
      window.setTimeout(() => setPickupToast(null), 2800);
    }
  }, []);

  // Real-time clock synchronization for Auto Waktu & Auto Cuaca
  useEffect(() => {
    const syncClockAndEnvironment = () => {
      const now = new Date();
      setClockLabel(formatClockHHMM(now));
      if (autoTime) {
        const nextTime = getTimeOfDayFromClock(now);
        setTimeOfDay((prev) => (prev === nextTime ? prev : nextTime));
      }
      if (autoWeather) {
        const nextWeather = getWeatherFromClock(now);
        setWeather((prev) => {
          if (prev !== nextWeather) {
            soundEngine.setWeatherMode(nextWeather);
            return nextWeather;
          }
          return prev;
        });
      }
    };

    syncClockAndEnvironment();
    const timer = window.setInterval(syncClockAndEnvironment, 10000);
    return () => window.clearInterval(timer);
  }, [autoTime, autoWeather]);

  // Automatic new-build version check so published links auto-refresh when updated
  useEffect(() => {
    let active = true;
    let initialBuildId: string | null = null;
    const checkVersion = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { buildId?: string };
        if (!active || !data?.buildId) return;
        if (!initialBuildId) {
          initialBuildId = data.buildId;
        } else if (data.buildId !== initialBuildId) {
          window.location.reload();
        }
      } catch {
        // Ignore transient offline errors
      }
    };
    void checkVersion();
    const pollId = window.setInterval(() => {
      void checkVersion();
    }, 45000);
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      active = false;
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  const cloudHydratedUidRef = useRef<string | null>(null);

  // Firebase Firestore connection check, auth listener & real-time public layout sync
  useEffect(() => {
    let disposed = false;
    let unsubPublic: (() => void) | null = null;

    const attachPublicSync = async (forceRetry = false) => {
      if (disposed || unsubPublic) return;
      const online = await testFirestoreConnection(forceRetry);
      if (disposed || !online || unsubPublic) return;
      unsubPublic = subscribePublicStageLayout(
        (snap) => {
          if (!snap) return;
          setCloudRevision(snap.revision);
          setCloudSyncStatus('synced');
          setCloudErrorMsg(null);
          const appliedRev = Number(localStorage.getItem(STORAGE_KEY_CLOUD_REV) || '0') || 0;
          if (snap.revision > appliedRev) {
            const currentBoxes = stateRef.current.speakerBoxes;
            if (currentBoxes.length > 0) {
              const stack = loadBackupStack();
              stack.push(currentBoxes);
              saveBackupStack(stack);
              setBackupCount(Math.min(12, stack.length));
            }
            const cleanCloudBoxes = sanitizeSpeakerBoxesLayout(snap.boxes);
            setSpeakerBoxes(cleanCloudBoxes);
            setSavedCustomCount(cleanCloudBoxes.length);
            setSelectedBoxId(null);
            try {
              localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(cleanCloudBoxes));
              localStorage.setItem(STORAGE_KEY_BOXES_CUSTOM, JSON.stringify(cleanCloudBoxes));
              localStorage.setItem(STORAGE_KEY_CLOUD_REV, String(snap.revision));
            } catch {
              // ignore quota errors
            }
            if (snap.audioFx) {
              setAudioFx((prev) => ({ ...prev, ...snap.audioFx }));
            }
            if (snap.dspState) {
              setDspState((prev) => ({ ...prev, ...snap.dspState }));
            }
          }
        },
        (err) => {
          setCloudSyncStatus('idle');
          setCloudErrorMsg(err.message);
        }
      );
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (!user || cloudHydratedUidRef.current !== user.uid) {
        cloudHydratedUidRef.current = null;
      }
      setCloudUser(user);
      if (user) {
        try {
          await user.getIdToken();
        } catch {
          // Offline or token network refresh failed; continue seamlessly with local storage
          setCloudSyncStatus('idle');
          return;
        }
      }

      await attachPublicSync();

      if (!user) return;
      try {
        const hasLocalCustom = Boolean(localStorage.getItem(STORAGE_KEY_BOXES_CUSTOM));
        const appliedRev = Number(localStorage.getItem(STORAGE_KEY_CLOUD_REV) || '0') || 0;
        if (!hasLocalCustom && appliedRev === 0) {
          const online = await testFirestoreConnection();
          if (!online) return;
          const personal = await fetchPersonalStageLayout(user.uid);
          if (personal && personal.boxes.length > 0) {
            const cleanPersonalBoxes = sanitizeSpeakerBoxesLayout(personal.boxes);
            setSpeakerBoxes(cleanPersonalBoxes);
            setSavedCustomCount(cleanPersonalBoxes.length);
            localStorage.setItem(STORAGE_KEY_BOXES_CUSTOM, JSON.stringify(cleanPersonalBoxes));
            if (personal.audioFx) {
              setAudioFx((prev) => ({ ...prev, ...personal.audioFx }));
            }
            if (personal.dspState) {
              setDspState((prev) => ({ ...prev, ...personal.dspState }));
            }
            setCloudSyncStatus('synced');
          }
        }
      } catch {
        // Ignore personal layout fetch failures when offline
      }

      try {
        const online = await testFirestoreConnection();
        if (!online) return;
        const cloudPayroll = await loadUserPayrollFromCloud(user.uid);
        if (cloudPayroll) {
          setPayrollState(cloudPayroll);
        }
        const cloudFactory = await loadUserFactoryFromCloud(user.uid);
        if (cloudFactory) {
          setFactoryState(cloudFactory);
        }
        cloudHydratedUidRef.current = user.uid;
      } catch {
        // Ignore payroll/factory cloud fetch failures when offline
      }
    });

    const handleOnline = () => {
      void attachPublicSync(true);
    };
    window.addEventListener('online', handleOnline);

    return () => {
      disposed = true;
      window.removeEventListener('online', handleOnline);
      unsubAuth();
      if (unsubPublic) unsubPublic();
    };
  }, []);

  const playerRef = useRef({
    pos: new THREE.Vector3(0, 1.58, 10.83),
    targetPos: new THREE.Vector3(0, 1.58, 10.83),
    yaw: 0,
    pitch: -0.11,
    targetYaw: 0,
    targetPitch: -0.11,
    joyX: 0,
    joyY: 0,
    keys: {} as Record<string, boolean>,
    puffTimer: 0,
    truckSpeed: 0,
    truckSteerAngle: 0,
    truckWheelRot: 0,
    driveThrottleBtn: 0,
    driveSteerBtn: 0,
    draggingControl: null as {
      category: 'fader' | 'knob';
      channelIndex: number;
      startY: number;
      startValue: number;
    } | null,
    draggingSpeakerBox: null as {
      boxId: string;
      planeY: number;
      offsetX: number;
      offsetZ: number;
    } | null,
    draggingStudioGear: null as {
      gearId: StudioGearId;
      planeY: number;
      isTableChild: boolean;
      startWorldX: number;
      startWorldZ: number;
      startGearX: number;
      startGearZ: number;
    } | null,
    draggingCable: null as {
      cableId: string;
      plugEnd: 'source' | 'dest';
      startX: number;
      startY: number;
      lastWorldPos: THREE.Vector3;
    } | null,
  });

  const hoveredRef = useRef<HoveredInteractable | null>(null);

  const handleUpdateChannel = useCallback((idx: number, patch: Partial<MixerChannel>) => {
    setChannels((prev) => prev.map((ch, i) => (i === idx ? { ...ch, ...patch } : ch)));
  }, []);

  const handleResetMcb = useCallback(() => {
    soundEngine.init();
    setRackUnits((prev) => {
      const next = prev.map((u) => ({
        ...u,
        power: u.id === 'avr_top' ? true : u.power,
        protect: false,
        clip: false,
        tempC: Math.min(u.tempC, 46),
      }));
      soundEngine.resetMcbBreaker(next);
      return next;
    });
    setPowerGrid({ ...soundEngine.getPowerGrid(), mcbTripped: false });
  }, []);

  const handleUpdateRackUnit = useCallback((id: string, patch: Partial<RackUnitState>) => {
    soundEngine.playClickSound(520);
    if (id === 'avr_top' && patch.power && soundEngine.getPowerGrid().mcbTripped) {
      soundEngine.resetMcbBreaker(stateRef.current.rackUnits);
    }
    setRackUnits((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WORKSHOP_HEALTH, JSON.stringify(equipmentHealthMap));
    } catch {
      // Ignore storage errors
    }
  }, [equipmentHealthMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WORKSHOP_LOGS, JSON.stringify(serviceLogs.slice(0, 30)));
    } catch {
      // Ignore storage errors
    }
  }, [serviceLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PAYROLL, JSON.stringify(payrollState));
    } catch {
      // Ignore storage errors
    }
    if (!cloudUser || !cloudUser.emailVerified) return;
    if (cloudHydratedUidRef.current !== cloudUser.uid) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const timer = window.setTimeout(() => {
      void saveUserPayrollToCloud(cloudUser, payrollState).catch(() => {
        // Offline or network transient; local persistence keeps ledger intact
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [payrollState, cloudUser]);

  const rentalJobsSaveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    activeRentalJobsRef.current = activeRentalJobs;
    const primary = activeRentalJobs[0] ?? null;
    activeRentalJobRef.current = primary;
    if (rentalJobsSaveTimerRef.current !== null) {
      window.clearTimeout(rentalJobsSaveTimerRef.current);
    }
    rentalJobsSaveTimerRef.current = window.setTimeout(() => {
      rentalJobsSaveTimerRef.current = null;
      try {
        const latestJobs = activeRentalJobsRef.current;
        if (latestJobs.length > 0) {
          localStorage.setItem(STORAGE_KEY_RENTAL_JOBS, JSON.stringify(latestJobs));
        } else {
          localStorage.removeItem(STORAGE_KEY_RENTAL_JOBS);
        }
        localStorage.removeItem(STORAGE_KEY_RENTAL_JOB);
      } catch {
        // Ignore storage errors
      }
    }, 1500);
    const primarySlot = primary ? VENUE_SLOT_BY_INDEX.get(primary.venueSlotIndex) : null;
    const boxesById = new Map(stateRef.current.speakerBoxes.map((b) => [b.id, b]));
    const activeSummary = activeRentalJobs.map((j) => {
      const slot = VENUE_SLOT_BY_INDEX.get(j.venueSlotIndex) ?? JOB_VENUE_SLOTS[0];
      const tSpec = TRUCK_HOME_BY_ID.get(j.assignedTruckId) ?? TRUCK_FLEET_SPECS[0];
      let activeBoxPos: [number, number, number] | undefined;
      if (j.phase === 'rigging_at_site' && (j.riggedCount ?? 0) > 0) {
        const lastIdx = Math.min(j.gearIds.length - 1, (j.riggedCount ?? 1) - 1);
        const lastBox = boxesById.get(j.gearIds[lastIdx]);
        if (lastBox) {
          activeBoxPos = [lastBox.position[0], lastBox.position[1], lastBox.position[2]];
        }
      } else if (j.phase === 'dismantling_at_site' && (j.dismantledCount ?? 0) < j.gearIds.length) {
        const nextBox = boxesById.get(j.gearIds[j.dismantledCount ?? 0]);
        if (nextBox) {
          activeBoxPos = [nextBox.position[0], nextBox.position[1], nextBox.position[2]];
        }
      }
      return {
        assignedTruckId: j.assignedTruckId,
        venueSlotIndex: j.venueSlotIndex,
        phase: j.phase,
        genre: j.genre,
        rigType: j.soundRigType,
        stagePos: slot.stagePos,
        truckPos: slot.truckPos,
        truckHomePos: tSpec.homePos,
        stageRigStep: j.stageRigStep,
        includesStageRig: j.includesStageRig,
        loadedCount: j.loadedCount,
        riggedCount: j.riggedCount ?? 0,
        dismantledCount: j.dismantledCount ?? 0,
        unloadedCount: j.unloadedCount,
        totalGear: j.gearIds.length,
        activeBoxPos,
      };
    });
    sceneHandlesRef.current?.setRentalJobVisualState(
      primary?.phase ?? 'idle',
      false,
      activeRentalJobs.length,
      primarySlot?.stagePos,
      activeSummary
    );
    JOB_VENUE_SLOTS.forEach((slot) => {
      const slotJob = activeRentalJobs.find((j) => j.venueSlotIndex === slot.index);
      const step = slotJob ? slotJob.stageRigStep : slot.index === 0 ? stageRigStepRef.current : 0;
      sceneHandlesRef.current?.setStageRiggingState(
        step,
        slotJob?.genre ?? 'orkes',
        slot.index,
        slotJob?.soundRigType
      );
    });
  }, [activeRentalJobs]);

  useEffect(() => {
    stageRigStepRef.current = stageRigStep;
    const slot0Job = activeRentalJobsRef.current.find((j) => j.venueSlotIndex === 0);
    if (!slot0Job) {
      sceneHandlesRef.current?.setStageRiggingState(stageRigStep, 'orkes', 0, 'gajahan');
    }
  }, [stageRigStep]);

  useEffect(() => {
    crewAutoAcceptJobRef.current = crewAutoAcceptJob;
  }, [crewAutoAcceptJob]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY_FACTORY, JSON.stringify(factoryState));
      } catch {
        // Ignore storage errors
      }
      if (!cloudUser || !cloudUser.emailVerified) return;
      if (cloudHydratedUidRef.current !== cloudUser.uid) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void saveUserFactoryToCloud(cloudUser, factoryState).catch(() => {
        // Offline or network transient; local persistence keeps production intact
      });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [factoryState, cloudUser]);

  useEffect(() => {
    const product = FACTORY_PRODUCT_BY_ID[factoryState.activeProductId];
    const pending = factoryState.pendingPickups ?? [];
    const pickupPhase: 'idle' | 'waiting_truck' | 'loading' | 'departing' =
      pending.length === 0
        ? 'idle'
        : pending.some((o) => o.status === 'departing')
          ? 'departing'
          : pending.some((o) => o.status === 'loading')
            ? 'loading'
            : 'waiting_truck';
    sceneHandlesRef.current?.setFactoryState({
      activeShift: activeFactoryShift,
      shiftMode: factoryState.shiftControlMode,
      activeProductId: factoryState.activeProductId,
      productName: product?.name ?? 'Sound BPA',
      progressPct: factoryState.productionProgress,
      lineRunning: factoryState.isLineRunning,
      doorOpen: factoryDoorOpen,
      totalProduced: factoryState.totalProduced,
      pendingPickupCount: pending.length,
      pickupPhase,
    });
  }, [
    activeFactoryShift,
    factoryState.shiftControlMode,
    factoryState.activeProductId,
    factoryState.productionProgress,
    factoryState.isLineRunning,
    factoryState.totalProduced,
    factoryState.pendingPickups,
    factoryDoorOpen,
  ]);

  useEffect(() => {
    if (!factoryState.isLineRunning || !factoryOpen) return;
    const timer = window.setInterval(() => {
      setFactoryState((prev) => {
        if (!prev.isLineRunning) return prev;
        const spec = FACTORY_PRODUCT_BY_ID[prev.activeProductId];
        if (!spec) return prev;
        const shiftBoost = activeFactoryShift === 'all' ? 1.45 : 1.15;
        const stepPct = (220 / Math.max(4, spec.buildSeconds)) * shiftBoost;
        const nextPct = prev.productionProgress + stepPct;
        if (nextPct < 100) {
          return {
            ...prev,
            productionProgress: Number(nextPct.toFixed(1)),
          };
        }
        const now = Date.now();
        const shiftStr = activeFactoryShift === 'all' ? 'Lembur 3 Sif' : `Shift ${activeFactoryShift}`;
        const producedEntry: FactoryLogEntry = {
          id: `fac_prod_${now}_${Math.random().toString(36).slice(2, 6)}`,
          productId: spec.id,
          productName: spec.name,
          shiftLabel: shiftStr,
          action: 'produced',
          amount: 1,
          timestamp: now,
        };
        if (autoExportAndPayroll) {
          const buyerName =
            FACTORY_BUYER_NAMES[Math.floor(Math.random() * FACTORY_BUYER_NAMES.length)];
          const exportPrice = Math.round(spec.sellPrice * 1.4);
          const autoOrder: FactoryPickupOrder = {
            id: `exp_auto_${now}_${Math.random().toString(36).slice(2, 6)}`,
            productId: spec.id,
            productName: spec.name,
            qty: 1,
            totalPrice: exportPrice,
            status: 'waiting_truck',
            buyerName,
            createdAt: now,
          };
          const queueEntry: FactoryLogEntry = {
            id: `fac_expq_${now}_${Math.random().toString(36).slice(2, 5)}`,
            productId: spec.id,
            productName: `${spec.name} (${buyerName})`,
            shiftLabel: shiftStr,
            action: 'pickup_queued',
            amount: exportPrice,
            timestamp: now + 1,
          };
          return {
            ...prev,
            productionProgress: Number((nextPct - 100).toFixed(1)),
            totalProduced: prev.totalProduced + 1,
            stockByProduct: {
              ...prev.stockByProduct,
              [spec.id]: (prev.stockByProduct[spec.id] ?? 0) + 1,
            },
            pendingPickups: [...(prev.pendingPickups ?? []), autoOrder].slice(-16),
            logs: [queueEntry, producedEntry, ...prev.logs].slice(0, 30),
          };
        }
        return {
          ...prev,
          productionProgress: Number((nextPct - 100).toFixed(1)),
          totalProduced: prev.totalProduced + 1,
          stockByProduct: {
            ...prev.stockByProduct,
            [spec.id]: (prev.stockByProduct[spec.id] ?? 0) + 1,
          },
          logs: [producedEntry, ...prev.logs].slice(0, 30),
        };
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [factoryState.isLineRunning, factoryOpen, activeFactoryShift, autoExportAndPayroll]);

  useEffect(() => {
    if (!crewPayrollOpen && !factoryOpen) return;
    const refresh = () => {
      if (sceneHandlesRef.current) {
        setCrewLiveStatuses(sceneHandlesRef.current.getPeopleLiveStatuses());
      }
    };
    refresh();
    const id = window.setInterval(refresh, 650);
    return () => window.clearInterval(id);
  }, [crewPayrollOpen, factoryOpen]);

  const handleOpenWorkshop = useCallback((focusTargetId?: string) => {
    soundEngine.init();
    soundEngine.playClickSound(640);
    const fallbackBoxId =
      focusTargetId ??
      (stateRef.current.carriedBoxId
        ? `box:${stateRef.current.carriedBoxId}`
        : stateRef.current.selectedBoxId
        ? `box:${stateRef.current.selectedBoxId}`
        : null);
    setWorkshopFocusId(fallbackBoxId);
    setWorkshopOpen(true);
  }, []);

  const handleOpenCrewPayroll = useCallback((focusPersonId: string | null = null) => {
    soundEngine.init();
    soundEngine.playClickSound(720);
    setCrewFocusId(focusPersonId);
    if (sceneHandlesRef.current) {
      setCrewLiveStatuses(sceneHandlesRef.current.getPeopleLiveStatuses());
    }
    setCrewPayrollOpen(true);
  }, []);

  const handlePayCrewPerson = useCallback(
    (personId: string, kind: 'gaji' | 'bonus') => {
      const member = CREW_BY_ID[personId];
      if (!member) return;
      const amount = kind === 'bonus' ? 50_000 : member.dailyWage;
      const now = Date.now();
      let paid = false;
      setPayrollState((prev) => {
        if (prev.kasSaldo < amount) return prev;
        paid = true;
        const entry: PayrollRecordEntry = {
          id: `pay_${now}_${Math.random().toString(36).slice(2, 6)}`,
          personId: member.id,
          personName: member.name,
          amount,
          kind,
          note:
            kind === 'bonus'
              ? `Bonus lembur ${member.roleTitle}`
              : `Gaji harian ${member.roleTitle}`,
          timestamp: now,
        };
        return {
          ...prev,
          kasSaldo: prev.kasSaldo - amount,
          totalSpent: prev.totalSpent + amount,
          paidCountById: {
            ...prev.paidCountById,
            [member.id]: (prev.paidCountById[member.id] ?? 0) + 1,
          },
          totalReceivedById: {
            ...prev.totalReceivedById,
            [member.id]: (prev.totalReceivedById[member.id] ?? 0) + amount,
          },
          lastPaidAtById: {
            ...prev.lastPaidAtById,
            [member.id]: now,
          },
          history: [entry, ...prev.history].slice(0, 30),
        };
      });
      if (paid) {
        soundEngine.init();
        soundEngine.playClickSound(kind === 'bonus' ? 920 : 840);
        sceneHandlesRef.current?.triggerPersonPaidReaction(member.id);
      }
    },
    []
  );

  const handlePayAllUnpaid = useCallback(() => {
    const now = Date.now();
    const paidIds: string[] = [];
    setPayrollState((prev) => {
      const unpaid = CREW_AND_VILLAGE_ROSTER.filter(
        (m) => m.division === 'gudang' && (prev.paidMonthsByCrewId[m.id] ?? 0) < prev.simMonth
      );
      if (unpaid.length === 0) return prev;
      const totalAmount = unpaid.reduce(
        (s, m) => s + (m.monthlySalary ?? m.dailyWage * 22),
        0
      );
      if (prev.kasSaldo < totalAmount) return prev;

      const nextCounts = { ...prev.paidCountById };
      const nextReceived = { ...prev.totalReceivedById };
      const nextLastPaid = { ...prev.lastPaidAtById };
      const nextMonths = { ...prev.paidMonthsByCrewId };
      unpaid.forEach((m) => {
        const sal = m.monthlySalary ?? m.dailyWage * 22;
        paidIds.push(m.id);
        nextCounts[m.id] = (nextCounts[m.id] ?? 0) + 1;
        nextReceived[m.id] = (nextReceived[m.id] ?? 0) + sal;
        nextLastPaid[m.id] = now;
        nextMonths[m.id] = prev.simMonth;
      });

      const bulkEntry: PayrollRecordEntry = {
        id: `pay_all_${now}`,
        personId: 'all_crew',
        personName: `${unpaid.length} Kru Gudang BPA`,
        amount: totalAmount,
        kind: 'gaji',
        note: `Gaji bulanan (Bulan ${prev.simMonth}) ${unpaid.length} kru (${formatRupiah(totalAmount)})`,
        timestamp: now,
      };
      return {
        ...prev,
        kasSaldo: prev.kasSaldo - totalAmount,
        totalSpent: prev.totalSpent + totalAmount,
        paidCountById: nextCounts,
        totalReceivedById: nextReceived,
        lastPaidAtById: nextLastPaid,
        paidMonthsByCrewId: nextMonths,
        history: [bulkEntry, ...prev.history].slice(0, 30),
      };
    });
    if (paidIds.length > 0) {
      soundEngine.init();
      soundEngine.playClickSound(960);
      paidIds.forEach((id) => sceneHandlesRef.current?.triggerPersonPaidReaction(id));
    }
  }, []);

  const handleTopUpKas = useCallback((amount: number, note: string) => {
    const cleanAmount = Math.max(0, Math.round(amount));
    if (cleanAmount <= 0) return;
    const now = Date.now();
    soundEngine.init();
    soundEngine.playClickSound(780);
    setPayrollState((prev) => {
      const nextKas = Math.min(1_000_000_000, prev.kasSaldo + cleanAmount);
      const entry: PayrollRecordEntry = {
        id: `kas_${now}_${Math.random().toString(36).slice(2, 6)}`,
        personId: 'kas_bpa',
        personName: 'Kas BPA',
        amount: cleanAmount,
        kind: 'topup',
        note,
        timestamp: now,
      };
      return {
        ...prev,
        kasSaldo: nextKas,
        history: [entry, ...prev.history].slice(0, 30),
      };
    });
  }, []);

  const showNoticeToast = useCallback((msg: string, ms = 4200) => {
    setPickupToast(msg);
    window.setTimeout(() => {
      setPickupToast((prev) => (prev === msg ? null : prev));
    }, ms);
  }, []);

  // Global first-gesture WebAudio unlock (essential for Android WebView & iOS Safari after OS file picker)
  useEffect(() => {
    const unlockAudio = () => {
      soundEngine.unlock().catch(() => {});
    };
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
    window.addEventListener('click', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });

    soundEngine.setOnMp3ReadyCallback((readyState, warnReason) => {
      setMp3State(readyState);
      setIsPlaying(readyState.isPlaying || soundEngine.isCekSoundActive());
      if (warnReason) {
        showNoticeToast(warnReason, 5200);
      } else if (readyState.fileName && readyState.isPlaying) {
        showNoticeToast(`Memutar MP3: ${readyState.fileName} (Audio Lapangan HD)`, 3200);
      }
    });

    return () => {
      window.removeEventListener('pointerdown', unlockAudio, { capture: true });
      window.removeEventListener('touchstart', unlockAudio, { capture: true });
      window.removeEventListener('click', unlockAudio, { capture: true });
      window.removeEventListener('keydown', unlockAudio, { capture: true });
      soundEngine.setOnMp3ReadyCallback(null);
    };
  }, [showNoticeToast]);

  const applyLifeEffects = useCallback(
    (prev: LifeSimState, effects: ShopItemSpec['effects']): LifeSimState => {
      const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
      return {
        ...prev,
        energy: clamp100(prev.energy + (effects.energy ?? 0)),
        hunger: clamp100(prev.hunger + (effects.hunger ?? 0)),
        thirst: clamp100(prev.thirst + (effects.thirst ?? 0)),
        health: clamp100(prev.health + (effects.health ?? 0)),
        hygiene: clamp100(prev.hygiene + (effects.hygiene ?? 0)),
        mood: clamp100((prev.mood ?? 80) + (effects.mood ?? 0)),
        truckFuel: clamp100(prev.truckFuel + (effects.truckFuel ?? 0)),
        truckCondition: clamp100(prev.truckCondition + (effects.truckCondition ?? 0)),
        truckWashCleanliness: clamp100(
          (prev.truckWashCleanliness ?? 85) + (effects.truckWashCleanliness ?? 0)
        ),
        truckOilHealth: clamp100((prev.truckOilHealth ?? 90) + (effects.truckOilHealth ?? 0)),
        hasRaincoat: effects.rainCoat ? true : prev.hasRaincoat,
        sholatTodayCount: effects.prayerMark
          ? Math.min(5, (prev.sholatTodayCount ?? 0) + 1)
          : prev.sholatTodayCount,
        plnTokenPct: clamp100((prev.plnTokenPct ?? 78) + (effects.plnTokenAdd ?? 0)),
        pdamActive: effects.pdamPay ? true : prev.pdamActive,
        internetActive: effects.internetPay ? true : prev.internetActive,
        lastBillPaidDay:
          effects.plnTokenAdd || effects.pdamPay || effects.internetPay
            ? Date.now()
            : prev.lastBillPaidDay,
        eTollBalance: Math.max(0, prev.eTollBalance + (effects.eTollAdd ?? 0)),
        permitActive: effects.permitGrant ? true : prev.permitActive,
        triplekStock: Math.max(0, prev.triplekStock + (effects.materialTriplek ?? 0)),
      };
    },
    []
  );

  const handleOpenLifeModal = useCallback(
    (shopId: ShopCatalogId | null = null, tab: LifeSimTabId = 'shop') => {
      soundEngine.init();
      soundEngine.playClickSound(640);
      if (shopId) setLifeModalShopId(shopId);
      setLifeModalTab(tab);
      setLifeModalOpen(true);
    },
    []
  );

  const handlePurchaseShopItem = useCallback(
    (shopId: ShopCatalogId, item: ShopItemSpec, mode: 'use_now' | 'store_bag') => {
      soundEngine.init();
      const eff = item.effects;

      if (eff.kasToOwner) {
        if (payrollState.kasSaldo < eff.kasToOwner) {
          showNoticeToast('Saldo Kas BPA tidak mencukupi.');
          return;
        }
        soundEngine.playClickSound(920);
        setPayrollState((prev) => ({
          ...prev,
          kasSaldo: prev.kasSaldo - (eff.kasToOwner ?? 0),
          ownerBalance: prev.ownerBalance + (eff.kasToOwner ?? 0),
        }));
        showNoticeToast(`BriLink: Cairkan ${formatRupiah(eff.kasToOwner)} ke Dompet Owner!`);
        return;
      }

      if (eff.ownerToKas) {
        if (payrollState.ownerBalance < eff.ownerToKas) {
          showNoticeToast('Saldo Dompet Owner tidak mencukupi.');
          return;
        }
        soundEngine.playClickSound(920);
        setPayrollState((prev) => ({
          ...prev,
          ownerBalance: prev.ownerBalance - (eff.ownerToKas ?? 0),
          kasSaldo: prev.kasSaldo + (eff.ownerToKas ?? 0),
        }));
        showNoticeToast(`BriLink: Setor ${formatRupiah(eff.ownerToKas)} ke Kas BPA!`);
        return;
      }

      if (item.price > 0 && payrollState.ownerBalance < item.price) {
        showNoticeToast('Dompet Owner kurang! Tarik Kas di Agen BriLink terlebih dahulu.');
        return;
      }

      if (item.price > 0) {
        setPayrollState((prev) => ({
          ...prev,
          ownerBalance: Math.max(0, prev.ownerBalance - item.price),
        }));
      }

      if (item.soundType === 'water') {
        soundEngine.playWaterSplashSound();
      } else if (item.soundType === 'engine') {
        soundEngine.playCarHornSound(false);
      } else {
        soundEngine.playClickSound(item.soundType === 'coin' ? 960 : 760);
      }

      if (mode === 'store_bag' && item.usableInBag) {
        setLifeSim((prev) => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            [item.id]: (prev.inventory[item.id] ?? 0) + 1,
          },
        }));
        showNoticeToast(
          shopId === 'house_kitchen'
            ? `Selesai masak! ${item.name} dibungkus masuk Tas Ransel!`
            : `${item.name} masuk Tas Ransel!`
        );
      } else {
        setLifeSim((prev) => applyLifeEffects(prev, eff));
        const shopTitle = LIFE_SHOPS[shopId]?.title.split('&')[0].trim() ?? 'Transaksi';
        showNoticeToast(
          shopId === 'house_kitchen'
            ? `Dapur Rumah: ${item.name} — nikmat & tenaga pulih!`
            : `${shopTitle}: ${item.name} berhasil dipakai!`
        );
      }
    },
    [applyLifeEffects, payrollState.kasSaldo, payrollState.ownerBalance, showNoticeToast]
  );

  const handleUseBagItem = useCallback(
    (itemId: string) => {
      const spec = ALL_BAG_ITEMS_MAP[itemId];
      if (!spec) return;
      soundEngine.init();
      if (spec.soundType === 'water') soundEngine.playWaterSplashSound();
      else soundEngine.playClickSound(780);

      setLifeSim((prev) => {
        const curQty = prev.inventory[itemId] ?? 0;
        if (curQty <= 0) return prev;
        const nextInv = { ...prev.inventory, [itemId]: curQty - 1 };
        if (nextInv[itemId] <= 0) delete nextInv[itemId];
        return applyLifeEffects({ ...prev, inventory: nextInv }, spec.effects);
      });
      showNoticeToast(`Menggunakan ${spec.name} dari Tas Ransel!`);
    },
    [applyLifeEffects, showNoticeToast]
  );

  const handleSleepBed = useCallback(() => {
    soundEngine.init();
    soundEngine.playClickSound(440);
    setLifeSim((prev) => ({
      ...prev,
      energy: 100,
      health: Math.min(100, prev.health + 18),
      mood: Math.min(100, (prev.mood ?? 75) + 18),
    }));
    showNoticeToast('Istirahat nyenyak · Energi pulih 100% & Mood membaik!');
  }, [showNoticeToast]);

  const handleBathWc = useCallback(() => {
    soundEngine.init();
    soundEngine.playWaterSplashSound();
    setLifeSim((prev) => ({
      ...prev,
      hygiene: 100,
      thirst: Math.min(100, prev.thirst + 15),
      energy: Math.min(100, prev.energy + 8),
      mood: Math.min(100, (prev.mood ?? 75) + 14),
    }));
    showNoticeToast('Mandi & cuci muka segar · Kebersihan 100%!');
  }, [showNoticeToast]);

  const handlePrayAction = useCallback(() => {
    soundEngine.init();
    soundEngine.playWaterSplashSound();
    let countNow = 1;
    setLifeSim((prev) => {
      countNow = Math.min(5, (prev.sholatTodayCount ?? 0) + 1);
      return {
        ...prev,
        sholatTodayCount: countNow,
        hygiene: Math.min(100, prev.hygiene + 10),
        mood: Math.min(100, (prev.mood ?? 75) + 18),
        energy: Math.min(100, prev.energy + 6),
      };
    });
    showNoticeToast(`Wudhu & Sholat (${countNow}/5 hari ini) · Hati tenang & Mood naik!`);
  }, [showNoticeToast]);

  const handleStretchExercise = useCallback(() => {
    soundEngine.init();
    soundEngine.playClickSound(720);
    setLifeSim((prev) => ({
      ...prev,
      energy: Math.max(0, prev.energy - 6),
      thirst: Math.max(0, prev.thirst - 8),
      hygiene: Math.max(0, prev.hygiene - 6),
      health: Math.min(100, prev.health + 12),
      mood: Math.min(100, (prev.mood ?? 75) + 14),
    }));
    showNoticeToast('Peregangan & Jogging ringan · Badan bugar (Sehat +12%)!');
  }, [showNoticeToast]);

  const handlePayQuickBill = useCallback(
    (kind: 'pln' | 'pdam' | 'internet') => {
      soundEngine.init();
      const prices = { pln: 50_000, pdam: 65_000, internet: 120_000 };
      const cost = prices[kind];
      if (payrollState.ownerBalance < cost) {
        showNoticeToast(
          `Dompet Owner kurang (${formatRupiah(cost)} dibutuhkan)! Cairkan kas di BriLink.`
        );
        return;
      }
      soundEngine.playClickSound(940);
      setPayrollState((prev) => ({
        ...prev,
        ownerBalance: Math.max(0, prev.ownerBalance - cost),
      }));
      setLifeSim((prev) => ({
        ...prev,
        plnTokenPct:
          kind === 'pln' ? Math.min(100, (prev.plnTokenPct ?? 70) + 50) : prev.plnTokenPct,
        pdamActive: kind === 'pdam' ? true : prev.pdamActive,
        internetActive: kind === 'internet' ? true : prev.internetActive,
        mood: Math.min(100, (prev.mood ?? 75) + 6),
      }));
      const labels = {
        pln: 'Token Listrik PLN (+50 kWh)',
        pdam: 'Tagihan Air PDAM Lunas',
        internet: 'WiFi & Kuota Operasional Aktif',
      };
      showNoticeToast(`${labels[kind]} dibayar ${formatRupiah(cost)}!`);
    },
    [payrollState.ownerBalance, showNoticeToast]
  );

  // Real-time Human Metabolism, Rain Exposure, PLN Token & Carrying Fatigue Loop (every 4s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const pPos = playerRef.current.pos;
      const drivingNow = stateRef.current.isDrivingTruck;
      const weatherNow = stateRef.current.weather;
      const carryingNow = Boolean(stateRef.current.carriedBoxId);
      const isPlayingAudio = stateRef.current.isPlaying;

      const inRumah =
        pPos.x >= -41.5 && pPos.x <= -32.2 && pPos.z >= 1.7 && pPos.z <= 12.3;
      const inGudang =
        pPos.x >= -51.2 && pPos.x <= -31.5 && pPos.z >= -12.2 && pPos.z <= -0.8;
      const outdoors = !inRumah && !inGudang && !drivingNow;
      const rainingUnprotected =
        weatherNow === 'hujan' && outdoors && !lifeSimRef.current.hasRaincoat;

      setLifeSim((prev) => {
        const energyDrop = carryingNow ? 0.55 : isPlayingAudio ? 0.22 : 0.14;
        const hungerDrop = carryingNow ? 0.35 : 0.16;
        const thirstDrop = carryingNow ? 0.5 : rainingUnprotected ? 0.2 : 0.22;
        const hygieneDrop = rainingUnprotected ? 0.65 : carryingNow ? 0.35 : 0.08;

        const nextEnergy = Math.max(0, prev.energy - energyDrop);
        const nextHunger = Math.max(0, prev.hunger - hungerDrop);
        const nextThirst = Math.max(0, prev.thirst - thirstDrop);
        const nextHygiene = Math.max(0, prev.hygiene - hygieneDrop);

        let healthDelta = 0;
        let moodDelta = rainingUnprotected ? -0.6 : 0;
        if (rainingUnprotected) healthDelta -= 0.35;
        if (nextHunger < 12 || nextThirst < 12) {
          healthDelta -= 0.3;
          moodDelta -= 0.45;
        }
        if (prev.plnTokenPct <= 0 && (inRumah || inGudang)) {
          moodDelta -= 0.35;
        }

        const nextHealth = Math.max(5, Math.min(100, prev.health + healthDelta));
        const nextMood = Math.max(5, Math.min(100, (prev.mood ?? 80) + moodDelta));
        const nextPln = Math.max(0, (prev.plnTokenPct ?? 78) - 0.03);

        return {
          ...prev,
          energy: Math.round(nextEnergy * 100) / 100,
          hunger: Math.round(nextHunger * 100) / 100,
          thirst: Math.round(nextThirst * 100) / 100,
          hygiene: Math.round(nextHygiene * 100) / 100,
          health: Math.round(nextHealth * 100) / 100,
          mood: Math.round(nextMood * 100) / 100,
          plnTokenPct: Math.round(nextPln * 100) / 100,
        };
      });

      const now = Date.now();
      if (now - lastLifeAlertAtRef.current > 38000) {
        const cur = lifeSimRef.current;
        if (rainingUnprotected) {
          lastLifeAlertAtRef.current = now;
          showNoticeToast('Hujan deras! Berteduh masuk Gudang/Rumah atau pakai Jas Hujan.');
        } else if (cur.hunger < 18) {
          lastLifeAlertAtRef.current = now;
          showNoticeToast('Perut lapar! Makan bekal di Tas atau mampir Angkringan/Pasar.');
        } else if (cur.thirst < 18) {
          lastLifeAlertAtRef.current = now;
          showNoticeToast('Haus! Minum dari Galon Dispenser Gudang atau air di Tas.');
        } else if (cur.energy < 16) {
          lastLifeAlertAtRef.current = now;
          showNoticeToast('Badan capek! Istirahat di Kasur Mess Gudang Lt.2 atau Rumah.');
        }
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [showNoticeToast]);

  const handleSetGpsCity = useCallback(
    (city: Ets2CityNode) => {
      soundEngine.init();
      soundEngine.playClickSound(820);
      setActiveGpsCityId(city.id);
      activeGpsCityRef.current = city.id;
      showNoticeToast(`GPS ETS2 dikunci ke ${city.name} (${city.distanceKm} km)`);
    },
    [showNoticeToast]
  );

  const handleAdvanceSimDay = useCallback(
    (days = 1) => {
      soundEngine.init();
      soundEngine.playClickSound(700);
      let crossedMonthTo: number | null = null;
      setPayrollState((prev) => {
        const totalDays = prev.simDay - 1 + Math.max(1, days);
        const addMonths = Math.floor(totalDays / 30);
        const nextDay = (totalDays % 30) + 1;
        const nextMonth = prev.simMonth + addMonths;
        if (addMonths > 0) crossedMonthTo = nextMonth;
        return {
          ...prev,
          simDay: nextDay,
          simMonth: nextMonth,
        };
      });
      setLifeSim((prev) => ({
        ...prev,
        sholatTodayCount: 0,
        plnTokenPct: Math.max(0, (prev.plnTokenPct ?? 78) - 10 * Math.max(1, days)),
        pdamActive: crossedMonthTo !== null ? false : prev.pdamActive,
        internetActive: crossedMonthTo !== null ? false : prev.internetActive,
      }));
      if (crossedMonthTo !== null) {
        showNoticeToast(
          `Masuk Bulan ke-${crossedMonthTo}! Gajian kru, tagihan PDAM & WiFi bulanan jatuh tempo.`
        );
      }
    },
    [showNoticeToast]
  );

  const handlePayCrewMonthly = useCallback(
    (personId: string) => {
      const member = CREW_BY_ID[personId];
      if (!member) return;
      const sal = member.monthlySalary ?? member.dailyWage * 22;
      if (sal <= 0) return;
      const now = Date.now();
      let paid = false;
      setPayrollState((prev) => {
        if ((prev.paidMonthsByCrewId[member.id] ?? 0) >= prev.simMonth) return prev;
        if (prev.kasSaldo < sal) return prev;
        paid = true;
        const entry: PayrollRecordEntry = {
          id: `pay_mo_${now}_${Math.random().toString(36).slice(2, 6)}`,
          personId: member.id,
          personName: member.name,
          amount: sal,
          kind: 'gaji',
          note: `Gaji Bulanan (Bln ${prev.simMonth}) · ${member.roleTitle}`,
          timestamp: now,
        };
        return {
          ...prev,
          kasSaldo: prev.kasSaldo - sal,
          totalSpent: prev.totalSpent + sal,
          paidCountById: {
            ...prev.paidCountById,
            [member.id]: (prev.paidCountById[member.id] ?? 0) + 1,
          },
          totalReceivedById: {
            ...prev.totalReceivedById,
            [member.id]: (prev.totalReceivedById[member.id] ?? 0) + sal,
          },
          lastPaidAtById: {
            ...prev.lastPaidAtById,
            [member.id]: now,
          },
          paidMonthsByCrewId: {
            ...prev.paidMonthsByCrewId,
            [member.id]: prev.simMonth,
          },
          history: [entry, ...prev.history].slice(0, 30),
        };
      });
      if (paid) {
        soundEngine.init();
        soundEngine.playClickSound(900);
        sceneHandlesRef.current?.triggerPersonPaidReaction(member.id);
        showNoticeToast(`Gaji bulanan ${member.name} (${formatRupiah(sal)}) LUNAS!`);
      } else {
        showNoticeToast('Kas BPA kurang atau kru sudah gajian bulan ini.', 2800);
      }
    },
    [showNoticeToast]
  );

  const handleClaimOwnerMonthlySalary = useCallback(() => {
    const now = Date.now();
    let claimedAmount = 0;
    let claimedMonth = 1;
    setPayrollState((prev) => {
      if (prev.ownerPaidMonths[prev.simMonth]) return prev;
      const sal = prev.ownerMonthlySalary || OWNER_MONTHLY_SALARY;
      if (prev.kasSaldo < sal) return prev;
      claimedAmount = sal;
      claimedMonth = prev.simMonth;
      const entry: PayrollRecordEntry = {
        id: `own_sal_${now}`,
        personId: 'owner_bangto',
        personName: 'Owner (Bangto)',
        amount: sal,
        kind: 'owner_gaji',
        note: `Gaji Bulanan Pimpinan BPA (Bulan ${prev.simMonth})`,
        timestamp: now,
      };
      return {
        ...prev,
        kasSaldo: prev.kasSaldo - sal,
        totalSpent: prev.totalSpent + sal,
        ownerBalance: prev.ownerBalance + sal,
        ownerTotalEarned: prev.ownerTotalEarned + sal,
        ownerPaidMonths: {
          ...prev.ownerPaidMonths,
          [prev.simMonth]: true,
        },
        history: [entry, ...prev.history].slice(0, 30),
      };
    });
    if (claimedAmount > 0) {
      soundEngine.init();
      soundEngine.playClickSound(980);
      showNoticeToast(
        `Gaji Bulanan Anda (Bln ${claimedMonth}) +${formatRupiah(claimedAmount)} masuk ke Dompet Owner!`
      );
    } else {
      showNoticeToast('Gaji bulan ini sudah diambil atau Kas BPA belum mencukupi.', 2800);
    }
  }, [showNoticeToast]);

  const handleSendWifeAllowance = useCallback(() => {
    const now = Date.now();
    let paidMonth = 0;
    setPayrollState((prev) => {
      if (prev.wifeAllowancePaidMonths[prev.simMonth]) return prev;
      if (prev.ownerBalance < WIFE_MONTHLY_ALLOWANCE) return prev;
      paidMonth = prev.simMonth;
      const entry: PayrollRecordEntry = {
        id: `nafkah_${now}`,
        personId: 'npc_istri_bangto',
        personName: 'Ibu Siti (Istri Bangto)',
        amount: WIFE_MONTHLY_ALLOWANCE,
        kind: 'nafkah',
        note: `Uang Belanja & Nafkah Rumah Tangga (Bulan ${prev.simMonth})`,
        timestamp: now,
      };
      return {
        ...prev,
        ownerBalance: prev.ownerBalance - WIFE_MONTHLY_ALLOWANCE,
        paidCountById: {
          ...prev.paidCountById,
          npc_istri_bangto: (prev.paidCountById.npc_istri_bangto ?? 0) + 1,
        },
        totalReceivedById: {
          ...prev.totalReceivedById,
          npc_istri_bangto:
            (prev.totalReceivedById.npc_istri_bangto ?? 0) + WIFE_MONTHLY_ALLOWANCE,
        },
        lastPaidAtById: {
          ...prev.lastPaidAtById,
          npc_istri_bangto: now,
        },
        wifeAllowancePaidMonths: {
          ...prev.wifeAllowancePaidMonths,
          [prev.simMonth]: true,
        },
        history: [entry, ...prev.history].slice(0, 30),
      };
    });
    if (paidMonth > 0) {
      soundEngine.init();
      soundEngine.playClickSound(920);
      sceneHandlesRef.current?.triggerPersonPaidReaction('npc_istri_bangto');
      showNoticeToast(
        `Uang belanja Ibu Siti (Bln ${paidMonth}) ${formatRupiah(WIFE_MONTHLY_ALLOWANCE)} berhasil diserahkan!`
      );
    } else {
      showNoticeToast(
        'Belanja bulan ini sudah diberikan atau saldo Dompet Anda kurang (klaim gaji/job dulu).',
        3200
      );
    }
  }, [showNoticeToast]);

  const handleTreatNeighbor = useCallback(
    (personId: string) => {
      const member = CREW_BY_ID[personId];
      if (!member) return;
      const amount = 50_000;
      const now = Date.now();
      let done = false;
      setPayrollState((prev) => {
        if (prev.ownerBalance < amount) return prev;
        done = true;
        const entry: PayrollRecordEntry = {
          id: `traktir_${now}_${Math.random().toString(36).slice(2, 5)}`,
          personId: member.id,
          personName: member.name,
          amount,
          kind: 'bonus',
          note: `Sapa & Traktir Kopi Tetangga · ${member.roleTitle}`,
          timestamp: now,
        };
        return {
          ...prev,
          ownerBalance: prev.ownerBalance - amount,
          paidCountById: {
            ...prev.paidCountById,
            [member.id]: (prev.paidCountById[member.id] ?? 0) + 1,
          },
          totalReceivedById: {
            ...prev.totalReceivedById,
            [member.id]: (prev.totalReceivedById[member.id] ?? 0) + amount,
          },
          lastPaidAtById: {
            ...prev.lastPaidAtById,
            [member.id]: now,
          },
          history: [entry, ...prev.history].slice(0, 30),
        };
      });
      if (done) {
        soundEngine.init();
        soundEngine.playClickSound(860);
        sceneHandlesRef.current?.triggerPersonPaidReaction(member.id);
        showNoticeToast(`${member.name} disapa & ditraktir kopi (${formatRupiah(amount)})!`, 2600);
      } else {
        showNoticeToast('Saldo Dompet Owner kurang untuk traktir kopi.', 2400);
      }
    },
    [showNoticeToast]
  );

  const handleManualLoadGudangGear = useCallback(
    (boxId: string) => {
      soundEngine.init();
      soundEngine.playClickSound(720);
      setGudangDoorOpen(true);
      sceneHandlesRef.current?.setGudangDoorOpen(true);
      setSpeakerBoxes((prev) => {
        const target = prev.find((b) => b.id === boxId);
        const truck = prev.find((b) => b.type === 'sound_truck');
        if (!target || !truck || target.loadedOnTruckId === truck.id) return prev;
        const existingCargoCount = prev.filter((b) => b.loadedOnTruckId === truck.id).length;
        const scaleW = truck.dimensions[0] / 2.35;
        const scaleH = truck.dimensions[1] / 2.85;
        const scaleD = truck.dimensions[2] / 5.8;
        const col = existingCargoCount % 2;
        const row = Math.floor((existingCargoCount % 6) / 2);
        const layer = Math.floor(existingCargoCount / 6);
        const offset: [number, number, number] = [
          (col === 0 ? -0.48 : 0.48) * scaleW,
          (0.76 + layer * 0.92) * scaleH,
          (0.35 - row * 1.15) * scaleD,
        ];
        const tf = computeCargoWorldTransform(truck, offset);
        return prev.map((b) => {
          if (b.id === truck.id) return { ...b, tarpOpen: true, rearDoorOpen: true };
          if (b.id !== boxId) return b;
          return {
            ...b,
            loadedOnTruckId: truck.id,
            loadedOffset: offset,
            position: tf.position,
            rotationY: tf.rotationY,
          };
        });
      });
    },
    []
  );

  const handleManualUnloadGudangGear = useCallback((boxId: string) => {
    soundEngine.init();
    soundEngine.playClickSound(580);
    setSpeakerBoxes((prev) => {
      const target = prev.find((b) => b.id === boxId);
      if (!target || !target.loadedOnTruckId) return prev;
      const orig = INITIAL_BOX_BY_ID.get(boxId);
      return prev.map((b) =>
        b.id === boxId
          ? {
              ...b,
              loadedOnTruckId: undefined,
              loadedOffset: undefined,
              position: orig
                ? ([...orig.position] as [number, number, number])
                : ([-35.5, 0.2, -6.5] as [number, number, number]),
              rotationY: orig ? orig.rotationY : Math.PI / 2,
            }
          : b
      );
    });
  }, []);

  const handleSetStageRigStep = useCallback(
    (step: 0 | 1 | 2 | 3 | 4) => {
      soundEngine.init();
      soundEngine.playClickSound(640 + step * 50);
      setStageRigStep(step);
      sceneHandlesRef.current?.setStageRiggingState(step);
      if (step === 0) {
        showNoticeToast(
          'Panggung Lokasi Job dibongkar & disimpan rapi bersama palet rangka panggung di dalam Gudang BPA!',
          3400
        );
      } else {
        const labels: Record<1 | 2 | 3 | 4, string> = {
          1: 'Tahap 1/4: Dek Panggung Lokasi Job, Riser & Tangga Terpasang!',
          2: 'Tahap 2/4: 5 Tiang Rigging Box-Truss Aluminium Berdiri di Lokasi Job!',
          3: 'Tahap 3/4: Atap Tenda Gable Merah-Hitam Terpasang di Lokasi Job!',
          4: 'Tahap 4/4: Backdrop & Lampu Par-LED Siap (Panggung Lokasi Job 100% Terpasang)!',
        };
        showNoticeToast(labels[step], 3000);
      }
    },
    [showNoticeToast]
  );

  const handleLoadAllGudangToTruck = useCallback(() => {
    soundEngine.init();
    soundEngine.playRollerDoorSound(true);
    soundEngine.playTruckHornSound();
    setGudangDoorOpen(true);
    sceneHandlesRef.current?.setGudangDoorOpen(true);
    setSpeakerBoxes((prev) => {
      const truck = prev.find((b) => b.type === 'sound_truck');
      if (!truck) return prev;
      const homeSpec = TRUCK_HOME_BY_ID.get(truck.id) ?? TRUCK_FLEET_SPECS[0];
      const updatedTruck: SpeakerBoxItem = {
        ...truck,
        position: [...homeSpec.homePos] as [number, number, number],
        rotationY: homeSpec.homeRotY,
        tarpOpen: true,
        rearDoorOpen: true,
      };
      let bedIdx = 0;
      let trailerIdx = 0;
      return prev.map((b) => {
        if (b.id === updatedTruck.id) return updatedTruck;
        if (!ALL_GUDANG_GEAR_IDS.includes(b.id)) return b;
        const offset =
          b.type === 'power_genset'
            ? computeGensetTrailerOffset(trailerIdx++, updatedTruck.dimensions)
            : computeTruckBedOffset(bedIdx++, updatedTruck.dimensions);
        const tf = computeCargoWorldTransform(updatedTruck, offset);
        return {
          ...b,
          loadedOnTruckId: updatedTruck.id,
          loadedOffset: offset,
          position: tf.position,
          rotationY: tf.rotationY,
        };
      });
    });
    showNoticeToast('Alat Gudang & Rack Power telah dimuat rapi ke atas Truk Gudang BPA!', 3400);
  }, [showNoticeToast]);

  const handleDeployAllAtLocation = useCallback(() => {
    soundEngine.init();
    soundEngine.playTruckHornSound();
    setStageRigStep(4);
    sceneHandlesRef.current?.setStageRiggingState(4, 'orkes', 0);
    const counters: Record<string, number> = {};
    setSpeakerBoxes((prev) =>
      prev.map((b) => {
        if (b.id === 'box_truck_bpa') {
          return {
            ...b,
            position: [...JOB_VENUE_SLOTS[0].truckPos] as [number, number, number],
            rotationY: JOB_VENUE_SLOTS[0].truckRotY,
            tarpOpen: true,
            rearDoorOpen: true,
          };
        }
        if (GUDANG_FLEET_GEAR_IDS.includes(b.id) && ALL_GUDANG_GEAR_IDS.includes(b.id)) {
          const deployed = computeSitePositionForBox(
            b.id,
            b.type,
            JOB_VENUE_SLOTS[0].stagePos,
            'gajahan',
            counters
          );
          return {
            ...b,
            loadedOnTruckId: undefined,
            loadedOffset: undefined,
            position: [...deployed.position] as [number, number, number],
            rotationY: deployed.rotationY,
          };
        }
        return b;
      })
    );
    showNoticeToast(
      'Panggung Lokasi Job 100% + Alat Sound Gajahan terpasang lengkap di Lapangan Acara!',
      3800
    );
  }, [showNoticeToast]);

  const handleDismantleAllToGudang = useCallback(() => {
    soundEngine.init();
    soundEngine.playRollerDoorSound(true);
    setGudangDoorOpen(true);
    sceneHandlesRef.current?.setGudangDoorOpen(true);
    setStageRigStep(0);
    JOB_VENUE_SLOTS.forEach((slot) => {
      sceneHandlesRef.current?.setStageRiggingState(0, 'orkes', slot.index);
    });
    setActiveRentalJobs([]);
    rentalMotionMapRef.current = {};
    setSpeakerBoxes((prev) =>
      prev.map((b) => {
        if (b.type === 'sound_truck') {
          const homeSpec = TRUCK_HOME_BY_ID.get(b.id);
          return {
            ...b,
            position: homeSpec
              ? ([...homeSpec.homePos] as [number, number, number])
              : ([-19.35, 0.0, -8.8] as [number, number, number]),
            rotationY: homeSpec?.homeRotY ?? -Math.PI / 2,
            tarpOpen: false,
            rearDoorOpen: false,
          };
        }
        if (GUDANG_FLEET_GEAR_IDS.includes(b.id)) {
          const orig = INITIAL_BOX_BY_ID.get(b.id);
          return {
            ...b,
            loadedOnTruckId: undefined,
            loadedOffset: undefined,
            position: orig
              ? ([...orig.position] as [number, number, number])
              : ([-35.5, 0.2, -6.5] as [number, number, number]),
            rotationY: orig ? orig.rotationY : Math.PI / 2,
          };
        }
        return b;
      })
    );
    showNoticeToast('Seluruh alat Gudang, 4 Truk & 4 Panggung Job dikembalikan rapi ke Gudang BPA!', 3600);
  }, [showNoticeToast]);

  const handleStartRentalJob = useCallback(
    (offer: RentalJobOffer) => {
      const curJobs = activeRentalJobsRef.current;
      const usedTruckIds = new Set(curJobs.map((j) => j.assignedTruckId));
      const usedSlotIndices = new Set(curJobs.map((j) => j.venueSlotIndex));

      const freeTruck = TRUCK_FLEET_SPECS.find((t) => !usedTruckIds.has(t.id));
      const preferredSlot =
        offer.preferredVenueSlot !== undefined && !usedSlotIndices.has(offer.preferredVenueSlot)
          ? JOB_VENUE_SLOTS.find((s) => s.index === offer.preferredVenueSlot)
          : undefined;
      const freeSlot = preferredSlot ?? JOB_VENUE_SLOTS.find((s) => !usedSlotIndices.has(s.index));

      if (!freeTruck || !freeSlot) {
        showNoticeToast(
          'Semua 4 Armada Truk BPA & 4 Arena Jateng–Jatim sedang aktif bekerja! Tunggu 1 armada kembali.',
          3200
        );
        return;
      }

      const currentBoxes = stateRef.current.speakerBoxes;
      const claimedGearIds = new Set<string>();
      curJobs.forEach((j) => j.gearIds.forEach((id) => claimedGearIds.add(id)));
      currentBoxes.forEach((b) => {
        if (b.loadedOnTruckId) claimedGearIds.add(b.id);
      });

      const isBoxFree = (gid: string) =>
        !claimedGearIds.has(gid) && currentBoxes.some((b) => b.id === gid);

      let chosenGearIds = offer.gearIds.filter(isBoxFree);
      if (chosenGearIds.length < 6 && offer.altGearIds) {
        const altFiltered = offer.altGearIds.filter(isBoxFree);
        if (altFiltered.length > chosenGearIds.length) {
          chosenGearIds = altFiltered;
        }
      }
      if (chosenGearIds.length < 6) {
        const rigMatch = currentBoxes
          .filter((b) => {
            if (!GUDANG_FLEET_GEAR_IDS.includes(b.id) || claimedGearIds.has(b.id)) return false;
            if (offer.soundRigType === 'gajahan') {
              return (
                b.type === 'bpa_sub' ||
                b.type === 'bpa_top' ||
                b.type === 'sub_double' ||
                b.type === 'high_horn_top' ||
                b.type === 'side_fill' ||
                b.type === 'monitor_wedge' ||
                b.type.startsWith('bpa_combo_') ||
                b.type === 'bpa_peavey_kb300' ||
                b.type === 'flightcase_crew' ||
                b.type === 'acc_rack' ||
                b.type === 'power_amp_rack' ||
                b.type.startsWith('amp_') ||
                b.type === 'power_distro' ||
                b.type === 'power_genset'
              );
            }
            return (
              b.type === 'bpa_line_array_sub' ||
              b.type === 'bpa_line_array_top' ||
              b.type === 'dnb_sub' ||
              b.type === 'dnb_line_array' ||
              b.type === 'dnb_amp_rack' ||
              b.type === 'side_fill' ||
              b.type === 'monitor_wedge' ||
              b.type.startsWith('bpa_combo_') ||
              b.type === 'bpa_peavey_kb300' ||
              b.type === 'flightcase_crew' ||
              b.type === 'acc_rack' ||
              b.type === 'power_amp_rack' ||
              b.type.startsWith('amp_') ||
              b.type === 'power_distro' ||
              b.type === 'power_genset'
            );
          })
          .map((b) => b.id);
        const merged = Array.from(new Set([...chosenGearIds, ...rigMatch]));
        if (merged.length > chosenGearIds.length) {
          chosenGearIds = merged;
        }
      }

      if (chosenGearIds.length === 0) {
        showNoticeToast('Seluruh alat Gudang sedang dipakai di lokasi job aktif.', 2800);
        return;
      }

      soundEngine.init();
      soundEngine.playRollerDoorSound(true);
      soundEngine.playTruckHornSound();
      setIsDrivingTruck(false);
      setGudangDoorOpen(true);
      sceneHandlesRef.current?.setGudangDoorOpen(true);

      const originals: ActiveRentalJob['originalPositions'] = {};
      chosenGearIds.forEach((gid) => {
        const orig = INITIAL_BOX_BY_ID.get(gid);
        const b = currentBoxes.find((item) => item.id === gid);
        if (orig) {
          originals[gid] = {
            position: [...orig.position] as [number, number, number],
            rotationY: orig.rotationY,
          };
        } else if (b) {
          originals[gid] = {
            position: [...b.position] as [number, number, number],
            rotationY: b.rotationY,
          };
        }
      });

      sceneHandlesRef.current?.setStageRiggingState(0, offer.genre, freeSlot.index, offer.soundRigType);

      setSpeakerBoxes((prev) =>
        prev.map((b) =>
          b.id === freeTruck.id
            ? {
                ...b,
                position: [...freeTruck.homePos] as [number, number, number],
                rotationY: freeTruck.homeRotY,
                rearDoorOpen: true,
                tarpOpen: true,
              }
            : b
        )
      );

      const newJob: ActiveRentalJob = {
        offerId: offer.id,
        genre: offer.genre,
        soundRigType: offer.soundRigType,
        soundRigLabel: offer.soundRigLabel,
        title: offer.title,
        clientName: offer.clientName,
        locationLabel: `${freeSlot.label} · ${freeSlot.distanceKm} km · ${offer.durationDays} Hari`,
        province: offer.province ?? freeSlot.province,
        cityName: offer.cityName ?? freeSlot.shortCity,
        distanceKm: offer.distanceKm ?? freeSlot.distanceKm,
        bbmTolCost: offer.bbmTolCost ?? Math.round(freeSlot.distanceKm * 12_000),
        assignedTruckId: freeTruck.id,
        venueSlotIndex: freeSlot.index,
        stageRigStep: 0,
        durationDays: offer.durationDays,
        currentJobDay: 1,
        phase: 'loading',
        feeTotal: offer.feeTotal,
        ownerSharePct: offer.ownerSharePct,
        gearIds: chosenGearIds,
        loadedCount: 0,
        riggedCount: 0,
        dismantledCount: 0,
        unloadedCount: 0,
        truckAway: false,
        departElapsed: 0,
        returnElapsed: 0,
        dayTickElapsed: 0,
        stepTimer: 0,
        receivedByCrewId: offer.receivedByCrewId,
        receivedByCrewName: offer.receivedByCrewName,
        includesStageRig: offer.includesStageRig ?? true,
        originalPositions: originals,
      };

      delete rentalMotionMapRef.current[freeTruck.id];
      setActiveRentalJobs((prev) => [...prev, newJob]);
    },
    [showNoticeToast]
  );

  // Automatic multi-truck job dispatch driven by Hari (Weekday) & Total Pendapatan
  useEffect(() => {
    if (!crewAutoAcceptJob) return;
    if (activeRentalJobs.length >= Math.min(TRUCK_FLEET_SPECS.length, JOB_VENUE_SLOTS.length)) {
      return;
    }
    if (activeRentalJobs.some((j) => j.phase === 'loading')) return;

    const delayMs = activeRentalJobs.length === 0 ? 750 : 1850;
    const timer = window.setTimeout(() => {
      if (!crewAutoAcceptJobRef.current) return;
      const curJobs = activeRentalJobsRef.current;
      if (curJobs.length >= Math.min(TRUCK_FLEET_SPECS.length, JOB_VENUE_SLOTS.length)) return;
      if (curJobs.some((j) => j.phase === 'loading')) return;

      const pState = payrollStateRef.current;
      const activeIds = new Set(curJobs.map((j) => j.offerId));
      const nextOffer = pickDailyJobOffer(
        pState.simDay,
        pState.simMonth,
        pState.totalGrossRevenue,
        autoOfferCursorRef.current,
        activeIds
      );
      autoOfferCursorRef.current += 1;
      handleStartRentalJob(nextOffer);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [crewAutoAcceptJob, activeRentalJobs, handleStartRentalJob]);

  const handleFastForwardJobDay = useCallback(() => {
    const curJobs = activeRentalJobsRef.current;
    const onJobList = curJobs.filter((j) => j.phase === 'on_job');
    if (onJobList.length === 0) return;
    soundEngine.init();
    soundEngine.playClickSound(760);
    const trucksOpening = new Set<string>();
    setActiveRentalJobs((prev) =>
      prev.map((j) => {
        if (j.phase !== 'on_job') return j;
        if (j.currentJobDay < j.durationDays) {
          return { ...j, currentJobDay: j.currentJobDay + 1, stepTimer: 0 };
        }
        trucksOpening.add(j.assignedTruckId);
        return { ...j, phase: 'dismantling_at_site', dismantledCount: 0, stepTimer: 0 };
      })
    );
    if (trucksOpening.size > 0) {
      setSpeakerBoxes((prev) =>
        prev.map((b) =>
          trucksOpening.has(b.id) ? { ...b, tarpOpen: true, rearDoorOpen: true } : b
        )
      );
      showNoticeToast('Acara selesai! Kru membongkar panggung & sound kembali ke armada truk.', 3200);
    }
  }, [showNoticeToast]);

  // Unified 220ms simulation loop driving ALL active fleet trucks & venue crews independently
  const hasAnyActiveJob = activeRentalJobs.length > 0;
  useEffect(() => {
    if (!hasAnyActiveJob) return;

    const interval = window.setInterval(() => {
      const curJobs = activeRentalJobsRef.current;
      if (curJobs.length === 0) return;

      let uiJobsDirty = false;
      let boxesChanged = false;
      let openGudangDoorNeeded = false;
      const cargoLoads: { boxId: string; truckId: string; cargoIdx: number }[] = [];
      const truckPropUpdates: Record<
        string,
        {
          position?: [number, number, number];
          rotationY?: number;
          tarpOpen?: boolean;
          rearDoorOpen?: boolean;
        }
      > = {};
      const boxSitePlacements: Record<
        string,
        { position: [number, number, number]; rotationY: number }
      > = {};
      const boxReturnIds = new Map<
        string,
        { position: [number, number, number]; rotationY: number }
      >();
      const completedJobs: ActiveRentalJob[] = [];

      const nextJobs: ActiveRentalJob[] = [];

      for (const job of curJobs) {
        const tSpec = TRUCK_HOME_BY_ID.get(job.assignedTruckId) ?? TRUCK_FLEET_SPECS[0];
        const vSlot = VENUE_SLOT_BY_INDEX.get(job.venueSlotIndex) ?? JOB_VENUE_SLOTS[0];
        const nextJob: ActiveRentalJob = { ...job };

        if (job.phase === 'loading') {
          if (job.loadedCount < job.gearIds.length) {
            const st = (job.stepTimer ?? 0) + 0.22;
            if (st >= 1.65) {
              const boxId = job.gearIds[job.loadedCount];
              cargoLoads.push({ boxId, truckId: job.assignedTruckId, cargoIdx: job.loadedCount });
              truckPropUpdates[job.assignedTruckId] = {
                tarpOpen: true,
                rearDoorOpen: true,
              };
              nextJob.loadedCount = job.loadedCount + 1;
              nextJob.stepTimer = 0;
              boxesChanged = true;
              uiJobsDirty = true;
              if (job.loadedCount % 4 === 0) soundEngine.playClickSound(650);
            } else {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            }
          } else {
            const st = (job.stepTimer ?? 0) + 0.22;
            if (st < 1.5) {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            } else {
              // Keep tarp OPEN (tarpOpen: true) & rear gate closed so stacked gear is clearly visible during transit!
              truckPropUpdates[job.assignedTruckId] = {
                tarpOpen: true,
                rearDoorOpen: false,
              };
              rentalMotionMapRef.current[job.assignedTruckId] = {
                mode: 'departing',
                progress: 0,
                homePos: tSpec.homePos,
                truckPos: vSlot.truckPos,
                roadZ: vSlot.roadZ,
              };
              nextJob.phase = 'transit_to_site';
              nextJob.stepTimer = 0;
              boxesChanged = true;
              uiJobsDirty = true;
            }
          }
          nextJobs.push(nextJob);
          continue;
        }

        if (job.phase === 'transit_to_site') {
          const prevSec = Math.floor(job.stepTimer ?? 0);
          const t = (job.stepTimer ?? 0) + 0.22;
          if (t < 14.0) {
            job.stepTimer = t;
            nextJob.stepTimer = t;
            if (Math.floor(t) !== prevSec) uiJobsDirty = true;
          } else {
            delete rentalMotionMapRef.current[job.assignedTruckId];
            truckPropUpdates[job.assignedTruckId] = {
              position: [...vSlot.truckPos] as [number, number, number],
              rotationY: vSlot.truckRotY,
              tarpOpen: true,
              rearDoorOpen: true,
            };
            nextJob.phase = 'rigging_at_site';
            nextJob.riggedCount = 0;
            nextJob.stepTimer = 0;
            boxesChanged = true;
            uiJobsDirty = true;
          }
          nextJobs.push(nextJob);
          continue;
        }

        if (job.phase === 'rigging_at_site') {
          if (job.includesStageRig && job.stageRigStep < 4) {
            const st = (job.stepTimer ?? 0) + 0.22;
            // Progressive 4.4s per stage/wedding step so crew visibly carries, assembles & decorates sequentially
            if (st >= 4.4) {
              const nextStep = (job.stageRigStep + 1) as 1 | 2 | 3 | 4;
              nextJob.stageRigStep = nextStep;
              nextJob.stepTimer = 0;
              uiJobsDirty = true;
              soundEngine.playClickSound(600 + nextStep * 55);
              sceneHandlesRef.current?.setStageRiggingState(nextStep, job.genre, vSlot.index, job.soundRigType);
              if (vSlot.index === 0) setStageRigStep(nextStep);
            } else {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            }
          } else {
            const curRigged = job.riggedCount ?? 0;
            if (curRigged < job.gearIds.length) {
              const st = (job.stepTimer ?? 0) + 0.22;
              if (st >= 1.55) {
                // Compute deterministic non-overlapping site positions for all gear in this job
                const counters: Record<string, number> = {};
                const boxMap = new Map(stateRef.current.speakerBoxes.map((b) => [b.id, b]));
                let targetPos: { position: [number, number, number]; rotationY: number } | null =
                  null;
                for (let gi = 0; gi <= curRigged; gi++) {
                  const gid = job.gearIds[gi];
                  const bItem = boxMap.get(gid) ?? INITIAL_BOX_BY_ID.get(gid);
                  const computed = computeSitePositionForBox(
                    gid,
                    bItem?.type ?? 'bpa_sub',
                    vSlot.stagePos,
                    job.soundRigType,
                    counters
                  );
                  if (gi === curRigged) targetPos = computed;
                }
                const targetId = job.gearIds[curRigged];
                if (targetPos && targetId) {
                  boxSitePlacements[targetId] = targetPos;
                  boxesChanged = true;
                }
                if (curRigged % 4 === 0) soundEngine.playClickSound(720);
                nextJob.riggedCount = curRigged + 1;
                nextJob.stepTimer = 0;
                uiJobsDirty = true;
              } else {
                job.stepTimer = st;
                nextJob.stepTimer = st;
              }
            } else {
              const st = (job.stepTimer ?? 0) + 0.22;
              if (st < 1.6) {
                job.stepTimer = st;
                nextJob.stepTimer = st;
              } else {
                soundEngine.playClickSound(940);
                truckPropUpdates[job.assignedTruckId] = {
                  tarpOpen: false,
                  rearDoorOpen: false,
                };
                boxesChanged = true;
                uiJobsDirty = true;
                nextJob.phase = 'on_job';
                nextJob.stepTimer = 0;
              }
            }
          }
          nextJobs.push(nextJob);
          continue;
        }

        if (job.phase === 'on_job') {
          const prevTick = Math.floor((job.stepTimer ?? 0) / 2);
          const t = (job.stepTimer ?? 0) + 0.22;
          // Kru tetap standby & bekerja di lokasi acara selama 28 detik per hari acara (tidak langsung bongkar)
          if (t < 28.0) {
            job.stepTimer = t;
            nextJob.stepTimer = t;
            if (Math.floor(t / 2) !== prevTick) uiJobsDirty = true;
          } else if (job.currentJobDay < job.durationDays) {
            nextJob.currentJobDay = job.currentJobDay + 1;
            nextJob.stepTimer = 0;
            uiJobsDirty = true;
          } else {
            truckPropUpdates[job.assignedTruckId] = {
              tarpOpen: true,
              rearDoorOpen: true,
            };
            boxesChanged = true;
            uiJobsDirty = true;
            nextJob.phase = 'dismantling_at_site';
            nextJob.dismantledCount = 0;
            nextJob.stepTimer = 0;
          }
          nextJobs.push(nextJob);
          continue;
        }

        if (job.phase === 'dismantling_at_site') {
          const curDismantled = job.dismantledCount ?? 0;
          if (curDismantled < job.gearIds.length) {
            const st = (job.stepTimer ?? 0) + 0.22;
            if (st >= 1.55) {
              const boxId = job.gearIds[curDismantled];
              cargoLoads.push({ boxId, truckId: job.assignedTruckId, cargoIdx: curDismantled });
              truckPropUpdates[job.assignedTruckId] = {
                tarpOpen: true,
                rearDoorOpen: true,
              };
              nextJob.dismantledCount = curDismantled + 1;
              nextJob.stepTimer = 0;
              boxesChanged = true;
              uiJobsDirty = true;
            } else {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            }
          } else if (job.includesStageRig && job.stageRigStep > 0) {
            const st = (job.stepTimer ?? 0) + 0.22;
            if (st >= 3.4) {
              const prevStep = (job.stageRigStep - 1) as 0 | 1 | 2 | 3;
              nextJob.stageRigStep = prevStep;
              nextJob.stepTimer = 0;
              uiJobsDirty = true;
              soundEngine.playClickSound(540 + prevStep * 50);
              sceneHandlesRef.current?.setStageRiggingState(prevStep, job.genre, vSlot.index, job.soundRigType);
              if (vSlot.index === 0) setStageRigStep(prevStep);
            } else {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            }
          } else {
            const st = (job.stepTimer ?? 0) + 0.22;
            if (st < 1.5) {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            } else {
              // Keep tarp OPEN (tarpOpen: true) & rear gate closed so returning truck visibly carries loaded gear!
              truckPropUpdates[job.assignedTruckId] = {
                tarpOpen: true,
                rearDoorOpen: false,
              };
              rentalMotionMapRef.current[job.assignedTruckId] = {
                mode: 'returning',
                progress: 0,
                homePos: tSpec.homePos,
                truckPos: vSlot.truckPos,
                roadZ: vSlot.roadZ,
              };
              boxesChanged = true;
              uiJobsDirty = true;
              nextJob.phase = 'returning_to_gudang';
              nextJob.stepTimer = 0;
            }
          }
          nextJobs.push(nextJob);
          continue;
        }

        if (job.phase === 'returning_to_gudang') {
          const prevSec = Math.floor(job.stepTimer ?? 0);
          const t = (job.stepTimer ?? 0) + 0.22;
          if (t < 14.0) {
            job.stepTimer = t;
            nextJob.stepTimer = t;
            if (Math.floor(t) !== prevSec) uiJobsDirty = true;
          } else {
            delete rentalMotionMapRef.current[job.assignedTruckId];
            openGudangDoorNeeded = true;
            truckPropUpdates[job.assignedTruckId] = {
              position: [...tSpec.homePos] as [number, number, number],
              rotationY: tSpec.homeRotY,
              tarpOpen: true,
              rearDoorOpen: true,
            };
            boxesChanged = true;
            uiJobsDirty = true;
            nextJob.phase = 'unloading';
            nextJob.unloadedCount = 0;
            nextJob.stepTimer = 0;
          }
          nextJobs.push(nextJob);
          continue;
        }

        if (job.phase === 'unloading') {
          if (job.unloadedCount < job.gearIds.length) {
            const st = (job.stepTimer ?? 0) + 0.22;
            if (st >= 1.55) {
              const boxId = job.gearIds[job.unloadedCount];
              const orig = job.originalPositions[boxId] ?? INITIAL_BOX_BY_ID.get(boxId);
              boxReturnIds.set(boxId, {
                position: orig
                  ? ([...orig.position] as [number, number, number])
                  : ([-35.5, 0.2, -6.5] as [number, number, number]),
                rotationY: orig ? orig.rotationY : Math.PI / 2,
              });
              boxesChanged = true;
              uiJobsDirty = true;
              nextJob.unloadedCount = job.unloadedCount + 1;
              nextJob.stepTimer = 0;
            } else {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            }
          } else {
            const st = (job.stepTimer ?? 0) + 0.22;
            if (st < 1.3) {
              job.stepTimer = st;
              nextJob.stepTimer = st;
            } else {
              truckPropUpdates[job.assignedTruckId] = {
                tarpOpen: false,
                rearDoorOpen: false,
              };
              boxesChanged = true;
              uiJobsDirty = true;
              completedJobs.push(nextJob);
              continue;
            }
          }
          nextJobs.push(nextJob);
        }
      }

      if (openGudangDoorNeeded) {
        setGudangDoorOpen(true);
        sceneHandlesRef.current?.setGudangDoorOpen(true);
      }

      if (boxesChanged) {
        setSpeakerBoxes((prev) => {
          const trucksById = new Map<string, SpeakerBoxItem>();
          const updated = prev.map((b) => {
            if (b.type === 'sound_truck') {
              const patch = truckPropUpdates[b.id];
              const nextTruck = patch ? { ...b, ...patch } : b;
              trucksById.set(nextTruck.id, nextTruck);
              return nextTruck;
            }
            return b;
          });

          const loadByBoxId = new Map(cargoLoads.map((c) => [c.boxId, c]));
          const bedCountByTruck = new Map<string, number>();
          const trailerCountByTruck = new Map<string, number>();
          for (const item of updated) {
            if (item.loadedOnTruckId && !loadByBoxId.has(item.id)) {
              if (item.type === 'power_genset') {
                trailerCountByTruck.set(
                  item.loadedOnTruckId,
                  (trailerCountByTruck.get(item.loadedOnTruckId) ?? 0) + 1
                );
              } else {
                bedCountByTruck.set(
                  item.loadedOnTruckId,
                  (bedCountByTruck.get(item.loadedOnTruckId) ?? 0) + 1
                );
              }
            }
          }
          return syncLoadedCargoPositions(
            updated.map((b) => {
              const load = loadByBoxId.get(b.id);
              if (load) {
                const truck = trucksById.get(load.truckId);
                if (truck) {
                  let offset: [number, number, number];
                  if (b.type === 'power_genset') {
                    const trIdx = trailerCountByTruck.get(truck.id) ?? 0;
                    trailerCountByTruck.set(truck.id, trIdx + 1);
                    offset = computeGensetTrailerOffset(trIdx, truck.dimensions);
                  } else {
                    const bIdx = bedCountByTruck.get(truck.id) ?? 0;
                    bedCountByTruck.set(truck.id, bIdx + 1);
                    offset = computeTruckBedOffset(bIdx, truck.dimensions);
                  }
                  const tf = computeCargoWorldTransform(truck, offset);
                  return {
                    ...b,
                    loadedOnTruckId: truck.id,
                    loadedOffset: offset,
                    position: tf.position,
                    rotationY: tf.rotationY,
                  };
                }
              }
              const siteDest = boxSitePlacements[b.id];
              if (siteDest) {
                return {
                  ...b,
                  loadedOnTruckId: undefined,
                  loadedOffset: undefined,
                  position: [...siteDest.position] as [number, number, number],
                  rotationY: siteDest.rotationY,
                };
              }
              const retOrig = boxReturnIds.get(b.id);
              if (retOrig) {
                return {
                  ...b,
                  loadedOnTruckId: undefined,
                  loadedOffset: undefined,
                  position: [...retOrig.position] as [number, number, number],
                  rotationY: retOrig.rotationY,
                };
              }
              return b;
            })
          );
        });
      }

      if (completedJobs.length > 0) {
        const now = Date.now();
        setPayrollState((prev) => {
          let kasSaldo = prev.kasSaldo;
          let ownerBalance = prev.ownerBalance;
          let ownerTotalEarned = prev.ownerTotalEarned;
          let totalGrossRevenue = prev.totalGrossRevenue ?? 0;
          let completedJobCount = prev.completedJobCount ?? 0;
          let simDay = prev.simDay;
          let simMonth = prev.simMonth;
          let history = prev.history;

          for (const doneJob of completedJobs) {
            const ownerCut = Math.round((doneJob.feeTotal * doneJob.ownerSharePct) / 100);
            const kasCut = doneJob.feeTotal - ownerCut;
            kasSaldo += kasCut;
            ownerBalance += ownerCut;
            ownerTotalEarned += ownerCut;
            totalGrossRevenue += doneJob.feeTotal;
            completedJobCount += 1;
            const totalDays = simDay - 1 + doneJob.durationDays;
            const addMonths = Math.floor(totalDays / 30);
            simDay = (totalDays % 30) + 1;
            simMonth += addMonths;
            const kasEntry: PayrollRecordEntry = {
              id: `job_kas_${now}_${doneJob.venueSlotIndex}`,
              personId: 'kas_bpa',
              personName: `Kas BPA (${doneJob.clientName})`,
              amount: kasCut,
              kind: 'job_kas',
              note: `Pendapatan Kas (65%) · ${doneJob.title} (${doneJob.durationDays}H)`,
              timestamp: now,
            };
            const ownerEntry: PayrollRecordEntry = {
              id: `job_own_${now}_${doneJob.venueSlotIndex}`,
              personId: 'owner_bangto',
              personName: 'Owner (Bangto)',
              amount: ownerCut,
              kind: 'owner_komisi',
              note: `Komisi Owner (${doneJob.ownerSharePct}%) · ${doneJob.title}`,
              timestamp: now + 1,
            };
            history = [ownerEntry, kasEntry, ...history].slice(0, 30);
          }

          return {
            ...prev,
            kasSaldo,
            ownerBalance,
            ownerTotalEarned,
            totalGrossRevenue,
            completedJobCount,
            simDay,
            simMonth,
            history,
          };
        });
        CREW_AND_VILLAGE_ROSTER.filter((m) => m.division === 'gudang').forEach((m) => {
          sceneHandlesRef.current?.triggerPersonPaidReaction(m.id);
        });
        soundEngine.playClickSound(1020);
      }

      if (uiJobsDirty) {
        setActiveRentalJobs(nextJobs);
      }
    }, 220);

    return () => window.clearInterval(interval);
  }, [hasAnyActiveJob]);

  const handleWarpToCrewPerson = useCallback(
    (position: [number, number, number], _personName: string) => {
      soundEngine.init();
      soundEngine.playClickSound(620);
      setIsDrivingTruck(false);
      const [px, py, pz] = position;
      const offsetX = px < -28 ? 1.8 : px > 32 ? -1.8 : -1.6;
      const offsetZ = 2.0;
      let camX = THREE.MathUtils.clamp(px + offsetX, -52.0, 92.0);
      let camZ = THREE.MathUtils.clamp(pz + offsetZ, -33.0, 33.0);
      if (px >= 32.5 && px <= 84.5 && Math.abs(pz) <= 13.5) {
        camX = THREE.MathUtils.clamp(px + offsetX, 33.2, 83.8);
        camZ = THREE.MathUtils.clamp(pz + offsetZ, -12.8, 12.8);
      }
      const camY = py + 1.56;
      playerRef.current.targetPos.set(camX, camY, camZ);
      playerRef.current.targetYaw = Math.atan2(camX - px, camZ - pz);
      playerRef.current.targetPitch = -0.08;
      if (playerRef.current.pos.distanceTo(playerRef.current.targetPos) > 8.0) {
        playerRef.current.pos.copy(playerRef.current.targetPos);
        playerRef.current.yaw = playerRef.current.targetYaw;
        playerRef.current.pitch = playerRef.current.targetPitch;
      }
    },
    []
  );

  const handleOpenFactory = useCallback(() => {
    soundEngine.init();
    soundEngine.playClickSound(700);
    if (sceneHandlesRef.current) {
      setCrewLiveStatuses(sceneHandlesRef.current.getPeopleLiveStatuses());
    }
    setFactoryOpen(true);
  }, []);

  const handleToggleFactoryDoor = useCallback(() => {
    soundEngine.init();
    setFactoryDoorOpen((prev) => {
      const next = !prev;
      soundEngine.playRollerDoorSound(next);
      shadowDirtyRef.current = true;
      return next;
    });
  }, []);

  const handleSelectFactoryLiftFloor = useCallback(
    (floor: 1 | 2 | 3, placeInsideCabin = false) => {
      soundEngine.init();
      soundEngine.playClickSound(640 + floor * 60);
      const handles = sceneHandlesRef.current;
      if (!handles) return;
      const liftState = handles.getFactoryLiftState();
      if (placeInsideCabin) {
        const p = playerRef.current;
        const alreadyInCabin =
          p.targetPos.x >= 34.48 &&
          p.targetPos.x <= 37.52 &&
          p.targetPos.z >= 8.7 &&
          p.targetPos.z <= 11.4;
        if (!alreadyInCabin) {
          p.targetPos.set(36.0, liftState.floorY + 1.56, 10.05);
          p.targetYaw = 0;
          p.targetPitch = -0.04;
        }
      }
      handles.setFactoryLiftFloor(floor);
      lastLiftFloorRef.current = floor;
      setFactoryLiftFloor(floor);
    },
    []
  );

  const handleChangeFactoryShiftMode = useCallback((mode: FactoryShiftControlMode) => {
    soundEngine.init();
    soundEngine.playClickSound(680);
    setFactoryState((prev) => ({
      ...prev,
      shiftControlMode: mode,
    }));
  }, []);

  const handleSelectFactoryProduct = useCallback((productId: FactoryProductId) => {
    soundEngine.init();
    soundEngine.playClickSound(640);
    setFactoryState((prev) => ({
      ...prev,
      activeProductId: productId,
      productionProgress: 0,
    }));
  }, []);

  const handleToggleFactoryLine = useCallback(() => {
    soundEngine.init();
    setFactoryState((prev) => {
      const nextRun = !prev.isLineRunning;
      soundEngine.playClickSound(nextRun ? 760 : 420);
      return {
        ...prev,
        isLineRunning: nextRun,
      };
    });
  }, []);

  const handleFastCompleteFactoryBatch = useCallback(() => {
    soundEngine.init();
    soundEngine.playClickSound(920);
    const now = Date.now();
    setFactoryState((prev) => {
      const spec = FACTORY_PRODUCT_BY_ID[prev.activeProductId];
      if (!spec) return prev;
      const shiftStr = activeFactoryShift === 'all' ? 'Lembur 3 Sif' : `Shift ${activeFactoryShift}`;
      const entry: FactoryLogEntry = {
        id: `fac_fast_${now}`,
        productId: spec.id,
        productName: spec.name,
        shiftLabel: shiftStr,
        action: 'produced',
        amount: 1,
        timestamp: now,
      };
      if (autoExportAndPayroll) {
        const buyerName =
          FACTORY_BUYER_NAMES[Math.floor(Math.random() * FACTORY_BUYER_NAMES.length)];
        const exportPrice = Math.round(spec.sellPrice * 1.4);
        const autoOrder: FactoryPickupOrder = {
          id: `exp_fast_${now}_${Math.random().toString(36).slice(2, 5)}`,
          productId: spec.id,
          productName: spec.name,
          qty: 1,
          totalPrice: exportPrice,
          status: 'waiting_truck',
          buyerName,
          createdAt: now,
        };
        const queueEntry: FactoryLogEntry = {
          id: `fac_fast_q_${now}`,
          productId: spec.id,
          productName: `${spec.name} (${buyerName})`,
          shiftLabel: shiftStr,
          action: 'pickup_queued',
          amount: exportPrice,
          timestamp: now + 1,
        };
        return {
          ...prev,
          productionProgress: 0,
          totalProduced: prev.totalProduced + 1,
          stockByProduct: {
            ...prev.stockByProduct,
            [spec.id]: (prev.stockByProduct[spec.id] ?? 0) + 1,
          },
          pendingPickups: [...(prev.pendingPickups ?? []), autoOrder].slice(-16),
          logs: [queueEntry, entry, ...prev.logs].slice(0, 30),
        };
      }
      return {
        ...prev,
        productionProgress: 0,
        totalProduced: prev.totalProduced + 1,
        stockByProduct: {
          ...prev.stockByProduct,
          [spec.id]: (prev.stockByProduct[spec.id] ?? 0) + 1,
        },
        logs: [entry, ...prev.logs].slice(0, 30),
      };
    });
  }, [activeFactoryShift, autoExportAndPayroll]);

  const handlePayFactoryShift = useCallback((shift: FactoryShiftId | 'all') => {
    const now = Date.now();
    const paidIds: string[] = [];
    setPayrollState((prev) => {
      const unpaid = CREW_AND_VILLAGE_ROSTER.filter(
        (m) =>
          m.division.startsWith('pabrik_') &&
          (shift === 'all' || m.shift === shift) &&
          (prev.paidCountById[m.id] ?? 0) === 0
      );
      if (unpaid.length === 0) return prev;
      const totalAmount = unpaid.reduce((s, m) => s + m.dailyWage, 0);
      if (prev.kasSaldo < totalAmount) return prev;
      const nextCounts = { ...prev.paidCountById };
      const nextReceived = { ...prev.totalReceivedById };
      const nextLastPaid = { ...prev.lastPaidAtById };
      unpaid.forEach((m) => {
        paidIds.push(m.id);
        nextCounts[m.id] = (nextCounts[m.id] ?? 0) + 1;
        nextReceived[m.id] = (nextReceived[m.id] ?? 0) + m.dailyWage;
        nextLastPaid[m.id] = now;
      });
      const shiftLabel = shift === 'all' ? 'Semua Sif Pabrik' : `Shift ${shift} Pabrik BPA`;
      const bulkEntry: PayrollRecordEntry = {
        id: `pay_fac_${now}`,
        personId: `pabrik_shift_${shift}`,
        personName: `${unpaid.length} Karyawan ${shiftLabel}`,
        amount: totalAmount,
        kind: 'gaji',
        note: `Gaji ${shiftLabel} (${unpaid.length} org · ${formatRupiah(totalAmount)})`,
        timestamp: now,
      };
      return {
        ...prev,
        kasSaldo: prev.kasSaldo - totalAmount,
        totalSpent: prev.totalSpent + totalAmount,
        paidCountById: nextCounts,
        totalReceivedById: nextReceived,
        lastPaidAtById: nextLastPaid,
        history: [bulkEntry, ...prev.history].slice(0, 30),
      };
    });
    if (paidIds.length > 0) {
      soundEngine.init();
      soundEngine.playClickSound(960);
      paidIds.forEach((id) => sceneHandlesRef.current?.triggerPersonPaidReaction(id));
    }
  }, []);

  const settlePickupOrders = useCallback(
    (ordersToPay: FactoryPickupOrder[], _labelSuffix: string) => {
      if (ordersToPay.length === 0) return;
      const grossExportRevenue = ordersToPay.reduce((s, o) => s + o.totalPrice, 0);
      if (grossExportRevenue <= 0) return;
      const now = Date.now();
      const summaryName =
        ordersToPay.length === 1
          ? ordersToPay[0].productName
          : `${ordersToPay.length} Kontainer Sound BPA`;
      const destination =
        ordersToPay[ordersToPay.length - 1]?.buyerName ??
        'Ekspor Jepang · Tokyo Dome Pro Audio Corp';

      // 22% of gross overseas export automatically pays all 100 factory employees; 78% net profit goes directly to Owner (Saya)!
      const autoPayrollAmount = Math.round(grossExportRevenue * 0.22);
      const ownerNetDeposit = Math.max(100_000, grossExportRevenue - autoPayrollAmount);

      const factoryRoster = CREW_AND_VILLAGE_ROSTER.filter((m) =>
        m.division.startsWith('pabrik_')
      );
      const perNamedWorkerBonus = Math.max(
        25_000,
        Math.round(autoPayrollAmount / Math.max(1, factoryRoster.length))
      );

      setPayrollState((prev) => {
        const nextKas = Math.min(1_000_000_000, prev.kasSaldo + ownerNetDeposit);
        const nextCounts = { ...prev.paidCountById };
        const nextReceived = { ...prev.totalReceivedById };
        const nextLastPaid = { ...prev.lastPaidAtById };

        factoryRoster.forEach((m) => {
          nextCounts[m.id] = (nextCounts[m.id] ?? 0) + 1;
          nextReceived[m.id] = (nextReceived[m.id] ?? 0) + perNamedWorkerBonus;
          nextLastPaid[m.id] = now;
        });

        const ownerEntry: PayrollRecordEntry = {
          id: `exp_owner_${now}_${Math.random().toString(36).slice(2, 6)}`,
          personId: 'kas_bpa',
          personName: 'Setoran Owner (Saya)',
          amount: ownerNetDeposit,
          kind: 'topup',
          note: `Setoran Bersih Ekspor Luar Negeri (${destination}) · ${summaryName}`,
          timestamp: now + 1,
        };
        const payrollEntry: PayrollRecordEntry = {
          id: `exp_gaji_${now}_${Math.random().toString(36).slice(2, 6)}`,
          personId: 'pabrik_shift_all',
          personName: '100 Karyawan Pabrik BPA',
          amount: autoPayrollAmount,
          kind: 'gaji',
          note: `Gaji Otomatis 100 Karyawan dari Ekspor (${destination})`,
          timestamp: now,
        };

        return {
          ...prev,
          kasSaldo: nextKas,
          totalSpent: prev.totalSpent + autoPayrollAmount,
          paidCountById: nextCounts,
          totalReceivedById: nextReceived,
          lastPaidAtById: nextLastPaid,
          history: [ownerEntry, payrollEntry, ...prev.history].slice(0, 30),
        };
      });

      setExportStats((prev) => ({
        totalContainersExported: prev.totalContainersExported + ordersToPay.length,
        totalOwnerNetProfit: prev.totalOwnerNetProfit + ownerNetDeposit,
        totalAutoPayrollPaid: prev.totalAutoPayrollPaid + autoPayrollAmount,
        lastDestination: destination,
      }));

      soundEngine.init();
      soundEngine.playClickSound(1040);
      factoryRoster.slice(0, 12).forEach((m) => {
        sceneHandlesRef.current?.triggerPersonPaidReaction(m.id);
      });

      setPickupToast(
        `🌏 EKSPOR LUAR NEGERI LUNAS (${destination})! Setoran Bersih Anda: +${formatRupiah(
          ownerNetDeposit
        )} | Gaji Otomatis 100 Karyawan: ${formatRupiah(autoPayrollAmount)} LUNAS!`
      );
      window.setTimeout(() => {
        setPickupToast((prev) => (prev && prev.includes(destination) ? null : prev));
      }, 5200);
    },
    []
  );

  const handleDispatchPickupNow = useCallback(
    (orderId?: string) => {
      const now = Date.now();
      const shiftStr =
        activeFactoryShift === 'all' ? 'Lembur 3 Sif' : `Shift ${activeFactoryShift}`;
      let completedOrders: FactoryPickupOrder[] = [];
      setFactoryState((prev) => {
        const pending = prev.pendingPickups ?? [];
        const targets = orderId ? pending.filter((o) => o.id === orderId) : pending;
        if (targets.length === 0) return prev;
        completedOrders = targets;
        const remaining = orderId ? pending.filter((o) => o.id !== orderId) : [];
        const totalRevenueAdd = targets.reduce((s, o) => s + o.totalPrice, 0);
        const newLogs: FactoryLogEntry[] = targets.map((o, idx) => ({
          id: `fac_sold_${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          productId: o.productId,
          productName: `${o.productName} (${o.buyerName})`,
          shiftLabel: shiftStr,
          action: 'sold',
          amount: o.totalPrice,
          timestamp: now + idx,
        }));
        return {
          ...prev,
          pendingPickups: remaining,
          totalSoldRevenue: prev.totalSoldRevenue + totalRevenueAdd,
          logs: [...newLogs, ...prev.logs].slice(0, 30),
        };
      });
      if (completedOrders.length > 0) {
        settlePickupOrders(completedOrders, 'Kontainer Ekspor 40ft');
      }
    },
    [activeFactoryShift, settlePickupOrders]
  );

  const handleDispatchPickupRef = useRef(handleDispatchPickupNow);
  useEffect(() => {
    handleDispatchPickupRef.current = handleDispatchPickupNow;
  }, [handleDispatchPickupNow]);

  useEffect(() => {
    if ((factoryState.pendingPickups ?? []).length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const shiftStr =
        activeFactoryShift === 'all' ? 'Lembur 3 Sif' : `Shift ${activeFactoryShift}`;
      let readyOrders: FactoryPickupOrder[] = [];
      setFactoryState((prev) => {
        const pending = prev.pendingPickups ?? [];
        if (pending.length === 0) return prev;
        const nextPending: FactoryPickupOrder[] = [];
        const paidNow: FactoryPickupOrder[] = [];
        for (const ord of pending) {
          const ageMs = now - ord.createdAt;
          if (ageMs >= 6400) {
            paidNow.push(ord);
          } else if (ageMs >= 4400) {
            nextPending.push(
              ord.status === 'departing' ? ord : { ...ord, status: 'departing' }
            );
          } else if (ageMs >= 2000) {
            nextPending.push(
              ord.status === 'loading' ? ord : { ...ord, status: 'loading' }
            );
          } else {
            nextPending.push(ord);
          }
        }
        readyOrders = paidNow;
        if (paidNow.length === 0) {
          const changed = nextPending.some((o, i) => o !== pending[i]);
          return changed ? { ...prev, pendingPickups: nextPending } : prev;
        }
        const paidTotal = paidNow.reduce((s, o) => s + o.totalPrice, 0);
        const soldLogs: FactoryLogEntry[] = paidNow.map((o, idx) => ({
          id: `fac_trk_${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          productId: o.productId,
          productName: `${o.productName} (${o.buyerName})`,
          shiftLabel: shiftStr,
          action: 'sold',
          amount: o.totalPrice,
          timestamp: now + idx,
        }));
        return {
          ...prev,
          pendingPickups: nextPending,
          totalSoldRevenue: prev.totalSoldRevenue + paidTotal,
          logs: [...soldLogs, ...prev.logs].slice(0, 30),
        };
      });
      if (readyOrders.length > 0) {
        settlePickupOrders(readyOrders, 'Kontainer Ekspor 40ft');
      }
    }, 900);
    return () => window.clearInterval(timer);
  }, [factoryState.pendingPickups, activeFactoryShift, settlePickupOrders]);

  const handleSellStockUnit = useCallback(
    (productId: FactoryProductId) => {
      const spec = FACTORY_PRODUCT_BY_ID[productId];
      if (!spec) return;
      let queued = false;
      const now = Date.now();
      const shiftStr = activeFactoryShift === 'all' ? 'Lembur 3 Sif' : `Shift ${activeFactoryShift}`;
      const buyerName =
        FACTORY_BUYER_NAMES[Math.floor(Math.random() * FACTORY_BUYER_NAMES.length)];
      const exportPrice = Math.round(spec.sellPrice * 1.4);
      setFactoryState((prev) => {
        const curStock = prev.stockByProduct[productId] ?? 0;
        if (curStock <= 0) return prev;
        queued = true;
        const order: FactoryPickupOrder = {
          id: `ord_${now}_${Math.random().toString(36).slice(2, 6)}`,
          productId: spec.id,
          productName: spec.name,
          qty: 1,
          totalPrice: exportPrice,
          status: 'waiting_truck',
          buyerName,
          createdAt: now,
        };
        const entry: FactoryLogEntry = {
          id: `fac_ord_${now}_${Math.random().toString(36).slice(2, 6)}`,
          productId: spec.id,
          productName: `${spec.name} (${buyerName})`,
          shiftLabel: shiftStr,
          action: 'pickup_queued',
          amount: exportPrice,
          timestamp: now,
        };
        return {
          ...prev,
          stockByProduct: {
            ...prev.stockByProduct,
            [productId]: curStock - 1,
          },
          pendingPickups: [...(prev.pendingPickups ?? []), order].slice(-16),
          logs: [entry, ...prev.logs].slice(0, 30),
        };
      });
      if (queued) {
        soundEngine.init();
        soundEngine.playClickSound(820);
        setPickupToast(
          `Tim Angkut memuat ${spec.name} ke Truk Kontainer 40ft tujuan ${buyerName} (${formatRupiah(
            exportPrice
          )})...`
        );
        window.setTimeout(() => {
          setPickupToast((prev) => (prev && prev.includes(spec.name) ? null : prev));
        }, 3600);
      }
    },
    [activeFactoryShift]
  );

  const handleWarpToExportTruck = useCallback(() => {
    soundEngine.init();
    soundEngine.playClickSound(660);
    setIsDrivingTruck(false);
    playerRef.current.targetPos.set(29.8, 1.62, -1.8);
    playerRef.current.targetYaw = Math.atan2(29.8 - 27.8, -1.8 - -6.0);
    playerRef.current.targetPitch = -0.05;
    setFactoryOpen(false);
  }, []);

  const handlePerformWorkshopService = useCallback(
    (
      target: WorkshopTargetItem,
      action: { id: string; label: string; restoreAmount: number; fullRestore?: boolean }
    ) => {
      const nextHealth = action.fullRestore
        ? 100
        : Math.min(100, Math.round(target.health + action.restoreAmount));
      const nextFault = nextHealth >= 92 ? null : target.fault;

      setEquipmentHealthMap((prev) => ({
        ...prev,
        [target.id]: {
          health: nextHealth,
          fault: nextFault,
          lastServicedAt: Date.now(),
        },
      }));

      if (target.sourceType === 'rack' && target.rackUnitId) {
        const uId = target.rackUnitId;
        setRackUnits((prev) => {
          const next = prev.map((u) =>
            u.id === uId
              ? {
                  ...u,
                  power: true,
                  protect: false,
                  clip: false,
                  tempC: action.fullRestore ? 32.5 : Math.max(32.5, Math.round((u.tempC - 10) * 10) / 10),
                }
              : u
          );
          soundEngine.serviceRackUnit(uId, next);
          return next;
        });
        if (uId === 'avr_top') {
          setPowerGrid((prev) => ({ ...prev, mcbTripped: false, protectCount: 0 }));
        }
      } else if (target.sourceType === 'box' && target.boxId) {
        const bId = target.boxId;
        setSpeakerBoxes((prev) =>
          prev.map((b) =>
            b.id === bId
              ? {
                  ...b,
                  health: nextHealth,
                  serviceFault: nextFault ?? undefined,
                  powerOn:
                    b.type === 'power_genset' ||
                    b.type === 'power_distro' ||
                    b.type.startsWith('amp_')
                      ? true
                      : b.powerOn,
                }
              : b
          )
        );
        if (bId.includes('crest_9200')) {
          setRackUnits((prev) => {
            const next = prev.map((u) =>
              u.id === 'amp_midhigh' ? { ...u, power: true, protect: false, clip: false, tempC: 33 } : u
            );
            soundEngine.serviceRackUnit('amp_midhigh', next);
            return next;
          });
        } else if (bId.includes('5002vz') || bId.includes('5000vz')) {
          setRackUnits((prev) => {
            const next = prev.map((u) =>
              u.id === 'amp_sub' ? { ...u, power: true, protect: false, clip: false, tempC: 33 } : u
            );
            soundEngine.serviceRackUnit('amp_sub', next);
            return next;
          });
        } else if (bId.includes('3600vz') || bId.includes('2400')) {
          setRackUnits((prev) => {
            const next = prev.map((u) =>
              u.id === 'amp_mon' ? { ...u, power: true, protect: false, clip: false, tempC: 33 } : u
            );
            soundEngine.serviceRackUnit('amp_mon', next);
            return next;
          });
        } else if (bId.includes('genset') || bId.includes('distro')) {
          setRackUnits((prev) => {
            const next = prev.map((u) =>
              u.id === 'avr_top' ? { ...u, power: true, protect: false, clip: false, tempC: 33 } : u
            );
            soundEngine.serviceRackUnit('avr_top', next);
            return next;
          });
          setPowerGrid((prev) => ({ ...prev, mcbTripped: false }));
        }
      } else if (target.sourceType === 'cable' && target.cableId) {
        const cId = target.cableId;
        setCables((prev) =>
          prev.map((c) =>
            c.id === cId
              ? { ...c, connected: true, pickedUp: false, unpluggedEnd: undefined, looseEndPos: undefined }
              : c
          )
        );
      } else if (target.sourceType === 'mixer' && action.fullRestore) {
        setCables((prev) =>
          prev.map((c) =>
            c.connected
              ? c
              : { ...c, connected: true, pickedUp: false, unpluggedEnd: undefined, looseEndPos: undefined }
          )
        );
      }

      setServiceLogs((prev) => [
        {
          id: `srv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          targetId: target.id,
          targetName: target.name,
          category: target.category,
          actionLabel: action.label,
          beforeHealth: target.health,
          afterHealth: nextHealth,
          timestamp: Date.now(),
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const handleServiceAllFaulty = useCallback(
    (targets: WorkshopTargetItem[]) => {
      const now = Date.now();
      setEquipmentHealthMap((prev) => {
        const next = { ...prev };
        targets.forEach((t) => {
          next[t.id] = { health: 100, fault: null, lastServicedAt: now };
        });
        return next;
      });
      setRackUnits((prev) => {
        const next = prev.map((u) => ({
          ...u,
          power: true,
          protect: false,
          clip: false,
          tempC: 32.5,
        }));
        soundEngine.resetMcbBreaker(next);
        next.forEach((u) => soundEngine.serviceRackUnit(u.id, next));
        return next;
      });
      setSpeakerBoxes((prev) =>
        prev.map((b) => ({
          ...b,
          health: 100,
          serviceFault: undefined,
        }))
      );
      setCables((prev) =>
        prev.map((c) =>
          c.connected
            ? c
            : { ...c, connected: true, pickedUp: false, unpluggedEnd: undefined, looseEndPos: undefined }
        )
      );
      setPowerGrid((prev) => ({ ...prev, mcbTripped: false, protectCount: 0, overloadWarning: false }));
      setServiceLogs((prev) => [
        {
          id: `srv_all_${now}`,
          targetId: 'all',
          targetName: `${targets.length} Unit Audio & Power`,
          category: 'power',
          actionLabel: 'Servis Total Bengkel Gudang BPA',
          beforeHealth: Math.min(...targets.map((t) => t.health)),
          afterHealth: 100,
          timestamp: now,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const handleSimulateWorkshopFault = useCallback((target: WorkshopTargetItem) => {
    const faultMsg =
      target.category === 'power'
        ? 'Overheat 89°C & Thermal Protect Aktif'
        : target.category === 'speaker'
        ? 'Spul 18" serak / Soket Speakon kendor'
        : target.category === 'genset'
        ? 'Tegangan AVR drop & filter solar kotor'
        : 'Koneksi XLR/Fader kresek & kabel putus';

    setEquipmentHealthMap((prev) => ({
      ...prev,
      [target.id]: {
        health: 38,
        fault: faultMsg,
        lastServicedAt: prev[target.id]?.lastServicedAt,
      },
    }));

    if (target.sourceType === 'rack' && target.rackUnitId) {
      const uId = target.rackUnitId;
      setRackUnits((prev) => {
        const next = prev.map((u) =>
          u.id === uId ? { ...u, protect: true, clip: true, tempC: 89.5 } : u
        );
        soundEngine.triggerAmpTestFault(uId, next);
        return next;
      });
    } else if (target.sourceType === 'box' && target.boxId) {
      const bId = target.boxId;
      setSpeakerBoxes((prev) =>
        prev.map((b) =>
          b.id === bId ? { ...b, health: 38, serviceFault: faultMsg } : b
        )
      );
      soundEngine.playMcbTripSound(320);
    } else if (target.sourceType === 'cable' && target.cableId) {
      const cId = target.cableId;
      setCables((prev) =>
        prev.map((c) => (c.id === cId ? { ...c, connected: false } : c))
      );
      soundEngine.playMcbTripSound(280);
    } else {
      soundEngine.playMcbTripSound(300);
    }
  }, []);

  const handleUpdateAudioFx = useCallback((patch: Partial<AudioEffectsState>) => {
    setAudioFx((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateDspState = useCallback((patch: Partial<DspCrossoverState>) => {
    setDspState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleGensetPower = useCallback(() => {
    soundEngine.init();
    const curBoxes = stateRef.current.speakerBoxes;
    const gensets = curBoxes.filter((b) => b.type === 'power_genset');
    const currentlyOn = gensets.length === 0 || gensets.some((b) => b.powerOn !== false);
    const nextPower = !currentlyOn;
    soundEngine.playClickSound(nextPower ? 580 : 320);
    setSpeakerBoxes((prev) =>
      prev.map((b) => (b.type === 'power_genset' ? { ...b, powerOn: nextPower } : b))
    );
    handleUpdateRackUnit('avr_top', { power: nextPower });
  }, [handleUpdateRackUnit]);

  const handleToggleGensetAudio = useCallback(() => {
    soundEngine.init();
    setGensetAudioEnabled((prev) => {
      const next = !prev;
      soundEngine.setGensetAudioEnabled(next);
      soundEngine.playClickSound(next ? 620 : 400);
      return next;
    });
  }, []);

  const handleToggleAmbientAudio = useCallback(() => {
    soundEngine.init();
    setAmbientAudioEnabled((prev) => {
      const next = !prev;
      soundEngine.setAmbientAudioEnabled(next);
      soundEngine.playClickSound(next ? 640 : 390);
      return next;
    });
  }, []);

  const handleToggleGudangDoor = useCallback(() => {
    soundEngine.init();
    setGudangDoorOpen((prev) => {
      const next = !prev;
      soundEngine.playRollerDoorSound(next);
      soundEngine.setRoomDoorStates(stateRef.current.studioDoorOpen, next);
      sceneHandlesRef.current?.setGudangDoorOpen(next);
      shadowDirtyRef.current = true;
      return next;
    });
  }, []);

  const handleToggleStudioDoor = useCallback(() => {
    soundEngine.init();
    setStudioDoorOpen((prev) => {
      const next = !prev;
      soundEngine.playRollerDoorSound(next);
      soundEngine.setRoomDoorStates(next, stateRef.current.gudangDoorOpen);
      sceneHandlesRef.current?.setStudioDoorOpen(next);
      shadowDirtyRef.current = true;
      return next;
    });
  }, []);


  const handleToggleCable = useCallback((id: string, plugEnd?: 'source' | 'dest') => {
    soundEngine.playClickSound(440);
    setCables((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextConnected = !c.connected;
        return {
          ...c,
          connected: nextConnected,
          unpluggedEnd: nextConnected ? undefined : (plugEnd ?? c.unpluggedEnd ?? 'dest'),
          looseEndPos: nextConnected ? undefined : c.looseEndPos,
        };
      })
    );
    setHeldCableId((prev) => (prev === id ? null : id));
  }, []);

  // Tukang Sound: Rokok Kretek & Kopi Hitam Actions
  const handlePuffCigarette = useCallback(() => {
    setIsSmoking(true);
    playerRef.current.puffTimer = 1.25;
    soundEngine.playKretekPuffSound();
  }, []);

  const handleToggleSmoking = useCallback(() => {
    setIsSmoking((prev) => {
      const next = !prev;
      if (next) {
        playerRef.current.puffTimer = 1.1;
        soundEngine.playKretekPuffSound();
      } else {
        soundEngine.playClickSound(420);
      }
      return next;
    });
  }, []);

  const handleSipCoffee = useCallback(() => {
    soundEngine.playCoffeeSipSound();
    setLifeSim((prev) => ({
      ...prev,
      energy: Math.min(100, prev.energy + 16),
      thirst: Math.min(100, prev.thirst + 18),
    }));
    showNoticeToast('Sruput Kopi Hitam hangat · Energi +16%, Haus +18%');
  }, [showNoticeToast]);

  // Truck Driving Controls
  const handleTruckHorn = useCallback(() => {
    soundEngine.playTruckHornSound();
  }, []);

  const handleToggleDriveTruck = useCallback(() => {
    const currentlyDriving = stateRef.current.isDrivingTruck;
    if (currentlyDriving) {
      // Exit truck driving mode & place operator beside the truck cab
      soundEngine.playClickSound(480);
      const targetId = drivenTruckIdRef.current;
      const truck =
        (targetId ? stateRef.current.speakerBoxes.find((b) => b.id === targetId) : null) ??
        stateRef.current.speakerBoxes.find((b) => b.type === 'sound_truck');
      if (truck) {
        const p = playerRef.current;
        p.pos.set(truck.position[0] + 2.2, 1.56, truck.position[2] + 1.2);
        p.targetPos.copy(p.pos);
        p.yaw = 0;
        p.targetYaw = 0;
        p.pitch = -0.08;
        p.targetPitch = -0.08;
        p.truckSpeed = 0;
        p.driveThrottleBtn = 0;
        p.driveSteerBtn = 0;
        // Persist updated truck & cargo box positions into React state
        const liveById = new Map(stateRef.current.speakerBoxes.map((b) => [b.id, b]));
        setSpeakerBoxes((prev) =>
          syncLoadedCargoPositions(
            prev.map((b) => {
              const live = liveById.get(b.id);
              if (b.id === truck.id || (live && b.loadedOnTruckId === truck.id)) {
                return {
                  ...b,
                  position: [...(live?.position ?? b.position)] as [number, number, number],
                  rotationY: live?.rotationY ?? b.rotationY,
                };
              }
              return b;
            })
          )
        );
      }
      drivenTruckIdRef.current = null;
      setIsDrivingTruck(false);
    } else {
      const busyTruckIds = new Set(activeRentalJobsRef.current.map((j) => j.assignedTruckId));
      const allTrucks = stateRef.current.speakerBoxes.filter((b) => b.type === 'sound_truck');
      const selectedIdle =
        stateRef.current.selectedBoxId &&
        allTrucks.find(
          (t) => t.id === stateRef.current.selectedBoxId && !busyTruckIds.has(t.id)
        );
      let truck = selectedIdle ?? allTrucks.find((t) => !busyTruckIds.has(t.id));

      if (!truck && allTrucks.length > 0) {
        soundEngine.playClickSound(420);
        showNoticeToast(
          'Semua 4 Truk BPA sedang keluar job! Tunggu 1 armada kembali ke Gudang.',
          2800
        );
        return;
      }
      if (!truck) {
        const newTruck: SpeakerBoxItem = {
          id: `box_truck_${Date.now()}`,
          type: 'sound_truck',
          name: 'Truk Sound System [BPA BANGTO PRO AUDIO] Canter Terpal',
          side: 'left',
          position: [-19.35, 0.0, -8.8],
          rotationY: -Math.PI / 2,
          dimensions: [2.35, 2.85, 5.8],
        };
        setSpeakerBoxes((prev) => [...prev, newTruck]);
        truck = newTruck;
      }
      drivenTruckIdRef.current = truck.id;
      setSelectedBoxId(null);
      carriedRigRef.current = null;
      setCarriedBoxId(null);
      playerRef.current.truckSpeed = 0;
      playerRef.current.driveThrottleBtn = 0;
      playerRef.current.driveSteerBtn = 0;
      soundEngine.playTruckHornSound();
      setIsDrivingTruck(true);
    }
  }, [showNoticeToast]);

  // Speaker Box Manipulation Handlers (Move, Rotate, Duplicate, Delete, Add, Reset, Truck Cargo)
  const handleToggleTruckTarp = useCallback((truckId?: string) => {
    soundEngine.playClickSound(540);
    setSpeakerBoxes((prev) => {
      const target =
        (truckId ? prev.find((b) => b.id === truckId && b.type === 'sound_truck') : null) ??
        prev.find((b) => b.type === 'sound_truck');
      if (!target) return prev;
      return prev.map((b) => (b.id === target.id ? { ...b, tarpOpen: !b.tarpOpen } : b));
    });
  }, []);

  const handleToggleTruckRearDoor = useCallback((truckId?: string) => {
    setSpeakerBoxes((prev) => {
      const target =
        (truckId ? prev.find((b) => b.id === truckId && b.type === 'sound_truck') : null) ??
        prev.find((b) => b.type === 'sound_truck');
      if (!target) return prev;
      const nextOpen = !target.rearDoorOpen;
      soundEngine.playClickSound(nextOpen ? 420 : 580);
      return prev.map((b) => (b.id === target.id ? { ...b, rearDoorOpen: nextOpen } : b));
    });
  }, []);

  const dropCarriedBoxesAtPlayerFront = useCallback(() => {
    const rig = carriedRigRef.current;
    if (!rig) {
      setCarriedBoxId(null);
      return;
    }
    const p = playerRef.current;
    const carryDist = 1.55;
    const dropX = THREE.MathUtils.clamp(
      p.pos.x - Math.sin(p.yaw) * carryDist,
      -50.6,
      21.5
    );
    const dropZ = THREE.MathUtils.clamp(
      p.pos.z - Math.cos(p.yaw) * carryDist,
      -15.5,
      18.0
    );
    const dYaw = p.yaw - rig.pickupYaw;
    const cosD = Math.cos(dYaw);
    const sinD = Math.sin(dYaw);
    const memberById = new Map(rig.members.map((m) => [m.id, m]));
    const floorY = getSurfaceFloorY(dropX, dropZ, p.pos.y - 1.56);
    carriedRigRef.current = null;
    setCarriedBoxId(null);
    soundEngine.playClickSound(480);
    setSpeakerBoxes((prev) =>
      prev.map((b) => {
        const m = memberById.get(b.id);
        if (!m) return b;
        const rx = m.dx * cosD + m.dz * sinD;
        const rz = -m.dx * sinD + m.dz * cosD;
        return {
          ...b,
          loadedOnTruckId: undefined,
          loadedOffset: undefined,
          position: [
            THREE.MathUtils.clamp(dropX + rx, -40.8, 22.0),
            THREE.MathUtils.clamp(floorY + m.dy, 0, 6.5),
            THREE.MathUtils.clamp(dropZ + rz, -15.5, 18.0),
          ] as [number, number, number],
          rotationY: m.rotY + dYaw,
        };
      })
    );
  }, []);

  const handleToggleCarryBox = useCallback(() => {
    if (carriedRigRef.current || stateRef.current.carriedBoxId) {
      dropCarriedBoxesAtPlayerFront();
      return;
    }
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    const boxes = stateRef.current.speakerBoxes;
    const anchor = boxes.find((b) => b.id === id);
    if (!anchor || anchor.type === 'sound_truck') return;
    const whole = stateRef.current.moveWholeRack;
    const members = boxes.filter((b) => isSameSelectedRack(b, anchor, whole));
    const minY = Math.min(...members.map((m) => m.position[1]));
    carriedRigRef.current = {
      anchorId: anchor.id,
      pickupYaw: playerRef.current.yaw,
      members: members.map((m) => ({
        id: m.id,
        dx: m.position[0] - anchor.position[0],
        dy: m.position[1] - minY,
        dz: m.position[2] - anchor.position[2],
        rotY: m.rotationY,
      })),
    };
    soundEngine.playClickSound(760);
    if (anchor.loadedOnTruckId) {
      const carriedIds = new Set(members.map((m) => m.id));
      setSpeakerBoxes((prev) =>
        prev.map((b) =>
          carriedIds.has(b.id)
            ? { ...b, loadedOnTruckId: undefined, loadedOffset: undefined }
            : b
        )
      );
    }
    setCarriedBoxId(anchor.id);
  }, [dropCarriedBoxesAtPlayerFront]);

  const handleSelectBoxSafe = useCallback(
    (id: string | null) => {
      if (carriedRigRef.current && id !== carriedRigRef.current.anchorId) {
        dropCarriedBoxesAtPlayerFront();
      }
      setSelectedBoxId(id);
    },
    [dropCarriedBoxesAtPlayerFront]
  );

  const handleLoadBoxToTruck = useCallback(() => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    carriedRigRef.current = null;
    setCarriedBoxId(null);
    soundEngine.playClickSound(720);
    const whole = stateRef.current.moveWholeRack;
    setSpeakerBoxes((prev) => {
      const anchor = prev.find((b) => b.id === id);
      if (!anchor || anchor.type === 'sound_truck') return prev;
      let truck = prev.find((b) => b.type === 'sound_truck');
      let baseList = prev;
      if (!truck) {
        truck = {
          id: `box_truck_${Date.now()}`,
          type: 'sound_truck',
          name: 'Truk Sound System [BPA BANGTO PRO AUDIO] Canter Terpal',
          side: 'left',
          position: [-19.35, 0.0, -8.8],
          rotationY: -Math.PI / 2,
          dimensions: [2.35, 2.85, 5.8],
          tarpOpen: true,
        };
        baseList = [...prev, truck];
      }
      const truckRef = truck;
      if (anchor.type === 'power_genset') {
        let trailerCount = baseList.filter(
          (b) => b.loadedOnTruckId === truckRef.id && b.type === 'power_genset'
        ).length;
        return baseList.map((b) => {
          if (!isSameSelectedRack(b, anchor, whole)) return b;
          const offset = computeGensetTrailerOffset(trailerCount++, truckRef.dimensions);
          const tf = computeCargoWorldTransform(truckRef, offset);
          return {
            ...b,
            loadedOnTruckId: truckRef.id,
            loadedOffset: offset,
            position: tf.position,
            rotationY: tf.rotationY,
          };
        });
      }
      const scaleW = truckRef.dimensions[0] / 2.35;
      const scaleH = truckRef.dimensions[1] / 2.85;
      const scaleD = truckRef.dimensions[2] / 5.8;
      const existingCargoCount = baseList.filter(
        (b) => b.loadedOnTruckId === truckRef.id && b.type !== 'power_genset'
      ).length;
      const members = baseList.filter((b) => isSameSelectedRack(b, anchor, whole));
      const baseAnchorY = Math.min(...members.map((m) => m.position[1]));

      const col = existingCargoCount % 2;
      const row = Math.floor((existingCargoCount % 6) / 2);
      const layer = Math.floor(existingCargoCount / 6);
      const slotX = (col === 0 ? -0.48 : 0.48) * scaleW;
      const slotZ = (0.35 - row * 1.15) * scaleD;
      const slotY = (0.76 + layer * 0.95) * scaleH;

      const updated = baseList.map((b) => {
        if (b.id === truckRef.id) {
          return { ...b, tarpOpen: true, rearDoorOpen: true };
        }
        if (!isSameSelectedRack(b, anchor, whole)) return b;
        const dx = b.position[0] - anchor.position[0];
        const dy = b.position[1] - baseAnchorY;
        const dz = b.position[2] - anchor.position[2];
        const offset: [number, number, number] = [
          slotX + THREE.MathUtils.clamp(dx, -0.45, 0.45),
          slotY + dy,
          slotZ + THREE.MathUtils.clamp(dz, -0.45, 0.45),
        ];
        const tf = computeCargoWorldTransform(truckRef, offset);
        return {
          ...b,
          loadedOnTruckId: truckRef.id,
          loadedOffset: offset,
          position: tf.position,
          rotationY: tf.rotationY,
        };
      });
      return updated;
    });
  }, []);

  const handleUnloadBoxFromTruck = useCallback(() => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    soundEngine.playClickSound(600);
    const whole = stateRef.current.moveWholeRack;
    setSpeakerBoxes((prev) => {
      const anchor = prev.find((b) => b.id === id);
      if (!anchor || !anchor.loadedOnTruckId) return prev;
      const truck = prev.find((b) => b.id === anchor.loadedOnTruckId);
      const dropOriginX = truck ? truck.position[0] + Math.cos(truck.rotationY) * 2.15 : anchor.position[0] + 2.0;
      const dropOriginZ = truck ? truck.position[2] - Math.sin(truck.rotationY) * 2.15 : anchor.position[2];
      const members = prev.filter((b) => isSameSelectedRack(b, anchor, whole));
      const baseY = Math.min(...members.map((m) => m.position[1]));
      return prev.map((b) => {
        if (!isSameSelectedRack(b, anchor, whole)) return b;
        const wx = THREE.MathUtils.clamp(dropOriginX + (b.position[0] - anchor.position[0]), -44.0, 82.0);
        const wz = THREE.MathUtils.clamp(dropOriginZ + (b.position[2] - anchor.position[2]), -17.5, 18.5);
        return {
          ...b,
          loadedOnTruckId: undefined,
          loadedOffset: undefined,
          position: [
            wx,
            getSurfaceFloorY(wx, wz, 0) + (b.position[1] - baseY),
            wz,
          ] as [number, number, number],
        };
      });
    });
  }, []);

  const handleUnloadAllFromTruck = useCallback((truckId?: string) => {
    soundEngine.playClickSound(560);
    setSpeakerBoxes((prev) => {
      const truck =
        (truckId ? prev.find((b) => b.id === truckId && b.type === 'sound_truck') : null) ??
        prev.find((b) => b.type === 'sound_truck');
      if (!truck) return prev;
      let idx = 0;
      return prev.map((b) => {
        if (b.loadedOnTruckId !== truck.id) return b;
        const sideOffset = 2.15 + Math.floor(idx / 3) * 1.35;
        const alongOffset = ((idx % 3) - 1) * 1.45;
        idx++;
        const sinR = Math.sin(truck.rotationY);
        const cosR = Math.cos(truck.rotationY);
        const wx = THREE.MathUtils.clamp(
          truck.position[0] + sideOffset * cosR + alongOffset * sinR,
          -44.0,
          82.0
        );
        const wz = THREE.MathUtils.clamp(
          truck.position[2] - sideOffset * sinR + alongOffset * cosR,
          -17.5,
          18.5
        );
        return {
          ...b,
          loadedOnTruckId: undefined,
          loadedOffset: undefined,
          position: [wx, getSurfaceFloorY(wx, wz, 0), wz] as [number, number, number],
        };
      });
    });
  }, []);

  const handleMoveSelectedBox = useCallback((dx: number, dy: number, dz: number) => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    soundEngine.playClickSound(600);
    const whole = stateRef.current.moveWholeRack;
    setSpeakerBoxes((prev) => {
      const anchor = prev.find((b) => b.id === id);
      if (!anchor) return prev;
      const moved = prev.map((b) =>
        isSameSelectedRack(b, anchor, whole)
          ? {
              ...b,
              position: [
                THREE.MathUtils.clamp(b.position[0] + dx, -44.0, 82.0),
                THREE.MathUtils.clamp(b.position[1] + dy, 0, 12.5),
                THREE.MathUtils.clamp(b.position[2] + dz, -17.5, 18.5),
              ] as [number, number, number],
            }
          : b
      );
      return anchor.type === 'sound_truck' ? syncLoadedCargoPositions(moved) : moved;
    });
  }, []);

  const handleRotateSelectedBox = useCallback(() => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    soundEngine.playClickSound(660);
    const step = Math.PI / 4; // 45 deg
    const whole = stateRef.current.moveWholeRack;
    setSpeakerBoxes((prev) => {
      const anchor = prev.find((b) => b.id === id);
      if (!anchor) return prev;
      const nearest = Math.round(anchor.rotationY / step) * step;
      const offGrid = Math.abs(anchor.rotationY - nearest) > 0.04;
      const nextRaw = offGrid ? nearest : nearest + step;
      const twoPi = Math.PI * 2;
      const normalized = ((nextRaw % twoPi) + twoPi) % twoPi;
      const cleanAngle =
        Math.abs(normalized) < 0.01 || Math.abs(normalized - twoPi) < 0.01 ? 0 : normalized;
      const dAngle = cleanAngle - anchor.rotationY;
      const cosD = Math.cos(dAngle);
      const sinD = Math.sin(dAngle);
      const rotated = prev.map((b) => {
        if (!isSameSelectedRack(b, anchor, whole)) return b;
        const dx = b.position[0] - anchor.position[0];
        const dz = b.position[2] - anchor.position[2];
        const rx = dx * cosD + dz * sinD;
        const rz = -dx * sinD + dz * cosD;
        return {
          ...b,
          position: [
            THREE.MathUtils.clamp(anchor.position[0] + rx, -44.0, 82.0),
            b.position[1],
            THREE.MathUtils.clamp(anchor.position[2] + rz, -17.5, 18.5),
          ] as [number, number, number],
          rotationY: cleanAngle,
        };
      });
      if (carriedRigRef.current && carriedRigRef.current.anchorId === anchor.id) {
        carriedRigRef.current.members = carriedRigRef.current.members.map((m) => {
          const rx = m.dx * cosD + m.dz * sinD;
          const rz = -m.dx * sinD + m.dz * cosD;
          return { ...m, dx: rx, dz: rz, rotY: m.rotY + dAngle };
        });
      }
      return anchor.type === 'sound_truck' ? syncLoadedCargoPositions(rotated) : rotated;
    });
  }, []);

  const handleStraightenSelectedBox = useCallback(() => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    soundEngine.playClickSound(780);
    const whole = stateRef.current.moveWholeRack;
    setSpeakerBoxes((prev) => {
      const anchor = prev.find((b) => b.id === id);
      if (!anchor) return prev;
      const dAngle = -anchor.rotationY;
      const cosD = Math.cos(dAngle);
      const sinD = Math.sin(dAngle);
      const straightened = prev.map((b) => {
        if (!isSameSelectedRack(b, anchor, whole)) return b;
        const dx = b.position[0] - anchor.position[0];
        const dz = b.position[2] - anchor.position[2];
        const rx = dx * cosD + dz * sinD;
        const rz = -dx * sinD + dz * cosD;
        return {
          ...b,
          position: [
            THREE.MathUtils.clamp(anchor.position[0] + rx, -44.0, 82.0),
            b.position[1],
            THREE.MathUtils.clamp(anchor.position[2] + rz, -17.5, 18.5),
          ] as [number, number, number],
          rotationY: 0,
        };
      });
      if (carriedRigRef.current && carriedRigRef.current.anchorId === anchor.id) {
        carriedRigRef.current.members = carriedRigRef.current.members.map((m) => {
          const rx = m.dx * cosD + m.dz * sinD;
          const rz = -m.dx * sinD + m.dz * cosD;
          return { ...m, dx: rx, dz: rz, rotY: 0 };
        });
      }
      return anchor.type === 'sound_truck' ? syncLoadedCargoPositions(straightened) : straightened;
    });
  }, []);

  const handleScaleSelectedBox = useCallback((scaleFactor: number) => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    soundEngine.playClickSound(scaleFactor > 1 ? 710 : 540);
    const whole = stateRef.current.moveWholeRack;
    setSpeakerBoxes((prev) => {
      const anchor = prev.find((b) => b.id === id);
      if (!anchor) return prev;
      const groupBoxes = prev.filter((b) => isSameSelectedRack(b, anchor, whole));
      const baseY = Math.min(...groupBoxes.map((b) => b.position[1]));
      return prev.map((b) => {
        if (!isSameSelectedRack(b, anchor, whole)) return b;
        const nextW = THREE.MathUtils.clamp(b.dimensions[0] * scaleFactor, 0.2, 5.2);
        const nextH = THREE.MathUtils.clamp(b.dimensions[1] * scaleFactor, 0.08, 5.2);
        const nextD = THREE.MathUtils.clamp(b.dimensions[2] * scaleFactor, 0.2, 9.5);
        const relX = b.position[0] - anchor.position[0];
        const relY = b.position[1] - baseY;
        const relZ = b.position[2] - anchor.position[2];
        return {
          ...b,
          position: [
            THREE.MathUtils.clamp(anchor.position[0] + relX * scaleFactor, -44.0, 82.0),
            baseY + relY * scaleFactor,
            THREE.MathUtils.clamp(anchor.position[2] + relZ * scaleFactor, -17.5, 18.5),
          ],
          dimensions: [nextW, nextH, nextD],
        };
      });
    });
  }, []);

  const pushBoxesBackup = useCallback((boxes: SpeakerBoxItem[]) => {
    const stack = loadBackupStack();
    const cloned = boxes.map((b) => ({
      ...b,
      position: [...b.position] as [number, number, number],
      dimensions: [...b.dimensions] as [number, number, number],
    }));
    const nextStack = [...stack, cloned].slice(-12);
    saveBackupStack(nextStack);
    setBackupCount(nextStack.length);
  }, []);

  const handleDuplicateSelectedBox = useCallback(() => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    const orig = stateRef.current.speakerBoxes.find((b) => b.id === id);
    if (!orig) return;
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.playClickSound(740);
    const whole = stateRef.current.moveWholeRack;
    const rackMembers = whole
      ? stateRef.current.speakerBoxes.filter((b) => isSameSelectedRack(b, orig, true))
      : [orig];

    const ts = Date.now();
    if (rackMembers.length > 1) {
      const newRackGroup = `rack_custom_${ts}`;
      const minX = Math.min(...rackMembers.map((m) => m.position[0]));
      const maxX = Math.max(...rackMembers.map((m) => m.position[0]));
      const wideHorizontal = maxX - minX > 1.2;
      const stepX = Math.max(0.64, orig.dimensions[0] + 0.1);
      const dirX = orig.position[0] > 1.8 || orig.position[0] < -35 ? -1 : 1;
      const copies: SpeakerBoxItem[] = rackMembers.map((m, idx) => ({
        ...m,
        id: `box_custom_${ts}_${idx}`,
        name: `${m.name} (Copy)`,
        rackGroup: newRackGroup,
        loadedOnTruckId: undefined,
        loadedOffset: undefined,
        position: [
          wideHorizontal
            ? m.position[0]
            : THREE.MathUtils.clamp(m.position[0] + dirX * stepX, -40.8, 59.5),
          m.position[1],
          wideHorizontal
            ? THREE.MathUtils.clamp(m.position[2] + (m.position[2] > -3 ? -1.1 : 1.1), -15.5, 18.0)
            : m.position[2],
        ],
      }));
      setSpeakerBoxes((prev) => [...prev, ...copies]);
      setSelectedBoxId(copies[0].id);
      return;
    }

    const newId = `box_custom_${ts}`;
    const isIndividualAmp = orig.type.startsWith('amp_');
    const isRackOrDistro =
      orig.type === 'power_amp_rack' ||
      orig.type === 'acc_rack' ||
      orig.type === 'power_distro';
    const stepX =
      orig.type === 'sound_truck'
        ? Math.max(3.3, orig.dimensions[0] + 0.95)
        : isRackOrDistro
        ? Math.max(0.66, orig.dimensions[0] + 0.12)
        : 1.25;
    const nearFohRight = orig.position[0] > 0.5 && orig.position[2] > 7.2;
    const dirX = orig.position[0] < -31 ? 1 : nearFohRight ? 1 : orig.side === 'right' ? -1 : 1;
    const copyPos: [number, number, number] = isIndividualAmp
      ? [
          orig.position[0],
          THREE.MathUtils.clamp(orig.position[1] + orig.dimensions[1], 0, 6.5),
          orig.position[2],
        ]
      : orig.type === 'sound_truck'
      ? [
          THREE.MathUtils.clamp(orig.position[0] + stepX, -28.0, 20.0),
          orig.position[1],
          THREE.MathUtils.clamp(orig.position[2] + (orig.position[2] < -4 ? 0 : -6.6), -14.5, 16.5),
        ]
      : [
          THREE.MathUtils.clamp(orig.position[0] + dirX * stepX, -40.8, 59.5),
          orig.position[1],
          orig.position[2],
        ];
    const copy: SpeakerBoxItem = {
      ...orig,
      id: newId,
      rackGroup: undefined,
      loadedOnTruckId: undefined,
      loadedOffset: undefined,
      name: `${orig.name} (Copy)`,
      position: copyPos,
    };
    setSpeakerBoxes((prev) => [...prev, copy]);
    setSelectedBoxId(newId);
  }, [pushBoxesBackup]);

  const handleDeleteSelectedBox = useCallback(() => {
    const id = stateRef.current.selectedBoxId;
    if (!id) return;
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.playClickSound(360);
    const whole = stateRef.current.moveWholeRack;
    if (carriedRigRef.current && carriedRigRef.current.anchorId === id) {
      carriedRigRef.current = null;
      setCarriedBoxId(null);
    }
    setSpeakerBoxes((prev) => {
      const anchor = prev.find((b) => b.id === id);
      if (!anchor) return prev;
      return prev.filter((b) => !isSameSelectedRack(b, anchor, whole));
    });
    setSelectedBoxId(null);
  }, [pushBoxesBackup]);

  const handleAddSpeakerBox = useCallback(
    (type: SpeakerBoxType, side: 'left' | 'right' | 'stage') => {
      pushBoxesBackup(stateRef.current.speakerBoxes);
      soundEngine.playClickSound(780);
      const newId = `box_added_${Date.now()}`;
      let dims: [number, number, number] = [1.82, 1.56, 0.98];
      let label = 'Box Subwoofer Double 18" 8-Port';
      let pos: [number, number, number] = [side === 'right' ? 7.25 : -7.25, 0, -4.25];

      if (type === 'low_mid') {
        dims = [1.53, 0.68, 0.88];
        label = 'Box Low-Mid Grille';
        pos = [side === 'right' ? 7.25 : -7.25, 1.56, -4.25];
      } else if (type === 'mid_bass_wbin') {
        dims = [1.82, 1.04, 0.94];
        label = 'Box Mid-Bass W-Bin Flare';
        pos = [side === 'right' ? 7.25 : -7.25, 0, -4.25];
      } else if (type === 'high_horn_top') {
        dims = [1.86, 0.98, 0.72];
        label = 'Box Horn Array 6-Box High-Top';
        pos = [side === 'right' ? 7.25 : -7.25, 1.56, -4.25];
      } else if (type === 'bpa_line_array_sub') {
        dims = [1.15, 0.56, 0.9];
        label = 'Line Array Sub Dual 18" [BPA]';
        pos = [-34.2, 0.16, -6.5];
      } else if (type === 'bpa_line_array_top') {
        dims = [1.12, 0.34, 0.56];
        label = 'Line Array Top Module [BPA]';
        pos = [-34.2, 0.16, -5.6];
      } else if (type === 'dnb_sub') {
        dims = [1.18, 0.62, 0.96];
        label = 'd&b audiotechnik SL-SUB Dual 21" [BPA]';
        pos = [-35.75, 0.16, -6.05];
      } else if (type === 'dnb_line_array') {
        dims = [1.14, 0.36, 0.58];
        label = 'd&b audiotechnik GSL8 Line Array [BPA]';
        pos = [-35.65, 1.42, -6.05];
      } else if (type === 'dnb_amp_rack') {
        dims = [0.64, 1.05, 0.68];
        label = 'Rack Touring 3x d&b D80 + DS10 [BPA]';
        pos = [-34.15, 0.16, -6.25];
      } else if (type === 'bpa_peavey_kb300') {
        dims = [0.6, 0.66, 0.38];
        label = 'Ampli Peavey KB300 Horn [BPA]';
        pos = [-33.8, 0.16, -9.2];
      } else if (type === 'bpa_combo_6505') {
        dims = [0.52, 0.54, 0.32];
        label = 'Ampli Peavey 6505+ [BPA]';
        pos = [-34.6, 0.16, -3.2];
      } else if (type === 'bpa_combo_marshall') {
        dims = [0.52, 0.52, 0.32];
        label = 'Ampli Marshall MG100DFX [BPA]';
        pos = [-35.2, 0.16, -3.2];
      } else if (type === 'bpa_combo_laney') {
        dims = [0.46, 0.42, 0.3];
        label = 'Ampli Laney RB2 Bass [BPA]';
        pos = [-35.8, 0.16, -3.2];
      } else if (type === 'bpa_combo_ashley') {
        dims = [0.64, 0.58, 0.36];
        label = 'Ampli Ashley FS-20 [BPA]';
        pos = [-34.6, 0.16, -2.5];
      } else if (type === 'bpa_combo_yamaha') {
        dims = [1.06, 0.58, 0.38];
        label = 'Ampli Yamaha KB300 [BPA]';
        pos = [-35.8, 0.16, -2.5];
      } else if (type === 'bpa_combo_mackie') {
        dims = [0.5, 0.76, 0.4];
        label = 'Speaker Mackie Thump15 [BPA]';
        pos = [-36.8, 0.16, -2.5];
      } else if (type === 'monitor_wedge') {
        dims = [0.52, 0.34, 0.44];
        label = 'Monitor Vokal Depan 15"';
        pos = [0, 1.205, -4.35];
      } else if (type === 'side_fill') {
        dims = [0.76, 1.82, 0.65];
        label = 'Side-Fill [BPA] Lengkap (Top + Sub)';
        pos = [-4.4, 1.205, -5.85];
      } else if (type === 'bpa_top') {
        dims = [0.75, 0.83, 0.62];
        label = 'Box Top [BPA] 2x12" + Horn';
        pos = [-4.4, 1.205, -5.85];
      } else if (type === 'bpa_sub') {
        dims = [0.76, 0.99, 0.65];
        label = 'Box Sub [BPA] Double 18"';
        pos = [-4.4, 1.205, -5.85];
      } else if (type === 'sound_truck') {
        dims = [2.35, 2.85, 5.8];
        label = 'Truk Sound System [BPA BANGTO PRO AUDIO] Canter Terpal';
        pos = [-19.35, 0, -8.8];
      } else if (type === 'power_genset') {
        dims = [1.38, 1.72, 2.75];
        label = 'Genset Silent 150 kVA [BPA POWER]';
        pos = [8.3, 0, 2.0];
      } else if (type === 'power_distro') {
        dims = [0.85, 1.15, 0.72];
        label = 'Panel Distro Listrik 3-Phase & Stabilizer';
        pos = [7.5, 0, -1.2];
      } else if (type === 'flightcase_crew') {
        dims = [1.15, 0.88, 0.72];
        label = 'Hardcase Box Peralatan & Kabel [BPA]';
        pos = [-7.6, 0, -1.2];
      } else if (type === 'tent_pole_cagak') {
        dims = [0.24, 2.38, 0.24];
        label = 'Cagak Tiang Tenda / Menara Rigging';
        pos = [side === 'right' ? 2.4 : -2.4, 0, 7.75];
      } else if (type === 'power_amp_rack') {
        dims = [0.62, 0.72, 0.58];
        label = 'Rak Power Crest Pro 9200 + 4x Crown Macro-Tech';
        pos = [2.3, 0, 8.15];
      } else if (type === 'acc_rack') {
        dims = [0.62, 0.72, 0.56];
        label = 'Rak ACC Techcron AC-802A + Klark Teknik Full';
        pos = [1.5, 0, 8.15];
      } else if (type === 'amp_crest_9200') {
        dims = [0.54, 0.15, 0.5];
        label = 'Power Crest Audio Pro 9200 Series';
        pos = [2.25, 0, 6.95];
      } else if (type === 'amp_crown_2400') {
        dims = [0.54, 0.14, 0.5];
        label = 'Power Crown Macro-Tech 2400';
        pos = [2.25, 0, 6.95];
      } else if (type === 'amp_crown_3600vz') {
        dims = [0.54, 0.16, 0.5];
        label = 'Power Crown Macro-Tech 3600VZ';
        pos = [2.25, 0, 6.95];
      } else if (type === 'amp_crown_5000vz') {
        dims = [0.54, 0.18, 0.52];
        label = 'Power Crown Macro-Tech 5000VZ';
        pos = [2.25, 0, 6.95];
      } else if (type === 'amp_crown_5002vz') {
        dims = [0.54, 0.2, 0.52];
        label = 'Power Crown Macro-Tech 5002VZ';
        pos = [2.25, 0, 6.95];
      } else if (type === 'orkes_kendang_drum') {
        dims = [2.2, 1.38, 1.15];
        label = 'Set Kendang & Drum Koplo BPA';
        pos = [0, 1.465, -8.5];
      } else if (type === 'orkes_korg_pa700') {
        dims = [1.08, 0.88, 0.44];
        label = 'Keyboard KORG Pa700 Arranger';
        const existingPa = stateRef.current.speakerBoxes.filter(
          (b) => b.type === 'orkes_korg_pa700'
        ).length;
        pos =
          existingPa % 2 === 0
            ? [-3.45, 1.205, -5.85]
            : [-2.25, 1.205, -5.55];
      } else if (type === 'orkes_tamborin_simbal') {
        dims = [0.68, 1.18, 0.56];
        label = 'Stand Tamborin & Simbal Meinl';
        pos = [3.85, 1.205, -5.35];
      } else if (type === 'orkes_gitar_sunburst') {
        dims = [0.42, 1.06, 0.36];
        label = 'Gitar Melodi Sunburst Strat';
        pos = [-0.55, 1.205, -5.55];
      } else if (type === 'orkes_gitar_bass') {
        dims = [0.42, 1.16, 0.36];
        label = 'Gitar Bass Hitam 4-Senar';
        pos = [2.75, 1.205, -5.75];
      } else if (type === 'orkes_gitar_merah') {
        dims = [0.42, 1.06, 0.36];
        label = 'Gitar Lead Merah Ibanez';
        pos = [1.35, 1.205, -5.6];
      } else if (type === 'orkes_suling_bag') {
        dims = [0.76, 0.94, 0.46];
        label = 'Tas & Suling Bambu Dangdut';
        pos = [-4.25, 1.205, -5.35];
      } else if (type === 'amp_combo_peavey_kb') {
        dims = [0.58, 0.72, 0.42];
        label = 'Ampli Peavey KB/A Horn';
        pos = [-4.1, 1.205, -7.75];
      } else if (type === 'amp_combo_peavey_6505') {
        dims = [0.55, 0.62, 0.34];
        label = 'Ampli Gitar Peavey 6505+';
        pos = [2.62, 1.205, -7.9];
      } else if (type === 'amp_combo_marshall') {
        dims = [0.56, 0.58, 0.32];
        label = 'Ampli Gitar Marshall MG100DFX';
        pos = [3.28, 1.205, -7.85];
      } else if (type === 'amp_combo_laney_rb2') {
        dims = [0.46, 0.45, 0.32];
        label = 'Ampli Bass Laney RB2';
        pos = [4.58, 1.205, -7.45];
      } else if (type === 'amp_combo_ashley_fs20') {
        dims = [0.58, 0.6, 0.34];
        label = 'Ampli Combo Ashley FS-20';
        pos = [3.96, 1.205, -7.75];
      } else if (type === 'amp_combo_yamaha_kb300') {
        dims = [0.88, 0.62, 0.38];
        label = 'Ampli Keyboard Yamaha KB300';
        pos = [-3.1, 1.205, -7.9];
      } else if (type === 'amp_combo_mackie_thump15') {
        dims = [0.44, 0.72, 0.42];
        label = 'Speaker Aktif Mackie Thump15';
        pos = [1.82, 1.465, -8.2];
      }

      const isOrkesInstrument = type.startsWith('orkes_');
      const isStageComboAmp = type.startsWith('amp_combo_');
      const isGudangBpaGear =
        type === 'bpa_line_array_sub' ||
        type === 'bpa_line_array_top' ||
        type === 'dnb_sub' ||
        type === 'dnb_line_array' ||
        type === 'dnb_amp_rack' ||
        type === 'bpa_peavey_kb300' ||
        type.startsWith('bpa_combo_');
      const isGroundUnit =
        type === 'sound_truck' ||
        type === 'power_genset' ||
        type === 'power_distro' ||
        type === 'flightcase_crew' ||
        type === 'tent_pole_cagak' ||
        type === 'power_amp_rack' ||
        type === 'acc_rack';

      // If another unit is already at that spot, stack speakers or neatly offset ground/stage/gudang gear
      const minClearance = type === 'sound_truck' ? 3.2 : 0.65;
      const existingAtSpot = stateRef.current.speakerBoxes.filter(
        (b) =>
          Math.abs(b.position[0] - pos[0]) < minClearance &&
          Math.abs(b.position[2] - pos[2]) < minClearance
      );
      if (existingAtSpot.length > 0) {
        if (type === 'sound_truck') {
          const truckCount = stateRef.current.speakerBoxes.filter(
            (b) => b.type === 'sound_truck'
          ).length;
          pos[0] = THREE.MathUtils.clamp(-14.5 + (truckCount - 1) * 3.6, -24.0, 16.0);
          pos[2] = -8.8;
        } else if (isOrkesInstrument || isStageComboAmp) {
          const sameCount = stateRef.current.speakerBoxes.filter((b) => b.type === type).length;
          pos[0] = THREE.MathUtils.clamp(pos[0] + ((sameCount % 3) - 1) * 0.78, -4.8, 4.8);
          pos[2] = THREE.MathUtils.clamp(pos[2] + (sameCount % 2 === 0 ? 0.55 : -0.45), -9.3, -4.2);
          pos[1] =
            Math.abs(pos[0]) <= 2.25 && pos[2] >= -9.5 && pos[2] <= -7.55 ? 1.465 : 1.205;
        } else if (isGudangBpaGear || isGroundUnit) {
          pos[0] += side === 'right' ? 1.2 : -1.2;
          pos[2] += 1.0;
        } else {
          const highestTop = Math.max(
            ...existingAtSpot.map((b) => b.position[1] + b.dimensions[1])
          );
          pos[1] = highestTop;
        }
      }

      const initRotY =
        type === 'orkes_korg_pa700'
          ? Math.PI + 0.18
          : type === 'orkes_suling_bag'
          ? 0.32
          : type === 'orkes_tamborin_simbal'
          ? -0.18
          : type === 'orkes_gitar_sunburst'
          ? 0.06
          : type === 'orkes_gitar_merah'
          ? -0.08
          : type === 'orkes_gitar_bass'
          ? -0.14
          : type === 'amp_combo_mackie_thump15'
          ? -0.68
          : type === 'sound_truck'
          ? -Math.PI / 2
          : isGudangBpaGear
          ? Math.PI / 2
          : isStageComboAmp
          ? pos[0] < 0
            ? 0.14
            : -0.12
          : side === 'stage' && type !== 'monitor_wedge' && !isOrkesInstrument
          ? 0.38
          : 0;

      const newBox: SpeakerBoxItem = {
        id: newId,
        type,
        name: label,
        side,
        position: pos,
        rotationY: initRotY,
        dimensions: dims,
      };
      setSpeakerBoxes((prev) => [...prev, newBox]);
      setSelectedBoxId(newId);
    },
    [pushBoxesBackup]
  );

  const handleDeployUnitToArena = useCallback(
    (productId: FactoryProductId) => {
      const spec = FACTORY_PRODUCT_BY_ID[productId];
      if (!spec) return;
      let deployed = false;
      const now = Date.now();
      const shiftStr = activeFactoryShift === 'all' ? 'Lembur 3 Sif' : `Shift ${activeFactoryShift}`;
      setFactoryState((prev) => {
        const curStock = prev.stockByProduct[productId] ?? 0;
        if (curStock <= 0) return prev;
        deployed = true;
        const entry: FactoryLogEntry = {
          id: `fac_dep_${now}_${Math.random().toString(36).slice(2, 6)}`,
          productId: spec.id,
          productName: spec.name,
          shiftLabel: shiftStr,
          action: 'deployed',
          amount: 1,
          timestamp: now,
        };
        return {
          ...prev,
          stockByProduct: {
            ...prev.stockByProduct,
            [productId]: curStock - 1,
          },
          logs: [entry, ...prev.logs].slice(0, 30),
        };
      });
      if (deployed) {
        handleAddSpeakerBox(spec.boxType, spec.side);
      }
    },
    [handleAddSpeakerBox, activeFactoryShift]
  );

  const handleClearOrkesInstruments = useCallback(() => {
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.playClickSound(440);
    setSpeakerBoxes((prev) => prev.filter((b) => !b.type.startsWith('orkes_')));
    setSelectedBoxId((prev) => {
      const target = stateRef.current.speakerBoxes.find((b) => b.id === prev);
      return target && target.type.startsWith('orkes_') ? null : prev;
    });
  }, [pushBoxesBackup]);

  const handleClearStageAmps = useCallback(() => {
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.playClickSound(440);
    setSpeakerBoxes((prev) => prev.filter((b) => !b.type.startsWith('amp_combo_')));
    setSelectedBoxId((prev) => {
      const target = stateRef.current.speakerBoxes.find((b) => b.id === prev);
      return target && target.type.startsWith('amp_combo_') ? null : prev;
    });
  }, [pushBoxesBackup]);

  const handleApplyOrkesPhotoPreset = useCallback(() => {
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.playClickSound(780);
    setSpeakerBoxes((prev) => {
      const nonOrkesStage = prev.filter(
        (b) =>
          !b.type.startsWith('orkes_') &&
          !b.type.startsWith('amp_combo_') &&
          b.id !== 'box_sidefill_l' &&
          b.id !== 'box_sidefill_r' &&
          b.id !== 'box_mon_1' &&
          b.id !== 'box_mon_2' &&
          b.id !== 'box_mon_3' &&
          b.id !== 'box_mon_4'
      );
      const stagePhotoPreset = INITIAL_SPEAKER_BOXES.filter(
        (b) =>
          b.type.startsWith('orkes_') ||
          b.type.startsWith('amp_combo_') ||
          b.id === 'box_sidefill_l' ||
          b.id === 'box_sidefill_r' ||
          b.id === 'box_mon_1' ||
          b.id === 'box_mon_2' ||
          b.id === 'box_mon_3' ||
          b.id === 'box_mon_4'
      );
      return [...nonOrkesStage, ...stagePhotoPreset];
    });
    setSelectedBoxId(null);
  }, [pushBoxesBackup]);

  const handleUpdateDmxState = useCallback((patch: Partial<DmxLightingState>) => {
    soundEngine.init();
    soundEngine.playClickSound(640);
    setDmxState((prev) => ({ ...prev, ...patch }));
  }, []);

  // Sync movable Studio/FOH gear transforms & switches into 3D scene + localStorage
  useEffect(() => {
    try {
      localStorage.setItem('bpa_v20_studio_gear_pos', JSON.stringify(studioGearTransforms));
    } catch {
      // ignore storage quota
    }
    sceneHandlesRef.current?.setStudioGearTransforms(
      studioGearTransforms,
      studioGearMoveMode ? selectedStudioGearId : null
    );
  }, [studioGearTransforms, selectedStudioGearId, studioGearMoveMode]);

  useEffect(() => {
    try {
      localStorage.setItem('bpa_v20_studio_switches', JSON.stringify(studioSwitches));
    } catch {
      // ignore storage quota
    }
    sceneHandlesRef.current?.setStudioSwitches(studioSwitches, dmxState.videotronOn);
  }, [studioSwitches, dmxState.videotronOn]);

  const handleToggleStudioSwitch = useCallback(
    (switchKey: string) => {
      soundEngine.init();
      if (switchKey === 'videotronPower') {
        const nextOn = !stateRef.current.dmxState.videotronOn;
        soundEngine.playClickSound(nextOn ? 720 : 420);
        if (!nextOn && sceneHandlesRef.current?.displays) {
          setStageVideoState(sceneHandlesRef.current.displays.setCustomVideotronPlaying(false));
        }
        setDmxState((prev) => ({ ...prev, videotronOn: nextOn }));
        showNoticeToast(
          nextOn ? 'Layar Videotron Panggung 9×3m: ON' : 'Layar Videotron Panggung 9×3m: OFF'
        );
        return;
      }
      if (switchKey === 'dmxModeCycle') {
        const order: DmxLightingState['mode'][] = ['auto_musik', 'pelangi', 'strobo', 'warm', 'off'];
        setDmxState((prev) => {
          const nextMode = order[(order.indexOf(prev.mode) + 1) % order.length];
          soundEngine.playClickSound(780);
          showNoticeToast(`Mode DMX Lighting: ${nextMode.replace('_', ' ').toUpperCase()}`);
          return { ...prev, mode: nextMode };
        });
        return;
      }
      setStudioSwitches((prev) => {
        const typedKey = switchKey as keyof StudioSwitchesState;
        if (!(typedKey in prev)) return prev;
        const nextVal = !prev[typedKey];
        soundEngine.playClickSound(nextVal ? 740 : 410);
        const labelMap: Record<keyof StudioSwitchesState, string> = {
          workLightsOn: nextVal
            ? 'Lampu Kerja Studio: ON (Terang)'
            : 'Lampu Kerja Studio: OFF (Mode Show Konser Gelap)',
          onAirSignOn: nextVal ? 'Sign ON-AIR Studio: MENYALA' : 'Sign ON-AIR Studio: MATI',
          dmxConsolePowerOn: nextVal ? 'Power Console DMX Lighting: ON' : 'Power Console DMX Lighting: OFF',
          mixerLampOn: nextVal ? 'Lampu Baca Gooseneck Mixer: ON' : 'Lampu Baca Gooseneck Mixer: OFF',
          phantom48vOn: nextVal ? 'Phantom Power +48V Mixer: ON' : 'Phantom Power +48V Mixer: OFF',
          hazeMachineOn: nextVal ? 'Mesin Haze / Asap Panggung: ON' : 'Mesin Haze / Asap Panggung: OFF',
        };
        showNoticeToast(labelMap[typedKey]);
        return { ...prev, [typedKey]: nextVal };
      });
    },
    [showNoticeToast]
  );

  const handleToggleStudioGearMoveMode = useCallback(() => {
    soundEngine.init();
    soundEngine.playClickSound(680);
    setStudioGearMoveMode((prev) => {
      const next = !prev;
      if (next) {
        setSelectedStudioGearId((cur) => cur ?? 'foh_mixer');
        showNoticeToast('Mode Geser Studio AKTIF — Sentuh & seret Mixer, Rak ACC, Laptop, Meja DMX, atau Meja FOH!');
      } else {
        setSelectedStudioGearId(null);
        showNoticeToast('Mode Geser Studio dimatikan · Posisi tersimpan!');
      }
      return next;
    });
  }, [showNoticeToast]);

  const handleRotateStudioGear = useCallback((gearId: StudioGearId, deltaDeg: number) => {
    soundEngine.init();
    soundEngine.playClickSound(720);
    const rad = (deltaDeg * Math.PI) / 180;
    setStudioGearTransforms((prev) => ({
      ...prev,
      [gearId]: {
        ...prev[gearId],
        rotY: prev[gearId].rotY + rad,
      },
    }));
  }, []);

  const handleMoveStudioGear = useCallback((gearId: StudioGearId, dx: number, dz: number) => {
    soundEngine.init();
    soundEngine.playClickSound(690);
    const isTableChild =
      gearId === 'foh_mixer' || gearId === 'foh_acc_rack' || gearId === 'foh_laptop';
    setStudioGearTransforms((prev) => {
      const cur = prev[gearId];
      const nextX = isTableChild
        ? THREE.MathUtils.clamp(cur.x + dx, -2.05, 2.25)
        : THREE.MathUtils.clamp(cur.x + dx, -9.8, 9.8);
      const nextZ = isTableChild
        ? THREE.MathUtils.clamp(cur.z + dz, -0.45, 0.45)
        : THREE.MathUtils.clamp(cur.z + dz, -2.2, 11.4);
      return {
        ...prev,
        [gearId]: { ...cur, x: nextX, z: nextZ },
      };
    });
  }, []);

  const handleResetStudioGear = useCallback(() => {
    soundEngine.init();
    soundEngine.playClickSound(580);
    const defaults =
      sceneHandlesRef.current?.getStudioGearDefaults() ?? DEFAULT_STUDIO_GEAR_TRANSFORMS;
    setStudioGearTransforms(defaults);
    showNoticeToast('Posisi Mixer, Rak ACC, Laptop, Meja FOH & Lighting DMX direset rapi!');
  }, [showNoticeToast]);

  const handleJumpStudioCamera = useCallback(
    (view: 'cam1' | 'cam2' | 'lighting' | 'switchboard') => {
      soundEngine.init();
      soundEngine.playClickSound(700);
      if (view === 'cam1') {
        playerRef.current.targetPos.set(-4.35, 1.56, 5.15);
        playerRef.current.targetYaw = -0.34;
        playerRef.current.targetPitch = -0.02;
        showNoticeToast('Kamera Broadcast 1 (Mas Dimas) — Sudut Wide Panggung Studio');
      } else if (view === 'cam2') {
        playerRef.current.targetPos.set(4.15, 1.32, 1.75);
        playerRef.current.targetYaw = 0.52;
        playerRef.current.targetPitch = 0.08;
        showNoticeToast('Kamera Gimbal 2 (Mas Bagas) — Sudut Low-Angle Panggung');
      } else if (view === 'lighting') {
        playerRef.current.targetPos.set(3.25, 1.56, 10.35);
        playerRef.current.targetYaw = 0.14;
        playerRef.current.targetPitch = -0.14;
        showNoticeToast('Meja Operator Lighting DMX & Video Switcher (Mas Raka)');
      } else {
        playerRef.current.targetPos.set(5.45, 1.55, 11.45);
        playerRef.current.targetYaw = Math.PI;
        playerRef.current.targetPitch = -0.05;
        showNoticeToast('Panel Saklar Listrik & Lampu Studio BPA');
      }
    },
    [showNoticeToast]
  );

  const handleSelectStageVideoFile = useCallback(
    async (file: File) => {
      const displays = sceneHandlesRef.current?.displays;
      if (!displays) return;
      soundEngine.init();
      try {
        const nextState = await displays.loadCustomVideotronVideo(file);
        setStageVideoState(nextState);
        setDmxState((prev) => ({ ...prev, videotronOn: true }));
        showNoticeToast(`Video diputar di Layar Panggung 9×3m: ${file.name}`);
      } catch {
        showNoticeToast('Gagal memuat video — coba file MP4 atau WebM dari galeri!');
      }
    },
    [showNoticeToast]
  );

  const handleToggleStageVideoPlay = useCallback(() => {
    const displays = sceneHandlesRef.current?.displays;
    if (!displays) return;
    soundEngine.playClickSound(680);
    const cur = displays.getCustomVideotronState();
    setStageVideoState(displays.setCustomVideotronPlaying(!cur.isPlaying));
  }, []);

  const handleToggleStageVideoMute = useCallback(() => {
    const displays = sceneHandlesRef.current?.displays;
    if (!displays) return;
    soundEngine.playClickSound(640);
    const cur = displays.getCustomVideotronState();
    setStageVideoState(displays.setCustomVideotronMuted(!cur.isMuted));
  }, []);

  const handleSetStageVideoFitMode = useCallback(
    (mode: VideotronVideoFitMode) => {
      const displays = sceneHandlesRef.current?.displays;
      if (!displays) return;
      soundEngine.playClickSound(720);
      setStageVideoState(displays.setCustomVideotronFitMode(mode));
      const names: Record<VideotronVideoFitMode, string> = {
        cover: 'Pas Penuh Layar 9×3m (Tanpa Garis Hitam)',
        contain: 'Utuh Proporsional (Bingkai Studio)',
        fill: 'Regang Penuh Edge-to-Edge',
      };
      showNoticeToast(`Ukuran Video Panggung: ${names[mode]}`);
    },
    [showNoticeToast]
  );

  const handleClearStageVideo = useCallback(() => {
    const displays = sceneHandlesRef.current?.displays;
    if (!displays) return;
    soundEngine.playClickSound(520);
    setStageVideoState(displays.clearCustomVideotronVideo());
    showNoticeToast('Layar Panggung kembali ke Visual Spektrum BPA V40.0');
  }, [showNoticeToast]);

  const handleTriggerCo2Burst = useCallback(() => {
    soundEngine.init();
    soundEngine.triggerStageFxSound('co2');
    basuriAndSfx.playCo2Jet(0.2);
    if (v40Ref.current.isBattleActive) {
      v40Ref.current.battleHypePct = Math.min(100, v40Ref.current.battleHypePct + 18);
    }
    setDmxState((prev) => ({
      ...prev,
      co2BurstUntil: performance.now() + 4200,
    }));
  }, []);

  const handleTriggerPyroBurst = useCallback(() => {
    soundEngine.init();
    soundEngine.triggerStageFxSound('pyro');
    basuriAndSfx.playFireworks(0.24);
    if (v40Ref.current.isBattleActive) {
      v40Ref.current.battleHypePct = Math.min(100, v40Ref.current.battleHypePct + 24);
    }
    setDmxState((prev) => ({
      ...prev,
      pyroBurstUntil: performance.now() + 4500,
    }));
  }, []);

  const handleChangeCekPattern = useCallback((pattern: CekSoundPattern) => {
    soundEngine.init();
    setCekPattern(pattern);
    soundEngine.setCekSoundPattern(pattern);
    if (!soundEngine.isCekSoundActive()) {
      const active = soundEngine.toggleCekSound(pattern);
      setIsCekSound(active);
      setIsPlaying(soundEngine.getPlaying());
    } else {
      soundEngine.playClickSound(740);
    }
  }, []);

  const handleApplyV20MegaStagePreset = useCallback(() => {
    soundEngine.init();
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.triggerStageFxSound('pyro');
    const v20FestivalRig: SpeakerBoxItem[] = [
      {
        id: 'v20_dnb_sub_l1',
        type: 'dnb_sub',
        name: 'd&b SL-SUB Cardioid Dual 21" Kiri #1 [V20]',
        side: 'left',
        position: [-9.35, 0.0, -3.85],
        rotationY: 0.08,
        dimensions: [1.18, 0.62, 0.96],
        rackGroup: 'v20_dnb_festival_l',
      },
      {
        id: 'v20_dnb_sub_l2',
        type: 'dnb_sub',
        name: 'd&b SL-SUB Cardioid Dual 21" Kiri #2 [V20]',
        side: 'left',
        position: [-9.35, 0.63, -3.85],
        rotationY: 0.08,
        dimensions: [1.18, 0.62, 0.96],
        rackGroup: 'v20_dnb_festival_l',
      },
      {
        id: 'v20_dnb_top_l1',
        type: 'dnb_line_array',
        name: 'd&b GSL8 Line Array Kiri #1 [V20]',
        side: 'left',
        position: [-9.35, 1.26, -3.72],
        rotationY: 0.08,
        dimensions: [1.14, 0.36, 0.58],
        rackGroup: 'v20_dnb_festival_l',
      },
      {
        id: 'v20_dnb_top_l2',
        type: 'dnb_line_array',
        name: 'd&b GSL8 Line Array Kiri #2 [V20]',
        side: 'left',
        position: [-9.35, 1.63, -3.72],
        rotationY: 0.08,
        dimensions: [1.14, 0.36, 0.58],
        rackGroup: 'v20_dnb_festival_l',
      },
      {
        id: 'v20_dnb_top_l3',
        type: 'dnb_line_array',
        name: 'd&b GSL8 Line Array Kiri #3 [V20]',
        side: 'left',
        position: [-9.35, 2.0, -3.72],
        rotationY: 0.08,
        dimensions: [1.14, 0.36, 0.58],
        rackGroup: 'v20_dnb_festival_l',
      },
      {
        id: 'v20_dnb_rack_l',
        type: 'dnb_amp_rack',
        name: 'Rack Touring 3x d&b D80 + DS10 Kiri [V20]',
        side: 'left',
        position: [-10.48, 0.0, -4.3],
        rotationY: 0.08,
        dimensions: [0.64, 1.05, 0.68],
        rackGroup: 'v20_dnb_festival_l',
      },
      {
        id: 'v20_dnb_sub_r1',
        type: 'dnb_sub',
        name: 'd&b SL-SUB Cardioid Dual 21" Kanan #1 [V20]',
        side: 'right',
        position: [9.35, 0.0, -3.85],
        rotationY: -0.08,
        dimensions: [1.18, 0.62, 0.96],
        rackGroup: 'v20_dnb_festival_r',
      },
      {
        id: 'v20_dnb_sub_r2',
        type: 'dnb_sub',
        name: 'd&b SL-SUB Cardioid Dual 21" Kanan #2 [V20]',
        side: 'right',
        position: [9.35, 0.63, -3.85],
        rotationY: -0.08,
        dimensions: [1.18, 0.62, 0.96],
        rackGroup: 'v20_dnb_festival_r',
      },
      {
        id: 'v20_dnb_top_r1',
        type: 'dnb_line_array',
        name: 'd&b GSL8 Line Array Kanan #1 [V20]',
        side: 'right',
        position: [9.35, 1.26, -3.72],
        rotationY: -0.08,
        dimensions: [1.14, 0.36, 0.58],
        rackGroup: 'v20_dnb_festival_r',
      },
      {
        id: 'v20_dnb_top_r2',
        type: 'dnb_line_array',
        name: 'd&b GSL8 Line Array Kanan #2 [V20]',
        side: 'right',
        position: [9.35, 1.63, -3.72],
        rotationY: -0.08,
        dimensions: [1.14, 0.36, 0.58],
        rackGroup: 'v20_dnb_festival_r',
      },
      {
        id: 'v20_dnb_top_r3',
        type: 'dnb_line_array',
        name: 'd&b GSL8 Line Array Kanan #3 [V20]',
        side: 'right',
        position: [9.35, 2.0, -3.72],
        rotationY: -0.08,
        dimensions: [1.14, 0.36, 0.58],
        rackGroup: 'v20_dnb_festival_r',
      },
      {
        id: 'v20_dnb_rack_r',
        type: 'dnb_amp_rack',
        name: 'Rack Touring 3x d&b D80 + DS10 Kanan [V20]',
        side: 'right',
        position: [10.48, 0.0, -4.3],
        rotationY: -0.08,
        dimensions: [0.64, 1.05, 0.68],
        rackGroup: 'v20_dnb_festival_r',
      },
    ];
    setSpeakerBoxes((prev) => [
      ...prev.filter((b) => !b.id.startsWith('v20_dnb_')),
      ...v20FestivalRig,
    ]);
    const now = performance.now();
    setDmxState((prev) => ({
      ...prev,
      mode: 'pelangi',
      intensity: 1.0,
      videotronOn: true,
      co2BurstUntil: now + 4200,
      pyroBurstUntil: now + 4500,
    }));
    setSelectedBoxId(null);
  }, [pushBoxesBackup]);

  const handleResetSpeakerBoxes = useCallback(() => {
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.playClickSound(580);
    carriedRigRef.current = null;
    setCarriedBoxId(null);
    setIsDrivingTruck(false);
    setSpeakerBoxes(INITIAL_SPEAKER_BOXES);
    setSelectedBoxId(null);
  }, [pushBoxesBackup]);

  const handleSaveCustomLayout = useCallback(() => {
    const current = stateRef.current.speakerBoxes;
    soundEngine.playClickSound(860);
    try {
      localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(current));
      localStorage.setItem(STORAGE_KEY_BOXES_CUSTOM, JSON.stringify(current));
      setSavedCustomCount(current.length);
    } catch {
      // ignore storage quota errors
    }
    if (cloudUser) {
      setCloudSyncStatus('syncing');
      setCloudErrorMsg(null);
      void saveStageLayoutToCloud({
        user: cloudUser,
        boxes: current,
        audioFx: stateRef.current.audioFx,
        dspState: stateRef.current.dspState,
        publishPublic: isCloudOwnerUser(cloudUser),
      })
        .then(({ publicRevision }) => {
          if (publicRevision !== null) {
            setCloudRevision(publicRevision);
            try {
              localStorage.setItem(STORAGE_KEY_CLOUD_REV, String(publicRevision));
            } catch {
              // ignore
            }
          }
          setCloudSyncStatus('synced');
        })
        .catch((err) => {
          setCloudSyncStatus('error');
          setCloudErrorMsg(err instanceof Error ? err.message : 'Gagal sync ke cloud');
        });
    }
  }, [cloudUser]);

  const handleCloudSignIn = useCallback(async () => {
    soundEngine.playClickSound(820);
    setCloudErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudErrorMsg(err instanceof Error ? err.message : 'Login Google dibatalkan');
    }
  }, []);

  const handleCloudSignOut = useCallback(async () => {
    soundEngine.playClickSound(640);
    try {
      await signOut(auth);
      setCloudSyncStatus('idle');
    } catch {
      // ignore
    }
  }, []);

  const handleSyncLayoutToCloud = useCallback(
    async (publishPublic: boolean) => {
      if (!cloudUser) return;
      soundEngine.playClickSound(900);
      setCloudSyncStatus('syncing');
      setCloudErrorMsg(null);
      const current = stateRef.current.speakerBoxes;
      try {
        localStorage.setItem(STORAGE_KEY_BOXES, JSON.stringify(current));
        localStorage.setItem(STORAGE_KEY_BOXES_CUSTOM, JSON.stringify(current));
        setSavedCustomCount(current.length);
      } catch {
        // ignore
      }
      try {
        const { publicRevision } = await saveStageLayoutToCloud({
          user: cloudUser,
          boxes: current,
          audioFx: stateRef.current.audioFx,
          dspState: stateRef.current.dspState,
          publishPublic: publishPublic && isCloudOwnerUser(cloudUser),
        });
        if (publicRevision !== null) {
          setCloudRevision(publicRevision);
          try {
            localStorage.setItem(STORAGE_KEY_CLOUD_REV, String(publicRevision));
          } catch {
            // ignore
          }
        }
        setCloudSyncStatus('synced');
      } catch (err) {
        setCloudSyncStatus('error');
        setCloudErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan ke cloud');
      }
    },
    [cloudUser]
  );

  const handleRestorePreviousBoxes = useCallback(() => {
    const stack = loadBackupStack();
    if (stack.length > 0) {
      const restored = stack.pop();
      saveBackupStack(stack);
      setBackupCount(stack.length);
      if (restored && restored.length > 0) {
        soundEngine.playClickSound(700);
        setSpeakerBoxes(restored);
        setSelectedBoxId(null);
        return;
      }
    }
    const savedCustom = loadSavedJson<SpeakerBoxItem[] | null>(STORAGE_KEY_BOXES_CUSTOM, null);
    if (Array.isArray(savedCustom) && savedCustom.length > 0) {
      pushBoxesBackup(stateRef.current.speakerBoxes);
      soundEngine.playClickSound(700);
      setSpeakerBoxes(savedCustom);
      setSelectedBoxId(null);
    }
  }, [pushBoxesBackup]);

  const handleLoadCustomLayout = useCallback(() => {
    const savedCustom = loadSavedJson<SpeakerBoxItem[] | null>(STORAGE_KEY_BOXES_CUSTOM, null);
    if (!Array.isArray(savedCustom) || savedCustom.length === 0) return;
    pushBoxesBackup(stateRef.current.speakerBoxes);
    soundEngine.playClickSound(720);
    setSpeakerBoxes(savedCustom);
    setSelectedBoxId(null);
  }, [pushBoxesBackup]);

  const handleGetExportLayoutCode = useCallback((): string => {
    const round3 = (n: number) => Math.round(n * 1000) / 1000;
    const current = stateRef.current.speakerBoxes;
    try {
      localStorage.setItem(STORAGE_KEY_BOXES_CUSTOM, JSON.stringify(current));
      setSavedCustomCount(current.length);
    } catch {
      // ignore storage quota errors
    }
    const compact = current.map((b) => ({
      i: b.id,
      t: b.type,
      s: b.side,
      p: [round3(b.position[0]), round3(b.position[1]), round3(b.position[2])],
      r: round3(b.rotationY),
      d: [round3(b.dimensions[0]), round3(b.dimensions[1]), round3(b.dimensions[2])],
      n: b.name,
      ...(b.rackGroup ? { g: b.rackGroup } : {}),
    }));
    return `BPA_LAYOUT:${JSON.stringify(compact)}`;
  }, []);

  const handleImportLayoutCode = useCallback(
    (rawCode: string): boolean => {
      try {
        const trimmed = rawCode.trim();
        const jsonPart = trimmed.startsWith('BPA_LAYOUT:')
          ? trimmed.slice('BPA_LAYOUT:'.length).trim()
          : trimmed;
        const parsed = JSON.parse(jsonPart);
        if (!Array.isArray(parsed) || parsed.length === 0) return false;
        const normalized: SpeakerBoxItem[] = parsed
          .map((item: Record<string, unknown>, idx: number): SpeakerBoxItem | null => {
            const type = (item.type ?? item.t) as SpeakerBoxType | undefined;
            const pos = (item.position ?? item.p) as unknown;
            const dims = (item.dimensions ?? item.d) as unknown;
            if (
              !type ||
              !Array.isArray(pos) ||
              pos.length !== 3 ||
              !Array.isArray(dims) ||
              dims.length !== 3
            ) {
              return null;
            }
            const sideRaw = (item.side ?? item.s) as string | undefined;
            const side: 'left' | 'right' | 'stage' =
              sideRaw === 'left' || sideRaw === 'right' || sideRaw === 'stage'
                ? sideRaw
                : 'stage';
            const rot = Number(item.rotationY ?? item.r ?? 0) || 0;
            const id = String(item.id ?? item.i ?? `box_imp_${Date.now()}_${idx}`);
            const name = String(item.name ?? item.n ?? type);
            const rackGroup = item.rackGroup ?? item.g;
            return {
              id,
              type,
              name,
              side,
              position: [Number(pos[0]) || 0, Number(pos[1]) || 0, Number(pos[2]) || 0],
              rotationY: rot,
              dimensions: [
                Math.max(0.1, Number(dims[0]) || 0.5),
                Math.max(0.05, Number(dims[1]) || 0.5),
                Math.max(0.1, Number(dims[2]) || 0.5),
              ],
              ...(typeof rackGroup === 'string' && rackGroup ? { rackGroup } : {}),
            };
          })
          .filter((x): x is SpeakerBoxItem => x !== null);
        if (normalized.length === 0) return false;
        const cleanImported = sanitizeSpeakerBoxesLayout(normalized);
        pushBoxesBackup(stateRef.current.speakerBoxes);
        soundEngine.playClickSound(840);
        setSpeakerBoxes(cleanImported);
        setSelectedBoxId(null);
        try {
          localStorage.setItem(STORAGE_KEY_BOXES_CUSTOM, JSON.stringify(cleanImported));
          setSavedCustomCount(cleanImported.length);
        } catch {
          // ignore
        }
        return true;
      } catch {
        return false;
      }
    },
    [pushBoxesBackup]
  );

  // Auto-ensure mixer/master/amp path is unmuted when user explicitly plays MP3
  const ensureAudibleMp3Path = useCallback(() => {
    if (!stateRef.current.mixerPowerOn) {
      setMixerPowerOn(true);
    }
    if (stateRef.current.masterL < 0.15 || stateRef.current.masterR < 0.15) {
      setMasterL((prev) => (prev < 0.15 ? 0.78 : prev));
      setMasterR((prev) => (prev < 0.15 ? 0.78 : prev));
    }
    const allChMuted = stateRef.current.channels.every((c) => c.mute || c.fader < 0.05);
    if (allChMuted) {
      setChannels((prev) =>
        prev.map((c, idx) => (idx === 0 ? { ...c, mute: false, fader: Math.max(0.75, c.fader) } : c))
      );
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    void soundEngine.unlock();
    if (!soundEngine.hasMp3Loaded()) {
      setIsPlaying(false);
      return;
    }
    const currentlyPlaying = soundEngine.getMp3State().isPlaying;
    const next = soundEngine.hasPendingPlayRetry() ? true : !currentlyPlaying;
    if (next) {
      ensureAudibleMp3Path();
    }
    soundEngine.setPlaying(next);
    const updated = soundEngine.getMp3State();
    setIsPlaying(updated.isPlaying || soundEngine.isCekSoundActive());
    setMp3State(updated);
    if (next) {
      const reason = soundEngine.getSilenceReason();
      if (reason && !reason.startsWith('Audio HP masih terkunci')) {
        showNoticeToast(reason, 4800);
      }
    }
  }, [ensureAudibleMp3Path, showNoticeToast]);

  const handleStopRewindMp3 = useCallback(() => {
    soundEngine.stopAndRewindMp3();
    setIsPlaying(soundEngine.isCekSoundActive());
    setMp3State(soundEngine.getMp3State());
  }, []);

  const handleNextMp3 = useCallback(() => {
    void soundEngine.unlock();
    ensureAudibleMp3Path();
    soundEngine.nextMp3();
    const st = soundEngine.getMp3State();
    setIsPlaying(st.isPlaying || soundEngine.isCekSoundActive());
    setMp3State(st);
    if (st.fileName) {
      showNoticeToast(`Lagu Berikutnya: ${st.fileName}`, 2200);
    }
  }, [ensureAudibleMp3Path, showNoticeToast]);

  const handlePrevMp3 = useCallback(() => {
    void soundEngine.unlock();
    ensureAudibleMp3Path();
    soundEngine.prevMp3();
    const st = soundEngine.getMp3State();
    setIsPlaying(st.isPlaying || soundEngine.isCekSoundActive());
    setMp3State(st);
    if (st.fileName) {
      showNoticeToast(`Lagu Sebelumnya: ${st.fileName}`, 2200);
    }
  }, [ensureAudibleMp3Path, showNoticeToast]);

  const handleToggleCekSound = useCallback(() => {
    soundEngine.unlock().catch(() => {});
    const active = soundEngine.toggleCekSound();
    setIsCekSound(active);
    if (active || soundEngine.hasMp3Loaded()) {
      setIsPlaying(soundEngine.getPlaying());
    } else {
      setIsPlaying(false);
    }
    if (active) {
      const reason = soundEngine.getSilenceReason();
      if (reason) showNoticeToast(reason, 4800);
    }
  }, [showNoticeToast]);

  const handleChangeSource = useCallback((mode: AudioSourceMode) => {
    setSourceMode(mode);
    soundEngine.setSourceMode(mode);
  }, []);

  const handleUploadMp3 = useCallback(
    (file: File) => {
      void soundEngine.unlock();
      ensureAudibleMp3Path();
      soundEngine.loadMp3File(file);
      setIsCekSound(false);
      setSourceMode('mp3');
      const st = soundEngine.getMp3State();
      setIsPlaying(st.isPlaying);
      setMp3State(st);
      showNoticeToast(`Memutar MP3: ${file.name}`, 2600);
    },
    [ensureAudibleMp3Path, showNoticeToast]
  );

  const handleUploadMp3Files = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      void soundEngine.unlock();
      ensureAudibleMp3Path();
      soundEngine.loadMp3Files(list);
      setIsCekSound(false);
      setSourceMode('mp3');
      const st = soundEngine.getMp3State();
      setIsPlaying(st.isPlaying);
      setMp3State(st);
      showNoticeToast(
        list.length > 1
          ? `Memutar ${list.length} Lagu MP3: ${list[0].name}`
          : `Memutar MP3: ${list[0].name}`,
        2600
      );
    },
    [ensureAudibleMp3Path, showNoticeToast]
  );

  const handleSeekMp3 = useCallback((sec: number) => {
    soundEngine.seekMp3(sec);
    setMp3State(soundEngine.getMp3State());
  }, []);

  const handleChangeTimeOfDay = useCallback((mode: TimeOfDayMode) => {
    setAutoTime(false);
    setTimeOfDay(mode);
  }, []);

  const handleToggleAutoTime = useCallback(() => {
    setAutoTime((prev) => {
      const next = !prev;
      if (next) {
        setTimeOfDay(getTimeOfDayFromClock(new Date()));
      }
      return next;
    });
  }, []);

  const handleChangeWeather = useCallback((mode: WeatherMode) => {
    if (!stateRef.current.isPlaying) {
      soundEngine.init();
    }
    setAutoWeather(false);
    setWeather(mode);
    soundEngine.setWeatherMode(mode);
  }, []);

  const handleToggleAutoWeather = useCallback(() => {
    setAutoWeather((prev) => {
      const next = !prev;
      if (next) {
        const nextW = getWeatherFromClock(new Date());
        setWeather(nextW);
        soundEngine.setWeatherMode(nextW);
      }
      return next;
    });
  }, []);

  const handleSelectPreset = useCallback((preset: CameraPresetId) => {
    const p = playerRef.current;
    setIsDrivingTruck(false);
    p.truckSpeed = 0;

    if (preset === 'foh') {
      p.targetPos.set(0, 1.58, 10.83);
      p.targetYaw = 0;
      p.targetPitch = -0.11;
      setIsOnStage(false);
    } else if (preset === 'mixer') {
      p.targetPos.set(-0.18, 1.48, 9.8);
      p.targetYaw = 0;
      p.targetPitch = -0.38;
      setIsOnStage(false);
    } else if (preset === 'rack') {
      p.targetPos.set(1.16, 1.44, 9.97);
      p.targetYaw = -0.04;
      p.targetPitch = -0.22;
      setIsOnStage(false);
    } else if (preset === 'laptop') {
      p.targetPos.set(-1.38, 1.44, 9.85);
      p.targetYaw = 0.08;
      p.targetPitch = -0.22;
      setIsOnStage(false);
    } else if (preset === 'stack_l') {
      p.targetPos.set(-6.2, 1.65, -1.2);
      p.targetYaw = 0.28;
      p.targetPitch = 0.18;
      setIsOnStage(false);
    } else if (preset === 'stack_r') {
      p.targetPos.set(6.2, 1.65, -1.2);
      p.targetYaw = -0.28;
      p.targetPitch = 0.18;
      setIsOnStage(false);
    } else if (preset === 'stage') {
      p.targetPos.set(0, 2.8, -6.2);
      p.targetYaw = Math.PI;
      p.targetPitch = -0.08;
      setIsOnStage(true);
    } else if (preset === 'truck_genset') {
      p.targetPos.set(0, 1.62, 11.6);
      p.targetYaw = 0;
      p.targetPitch = -0.08;
      setIsOnStage(false);
    } else if (preset === 'markas_bpa') {
      p.targetPos.set(-12.95, 2.9, 2.0);
      p.targetYaw = 1.45;
      p.targetPitch = -0.1;
      setIsOnStage(false);
    } else if (preset === 'rumah_bangto') {
      p.targetPos.set(-33.4, 1.84, 7.0);
      p.targetYaw = Math.PI / 2 - 0.12;
      p.targetPitch = -0.05;
      setIsOnStage(false);
    } else if (preset === 'pabrik_bpa') {
      const slotIdx = activeRentalJobRef.current?.venueSlotIndex ?? 0;
      const slot = VENUE_SLOT_BY_INDEX.get(slotIdx) ?? JOB_VENUE_SLOTS[0];
      p.targetPos.set(slot.stagePos[0] + 3.6, 1.68, slot.stagePos[2] + 3.4);
      p.targetYaw = 0.42;
      p.targetPitch = -0.02;
      setIsOnStage(false);
    } else if (preset === 'drone_show') {
      p.targetPos.set(-9.8, 5.8, 11.4);
      p.targetYaw = -0.72;
      p.targetPitch = -0.26;
      setIsOnStage(false);
    }

    if (p.pos.distanceTo(p.targetPos) > 10.0) {
      p.pos.copy(p.targetPos);
      p.yaw = p.targetYaw;
      p.pitch = p.targetPitch;
    }
  }, []);

  const handleWarpToVenueSlot = useCallback((slotIndex: 0 | 1 | 2 | 3) => {
    soundEngine.init();
    soundEngine.playClickSound(660);
    setIsDrivingTruck(false);
    const slot = VENUE_SLOT_BY_INDEX.get(slotIndex) ?? JOB_VENUE_SLOTS[0];
    const p = playerRef.current;
    p.targetPos.set(slot.stagePos[0] + 3.6, 1.68, slot.stagePos[2] + 3.4);
    p.targetYaw = 0.42;
    p.targetPitch = -0.02;
    p.pos.copy(p.targetPos);
    p.yaw = p.targetYaw;
    p.pitch = p.targetPitch;
    setIsOnStage(false);
  }, []);

  const handleTeleportToCoords = useCallback((x: number, z: number, yaw = 0) => {
    soundEngine.init();
    soundEngine.playClickSound(660);
    setIsDrivingTruck(false);
    const cx = THREE.MathUtils.clamp(x, -138.0, 254.0);
    const cz = THREE.MathUtils.clamp(z, -58.0, 58.0);
    const floorY = getSurfaceFloorY(cx, cz, 0);
    const p = playerRef.current;
    p.targetPos.set(cx, floorY + 1.62, cz);
    p.targetYaw = yaw;
    p.targetPitch = -0.06;
    p.pos.copy(p.targetPos);
    p.yaw = p.targetYaw;
    p.pitch = p.targetPitch;
    setIsOnStage(false);
  }, []);

  const handleTollFastTravelCity = useCallback(
    (city: Ets2CityNode) => {
      soundEngine.init();
      if (city.tollFare > 0 && lifeSimRef.current.eTollBalance < city.tollFare) {
        showNoticeToast('Saldo e-Toll kurang! Isi ulang di Alfamart, Indomaret, atau BriLink.');
        return;
      }
      soundEngine.playCarHornSound(false);
      setActiveGpsCityId(city.id);
      activeGpsCityRef.current = city.id;
      if (city.tollFare > 0) {
        setLifeSim((prev) => ({
          ...prev,
          eTollBalance: Math.max(0, prev.eTollBalance - city.tollFare),
          tolPassCount: prev.tolPassCount + 1,
          truckFuel: Math.max(8, prev.truckFuel - Math.min(18, Math.round(city.distanceKm / 25))),
        }));
      }

      if (stateRef.current.isDrivingTruck) {
        const targetId = drivenTruckIdRef.current;
        const truck =
          (targetId ? stateRef.current.speakerBoxes.find((b) => b.id === targetId) : null) ??
          stateRef.current.speakerBoxes.find((b) => b.type === 'sound_truck');
        if (truck) {
          const destX = THREE.MathUtils.clamp(city.x, -134.0, 250.0);
          const destZ = THREE.MathUtils.clamp(city.z, -54.0, 54.0);
          truck.position[0] = destX;
          truck.position[2] = destZ;
          truck.rotationY = city.yaw + Math.PI;
          const truckMesh = sceneHandlesRef.current?.getBoxObjectById(truck.id);
          if (truckMesh) {
            truckMesh.position.set(destX, truck.position[1], destZ);
            truckMesh.rotation.y = truck.rotationY;
          }
          playerRef.current.truckSpeed = 0;
          setLifeModalOpen(false);
          showNoticeToast(
            `Tiba di ${city.name} (${city.tollRoute}) · Tarif Tol ${
              city.tollFare === 0 ? 'Gratis' : formatRupiah(city.tollFare)
            }`
          );
          return;
        }
      }

      handleTeleportToCoords(city.x, city.z, city.yaw);
      setLifeModalOpen(false);
      showNoticeToast(
        `Tiba di ${city.name} · e-Toll ${
          city.tollFare === 0 ? 'Gratis' : `-${formatRupiah(city.tollFare)}`
        }`
      );
    },
    [handleTeleportToCoords, showNoticeToast]
  );

  const handleToggleStageClimb = useCallback(() => {
    const p = playerRef.current;
    setIsDrivingTruck(false);
    if (p.targetPos.y > 2.0) {
      p.targetPos.set(0, 1.62, -2.2);
      p.targetYaw = 0;
      p.targetPitch = -0.05;
      setIsOnStage(false);
    } else {
      p.targetPos.set(0, 2.8, -5.2);
      p.targetYaw = 0;
      p.targetPitch = -0.1;
      setIsOnStage(true);
    }
  }, []);

  const executeInteractAction = useCallback(
    (target: HoveredInteractable | null) => {
      if (!target) return;
      soundEngine.init();

      if (target.category === 'coffee_cigarette') {
        handlePuffCigarette();
        handleSipCoffee();
        return;
      }

      if (target.category === 'studio_switch' && target.switchKey) {
        handleToggleStudioSwitch(target.switchKey);
        return;
      }

      if (stateRef.current.studioGearMoveMode && target.studioGearId) {
        soundEngine.playClickSound(700);
        setSelectedStudioGearId(target.studioGearId);
        return;
      }

      if (target.category === 'studio_gear' && target.studioGearId) {
        soundEngine.playClickSound(680);
        setStudioGearMoveMode(true);
        setSelectedStudioGearId(target.studioGearId);
        showNoticeToast('Seret langsung di layar 3D untuk menggeser, atau pakai tombol Putar di bawah!');
        return;
      }

      if (target.category === 'videotron_screen') {
        soundEngine.playClickSound(720);
        setStageVideoPanelOpen(true);
        return;
      }

      if (target.category === 'studio_crew') {
        if (target.id === 'crew_lighting_operator') {
          soundEngine.playClickSound(720);
          setStageVideoPanelOpen(true);
          showNoticeToast('Mas Raka (Tukang Lighting): Kontrol DMX & Video Layar Panggung terbuka!');
        } else if (target.id === 'crew_cameraman_main') {
          handleJumpStudioCamera('cam1');
        } else if (target.id === 'crew_cameraman_gimbal') {
          handleJumpStudioCamera('cam2');
        }
        return;
      }

      if (target.category === 'speaker_box' && target.speakerBoxId) {
        if (stateRef.current.carriedBoxId) {
          const wasSame = stateRef.current.carriedBoxId === target.speakerBoxId;
          dropCarriedBoxesAtPlayerFront();
          if (wasSame) return;
        }
        soundEngine.playClickSound(680);
        setSelectedBoxId((prev) =>
          prev === target.speakerBoxId ? null : target.speakerBoxId!
        );
      } else if (target.category === 'fader' && target.channelIndex !== undefined) {
        if (target.channelIndex < 8) {
          setSelectedChannelIdx(target.channelIndex);
          soundEngine.playClickSound(720);
        }
      } else if (target.category === 'button' && target.channelIndex !== undefined) {
        const idx = target.channelIndex;
        soundEngine.playClickSound(840);
        if (target.id.startsWith('mute_')) {
          handleUpdateChannel(idx, { mute: !stateRef.current.channels[idx].mute });
        } else if (target.id.startsWith('solo_')) {
          handleUpdateChannel(idx, { solo: !stateRef.current.channels[idx].solo });
        }
      } else if (target.category === 'mixer_power') {
        setMixerPowerOn((prev) => {
          const next = !prev;
          soundEngine.playClickSound(next ? 620 : 380);
          return next;
        });
      } else if (target.category === 'mixer_body') {
        soundEngine.playClickSound(640);
        setMixerModalOpen(true);
      } else if (target.category === 'laptop') {
        soundEngine.playClickSound(660);
        setRackModalTab('dsp');
        setRackModalOpen(true);
      } else if (target.category === 'truck_tarp' && target.speakerBoxId) {
        handleToggleTruckTarp(target.speakerBoxId);
      } else if (target.category === 'truck_tailgate' && target.speakerBoxId) {
        handleToggleTruckRearDoor(target.speakerBoxId);
      } else if (target.category === 'amp_power' && target.speakerBoxId) {
        const boxId = target.speakerBoxId;
        const currentBox = stateRef.current.speakerBoxes.find((b) => b.id === boxId);
        const nextPower = currentBox ? currentBox.powerOn === false : true;
        soundEngine.playClickSound(nextPower ? 640 : 390);
        setSpeakerBoxes((prev) =>
          prev.map((b) => (b.id === boxId ? { ...b, powerOn: nextPower } : b))
        );
        if (boxId.includes('foh_crest_9200')) {
          handleUpdateRackUnit('amp_midhigh', { power: nextPower });
        } else if (boxId.includes('foh_crown_5002vz') || boxId.includes('foh_crown_5000vz')) {
          handleUpdateRackUnit('amp_sub', { power: nextPower });
        } else if (boxId.includes('foh_crown_3600vz') || boxId.includes('foh_crown_2400')) {
          handleUpdateRackUnit('amp_mon', { power: nextPower });
        }
      } else if (target.category === 'distro_power' && target.speakerBoxId) {
        const boxId = target.speakerBoxId;
        const currentBox = stateRef.current.speakerBoxes.find((b) => b.id === boxId);
        const nextPower = currentBox ? currentBox.powerOn === false : true;
        soundEngine.playClickSound(nextPower ? 580 : 320);
        setSpeakerBoxes((prev) =>
          prev.map((b) => (b.id === boxId ? { ...b, powerOn: nextPower } : b))
        );
        handleUpdateRackUnit('avr_top', { power: nextPower });
      } else if (target.category === 'rack_unit') {
        if (target.rackUnitId && target.id.startsWith('rack_pwr_')) {
          const unit = stateRef.current.rackUnits.find((u) => u.id === target.rackUnitId);
          if (unit) {
            handleUpdateRackUnit(unit.id, { power: !unit.power });
          }
        } else {
          soundEngine.playClickSound(600);
          setRackModalTab('rack');
          setRackModalOpen(true);
        }
      } else if (
        (target.category === 'cable' ||
          target.category === 'cable_plug' ||
          target.category === 'cable_socket') &&
        target.cableId
      ) {
        handleToggleCable(target.cableId, target.plugEnd);
      } else if (target.category === 'cable_ramp') {
        setCableRampOpen((prev) => {
          const next = !prev;
          soundEngine.playClickSound(next ? 690 : 460);
          return next;
        });
      } else if (target.category === 'barricade_gate') {
        const gateId = target.id;
        setOpenBarricadeGates((prev) => {
          const nextOpen = !prev[gateId];
          soundEngine.playClickSound(nextOpen ? 610 : 410);
          return { ...prev, [gateId]: nextOpen };
        });
      } else if (target.category === 'hardcase_lid' && target.speakerBoxId) {
        soundEngine.playClickSound(640);
        const boxId = target.speakerBoxId;
        setSpeakerBoxes((prev) =>
          prev.map((b) => (b.id === boxId ? { ...b, isOpen: !b.isOpen } : b))
        );
      } else if (
        target.category === 'hardcase_item' &&
        target.speakerBoxId &&
        target.hardcaseItemKey
      ) {
        const boxId = target.speakerBoxId;
        const itemKey = target.hardcaseItemKey;
        const boxObj = stateRef.current.speakerBoxes.find((b) => b.id === boxId);
        if (!boxObj || !boxObj.isOpen) return;
        const existing = boxObj.takenItems ?? [];
        const isTaking = !existing.includes(itemKey);
        soundEngine.playClickSound(isTaking ? 760 : 520);
        setSpeakerBoxes((prev) =>
          prev.map((b) => {
            if (b.id !== boxId) return b;
            const prevTaken = b.takenItems ?? [];
            const nextTaken = prevTaken.includes(itemKey)
              ? prevTaken.filter((k) => k !== itemKey)
              : [...prevTaken, itemKey];
            return { ...b, takenItems: nextTaken };
          })
        );
        if (isTaking && itemKey === 'cable_spare') {
          setCables((prev) =>
            prev.map((c) =>
              c.connected
                ? c
                : { ...c, connected: true, unpluggedEnd: undefined, looseEndPos: undefined }
            )
          );
        }
      } else if (target.category === 'stage_stairs') {
        handleToggleStageClimb();
      } else if (
        target.id === 'desa_alfamart' ||
        target.id === 'desa_indomaret' ||
        target.id === 'desa_pertashop_bengkel' ||
        target.id === 'desa_pasar_kuliner' ||
        target.id === 'desa_angkringan_mbah_karyo' ||
        target.id === 'desa_puskesmas' ||
        target.id === 'desa_agen_brilink' ||
        target.id === 'desa_balai_desa' ||
        target.id === 'desa_masjid_agung' ||
        target.id === 'desa_toko_bangunan' ||
        target.id === 'house_kitchen' ||
        target.id === 'jateng_jatim_gerbang_tol'
      ) {
        handleOpenLifeModal(target.id as ShopCatalogId, 'shop');
      } else if (target.id === 'jateng_jatim_perbatasan') {
        handleOpenLifeModal('jateng_jatim_gerbang_tol', 'gps');
        showNoticeToast('Gapura Batas Provinsi Jawa Tengah ↔ Jawa Timur!');
      } else if (target.category === 'house_prop') {
        if (target.id === 'house_tv') {
          soundEngine.playClickSound(760);
          houseStateRef.current.tvOn = !houseStateRef.current.tvOn;
          sceneHandlesRef.current?.setHouseState({ tvOn: houseStateRef.current.tvOn });
        } else if (target.id === 'house_lamp_switch') {
          soundEngine.playClickSound(880);
          houseStateRef.current.lightsOn = !houseStateRef.current.lightsOn;
          sceneHandlesRef.current?.setHouseState({ lightsOn: houseStateRef.current.lightsOn });
        } else if (target.id === 'house_wc_faucet') {
          houseStateRef.current.faucetOn = !houseStateRef.current.faucetOn;
          if (houseStateRef.current.faucetOn) {
            handleBathWc();
          } else {
            soundEngine.playClickSound(540);
          }
          sceneHandlesRef.current?.setHouseState({ faucetOn: houseStateRef.current.faucetOn });
        } else if (target.id === 'house_sofa') {
          soundEngine.playClickSound(460);
          playerRef.current.targetPos.set(-33.92, 1.44, 11.45);
          playerRef.current.targetYaw = Math.PI / 2 - 0.55;
          playerRef.current.targetPitch = -0.02;
          setLifeSim((prev) => ({
            ...prev,
            energy: Math.min(100, prev.energy + 10),
          }));
          showNoticeToast('Santai di Sofa Ruang Tamu · Energi +10%');
        } else if (target.id === 'house_bed') {
          playerRef.current.targetPos.set(-38.6, 1.44, 3.45);
          playerRef.current.targetYaw = -Math.PI / 2;
          playerRef.current.targetPitch = 0.08;
          handleSleepBed();
        } else if (target.id === 'gudang_kursi_kru') {
          soundEngine.playClickSound(480);
          playerRef.current.targetPos.set(-34.35, 1.38, -3.25);
          playerRef.current.targetYaw = Math.PI + 0.35;
          playerRef.current.targetPitch = -0.05;
        } else if (target.id === 'gudang_tangga_lt2') {
          if (target.distance > 10.5) return;
          soundEngine.playClickSound(560);
          if (playerRef.current.targetPos.y >= 5.6) {
            playerRef.current.targetPos.set(-30.5, 1.56, -0.24);
            playerRef.current.targetYaw = Math.PI / 2;
            playerRef.current.targetPitch = 0.02;
            showNoticeToast('Turun ke Lantai 1 Gudang BPA');
          } else {
            playerRef.current.targetPos.set(-36.2, 6.24, -1.8);
            playerRef.current.targetYaw = -0.25;
            playerRef.current.targetPitch = -0.06;
            showNoticeToast('Naik ke Lantai 2 Gudang BPA (Kantor Admin, Mess & Balkon)');
          }
        } else if (target.id === 'gudang_lt2_kantor') {
          soundEngine.playClickSound(540);
          playerRef.current.targetPos.set(-36.2, 6.24, -8.5);
          playerRef.current.targetYaw = Math.PI / 2 - 0.1;
          playerRef.current.targetPitch = -0.14;
        } else if (target.id === 'gudang_lt2_kasur') {
          playerRef.current.targetPos.set(-47.6, 6.24, -4.5);
          playerRef.current.targetYaw = Math.PI / 2;
          playerRef.current.targetPitch = 0.06;
          handleSleepBed();
        } else if (target.id === 'gudang_dispenser') {
          soundEngine.playWaterSplashSound();
          setLifeSim((prev) => ({
            ...prev,
            thirst: Math.min(100, prev.thirst + 38),
            energy: Math.min(100, prev.energy + 8),
            mood: Math.min(100, (prev.mood ?? 75) + 5),
          }));
          showNoticeToast('Minum air mineral dingin dari Dispenser Gudang (Haus +38%)!');
        } else if (target.id === 'gudang_hand_pallet') {
          soundEngine.playClickSound(600);
          showNoticeToast('Hand Pallet Manual 2 Ton siap bantu pindah box & gulungan kabel!');
        } else if (target.id.startsWith('pabrik_lift_call_')) {
          if (target.distance > 7.5) return;
          const fl = (Number(target.id.replace('pabrik_lift_call_', '')) || 1) as 1 | 2 | 3;
          soundEngine.playClickSound(720);
          sceneHandlesRef.current?.setFactoryLiftFloor(fl);
          lastLiftFloorRef.current = fl;
          setFactoryLiftFloor(fl);
        } else if (target.id.startsWith('pabrik_lift_btn_')) {
          if (target.distance > 5.0) return;
          const fl = (Number(target.id.replace('pabrik_lift_btn_', '')) || 1) as 1 | 2 | 3;
          handleSelectFactoryLiftFloor(fl, false);
        } else if (target.id === 'foh_operator_chair') {
          soundEngine.playClickSound(520);
          playerRef.current.targetPos.set(-0.18, 1.44, 9.96);
          playerRef.current.targetYaw = 0;
          playerRef.current.targetPitch = -0.32;
        } else if (target.id === 'parkiran_mobil_bpa') {
          soundEngine.playCarHornSound(false);
          sceneHandlesRef.current?.toggleParkingCarLights();
        } else if (target.id === 'parkiran_motor_bpa') {
          soundEngine.playCarHornSound(true);
        } else {
          soundEngine.playClickSound(620);
        }
      } else if (target.category === 'gudang_shutter') {
        handleToggleGudangDoor();
      } else if (target.category === 'studio_shutter') {
        handleToggleStudioDoor();
      } else if (target.category === 'gudang_servis') {
        handleOpenWorkshop();
      } else if (target.category === 'pabrik_panel') {
        handleOpenFactory();
      } else if (target.category === 'pabrik_door') {
        handleToggleFactoryDoor();
      } else if (target.category === 'npc_person') {
        handleOpenCrewPayroll(target.id);
      }
    },
    [
      dropCarriedBoxesAtPlayerFront,
      handleBathWc,
      handleOpenCrewPayroll,
      handleOpenFactory,
      handleOpenLifeModal,
      handleOpenWorkshop,
      handlePuffCigarette,
      handleSelectFactoryLiftFloor,
      handleSipCoffee,
      handleSleepBed,
      handleToggleCable,
      handleToggleFactoryDoor,
      handleToggleGudangDoor,
      handleToggleStudioDoor,
      handleToggleStageClimb,
      handleToggleTruckRearDoor,
      handleToggleTruckTarp,
      handleUpdateChannel,
      handleUpdateRackUnit,
      handleToggleStudioSwitch,
      handleJumpStudioCamera,
      showNoticeToast,
    ]
  );

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const bootApi = window as unknown as {
      __bpaSetBootProgress?: (pct: number, text?: string) => void;
      __bpaHideBootSplash?: () => void;
    };
    bootApi.__bpaSetBootProgress?.(28, 'Menyiapkan Mesin Audio Lapangan & WebGL...');

    let disposed = false;
    let bootRafId = 0;
    let cleanupScene: (() => void) | null = null;
    const yieldFrame = () =>
      new Promise<void>((resolve) => {
        bootRafId = requestAnimationFrame(() => resolve());
      });

    void (async () => {
      await yieldFrame();
      if (disposed) return;

      const isNativeCapacitor = Boolean(
        (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
          ?.isNativePlatform?.()
      );
      const isSoftwareProbe = (() => {
        try {
          const probeGl = document.createElement('canvas').getContext('webgl2');
          if (!probeGl) return true;
          const ext = probeGl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER;
          const gpu = String(probeGl.getParameter(param) ?? '');
          probeGl.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return false;
        }
      })();

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareProbe,
          powerPreference: 'high-performance',
          stencil: false,
        });
      } catch {
        try {
          renderer = new THREE.WebGLRenderer({
            antialias: false,
            powerPreference: 'default',
            stencil: false,
            failIfMajorPerformanceCaveat: false,
          });
        } catch (err) {
          setWebglErrorMsg(
            err instanceof Error
              ? err.message
              : 'Perangkat atau browser belum mengaktifkan grafik 3D WebGL.'
          );
          bootApi.__bpaHideBootSplash?.();
          return;
        }
      }

      const isSoftwareGl = (() => {
        try {
          const gl = renderer.getContext();
          if (!gl) return true;
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param) ?? '');
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return false;
        }
      })();

      let adaptiveDprScale = 1.0;
      let autoPerfTier: 0 | 1 | 2 = 0;
      const computeDlssInternalScale = (
        mode: Dlss5Mode,
        profile: GraphicsProfile,
        perfTier: 0 | 1 | 2
      ) => {
        if (isSoftwareGl || mode === 'off') return 1.0;
        if (mode === 'quality') {
          return profile === 'ultra' || profile === 'cinematic' ? 0.94 : 0.9;
        }
        if (mode === 'balanced') return 0.8;
        if (mode === 'performance') return 0.72;
        // 'auto': DLSS 5 automatically adapts internal shader resolution while preserving full native output sharpness
        if (profile === 'low' || profile === 'balanced' || perfTier >= 2) return 0.74;
        if (profile === 'medium' || perfTier === 1) return 0.82;
        if (profile === 'ultra' || profile === 'cinematic') return 0.94;
        return 0.88;
      };
      const computeTargetDpr = (profile: GraphicsProfile) => {
        if (isSoftwareGl) return 1;
        const isMobileViewport = window.innerWidth < 1024 || isNativeCapacitor;
        const nativeDpr = Math.max(1, window.devicePixelRatio || 1);
        let maxDpr = 1.65;
        let minSharpFloor = 1.05;
        if (profile === 'low' || profile === 'balanced') {
          maxDpr = isMobileViewport ? 1.12 : 1.24;
          minSharpFloor = 1.0;
        } else if (profile === 'medium') {
          maxDpr = isMobileViewport ? 1.28 : 1.42;
          minSharpFloor = 1.05;
        } else if (profile === 'high') {
          maxDpr = isMobileViewport ? 1.55 : 1.82;
          minSharpFloor = isMobileViewport ? 1.22 : 1.32;
        } else if (profile === 'ultra' || profile === 'cinematic') {
          maxDpr = isMobileViewport ? 1.8 : 2.0;
          minSharpFloor = isMobileViewport ? 1.38 : 1.48;
        } else {
          // 'auto': full crisp native display resolution for DLSS 5 reconstruction output
          maxDpr = isMobileViewport ? 1.45 : 1.75;
          minSharpFloor = isMobileViewport ? 1.12 : 1.25;
        }
        const scaled = Math.min(nativeDpr, maxDpr) * (profile === 'auto' ? adaptiveDprScale : 1.0);
        return Math.max(Math.min(nativeDpr, minSharpFloor), scaled);
      };

      const initW = Math.max(1, container.clientWidth || window.innerWidth || 800);
      const initH = Math.max(1, container.clientHeight || window.innerHeight || 450);
      const isMobileViewportInit = window.innerWidth < 1024 || isNativeCapacitor;
      const initProfile = stateRef.current.graphicsProfile;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.setClearColor(0x95b8d8, 1);
      renderer.setPixelRatio(computeTargetDpr(initProfile));
      renderer.setSize(initW, initH);
      renderer.shadowMap.enabled =
        !isSoftwareGl && initProfile !== 'low' && initProfile !== 'balanced';
      renderer.shadowMap.type =
        isMobileViewportInit || initProfile === 'medium' || initProfile === 'low' || initProfile === 'balanced'
          ? THREE.PCFShadowMap
          : THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;

      let isContextLost = false;
      let gta6PipelineRef: Gta6PostPipelineHandles | null = null;
      const onWebGLContextLost = (ev: Event) => {
        ev.preventDefault();
        isContextLost = true;
        setContextLostBanner(true);
        bootApi.__bpaHideBootSplash?.();
      };
      const onWebGLContextRestored = () => {
        isContextLost = false;
        setContextLostBanner(false);
        const rw = Math.max(1, container.clientWidth || window.innerWidth || 800);
        const rh = Math.max(1, container.clientHeight || window.innerHeight || 450);
        const rdpr = computeTargetDpr(stateRef.current.graphicsProfile);
        const rScale = computeDlssInternalScale(
          stateRef.current.dlssMode,
          stateRef.current.graphicsProfile,
          autoPerfTier
        );
        renderer.setPixelRatio(rdpr);
        renderer.setSize(rw, rh);
        gta6PipelineRef?.resize(rw, rh, rdpr, rScale);
        shadowDirtyRef.current = true;
        renderer.shadowMap.needsUpdate = true;
      };
      renderer.domElement.addEventListener('webglcontextlost', onWebGLContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', onWebGLContextRestored, false);

      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const skyColor = new THREE.Color(0x95b8d8);
      scene.background = skyColor;
      scene.fog = new THREE.Fog(skyColor, 78, 295);

      // Bake 3 GTA 6-grade outdoor HDR PMREM environments (Leonida Day / Vice-City Sunset / Neon Midnight)
      const envRenderTargets: Partial<Record<'day' | 'sore' | 'malam', THREE.WebGLRenderTarget>> = {};
      const bakeOutdoorEnv = (
        pmrem: THREE.PMREMGenerator,
        mode: 'day' | 'sore' | 'malam'
      ): THREE.WebGLRenderTarget => {
        const envScene = new THREE.Scene();
        const domeGeo = new THREE.SphereGeometry(20, 32, 20);
        const sunPosVec = new THREE.Vector3(
          mode === 'sore' ? -13 : mode === 'malam' ? 7 : 9,
          mode === 'sore' ? 5.2 : mode === 'malam' ? 14 : 13.5,
          mode === 'sore' ? 6 : mode === 'malam' ? -10 : 9
        ).normalize();
        const domeMat = new THREE.ShaderMaterial({
          side: THREE.BackSide,
          uniforms: {
            uZenith: {
              value: new THREE.Color(
                mode === 'malam' ? 0x05091b : mode === 'sore' ? 0x222058 : 0x1556b4
              ),
            },
            uHorizon: {
              value: new THREE.Color(
                mode === 'malam' ? 0x131d42 : mode === 'sore' ? 0xff7a45 : 0xc6e8ff
              ),
            },
            uGround: {
              value: new THREE.Color(
                mode === 'malam' ? 0x070a12 : mode === 'sore' ? 0x32221c : 0x2f3b28
              ),
            },
            uCloudCol: {
              value: new THREE.Color(
                mode === 'malam' ? 0x223664 : mode === 'sore' ? 0xffbf86 : 0xffffff
              ),
            },
            uSunDir: { value: sunPosVec },
            uSunCol: {
              value: new THREE.Color(
                mode === 'malam' ? 0x9fc4ff : mode === 'sore' ? 0xff8c3a : 0xfff5e0
              ),
            },
            uMode: { value: mode === 'malam' ? 2.0 : mode === 'sore' ? 1.0 : 0.0 },
          },
          vertexShader: `
            varying vec3 vPos;
            void main() {
              vPos = normalize(position);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform vec3 uZenith;
            uniform vec3 uHorizon;
            uniform vec3 uGround;
            uniform vec3 uCloudCol;
            uniform vec3 uSunDir;
            uniform vec3 uSunCol;
            uniform float uMode;
            varying vec3 vPos;

            float hash2(vec2 p) {
              p = fract(p * vec2(127.1, 311.7));
              p += dot(p, p + 34.23);
              return fract(p.x * p.y);
            }
            float vnoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
                mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
                f.y
              );
            }
            float fbm(vec2 p) {
              float v = 0.0;
              float a = 0.52;
              for (int i = 0; i < 4; i++) {
                v += a * vnoise(p);
                p = p * 2.07 + vec2(9.3, 5.7);
                a *= 0.48;
              }
              return v;
            }

            void main() {
              vec3 d = normalize(vPos);
              float h = d.y;
              vec3 col;
              if (h >= 0.0) {
                col = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.52));
                // Procedural HDR cloud scatter in environment reflection cube
                if (h > 0.03) {
                  vec2 cuv = d.xz / (h + 0.22);
                  float cn = fbm(cuv * 0.72 + vec2(2.4, 1.7));
                  float cmask = smoothstep(0.46, 0.74, cn) * smoothstep(0.03, 0.22, h);
                  col = mix(col, uCloudCol * (uMode > 1.5 ? 0.9 : 1.38), cmask * 0.85);
                }
                // Distant forest/mountain rim near horizon for grounded metal/car reflections
                float az = atan(d.z, d.x);
                float treeSilhouette = 0.032 + 0.018 * sin(az * 7.0) + 0.011 * cos(az * 15.0);
                if (h < treeSilhouette) {
                  float blendT = smoothstep(treeSilhouette, 0.0, h);
                  col = mix(col, uGround * 0.78, blendT * 0.75);
                }
                // Solar corona bloom
                float sCos = max(dot(d, uSunDir), 0.0);
                col += uSunCol * (pow(sCos, 16.0) * 0.85 + pow(sCos, 180.0) * 5.2);
              } else {
                // Ground earth bounce + darker soil mottling
                float gNoise = vnoise(d.xz * 3.5);
                vec3 earth = uGround * (0.78 + 0.44 * gNoise);
                col = mix(uHorizon * 0.48, earth, pow(clamp(-h, 0.0, 1.0), 0.36));
              }
              gl_FragColor = vec4(col, 1.0);
            }
          `,
        });
        envScene.add(new THREE.Mesh(domeGeo, domeMat));

        const discGeo = new THREE.SphereGeometry(mode === 'sore' ? 2.0 : 1.4, 16, 12);
        const discMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        if (mode === 'day') {
          discMat.color.setRGB(12.5, 11.4, 9.6);
        } else if (mode === 'sore') {
          discMat.color.setRGB(13.5, 5.6, 2.3);
        } else {
          discMat.color.setRGB(2.2, 3.0, 4.8);
        }
        const sunDisc = new THREE.Mesh(discGeo, discMat);
        sunDisc.position.copy(sunPosVec).multiplyScalar(16.5);
        envScene.add(sunDisc);

        // GTA 6 Vice-City neon accent reflection cards at night (glossy wet roads, trucks & studio chrome)
        let neonGeo: THREE.PlaneGeometry | null = null;
        let neonCyanMat: THREE.MeshBasicMaterial | null = null;
        let neonMagentaMat: THREE.MeshBasicMaterial | null = null;
        if (mode === 'malam') {
          neonGeo = new THREE.PlaneGeometry(10, 4.5);
          neonCyanMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(2.4, 4.2, 5.4),
            side: THREE.DoubleSide,
          });
          neonMagentaMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(4.5, 1.2, 3.4),
            side: THREE.DoubleSide,
          });
          const nCyan = new THREE.Mesh(neonGeo, neonCyanMat);
          nCyan.position.set(12, 4.6, -11);
          nCyan.lookAt(0, 0, 0);
          envScene.add(nCyan);

          const nMagenta = new THREE.Mesh(neonGeo, neonMagentaMat);
          nMagenta.position.set(-12, 4.4, 11);
          nMagenta.lookAt(0, 0, 0);
          envScene.add(nMagenta);
        }

        const rt = pmrem.fromScene(envScene, 0.025);
        domeGeo.dispose();
        domeMat.dispose();
        discGeo.dispose();
        discMat.dispose();
        neonGeo?.dispose();
        neonCyanMat?.dispose();
        neonMagentaMat?.dispose();
        return rt;
      };

      const ensureEnvTarget = (
        mode: 'day' | 'sore' | 'malam'
      ): THREE.WebGLRenderTarget | null => {
        if (envRenderTargets[mode]) return envRenderTargets[mode] ?? null;
        let pmrem: THREE.PMREMGenerator | null = null;
        try {
          pmrem = new THREE.PMREMGenerator(renderer);
          pmrem.compileEquirectangularShader();
          envRenderTargets[mode] = bakeOutdoorEnv(pmrem, mode);
          return envRenderTargets[mode] ?? null;
        } catch {
          return null;
        } finally {
          pmrem?.dispose();
        }
      };

      const initEnvKey =
        stateRef.current.timeOfDay === 'malam'
          ? 'malam'
          : stateRef.current.timeOfDay === 'sore'
            ? 'sore'
            : 'day';
      const initEnv = ensureEnvTarget(initEnvKey);
      scene.environment = initEnv?.texture ?? null;
      scene.environmentIntensity = initEnvKey === 'malam' ? 0.45 : 0.88;

      bootApi.__bpaSetBootProgress?.(44, 'Menyiapkan Langit Tropis, Cahaya & Arena...');
      await yieldFrame();
      if (disposed) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
        return;
      }

      const camera = new THREE.PerspectiveCamera(60, initW / initH, 0.14, 240);
      camera.rotation.order = 'YXZ';

      const hemiLight = new THREE.HemisphereLight(0xdcebff, 0x6b604e, 0.88);
      hemiLight.position.set(0, 24, 0);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff6e8, 2.05);
      sunLight.position.set(9, 22, 11);
      sunLight.castShadow = !isSoftwareGl;
      const isBalancedInit =
        stateRef.current.graphicsProfile === 'balanced' || stateRef.current.graphicsProfile === 'low';
      const isUltraInit =
        stateRef.current.graphicsProfile === 'ultra' || stateRef.current.graphicsProfile === 'cinematic';
      const initShadowRes = isBalancedInit
        ? 512
        : isMobileViewportInit
          ? isUltraInit
            ? 1024
            : 768
          : isUltraInit
            ? 2048
            : 1024;
      sunLight.shadow.mapSize.set(initShadowRes, initShadowRes);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 64;
      const d = isMobileViewportInit ? 19 : isUltraInit ? 24 : 21;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.00024;
      sunLight.shadow.normalBias = 0.016;
      sunLight.shadow.radius = isBalancedInit || isMobileViewportInit ? 1.15 : 1.9;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const skyFillLight = new THREE.DirectionalLight(0xa4c6ee, 0.46);
      skyFillLight.position.set(-14, 12, -11);
      skyFillLight.castShadow = false;
      scene.add(skyFillLight);

      const fohFillLight = new THREE.PointLight(0xfff5e0, 0.62, 6.2);
      fohFillLight.position.set(0, 2.1, 9.15);
      scene.add(fohFillLight);

      bootApi.__bpaSetBootProgress?.(60, 'Membangun Lapangan Sound, Panggung & Truk BPA...');
      await yieldFrame();
      if (disposed) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
        return;
      }

      const maxAniso = Math.min(
        isMobileViewportInit ? 4 : 8,
        renderer.capabilities.getMaxAnisotropy()
      );
      let sceneHandles: BuiltSceneHandles;
      try {
        sceneHandles = buildBpaSoundScene(scene, maxAniso, {
          hemiLight,
          sunLight,
          fohFillLight,
        });
      } catch (err) {
        setWebglErrorMsg(
          err instanceof Error
            ? err.message
            : 'Gagal membangun arena 3D di perangkat ini.'
        );
        bootApi.__bpaHideBootSplash?.();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        return;
      }
      sceneHandlesRef.current = sceneHandles;
      const gta6Pipeline: Gta6PostPipelineHandles | null = !isSoftwareGl
        ? createGta6PostPipeline(
            renderer,
            scene,
            camera,
            initW,
            initH,
            renderer.getPixelRatio(),
            isMobileViewportInit
          )
        : null;
      gta6PipelineRef = gta6Pipeline;
      gta6Pipeline?.resize(
        initW,
        initH,
        renderer.getPixelRatio(),
        computeDlssInternalScale(stateRef.current.dlssMode, stateRef.current.graphicsProfile, autoPerfTier)
      );
      sceneHandles.setGraphicsProfile(stateRef.current.graphicsProfile);
      sceneHandles.setGudangDoorOpen(stateRef.current.gudangDoorOpen);
      sceneHandles.setStudioDoorOpen(stateRef.current.studioDoorOpen);
      sceneHandles.setStudioGearTransforms(
        stateRef.current.studioGearTransforms,
        stateRef.current.studioGearMoveMode ? stateRef.current.selectedStudioGearId : null
      );
      sceneHandles.setStudioSwitches(
        stateRef.current.studioSwitches,
        stateRef.current.dmxState.videotronOn
      );
      const primaryInitJob = activeRentalJobsRef.current[0] ?? null;
      const primaryInitSlot = primaryInitJob
        ? VENUE_SLOT_BY_INDEX.get(primaryInitJob.venueSlotIndex)
        : null;
      JOB_VENUE_SLOTS.forEach((slot) => {
        const sJob = activeRentalJobsRef.current.find((j) => j.venueSlotIndex === slot.index);
        sceneHandles.setStageRiggingState(
          sJob ? sJob.stageRigStep : slot.index === 0 ? stageRigStepRef.current : 0,
          sJob?.genre ?? 'orkes',
          slot.index,
          sJob?.soundRigType
        );
      });
      sceneHandles.setRentalJobVisualState(
        primaryInitJob?.phase ?? 'idle',
        false,
        activeRentalJobsRef.current.length,
        primaryInitSlot?.stagePos
      );
      soundEngine.setAmbientAudioEnabled(stateRef.current.ambientAudioEnabled);
      sceneHandles.syncSpeakerBoxes(
        stateRef.current.speakerBoxes,
        stateRef.current.selectedBoxId
      );

      bootApi.__bpaSetBootProgress?.(82, 'Kalibrasi Shader HD & Akustik Outdoor...');
      await yieldFrame();
      if (disposed) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
        return;
      }

      if (!isSoftwareGl) {
        try {
          if (typeof renderer.compileAsync === 'function') {
            await renderer.compileAsync(scene, camera);
          } else {
            renderer.compile(scene, camera);
          }
        } catch {
          // Ignore pre-compile failures; shaders will compile on demand
        }
      }
      if (disposed) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
        return;
      }

    const raycaster = new THREE.Raycaster();
    raycaster.near = 0.05;
    raycaster.far = 16.0;
    const _nearbyInteractables: THREE.Object3D[] = [];
    const _tmpInteractBox = new THREE.Box3();
    const _tmpInteractCenter = new THREE.Vector3();

    const collectNearbyInteractables = (camPos: THREE.Vector3): THREE.Object3D[] => {
      _nearbyInteractables.length = 0;
      const all = sceneHandles.interactables;
      const cx = camPos.x;
      const cz = camPos.z;
      for (let i = 0; i < all.length; i++) {
        const obj = all[i];
        if (!obj.visible) continue;
        const cat = obj.userData?.category;
        if (cat === 'speaker_box') {
          const dx = obj.position.x - cx;
          const dz = obj.position.z - cz;
          if (dx * dx + dz * dz > 256) continue;
        } else if (cat === 'npc_person') {
          const root = obj.parent || obj;
          if (!root.visible) continue;
          const dx = root.position.x - cx;
          const dz = root.position.z - cz;
          if (dx * dx + dz * dz > 256) continue;
        } else {
          let cached = obj.userData.__cachedWorldXZ as [number, number] | undefined;
          if (!cached) {
            _tmpInteractBox.setFromObject(obj).getCenter(_tmpInteractCenter);
            if (!Number.isFinite(_tmpInteractCenter.x)) {
              obj.getWorldPosition(_tmpInteractCenter);
            }
            cached = [_tmpInteractCenter.x, _tmpInteractCenter.z];
            obj.userData.__cachedWorldXZ = cached;
          }
          const dx = cached[0] - cx;
          const dz = cached[1] - cz;
          if (dx * dx + dz * dz > 484) continue;
        }
        _nearbyInteractables.push(obj);
      }
      return _nearbyInteractables;
    };

    const findInteractiveParent = (obj: THREE.Object3D | null): THREE.Object3D | null => {
      let curr = obj;
      while (curr) {
        if (curr.userData && curr.userData.id) return curr;
        curr = curr.parent;
      }
      return null;
    };

    let activePointerId: number | null = null;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let pointerMovedDistance = 0;

    const canvas = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock().catch(() => {});

      activePointerId = e.pointerId;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      pointerMovedDistance = 0;

      const rect = canvas.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(collectNearbyInteractables(camera.position), true);
      if (hits.length > 0) {
        const hitObj = findInteractiveParent(hits[0].object);
        if (hitObj && hitObj.userData) {
          const cat = hitObj.userData.category;
          const chIdx = hitObj.userData.channelIndex;

          // Direct 3D dragging of Mixer, ACC Rack, Laptop, Lighting Desk, or FOH Table when Studio Move Mode is ON!
          if (stateRef.current.studioGearMoveMode && hitObj.userData.studioGearId) {
            const gId = hitObj.userData.studioGearId as StudioGearId;
            const isTableChild =
              gId === 'foh_mixer' || gId === 'foh_acc_rack' || gId === 'foh_laptop';
            const planeY = isTableChild ? 0.82 : 0;
            _dragPlane.set(new THREE.Vector3(0, 1, 0), -planeY);
            if (raycaster.ray.intersectPlane(_dragPlane, _dragIntersect)) {
              const curT = stateRef.current.studioGearTransforms[gId];
              setSelectedStudioGearId(gId);
              playerRef.current.draggingStudioGear = {
                gearId: gId,
                planeY,
                isTableChild,
                startWorldX: _dragIntersect.x,
                startWorldZ: _dragIntersect.z,
                startGearX: curT.x,
                startGearZ: curT.z,
              };
              return;
            }
          }

          // If touching an already-selected speaker box (or any unit in its selected rack), start dragging it in 3D space!
          if (cat === 'speaker_box' && hitObj.userData.speakerBoxId) {
            const boxItem = stateRef.current.speakerBoxes.find(
              (b) => b.id === hitObj.userData.speakerBoxId
            );
            const currentSelected = stateRef.current.speakerBoxes.find(
              (b) => b.id === stateRef.current.selectedBoxId
            );
            if (
              boxItem &&
              isSameSelectedRack(boxItem, currentSelected, stateRef.current.moveWholeRack)
            ) {
              _dragPlane.set(new THREE.Vector3(0, 1, 0), -boxItem.position[1]);
              if (raycaster.ray.intersectPlane(_dragPlane, _dragIntersect)) {
                playerRef.current.draggingSpeakerBox = {
                  boxId: boxItem.id,
                  planeY: boxItem.position[1],
                  offsetX: boxItem.position[0] - _dragIntersect.x,
                  offsetZ: boxItem.position[2] - _dragIntersect.z,
                };
                return;
              }
            }
          }

          if (cat === 'cable_plug' && hitObj.userData.cableId && hitObj.userData.plugEnd) {
            playerRef.current.draggingCable = {
              cableId: hitObj.userData.cableId as string,
              plugEnd: hitObj.userData.plugEnd as 'source' | 'dest',
              startX: e.clientX,
              startY: e.clientY,
              lastWorldPos: hits[0].point.clone(),
            };
            return;
          }

          if (cat === 'fader' && typeof chIdx === 'number') {
            const startVal =
              chIdx === 100
                ? stateRef.current.masterL
                : chIdx === 101
                ? stateRef.current.masterR
                : stateRef.current.channels[chIdx]?.fader ?? 0.75;
            playerRef.current.draggingControl = {
              category: 'fader',
              channelIndex: chIdx,
              startY: e.clientY,
              startValue: startVal,
            };
            if (chIdx < 8) setSelectedChannelIdx(chIdx);
            return;
          }
          if (cat === 'knob' && typeof chIdx === 'number') {
            const startVal = stateRef.current.channels[chIdx]?.gain ?? 0.65;
            playerRef.current.draggingControl = {
              category: 'knob',
              channelIndex: chIdx,
              startY: e.clientY,
              startValue: startVal,
            };
            if (chIdx < 8) setSelectedChannelIdx(chIdx);
            return;
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = playerRef.current;

      // Direct 3D Pull-and-Plug Cable Dragging!
      if (p.draggingCable && activePointerId === e.pointerId) {
        const rect = canvas.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_pointerNdc, camera);

        let resolvedPoint = false;
        const dragHits = raycaster.intersectObjects(collectNearbyInteractables(camera.position), true);
        for (const dh of dragHits) {
          const parentHit = findInteractiveParent(dh.object);
          if (
            parentHit &&
            parentHit.userData?.cableId !== p.draggingCable.cableId &&
            parentHit.userData?.category !== 'cable'
          ) {
            _cableDragPoint.copy(dh.point);
            resolvedPoint = true;
            break;
          }
        }
        if (!resolvedPoint) {
          _dragPlane.set(new THREE.Vector3(0, 1, 0), -Math.max(0.25, p.draggingCable.lastWorldPos.y));
          if (raycaster.ray.intersectPlane(_dragPlane, _dragIntersect)) {
            _cableDragPoint.copy(_dragIntersect);
            resolvedPoint = true;
          } else {
            camera.getWorldDirection(_cableCamNormal);
            _dragPlane.setFromNormalAndCoplanarPoint(_cableCamNormal, p.draggingCable.lastWorldPos);
            if (raycaster.ray.intersectPlane(_dragPlane, _dragIntersect)) {
              _cableDragPoint.copy(_dragIntersect);
              resolvedPoint = true;
            }
          }
        }
        if (resolvedPoint) {
          _cableDragPoint.x = THREE.MathUtils.clamp(_cableDragPoint.x, -25, 25);
          _cableDragPoint.y = THREE.MathUtils.clamp(_cableDragPoint.y, 0.05, 4.5);
          _cableDragPoint.z = THREE.MathUtils.clamp(_cableDragPoint.z, -14, 16);
          p.draggingCable.lastWorldPos.copy(_cableDragPoint);
          sceneHandles.updateLiveCableDrag(
            p.draggingCable.cableId,
            p.draggingCable.plugEnd,
            _cableDragPoint
          );
        }
        return;
      }

      // Direct 3D Studio Gear Dragging (Mixer, ACC Rack, Laptop, Lighting Desk, FOH Table)!
      if (p.draggingStudioGear && activePointerId === e.pointerId) {
        const rect = canvas.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_pointerNdc, camera);
        _dragPlane.set(new THREE.Vector3(0, 1, 0), -p.draggingStudioGear.planeY);
        if (raycaster.ray.intersectPlane(_dragPlane, _dragIntersect)) {
          const dg = p.draggingStudioGear;
          const dwx = _dragIntersect.x - dg.startWorldX;
          const dwz = _dragIntersect.z - dg.startWorldZ;
          if (dg.isTableChild) {
            const fohRot = stateRef.current.studioGearTransforms.foh_table.rotY;
            const cosR = Math.cos(-fohRot);
            const sinR = Math.sin(-fohRot);
            const localDx = dwx * cosR - dwz * sinR;
            const localDz = dwx * sinR + dwz * cosR;
            const nextX = THREE.MathUtils.clamp(dg.startGearX + localDx, -2.05, 2.25);
            const nextZ = THREE.MathUtils.clamp(dg.startGearZ + localDz, -0.45, 0.45);
            setStudioGearTransforms((prev) => ({
              ...prev,
              [dg.gearId]: { ...prev[dg.gearId], x: nextX, z: nextZ },
            }));
          } else {
            const nextX = THREE.MathUtils.clamp(dg.startGearX + dwx, -9.8, 9.8);
            const nextZ = THREE.MathUtils.clamp(dg.startGearZ + dwz, -2.2, 11.4);
            setStudioGearTransforms((prev) => ({
              ...prev,
              [dg.gearId]: { ...prev[dg.gearId], x: nextX, z: nextZ },
            }));
          }
        }
        return;
      }

      // Direct 3D Speaker Box Dragging!
      if (p.draggingSpeakerBox && activePointerId === e.pointerId) {
        const rect = canvas.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_pointerNdc, camera);
        _dragPlane.set(new THREE.Vector3(0, 1, 0), -p.draggingSpeakerBox.planeY);
        if (raycaster.ray.intersectPlane(_dragPlane, _dragIntersect)) {
          const newX = THREE.MathUtils.clamp(
            _dragIntersect.x + p.draggingSpeakerBox.offsetX,
            -44.0,
            82.0
          );
          const newZ = THREE.MathUtils.clamp(
            _dragIntersect.z + p.draggingSpeakerBox.offsetZ,
            -17.5,
            18.5
          );
          const targetId = p.draggingSpeakerBox.boxId;
          const whole = stateRef.current.moveWholeRack;
          setSpeakerBoxes((prev) => {
            const anchor = prev.find((b) => b.id === targetId);
            if (!anchor) return prev;
            if (anchor.type.startsWith('orkes_')) {
              const stageX = THREE.MathUtils.clamp(newX, -5.1, 5.1);
              const stageZ = THREE.MathUtils.clamp(newZ, -9.45, -4.05);
              const onRiser = Math.abs(stageX) <= 2.25 && stageZ >= -9.55 && stageZ <= -7.55;
              const stageY = onRiser ? 1.465 : 1.205;
              return prev.map((b) =>
                b.id === anchor.id ? { ...b, position: [stageX, stageY, stageZ] } : b
              );
            }
            if (anchor.type.startsWith('amp_combo_')) {
              const nextY = getSurfaceFloorY(newX, newZ, anchor.position[1]);
              return prev.map((b) =>
                b.id === anchor.id ? { ...b, position: [newX, nextY, newZ] } : b
              );
            }
            const deltaX = newX - anchor.position[0];
            const deltaZ = newZ - anchor.position[2];
            const moved = prev.map((b) =>
              isSameSelectedRack(b, anchor, whole)
                ? {
                    ...b,
                    position: [
                      THREE.MathUtils.clamp(b.position[0] + deltaX, -44.0, 82.0),
                      b.position[1],
                      THREE.MathUtils.clamp(b.position[2] + deltaZ, -17.5, 18.5),
                    ] as [number, number, number],
                  }
                : b
            );
            return anchor.type === 'sound_truck' ? syncLoadedCargoPositions(moved) : moved;
          });
        }
        return;
      }

      if (p.draggingControl && activePointerId === e.pointerId) {
        const dy = p.draggingControl.startY - e.clientY;
        const deltaVal = dy / 130;
        const nextVal = THREE.MathUtils.clamp(
          p.draggingControl.startValue + deltaVal,
          0,
          1
        );
        const chIdx = p.draggingControl.channelIndex;

        if (p.draggingControl.category === 'fader') {
          if (chIdx === 100) {
            setMasterL(nextVal);
          } else if (chIdx === 101) {
            setMasterR(nextVal);
          } else {
            handleUpdateChannel(chIdx, { fader: nextVal });
          }
        } else if (p.draggingControl.category === 'knob') {
          handleUpdateChannel(chIdx, { gain: nextVal });
        }
        return;
      }

      if (activePointerId === e.pointerId) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        pointerMovedDistance += Math.hypot(dx, dy);

        p.targetYaw -= dx * 0.0042;
        p.targetPitch = THREE.MathUtils.clamp(
          p.targetPitch - dy * 0.0038,
          -Math.PI / 2.3,
          Math.PI / 2.3
        );
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;

      if (playerRef.current.draggingCable) {
        const dc = playerRef.current.draggingCable;
        playerRef.current.draggingCable = null;
        activePointerId = null;
        const movedPx = Math.hypot(e.clientX - dc.startX, e.clientY - dc.startY);
        if (movedPx < 10) {
          handleToggleCable(dc.cableId, dc.plugEnd);
        } else {
          const { sourcePos, destPos } = sceneHandles.getCableAnchorEndpoints(dc.cableId);
          const originPos = dc.plugEnd === 'source' ? sourcePos : destPos;
          const oppPos = dc.plugEnd === 'source' ? destPos : sourcePos;
          const dropPos = dc.lastWorldPos;
          const curCable = stateRef.current.cables.find((c) => c.id === dc.cableId);
          const wasConnected = curCable ? curCable.connected : true;

          let nextConnected: boolean;
          if (wasConnected) {
            // Pulling away > 0.55m from the origin socket (or not dropping onto opposite socket) unplugs it
            nextConnected =
              dropPos.distanceTo(originPos) <= 0.55 || dropPos.distanceTo(oppPos) <= 0.75;
          } else {
            // Pulling a loose plug back within 0.95m of either Speaker or Power Amp socket snaps it in!
            nextConnected =
              dropPos.distanceTo(originPos) <= 0.95 || dropPos.distanceTo(oppPos) <= 0.95;
          }

          soundEngine.playClickSound(nextConnected ? 680 : 360);
          setCables((prev) =>
            prev.map((c) => {
              if (c.id !== dc.cableId) return c;
              if (nextConnected) {
                return {
                  ...c,
                  connected: true,
                  unpluggedEnd: undefined,
                  looseEndPos: undefined,
                };
              }
              return {
                ...c,
                connected: false,
                unpluggedEnd: dc.plugEnd,
                looseEndPos: [
                  Number(dropPos.x.toFixed(2)),
                  Number(Math.max(0.05, Math.min(1.35, dropPos.y)).toFixed(2)),
                  Number(dropPos.z.toFixed(2)),
                ],
              };
            })
          );
        }
        return;
      }

      const wasDragging =
        playerRef.current.draggingControl !== null ||
        playerRef.current.draggingSpeakerBox !== null ||
        playerRef.current.draggingStudioGear !== null;
      playerRef.current.draggingControl = null;
      playerRef.current.draggingSpeakerBox = null;
      playerRef.current.draggingStudioGear = null;
      activePointerId = null;

      if (!wasDragging && pointerMovedDistance < 10) {
        const rect = canvas.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_pointerNdc, camera);
        const hits = raycaster.intersectObjects(collectNearbyInteractables(camera.position), true);
        if (hits.length > 0) {
          const hitObj = findInteractiveParent(hits[0].object);
          if (hitObj && hitObj.userData) {
            const targetInfo: HoveredInteractable = {
              id: hitObj.userData.id,
              title: hitObj.userData.title,
              subtitle: hitObj.userData.subtitle,
              category: hitObj.userData.category,
              channelIndex: hitObj.userData.channelIndex,
              rackUnitId: hitObj.userData.rackUnitId,
              cableId: hitObj.userData.cableId,
              plugEnd: hitObj.userData.plugEnd,
              speakerBoxId: hitObj.userData.speakerBoxId,
              hardcaseItemKey: hitObj.userData.hardcaseItemKey,
              studioGearId: hitObj.userData.studioGearId,
              switchKey: hitObj.userData.switchKey,
              distance: hits[0].distance,
            };
            setHovered(targetInfo);
            hoveredRef.current = targetInfo;
            executeInteractAction(targetInfo);
          }
        } else if (!stateRef.current.carriedBoxId) {
          setSelectedBoxId(null);
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onKeyDown = (e: KeyboardEvent) => {
      playerRef.current.keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      playerRef.current.keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth || window.innerWidth || 800);
      const h = Math.max(1, container.clientHeight || window.innerHeight || 450);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const nextDpr = computeTargetDpr(stateRef.current.graphicsProfile);
      const nextScale = computeDlssInternalScale(
        stateRef.current.dlssMode,
        stateRef.current.graphicsProfile,
        autoPerfTier
      );
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      gta6Pipeline?.resize(w, h, nextDpr, nextScale);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
    resizeObserver?.observe(container);
    const onStageVideoVisibility = () => {
      if (!IS_V10_EDITION) {
        const nextSt = sceneHandles.displays.setCustomVideotronHiddenPaused(document.hidden);
        setStageVideoState(nextSt);
      }
    };
    document.addEventListener('visibilitychange', onStageVideoVisibility);

    const _tmpTruckVec = new THREE.Vector3();
    const _yAxis = new THREE.Vector3(0, 1, 0);
    let frameId = 0;
    const clock = new THREE.Clock();
    let walkStepTimer = 0.28;
    let walkBobPhase = 0;
    let walkBobAmp = 0;
    let lastRaycastTime = 0;
    let lastUiSyncTime = 0;
    let lastShadowSyncTime = 0;
    let lastShadowSnapX = 9999;
    let lastShadowSnapZ = 9999;
    let lastShadowTimeMode: TimeOfDayMode = stateRef.current.timeOfDay;
    let lastAppliedEnvKey: 'day' | 'sore' | 'malam' =
      stateRef.current.timeOfDay === 'malam'
        ? 'malam'
        : stateRef.current.timeOfDay === 'sore'
          ? 'sore'
          : 'day';
    let lastAppliedGraphicsProfile = stateRef.current.graphicsProfile;
    let lastAppliedDlssMode = stateRef.current.dlssMode;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as Partial<WebGL2RenderingContext> | null;
      if (
        gl &&
        typeof gl.fenceSync === 'function' &&
        typeof gl.getSyncParameter === 'function' &&
        typeof gl.deleteSync === 'function' &&
        gl.SYNC_GPU_COMMANDS_COMPLETE !== undefined
      ) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush?.();
        const poll = () => {
          const state = sync && gl.getSyncParameter!(sync, gl.SYNC_STATUS!);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync!(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 70);
      }
    }

    let emaFrameDt = 0.0167;
    let lastAutoScaleTime = 0;
    let lastRenderNowMs = 0;

    function tick() {
      // Target FPS Frame-Pacing Governor (30 FPS / 45 FPS / 60 FPS)
      const nowFrameMs = performance.now();
      const fpsCap = stateRef.current.targetFps;
      if (!isSoftwareGl && fpsCap < 60 && lastRenderNowMs > 0) {
        const minFrameIntervalMs = fpsCap === 30 ? 31.5 : 20.5;
        if (nowFrameMs - lastRenderNowMs < minFrameIntervalMs) {
          frameId = requestAnimationFrame(safeTick);
          return;
        }
      }
      lastRenderNowMs = nowFrameMs;

      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.1);
      const elapsed = clock.getElapsedTime();

      // Pause WebGL draws while app is hidden/backgrounded or context lost
      if (document.hidden || isContextLost) {
        frameId = window.setTimeout(safeTick, 180);
        return;
      }

      // Zero-Blur Smart Auto-Performance Governor:
      // Never drops DPR below crisp 1.05; instead steps down draw-distance culling & shadow cost on entry-level GPUs
      if (!isSoftwareGl && stateRef.current.graphicsProfile === 'auto' && rawDt > 0.002 && rawDt < 0.2) {
        emaFrameDt = emaFrameDt * 0.88 + rawDt * 0.12;
        const slowThreshold = fpsCap === 30 ? 0.042 : fpsCap === 45 ? 0.030 : 0.024;
        const fastThreshold = fpsCap === 30 ? 0.032 : fpsCap === 45 ? 0.022 : 0.0178;
        if (elapsed - lastAutoScaleTime > 1.8) {
          if (emaFrameDt > slowThreshold) {
            if (autoPerfTier === 0) {
              autoPerfTier = 1;
              adaptiveDprScale = 0.88;
              const nextDpr = computeTargetDpr('auto');
              const nextScale = computeDlssInternalScale(stateRef.current.dlssMode, 'auto', 1);
              renderer.setPixelRatio(nextDpr);
              gta6Pipeline?.resize(
                Math.max(1, container?.clientWidth || window.innerWidth || 800),
                Math.max(1, container?.clientHeight || window.innerHeight || 450),
                nextDpr,
                nextScale
              );
              sceneHandles.setGraphicsProfile('medium');
              if (sunLight.shadow.mapSize.x > 512) {
                sunLight.shadow.mapSize.set(512, 512);
                if (sunLight.shadow.map) {
                  sunLight.shadow.map.dispose();
                  sunLight.shadow.map = null;
                }
                shadowDirtyRef.current = true;
              }
              lastAutoScaleTime = elapsed;
            } else if (autoPerfTier === 1) {
              autoPerfTier = 2;
              adaptiveDprScale = 0.85;
              const nextDpr = computeTargetDpr('auto');
              const nextScale = computeDlssInternalScale(stateRef.current.dlssMode, 'auto', 2);
              renderer.setPixelRatio(nextDpr);
              gta6Pipeline?.resize(
                Math.max(1, container?.clientWidth || window.innerWidth || 800),
                Math.max(1, container?.clientHeight || window.innerHeight || 450),
                nextDpr,
                nextScale
              );
              renderer.shadowMap.enabled = false;
              sceneHandles.setGraphicsProfile('low');
              lastAutoScaleTime = elapsed;
            }
          } else if (emaFrameDt < fastThreshold && autoPerfTier > 0 && elapsed - lastAutoScaleTime > 4.0) {
            if (autoPerfTier === 2) {
              autoPerfTier = 1;
              adaptiveDprScale = 0.92;
              const nextDpr = computeTargetDpr('auto');
              const nextScale = computeDlssInternalScale(stateRef.current.dlssMode, 'auto', 1);
              renderer.setPixelRatio(nextDpr);
              gta6Pipeline?.resize(
                Math.max(1, container?.clientWidth || window.innerWidth || 800),
                Math.max(1, container?.clientHeight || window.innerHeight || 450),
                nextDpr,
                nextScale
              );
              renderer.shadowMap.enabled = true;
              shadowDirtyRef.current = true;
              sceneHandles.setGraphicsProfile('medium');
              lastAutoScaleTime = elapsed;
            } else {
              autoPerfTier = 0;
              adaptiveDprScale = 1.0;
              const nextDpr = computeTargetDpr('auto');
              const nextScale = computeDlssInternalScale(stateRef.current.dlssMode, 'auto', 0);
              renderer.setPixelRatio(nextDpr);
              gta6Pipeline?.resize(
                Math.max(1, container?.clientWidth || window.innerWidth || 800),
                Math.max(1, container?.clientHeight || window.innerHeight || 450),
                nextDpr,
                nextScale
              );
              sceneHandles.setGraphicsProfile('auto');
              lastAutoScaleTime = elapsed;
            }
          }
        }
      }

      const p = playerRef.current;
      let isWalkingNow = false;

      // Update kretek cigarette puff timer
      p.puffTimer = Math.max(0, p.puffTimer - dt);

      const telemetry = soundEngine.getTelemetry(
        stateRef.current.channels,
        stateRef.current.rackUnits
      );

      if (stateRef.current.isDrivingTruck) {
        // ====================================================================
        // TRUCK DRIVING & STEERING MODE (Canter HD125 Sound System Box Truck)
        // ====================================================================
        const activeTruck =
          (drivenTruckIdRef.current
            ? stateRef.current.speakerBoxes.find((b) => b.id === drivenTruckIdRef.current)
            : null) ?? stateRef.current.speakerBoxes.find((b) => b.type === 'sound_truck');

        let throttleInput = -p.joyY + p.driveThrottleBtn;
        let steerInput = -p.joyX + p.driveSteerBtn; // Positive = Left, Negative = Right

        if (p.keys['KeyW'] || p.keys['ArrowUp']) throttleInput += 1;
        if (p.keys['KeyS'] || p.keys['ArrowDown']) throttleInput -= 1;
        if (p.keys['KeyA'] || p.keys['ArrowLeft']) steerInput += 1;
        if (p.keys['KeyD'] || p.keys['ArrowRight']) steerInput -= 1;

        throttleInput = THREE.MathUtils.clamp(throttleInput, -1, 1);
        steerInput = THREE.MathUtils.clamp(steerInput, -1, 1);

        // Smooth front wheel steering angle
        p.truckSteerAngle = THREE.MathUtils.lerp(
          p.truckSteerAngle,
          steerInput * 0.52,
          dt * 7.5
        );

        const hasFuel = lifeSimRef.current.truckFuel > 0;
        const topTruckSpeed = hasFuel ? 15.2 : 2.6;
        if (Math.abs(throttleInput) > 0.04) {
          p.truckSpeed = THREE.MathUtils.lerp(
            p.truckSpeed,
            throttleInput * topTruckSpeed,
            dt * (hasFuel ? 2.8 : 2.2)
          );
        } else {
          p.truckSpeed = THREE.MathUtils.lerp(p.truckSpeed, 0, dt * 4.5);
        }

        if (activeTruck) {
          // Turn the truck heading when moving forward or reverse
          if (Math.abs(p.truckSpeed) > 0.06) {
            const dirSign = p.truckSpeed >= 0 ? 1 : -1;
            activeTruck.rotationY +=
              p.truckSteerAngle * dirSign * Math.min(1.0, Math.abs(p.truckSpeed) * 0.35) * dt * 1.5;

            // Accumulate diesel fuel drain, odometer km & mud/oil wear cleanly without per-frame React state updates
            if (hasFuel) {
              pendingFuelDrainRef.current += Math.abs(p.truckSpeed) * dt * 0.045;
              if (pendingFuelDrainRef.current >= 1) {
                const whole = Math.floor(pendingFuelDrainRef.current);
                pendingFuelDrainRef.current -= whole;
                setLifeSim((prev) => ({
                  ...prev,
                  truckFuel: Math.max(0, prev.truckFuel - whole),
                }));
              }
            }
            pendingTruckDistRef.current += Math.abs(p.truckSpeed) * dt;
            if (pendingTruckDistRef.current >= 16) {
              const steps = Math.floor(pendingTruckDistRef.current / 16);
              pendingTruckDistRef.current -= steps * 16;
              const rainingDrive = stateRef.current.weather === 'hujan';
              setLifeSim((prev) => ({
                ...prev,
                truckKmDriven: Math.round(((prev.truckKmDriven ?? 0) + steps * 0.4) * 10) / 10,
                truckWashCleanliness: Math.max(
                  10,
                  (prev.truckWashCleanliness ?? 85) - steps * (rainingDrive ? 3 : 1)
                ),
                truckOilHealth: Math.max(
                  15,
                  (prev.truckOilHealth ?? 90) - steps * 0.4
                ),
              }));
            }
          }

          // Local +Z of the truck model is the front yellow cab!
          const forwardX = Math.sin(activeTruck.rotationY);
          const forwardZ = Math.cos(activeTruck.rotationY);

          const prevTruckX = activeTruck.position[0];
          const nextTruckX = THREE.MathUtils.clamp(
            prevTruckX + forwardX * p.truckSpeed * dt,
            -136.0,
            252.0
          );
          const nextTruckZ = THREE.MathUtils.clamp(
            activeTruck.position[2] + forwardZ * p.truckSpeed * dt,
            -56.0,
            56.0
          );
          // Prevent truck from clipping into Rumah Bangto, Parkiran Mobil/Motor, East Village houses, Rest Area KM 519, or stage decks
          const hitsHouseCompound = nextTruckX < -29.2 && nextTruckZ > -12.8 && nextTruckZ < 12.8;
          const hitsParkingVehicles =
            nextTruckX < -15.6 && nextTruckX > -22.5 && nextTruckZ > -5.9 && nextTruckZ < 3.0;
          const hitsEastVillage =
            nextTruckX > 18.8 && nextTruckX < 25.0 && nextTruckZ > -14.0 && nextTruckZ < 14.0;
          const hitsStageDeck = Math.abs(nextTruckX) < 6.4 && nextTruckZ > -10.5 && nextTruckZ < -3.0;
          const hitsRestAreaBuilding =
            nextTruckX > 95.5 && nextTruckX < 103.5 && nextTruckZ > 20.5 && nextTruckZ < 28.0;
          const hitsJobStageDeck = JOB_VENUE_SLOTS.some(
            (slot) =>
              Math.abs(nextTruckX - slot.stagePos[0]) < 6.2 &&
              Math.abs(nextTruckZ - slot.stagePos[2]) < 3.4
          );
          if (
            !hitsHouseCompound &&
            !hitsParkingVehicles &&
            !hitsEastVillage &&
            !hitsStageDeck &&
            !hitsRestAreaBuilding &&
            !hitsJobStageDeck
          ) {
            activeTruck.position[0] = nextTruckX;
            activeTruck.position[2] = nextTruckZ;

            // Automatic e-Toll deduction when passing GT Trans-Jawa (x≈29.5) or GT Madiun (x≈126.0)
            if (nextTruckZ > 12.0 && nextTruckZ < 21.0) {
              const crossedGtWest =
                (prevTruckX < 29.5 && nextTruckX >= 29.5) ||
                (prevTruckX > 29.5 && nextTruckX <= 29.5);
              const crossedGtMadiun =
                (prevTruckX < 126.0 && nextTruckX >= 126.0) ||
                (prevTruckX > 126.0 && nextTruckX <= 126.0);
              if (
                (crossedGtWest || crossedGtMadiun) &&
                elapsed - lastTollGatePassedRef.current > 4.0
              ) {
                lastTollGatePassedRef.current = elapsed;
                const fare = 18_500;
                if (lifeSimRef.current.eTollBalance >= fare) {
                  soundEngine.playClickSound(960);
                  setLifeSim((prev) => ({
                    ...prev,
                    eTollBalance: Math.max(0, prev.eTollBalance - fare),
                    tolPassCount: prev.tolPassCount + 1,
                  }));
                  showNoticeToast(
                    `${crossedGtMadiun ? 'GT Madiun Jatim' : 'GT Tol Trans-Jawa'}: Tap e-Toll -${formatRupiah(fare)}!`
                  );
                } else {
                  soundEngine.playCarHornSound(false);
                  showNoticeToast('Saldo e-Toll kurang! Palang otomatis darurat terbuka — harap isi e-Toll.');
                }
              }
            }
          } else {
            p.truckSpeed *= -0.25;
          }

          p.truckWheelRot += p.truckSpeed * dt * 2.4;
          soundEngine.updateTruckEngineAudio(true, Math.abs(p.truckSpeed));

          // Update the 3D truck mesh + all loaded cargo boxes via O(1) map lookup
          const truckMesh = sceneHandles.getBoxObjectById(activeTruck.id);
          if (truckMesh) {
            truckMesh.position.set(
              activeTruck.position[0],
              activeTruck.position[1],
              activeTruck.position[2]
            );
            truckMesh.rotation.y = activeTruck.rotationY;
          }

          for (let i = 0; i < stateRef.current.speakerBoxes.length; i++) {
            const cb = stateRef.current.speakerBoxes[i];
            if (cb.loadedOnTruckId === activeTruck.id) {
              const tf = computeCargoWorldTransform(
                activeTruck,
                cb.loadedOffset ?? [0, 0.72, -0.8]
              );
              cb.position[0] = tf.position[0];
              cb.position[1] = tf.position[1];
              cb.position[2] = tf.position[2];
              cb.rotationY = tf.rotationY;
              const cargoMesh = sceneHandles.getBoxObjectById(cb.id);
              if (cargoMesh) {
                cargoMesh.position.set(tf.position[0], tf.position[1], tf.position[2]);
                cargoMesh.rotation.y = tf.rotationY;
              }
            }
          }

          // Position camera either inside the cab (behind the turning 3D steering wheel!) or 3rd-person chase
          const scaleW = activeTruck.dimensions[0] / 2.35;
          const scaleH = activeTruck.dimensions[1] / 2.85;
          const scaleD = activeTruck.dimensions[2] / 5.8;

          const cabVibe =
            Math.sin(elapsed * 38) * (0.002 + Math.abs(p.truckSpeed) * 0.0015);

          if (stateRef.current.truckCamMode === 'cabin') {
            // Right-hand drive driver seat inside the yellow Canter cab looking forward over the steering wheel
            _tmpTruckVec.set(0.48 * scaleW, 1.92 * scaleH + cabVibe, 1.72 * scaleD);
            _tmpTruckVec.applyAxisAngle(_yAxis, activeTruck.rotationY);
            camera.position.set(
              activeTruck.position[0] + _tmpTruckVec.x,
              activeTruck.position[1] + _tmpTruckVec.y,
              activeTruck.position[2] + _tmpTruckVec.z
            );
            // Facing +Z of the truck corresponds to camera.rotation.y = activeTruck.rotationY + Math.PI
            camera.rotation.y = activeTruck.rotationY + Math.PI;
            camera.rotation.x = -0.09;
          } else {
            // 3rd-Person Chase Camera behind & above the truck + towed trailer genset
            _tmpTruckVec.set(0, 4.4 * scaleH, -8.8 * scaleD);
            _tmpTruckVec.applyAxisAngle(_yAxis, activeTruck.rotationY);
            camera.position.set(
              activeTruck.position[0] + _tmpTruckVec.x,
              activeTruck.position[1] + _tmpTruckVec.y,
              activeTruck.position[2] + _tmpTruckVec.z
            );
            camera.rotation.y = activeTruck.rotationY + Math.PI;
            camera.rotation.x = -0.22;
          }
          camera.rotation.z = 0;

          p.pos.copy(camera.position);
          p.targetPos.copy(camera.position);
          soundEngine.updateListenerTransform(
            camera.position.x,
            camera.position.y,
            camera.position.z,
            camera.rotation.y
          );
        }
      } else {
        soundEngine.updateTruckEngineAudio(false, 0);
        const motionEntries = Object.entries(rentalMotionMapRef.current);
        if (motionEntries.length > 0) {
          p.truckWheelRot += dt * 5.2;
          for (const [truckId, rm] of motionEntries) {
            if (rm.mode === 'idle') continue;
            rm.progress = Math.min(1, rm.progress + dt / 14.0);
            const autoTruck = stateRef.current.speakerBoxes.find((b) => b.id === truckId);
            if (!autoTruck) continue;
            const k = rm.mode === 'departing' ? rm.progress : 1 - rm.progress;
            const samplePath = (tRaw: number): [number, number] => {
              const t = THREE.MathUtils.clamp(tRaw, 0, 1);
              const hx = rm.homePos[0];
              const hz = rm.homePos[2];
              const dx = rm.truckPos[0];
              const dz = rm.truckPos[2];
              const rz = rm.roadZ;
              const laneX = -24.8;
              const highwayStartX = dx < laneX ? laneX : -21.0;
              if (t < 0.16) {
                const s = t / 0.16;
                return [THREE.MathUtils.lerp(hx, laneX, s), THREE.MathUtils.lerp(hz, hz + (rz < 0 ? -1.4 : 1.4), s)];
              }
              if (t < 0.30) {
                const s = (t - 0.16) / 0.14;
                return [
                  THREE.MathUtils.lerp(laneX, highwayStartX, s),
                  THREE.MathUtils.lerp(hz + (rz < 0 ? -1.4 : 1.4), rz, s),
                ];
              }
              if (t < 0.84) {
                const s = (t - 0.30) / 0.54;
                return [THREE.MathUtils.lerp(highwayStartX, dx, s), rz];
              }
              const s = (t - 0.84) / 0.16;
              return [dx, THREE.MathUtils.lerp(rz, dz, s)];
            };

            const [tx, tz] = samplePath(k);
            const eps = rm.mode === 'departing' ? 0.015 : -0.015;
            const [nx, nz] = samplePath(k + eps);
            let tyaw = -Math.PI / 2;
            if (Math.hypot(nx - tx, nz - tz) > 0.002) {
              tyaw = Math.atan2(nx - tx, nz - tz);
            }
            if (rm.progress > 0.96) {
              tyaw = -Math.PI / 2;
            }

            autoTruck.position[0] = tx;
            autoTruck.position[2] = tz;
            autoTruck.rotationY = tyaw;
            const truckMesh = sceneHandles.getBoxObjectById(autoTruck.id);
            if (truckMesh) {
              truckMesh.position.set(tx, autoTruck.position[1], tz);
              truckMesh.rotation.y = tyaw;
            }
            for (let i = 0; i < stateRef.current.speakerBoxes.length; i++) {
              const cb = stateRef.current.speakerBoxes[i];
              if (cb.loadedOnTruckId === autoTruck.id) {
                const tf = computeCargoWorldTransform(
                  autoTruck,
                  cb.loadedOffset ?? [0, 0.78, -0.8]
                );
                cb.position[0] = tf.position[0];
                cb.position[1] = tf.position[1];
                cb.position[2] = tf.position[2];
                cb.rotationY = tf.rotationY;
                const cargoMesh = sceneHandles.getBoxObjectById(cb.id);
                if (cargoMesh) {
                  cargoMesh.position.set(tf.position[0], tf.position[1], tf.position[2]);
                  cargoMesh.rotation.y = tf.rotationY;
                }
              }
            }
          }
        }
        // ====================================================================
        // STANDARD FIRST-PERSON WALKING MODE (Operator FOH / Tukang Sound)
        // ====================================================================
        let moveForward = -p.joyY;
        let moveRight = p.joyX;

        if (p.keys['KeyW'] || p.keys['ArrowUp']) moveForward += 1;
        if (p.keys['KeyS'] || p.keys['ArrowDown']) moveForward -= 1;
        if (p.keys['KeyD'] || p.keys['ArrowRight']) moveRight += 1;
        if (p.keys['KeyA'] || p.keys['ArrowLeft']) moveRight -= 1;

        if (Math.abs(moveForward) > 0.01 || Math.abs(moveRight) > 0.01) {
          isWalkingNow = true;
          const ls = lifeSimRef.current;
          const isFatigued = ls.energy < 15 || ls.hunger < 12 || ls.health < 20;
          const walkSpeed = isFatigued ? 2.55 : 3.4;
          _forward.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)).normalize();
          _right.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)).normalize();

          const prevX = p.targetPos.x;
          const prevZ = p.targetPos.z;
          let candX = THREE.MathUtils.clamp(
            prevX + (_forward.x * moveForward + _right.x * moveRight) * walkSpeed * dt,
            -138.0,
            254.0
          );
          let candZ = THREE.MathUtils.clamp(
            prevZ + (_forward.z * moveForward + _right.z * moveRight) * walkSpeed * dt,
            -58.0,
            58.0
          );

          // Enlarged Rumah BPA wall collisions (rumahBpa centered at -35.6, 0, 7.0)
          // Front doorway at x = -32.2, open for z in 6.15..7.85
          const houseFrontWallCross =
            (prevX >= -32.05 && candX < -32.05) || (prevX <= -32.35 && candX > -32.35);
          if (
            houseFrontWallCross &&
            candZ >= 1.7 &&
            candZ <= 12.3 &&
            (candZ < 6.15 || candZ > 7.85)
          ) {
            candX = prevX;
          }
          // North & South outer walls of Rumah BPA (x: -41.5..-32.1, z = 1.7 & z = 12.3)
          if (candX < -32.1 && candX > -41.5 && prevZ > 1.75 && candZ <= 1.75) candZ = 1.75;
          if (candX < -32.1 && candX > -41.5 && prevZ < 1.65 && candZ >= 1.65) candZ = 1.65;
          if (candX < -32.1 && candX > -41.5 && prevZ < 12.25 && candZ >= 12.25) candZ = 12.25;
          if (candX < -32.1 && candX > -41.5 && prevZ > 12.35 && candZ <= 12.35) candZ = 12.35;

          // Gudang BPA wall & Lantai 2 stair/landing physics (world x: -51.0..-31.6, z: -12.2..-0.85)
          // Generous overlapping stair slope (-35.88..-30.90) & top landing (-37.22..-35.48) eliminates any Lantai 1 drop seam!
          const onGudangFloor2Level = p.targetPos.y >= 5.8;
          const inGudangFloor2InteriorXZ =
            candX >= -51.1 && candX <= -30.4 && candZ >= -12.15 && candZ <= -0.74;
          const inGudangStairSlopeXZ =
            candX >= -35.88 && candX <= -30.9 && candZ >= -0.98 && candZ <= 0.46;
          const inGudangTopLandingXZ =
            candX >= -37.22 && candX <= -35.48 && candZ >= -1.06 && candZ <= 0.46;
          const isClimbingMidStairs =
            p.targetPos.y > 1.76 && p.targetPos.y < 6.32 && inGudangStairSlopeXZ;
          const enteringStairsFromBottom =
            p.targetPos.y <= 1.88 &&
            candX >= -32.7 &&
            candX <= -30.9 &&
            candZ >= -0.92 &&
            candZ <= 0.42;
          const enteringStairsFromTop =
            onGudangFloor2Level &&
            inGudangStairSlopeXZ &&
            candX > -35.65 &&
            candZ >= -0.98 &&
            candZ <= 0.42;
          const reachedTopLandingFromStairs =
            (isClimbingMidStairs || p.targetPos.y >= 5.2) &&
            inGudangTopLandingXZ &&
            candX <= -35.65;
          const onStairSlopeNow =
            !reachedTopLandingFromStairs &&
            (isClimbingMidStairs || enteringStairsFromBottom || enteringStairsFromTop);
          const isElevatedFloor2Now =
            reachedTopLandingFromStairs ||
            (onGudangFloor2Level &&
              !onStairSlopeNow &&
              (inGudangTopLandingXZ || inGudangFloor2InteriorXZ));

          if (!isElevatedFloor2Now && !onStairSlopeNow) {
            // Lantai 1 walls: Open loading bay at x = -31.6 for z in -10.25..-2.75
            const gudangFrontFlankCross =
              (prevX >= -31.45 && candX < -31.45) || (prevX <= -31.75 && candX > -31.75);
            const blocksFullBay = !stateRef.current.gudangDoorOpen;
            if (
              gudangFrontFlankCross &&
              (blocksFullBay
                ? candZ >= -12.2 && candZ <= -0.85
                : (candZ >= -12.2 && candZ < -10.25) || (candZ > -2.75 && candZ <= -0.85))
            ) {
              candX = prevX;
            }
            // West back wall at x = -50.85
            const gudangBackWallCross =
              (prevX >= -50.7 && candX < -50.7) || (prevX <= -51.05 && candX > -51.05);
            if (gudangBackWallCross && candZ >= -12.2 && candZ <= -0.85) {
              candX = prevX;
            }
            // North & South outer walls of Gudang BPA Lantai 1 (x: -51.0..-31.5, z = -12.1 & z = -0.9)
            if (candX < -31.5 && candX > -51.0 && prevZ > -12.05 && candZ <= -12.05) candZ = -12.05;
            if (candX < -31.5 && candX > -51.0 && prevZ < -12.25 && candZ >= -12.25) candZ = -12.25;
            if (candX < -31.5 && candX > -51.0 && prevZ < -0.95 && candZ >= -0.95) candZ = -0.95;
            if (candX < -31.5 && candX > -51.0 && prevZ > -0.75 && candZ <= -0.75) candZ = -0.75;
          } else if (isElevatedFloor2Now && !onStairSlopeNow) {
            // Lantai 2 & Balkon Depan (x: -50.7..-30.55, z: -12.0..-0.85; Top Landing z: -0.98..+0.42 at x: -37.18..-35.52)
            if (candZ < -12.0) candZ = -12.0;
            if (candZ <= -0.82 && candX < -50.7) candX = -50.7;
            // Balcony front railing at x = -30.58
            if (candZ <= -0.82 && candX > -30.58) candX = -30.58;
            // Front glass wall at x = -31.6 (open balcony double-door z in -7.65..-5.35)
            const lt2FrontCross =
              (prevX >= -31.45 && candX < -31.45) || (prevX <= -31.75 && candX > -31.75);
            if (lt2FrontCross && candZ <= -0.82 && (candZ < -7.65 || candZ > -5.35)) {
              candX = prevX;
            }
            // South wall z = -0.88 (open staircase doorway x in -37.02..-35.56)
            const lt2SouthCross =
              (prevZ >= -0.78 && candZ < -0.78) || (prevZ <= -0.98 && candZ > -0.98);
            if (lt2SouthCross && (candX < -37.02 || candX > -35.56)) {
              candZ = prevZ;
            }
            // Guardrails on top stair landing (west & south closed, east opens onto stairs)
            if (candZ > -0.82) {
              if (candZ > 0.28) candZ = 0.28;
              if (candX < -37.05) candX = -37.05;
            }
          }

          // Parked Mobil Operasional BPA collision box in Parkiran Gudang (x: -21.45..-16.75, z: -5.35..-3.25)
          if (candX > -21.45 && candX < -16.75 && candZ > -5.35 && candZ < -3.25) {
            if (prevX <= -21.45 || prevX >= -16.75) candX = prevX;
            else candZ = prevZ;
          }

          // Studio Sound System BPA Perimeter Wall Collisions (x: -12.4..+12.4, z: -12.7..+13.1)
          // Open doorways: South Main Double Glass Door (x: -1.65..+1.65 at z = 13.1),
          // West Loading Roller Bay (z: -4.75..+0.75 at x = -12.4 when open), East Exit Door (z: 8.25..9.95 at x = +12.4).
          const studioSouthWallCross =
            (prevZ <= 12.88 && candZ > 12.88) || (prevZ >= 13.32 && candZ < 13.32);
          if (
            studioSouthWallCross &&
            candX >= -12.55 &&
            candX <= 12.55 &&
            (candX < -1.65 || candX > 1.65)
          ) {
            candZ = prevZ;
          }
          const studioNorthWallCross =
            (prevZ >= -12.48 && candZ < -12.48) || (prevZ <= -12.92 && candZ > -12.92);
          if (studioNorthWallCross && candX >= -12.55 && candX <= 12.55) {
            candZ = prevZ;
          }
          const studioWestWallCross =
            (prevX >= -12.18 && candX < -12.18) || (prevX <= -12.62 && candX > -12.62);
          if (
            studioWestWallCross &&
            candZ >= -12.85 &&
            candZ <= 13.25 &&
            (!stateRef.current.studioDoorOpen || candZ < -4.75 || candZ > 0.75)
          ) {
            candX = prevX;
          }
          const studioEastWallCross =
            (prevX <= 12.18 && candX > 12.18) || (prevX >= 12.62 && candX < 12.62);
          if (
            studioEastWallCross &&
            candZ >= -12.85 &&
            candZ <= 13.25 &&
            (candZ < 8.25 || candZ > 9.95)
          ) {
            candX = prevX;
          }

          if (onStairSlopeNow && candX > -35.62) {
            // Keep player safely within exterior stair treads & guardrails
            candZ = THREE.MathUtils.clamp(candZ, -0.76, 0.26);
          }

          p.targetPos.x = candX;
          p.targetPos.z = candZ;

          if (
            p.targetPos.z < -3.55 &&
            p.targetPos.z > -9.95 &&
            Math.abs(p.targetPos.x) < 5.7
          ) {
            const onBandRiser = p.targetPos.z < -7.5 && Math.abs(p.targetPos.x) < 2.35;
            p.targetPos.y = onBandRiser ? 3.06 : 2.8;
          } else if (
            JOB_VENUE_SLOTS.some((slot) => {
              const jobAtSlot = activeRentalJobsRef.current.find(
                (j) => j.venueSlotIndex === slot.index
              );
              const step = jobAtSlot
                ? jobAtSlot.stageRigStep
                : slot.index === 0
                  ? stageRigStepRef.current
                  : 0;
              return (
                step >= 1 &&
                Math.abs(p.targetPos.x - slot.stagePos[0]) < 5.4 &&
                Math.abs(p.targetPos.z - slot.stagePos[2]) < 2.95
              );
            })
          ) {
            const matchedSlot =
              JOB_VENUE_SLOTS.find(
                (s) =>
                  Math.abs(p.targetPos.x - s.stagePos[0]) < 5.4 &&
                  Math.abs(p.targetPos.z - s.stagePos[2]) < 2.95
              ) ?? JOB_VENUE_SLOTS[0];
            const onJobRiser =
              p.targetPos.z < matchedSlot.stagePos[2] - 0.5 &&
              Math.abs(p.targetPos.x - matchedSlot.stagePos[0]) < 2.35;
            p.targetPos.y = onJobRiser ? 3.02 : 2.76;
          } else if (onStairSlopeNow) {
            // Exterior steel staircase along south flank: x = -31.25 (y=0.16) -> x = -35.72 (y=4.68)
            const tStair = THREE.MathUtils.clamp((-31.25 - candX) / 4.47, 0, 1);
            p.targetPos.y = 0.16 + tStair * 4.52 + 1.56;
          } else if (isElevatedFloor2Now) {
            // Walkable Lantai 2, Top Landing & Front Balcony of Gudang BPA (floor y = 4.68 -> eye y = 6.24)
            p.targetPos.y = 6.24;
          } else if (
            p.targetPos.x >= -41.5 &&
            p.targetPos.x <= -29.8 &&
            p.targetPos.z >= 1.65 &&
            p.targetPos.z <= 12.35
          ) {
            // Walkable porch & enlarged interior rooms of Rumah BPA (floor top y = 0.28)
            p.targetPos.y = 1.84;
          } else if (
            p.targetPos.x >= -51.1 &&
            p.targetPos.x <= -30.5 &&
            p.targetPos.z >= -12.15 &&
            p.targetPos.z <= -0.85
          ) {
            // Walkable interior & ramp of Gudang Markas BPA Lantai 1
            p.targetPos.y = 1.72;
          } else {
            p.targetPos.y = 1.56;
          }
        }

        if (isWalkingNow) {
          walkStepTimer += dt;
          walkBobPhase += dt * 7.5;
          walkBobAmp = THREE.MathUtils.lerp(walkBobAmp, 1, 1 - Math.exp(-9 * dt));
          if (walkStepTimer >= 0.42) {
            walkStepTimer = 0;
            const onGudangStairs =
              p.pos.z >= -0.75 &&
              p.pos.z <= 0.25 &&
              p.pos.x >= -37.0 &&
              p.pos.x <= -31.15 &&
              p.pos.y > 1.7 &&
              p.pos.y < 6.0;
            const surface: 'sand' | 'wood' | 'concrete' | 'metal' =
              onGudangStairs
                ? 'metal'
                : p.pos.x >= 30.5 && p.pos.y > 1.65
                  ? 'concrete'
                  : p.pos.y > 2.1
                    ? 'wood'
                    : p.pos.x < -27.5 ||
                        p.pos.x > 25.0 ||
                        Math.abs(p.pos.x - 15.6) < 2.2 ||
                        Math.abs(p.pos.z - 16.5) < 2.2 ||
                        Math.abs(p.pos.z + 15.5) < 2.1 ||
                        Math.abs(p.pos.x + 24.8) < 2.2
                      ? 'concrete'
                      : 'sand';
            soundEngine.playFootstepSound(surface);
          }
        } else {
          walkStepTimer = 0.28;
          walkBobAmp = THREE.MathUtils.lerp(walkBobAmp, 0, 1 - Math.exp(-10 * dt));
        }

        const dampFactor = 1 - Math.exp(-10 * dt);
        p.pos.lerp(p.targetPos, dampFactor);
        p.yaw = THREE.MathUtils.lerp(p.yaw, p.targetYaw, dampFactor);
        p.pitch = THREE.MathUtils.lerp(p.pitch, p.targetPitch, dampFactor);

        let shakeX = 0;
        let shakeY = 0;
        if (
          stateRef.current.audioFx.bassShakeEnabled &&
          telemetry.subBassEnergy > 0.35
        ) {
          const distToStacks = Math.min(
            Math.hypot(p.pos.x - -7.25, p.pos.z - -4.25),
            Math.hypot(p.pos.x - 7.25, p.pos.z - -4.25)
          );
          const proximityMult = Math.min(2.2, 5.5 / (1.8 + distToStacks * 0.45));
          const shakeAmp =
            (telemetry.subBassEnergy - 0.35) *
            0.016 *
            stateRef.current.audioFx.subHoregBoost *
            proximityMult;
          shakeX = Math.sin(elapsed * 52) * shakeAmp;
          shakeY = Math.cos(elapsed * 64) * shakeAmp;
        }

        // Realistic first-person operator head-bob + subtle breathing sway
        const idleBreathY = Math.sin(elapsed * 1.85) * 0.004 * (1 - walkBobAmp);
        const strideBobY = Math.abs(Math.sin(walkBobPhase)) * 0.025 * walkBobAmp;
        const strideSwayX = Math.cos(walkBobPhase) * 0.012 * walkBobAmp;
        const rightX = Math.cos(p.yaw) * strideSwayX;
        const rightZ = -Math.sin(p.yaw) * strideSwayX;

        camera.position.set(
          p.pos.x + shakeX + rightX,
          p.pos.y + shakeY + strideBobY + idleBreathY,
          p.pos.z + rightZ
        );
        camera.rotation.y = p.yaw;
        camera.rotation.x = p.pitch;
        camera.rotation.z = Math.sin(walkBobPhase) * 0.0042 * walkBobAmp;

        // Live 60fps 3D Carry ("Bawa Alat") Transform in Front of Operator
        const activeRig = carriedRigRef.current;
        if (activeRig && stateRef.current.carriedBoxId) {
          const carryDist = 1.55;
          const carryX = THREE.MathUtils.clamp(
            p.pos.x - Math.sin(p.yaw) * carryDist,
            -44.0,
            82.0
          );
          const carryZ = THREE.MathUtils.clamp(
            p.pos.z - Math.cos(p.yaw) * carryDist,
            -17.5,
            18.5
          );
          const floorY = getSurfaceFloorY(carryX, carryZ, p.pos.y - 1.56) + 0.28;
          const dYaw = p.yaw - activeRig.pickupYaw;
          const cosD = Math.cos(dYaw);
          const sinD = Math.sin(dYaw);
          const allSpeakerBoxes = stateRef.current.speakerBoxes;
          for (let bi = 0; bi < allSpeakerBoxes.length; bi++) {
            const cb = allSpeakerBoxes[bi];
            let m: (typeof activeRig.members)[number] | undefined;
            for (let mi = 0; mi < activeRig.members.length; mi++) {
              if (activeRig.members[mi].id === cb.id) {
                m = activeRig.members[mi];
                break;
              }
            }
            if (!m) continue;
            const rx = m.dx * cosD + m.dz * sinD;
            const rz = -m.dx * sinD + m.dz * cosD;
            const wx = THREE.MathUtils.clamp(carryX + rx, -44.0, 82.0);
            const wy = THREE.MathUtils.clamp(floorY + m.dy, 0, 12.5);
            const wz = THREE.MathUtils.clamp(carryZ + rz, -17.5, 18.5);
            const wyRot = m.rotY + dYaw;
            cb.position[0] = wx;
            cb.position[1] = wy;
            cb.position[2] = wz;
            cb.rotationY = wyRot;
            const carriedMesh = sceneHandles.getBoxObjectById(cb.id);
            if (carriedMesh) {
              carriedMesh.position.set(wx, wy, wz);
              carriedMesh.rotation.y = wyRot;
            }
          }
        }

        soundEngine.updateListenerTransform(p.pos.x, p.pos.y, p.pos.z, p.yaw);
      }

      const chList = stateRef.current.channels;
      for (let i = 0; i < chList.length; i++) {
        chList[i].meter = telemetry.channelMeters[i] || 0;
      }

      const fohDx = p.pos.x;
      const fohDz = p.pos.z - 9.0;
      sceneHandles.displays.updateDisplays(
        telemetry.fft,
        stateRef.current.channels,
        stateRef.current.rackUnits,
        stateRef.current.selectedChannelIdx,
        telemetry.masterVuL,
        telemetry.masterVuR,
        telemetry.powerGrid,
        fohDx * fohDx + fohDz * fohDz
      );

      const dmx = stateRef.current.dmxState;
      const stageDx = p.pos.x;
      const stageDz = p.pos.z + 6.8;
      const nearStage = stageDx * stageDx + stageDz * stageDz <= 42 * 42;
      const liveMp3 = soundEngine.getMp3State();
      const cekName = stateRef.current.cekPattern.replace('_', ' ').toUpperCase();
      const videotronTrackLabel =
        liveMp3.isPlaying && liveMp3.fileName
          ? liveMp3.fileName
          : stateRef.current.isCekSound
            ? `CEK SOUND PRO · ${cekName}`
            : VIDEOTRON_IDLE_LABEL;
      sceneHandles.displays.updateVideotron(
        telemetry.fft,
        telemetry.subBassEnergy,
        stateRef.current.isPlaying,
        videotronTrackLabel,
        dmx.mode,
        dmx.videotronOn,
        elapsed,
        nearStage
      );

      sceneHandles.updatePhysicalControls(
        stateRef.current.channels,
        stateRef.current.masterL,
        stateRef.current.masterR,
        stateRef.current.rackUnits,
        stateRef.current.cables,
        telemetry.subBassEnergy,
        stateRef.current.audioFx.hdPhotoTextureEnabled,
        stateRef.current.mixerPowerOn,
        stateRef.current.speakerBoxes,
        stateRef.current.cableRampOpen,
        stateRef.current.openBarricadeGates
      );

      let hasAnyGenset = false;
      let anyGensetPowerOn = false;
      let refGenset: SpeakerBoxItem | null = null;
      const allBoxes = stateRef.current.speakerBoxes;
      for (let i = 0; i < allBoxes.length; i++) {
        const b = allBoxes[i];
        if (b.type === 'power_genset') {
          hasAnyGenset = true;
          if (!refGenset) refGenset = b;
          if (b.powerOn !== false) anyGensetPowerOn = true;
        }
      }
      const gensetHardwareOn = !hasAnyGenset || anyGensetPowerOn;
      const gensetActive = gensetHardwareOn && !telemetry.powerGrid.mcbTripped;
      const gx = refGenset ? refGenset.position[0] : 11.5;
      const gz = refGenset ? refGenset.position[2] : -2.5;
      const distToGenset = Math.hypot(p.pos.x - gx, p.pos.z - gz);
      soundEngine.updateGensetAudio(
        gensetActive && stateRef.current.gensetAudioEnabled,
        distToGenset,
        telemetry.powerGrid.loadPercent / 100
      );
      soundEngine.updateAmbientNatureAudio(
        stateRef.current.timeOfDay,
        stateRef.current.weather,
        elapsed,
        stateRef.current.ambientAudioEnabled
      );

      const horegShakeIntensity = stateRef.current.audioFx.bassShakeEnabled
        ? Math.max(0, telemetry.subBassEnergy - 0.16) *
          (0.45 + stateRef.current.audioFx.subHoregBoost * 0.72)
        : 0;

      const shadowTexelSize = 36 / Math.max(512, sunLight.shadow.mapSize.x);
      const sunSnapX = Math.round(p.pos.x / shadowTexelSize) * shadowTexelSize;
      const sunSnapZ = Math.round(p.pos.z / shadowTexelSize) * shadowTexelSize;
      if (
        Math.abs(sunSnapX - lastShadowSnapX) > 5.5 ||
        Math.abs(sunSnapZ - lastShadowSnapZ) > 5.5 ||
        stateRef.current.timeOfDay !== lastShadowTimeMode
      ) {
        lastShadowSnapX = sunSnapX;
        lastShadowSnapZ = sunSnapZ;
        lastShadowTimeMode = stateRef.current.timeOfDay;
        shadowDirtyRef.current = true;
      }

      // Dynamically react to Graphics Quality Profile or DLSS 5 Mode switches without remounting WebGL
      if (
        stateRef.current.graphicsProfile !== lastAppliedGraphicsProfile ||
        stateRef.current.dlssMode !== lastAppliedDlssMode
      ) {
        lastAppliedGraphicsProfile = stateRef.current.graphicsProfile;
        lastAppliedDlssMode = stateRef.current.dlssMode;
        adaptiveDprScale = 1.0;
        autoPerfTier = 0;
        const nextDpr = computeTargetDpr(lastAppliedGraphicsProfile);
        const nextDlssScale = computeDlssInternalScale(
          lastAppliedDlssMode,
          lastAppliedGraphicsProfile,
          autoPerfTier
        );
        renderer.setPixelRatio(nextDpr);
        const nextW = Math.max(1, container?.clientWidth || window.innerWidth || 800);
        const nextH = Math.max(1, container?.clientHeight || window.innerHeight || 450);
        renderer.setSize(nextW, nextH);
        gta6Pipeline?.resize(nextW, nextH, nextDpr, nextDlssScale);
        const isMobileRuntime = window.innerWidth < 1024 || isNativeCapacitor;
        const isLowMode =
          lastAppliedGraphicsProfile === 'low' || lastAppliedGraphicsProfile === 'balanced';
        const isMedMode = lastAppliedGraphicsProfile === 'medium';
        renderer.shadowMap.enabled = !isSoftwareGl && !isLowMode;
        renderer.shadowMap.type =
          isMobileRuntime || isLowMode || isMedMode
            ? THREE.PCFShadowMap
            : THREE.PCFSoftShadowMap;
        sceneHandles.setGraphicsProfile(lastAppliedGraphicsProfile);
        const nextShadowRes = isLowMode
          ? 512
          : isMedMode
            ? 512
            : isMobileRuntime
              ? lastAppliedGraphicsProfile === 'ultra' || lastAppliedGraphicsProfile === 'cinematic'
                ? 1024
                : 768
              : lastAppliedGraphicsProfile === 'high' || lastAppliedGraphicsProfile === 'auto'
                ? 1024
                : 2048;
        if (sunLight.shadow.mapSize.x !== nextShadowRes) {
          sunLight.shadow.mapSize.set(nextShadowRes, nextShadowRes);
          sunLight.shadow.radius = isLowMode || isMedMode || isMobileRuntime ? 1.1 : 1.75;
          if (sunLight.shadow.map) {
            sunLight.shadow.map.dispose();
            sunLight.shadow.map = null;
          }
        }
        shadowDirtyRef.current = true;
      }

      const tod = stateRef.current.timeOfDay;
      const wth = stateRef.current.weather;
      const targetEnvKey: 'day' | 'sore' | 'malam' =
        tod === 'malam' ? 'malam' : tod === 'sore' ? 'sore' : 'day';
      if (targetEnvKey !== lastAppliedEnvKey) {
        lastAppliedEnvKey = targetEnvKey;
        const nextEnv = ensureEnvTarget(targetEnvKey);
        if (nextEnv) {
          scene.environment = nextEnv.texture;
        }
      }
      const isRainyNow = wth === 'hujan';
      const isCloudyNow = wth === 'mendung' || isRainyNow;
      scene.environmentIntensity =
        targetEnvKey === 'malam'
          ? isRainyNow
            ? 0.72
            : 0.62
          : targetEnvKey === 'sore'
            ? isCloudyNow
              ? 0.96
              : 1.12
            : isCloudyNow
              ? 0.98
              : 1.24;

      // Keep opposing sky-bounce fill light synchronized with time-of-day & overcast scatter
      if (tod === 'malam') {
        skyFillLight.color.setHex(0x4b6aa0);
        skyFillLight.intensity = 0.48;
      } else if (tod === 'sore') {
        skyFillLight.color.setHex(0x9fb2de);
        skyFillLight.intensity = 0.64;
      } else if (tod === 'pagi') {
        skyFillLight.color.setHex(0xcce2fa);
        skyFillLight.intensity = 0.78;
      } else {
        skyFillLight.color.setHex(isRainyNow ? 0xb4c7db : 0xc6e2ff);
        skyFillLight.intensity = isRainyNow ? 0.76 : 0.82;
      }

      const baseExposure =
        tod === 'malam' ? 1.12 : tod === 'sore' ? 1.12 : tod === 'pagi' ? 1.16 : 1.18;
      const cinematicBoost =
        lastAppliedGraphicsProfile === 'cinematic' || lastAppliedGraphicsProfile === 'ultra'
          ? 1.03
          : 1.0;
      renderer.toneMappingExposure = baseExposure * cinematicBoost;

      const fxNowMs = performance.now();
      sceneHandles.updateEnvironmentAndWeather(
        stateRef.current.timeOfDay,
        stateRef.current.weather,
        elapsed,
        dt,
        telemetry.subBassEnergy,
        () => soundEngine.triggerThunderClap(),
        horegShakeIntensity,
        sunSnapX,
        sunSnapZ,
        {
          mode: dmx.mode,
          intensity: dmx.intensity,
          videotronOn: dmx.videotronOn,
          co2Active: fxNowMs < dmx.co2BurstUntil,
          pyroActive: fxNowMs < dmx.pyroBurstUntil,
        }
      );

      sceneHandles.updateOperatorAndTruckState(
        camera,
        elapsed,
        dt,
        stateRef.current.isSmoking,
        p.puffTimer,
        stateRef.current.isDrivingTruck,
        p.truckSteerAngle,
        p.truckWheelRot,
        stateRef.current.truckHeadlightsOn &&
          (stateRef.current.timeOfDay === 'malam' || stateRef.current.isDrivingTruck),
        isWalkingNow || p.pos.distanceTo(p.targetPos) > 0.08,
        gensetActive
      );


      if (activePointerId === null && elapsed - lastRaycastTime > 0.2) {
        lastRaycastTime = elapsed;

        if (!stateRef.current.isDrivingTruck) {
          raycaster.setFromCamera(_centerNdc, camera);
          const hits = raycaster.intersectObjects(collectNearbyInteractables(camera.position), true);
          let found: HoveredInteractable | null = null;
          if (hits.length > 0 && hits[0].distance <= 6.5) {
            const parentObj = findInteractiveParent(hits[0].object);
            if (parentObj && parentObj.userData) {
              found = {
                id: parentObj.userData.id,
                title: parentObj.userData.title,
                subtitle: parentObj.userData.subtitle,
                category: parentObj.userData.category,
                channelIndex: parentObj.userData.channelIndex,
                rackUnitId: parentObj.userData.rackUnitId,
                cableId: parentObj.userData.cableId,
                plugEnd: parentObj.userData.plugEnd,
                speakerBoxId: parentObj.userData.speakerBoxId,
                hardcaseItemKey: parentObj.userData.hardcaseItemKey,
                studioGearId: parentObj.userData.studioGearId,
                switchKey: parentObj.userData.switchKey,
                distance: hits[0].distance,
              };
            }
          }

          if (found?.id !== hoveredRef.current?.id) {
            hoveredRef.current = found;
            setHovered(found);
          }
        } else if (hoveredRef.current !== null) {
          hoveredRef.current = null;
          setHovered(null);
        }

        let zone = 'STUDIO SOUND SYSTEM BPA · INDOOR HALL';
        let onStageNow = false;
        if (stateRef.current.isDrivingTruck) {
          if (p.pos.x < -114) zone = 'TOL PEJAGAN – TEGAL (JATENG BARAT)';
          else if (p.pos.x < -105) zone = p.pos.z > 28 ? 'CILACAP & KEBUMEN SELATAN (JATENG)' : 'PURWOKERTO – BANYUMAS (JATENG)';
          else if (p.pos.x < -86 && p.pos.z >= -12 && p.pos.z <= 12) zone = 'PURWOREJO – MAGELANG · ARENA JOB #1 (JATENG)';
          else if (p.pos.x < -79) zone = p.pos.z > 4 && p.pos.z < 32 ? 'WONOSOBO & DATARAN DIENG (JATENG)' : 'PEKALONGAN PANTURA (JATENG)';
          else if (p.pos.x < -68) zone = p.pos.z > 24 ? 'PURWOREJO – KUTOARJO (JATENG SELATAN)' : p.pos.z < -28 ? 'PEKALONGAN TIMUR PANTURA (JATENG)' : 'KORIDOR WONOSOBO – MAGELANG (JATENG)';
          else if (p.pos.x < -52) zone = 'MAGELANG – BOROBUDUR (JATENG)';
          else if (p.pos.x >= 72 && p.pos.x < 92 && p.pos.z < -28) zone = 'KUDUS – DEMAK – PATI PANTURA (JATENG)';
          else if (p.pos.x >= 87 && p.pos.x < 105.5 && p.pos.z >= -12 && p.pos.z <= 12) zone = 'SOLO – SEMARANG · ARENA JOB #2 (JATENG)';
          else if (p.pos.x >= 90 && p.pos.x < 104) zone = 'REST AREA KM 519 SRAGEN (SPBU TOL)';
          else if (p.pos.x >= 104 && p.pos.x < 114) zone = 'GAPURA BATAS PROVINSI JATENG–JATIM';
          else if (p.pos.x >= 137 && p.pos.x < 160 && p.pos.z >= -12 && p.pos.z <= 12) zone = 'KEDIRI – MADIUN · ARENA JOB #3 (JATIM)';
          else if (p.pos.x >= 114 && p.pos.x < 146) zone = p.pos.z < -28 ? 'TUBAN PANTURA (JATIM)' : 'GT MADIUN – NGAWI (JATIM)';
          else if (p.pos.x >= 146 && p.pos.x < 186) zone = p.pos.z > 28 ? 'BLITAR RAYA (JATIM)' : 'KEDIRI – SIMPANG LIMA GUMUL (JATIM)';
          else if (p.pos.x >= 209 && p.pos.x < 234 && p.pos.z >= -12 && p.pos.z <= 12) zone = 'MALANG – SURABAYA · ARENA JOB #4 (JATIM)';
          else if (p.pos.x >= 186 && p.pos.x < 224) zone = p.pos.z < -24 ? 'SURABAYA – JEMBATAN SURAMADU (JATIM)' : 'MALANG – BATU RAMPAL (JATIM)';
          else if (p.pos.x >= 224) zone = 'PROBOLINGGO – BANYUWANGI (UJUNG TIMUR JATIM)';
          else zone = 'KABIN SOPIR TRUK · TOL TRANS-JAWA';
        } else if (
          p.pos.y > 2.1 &&
          Math.abs(p.pos.x) < 6.0 &&
          p.pos.z < -3.4 &&
          p.pos.z > -10.2
        ) {
          zone = 'STUDIO SOUND BPA · ATAS PANGGUNG';
          onStageNow = true;
        } else {
          if (p.pos.x < -114) {
            zone = 'TEGAL & BREBES BAHARI · JATENG BARAT';
          } else if (p.pos.x < -105) {
            zone = p.pos.z > 28 ? 'CILACAP & KEBUMEN SELATAN · JATENG' : 'PURWOKERTO & BANYUMAS · JATENG';
          } else if (p.pos.x < -86 && p.pos.z >= -12 && p.pos.z <= 12) {
            zone = 'PURWOREJO – MAGELANG · ARENA JOB #1 (JATENG)';
          } else if (p.pos.x < -79) {
            zone = p.pos.z > 4 && p.pos.z < 32 ? 'WONOSOBO & DIENG ASRI · JATENG' : 'PEKALONGAN PANTURA · JATENG';
          } else if (p.pos.x < -68) {
            zone =
              p.pos.z > 24
                ? 'PURWOREJO & KUTOARJO · JATENG SELATAN'
                : p.pos.z < -28
                  ? 'PEKALONGAN TIMUR PANTURA · JATENG'
                  : 'KORIDOR WONOSOBO – MAGELANG · JATENG';
          } else if (p.pos.x < -52.5) {
            zone = 'MAGELANG & BOROBUDUR · JATENG';
          } else if (p.pos.x > 224 && !(p.pos.x < 234 && p.pos.z >= -12 && p.pos.z <= 12)) {
            zone = 'BANYUWANGI & KETAPANG · UJUNG TIMUR JATIM';
          } else if (p.pos.x >= 209 && p.pos.x < 234 && p.pos.z >= -12 && p.pos.z <= 12) {
            zone = 'MALANG – SURABAYA · ARENA JOB #4 (JATIM)';
          } else if (p.pos.x > 186 && p.pos.z < -26) {
            zone = 'SURABAYA & JEMBATAN SURAMADU · JATIM';
          } else if (p.pos.x > 186) {
            zone = 'MALANG & KOTA BATU RAMPAL · JATIM';
          } else if (p.pos.x > 152 && p.pos.z > 26) {
            zone = 'BLITAR RAYA · JATIM SELATAN';
          } else if (p.pos.x >= 137 && p.pos.x < 160 && p.pos.z >= -12 && p.pos.z <= 12) {
            zone = 'KEDIRI – MADIUN · ARENA JOB #3 (JATIM)';
          } else if (p.pos.x > 146) {
            zone = 'KEDIRI & SIMPANG LIMA GUMUL · JATIM';
          } else if (p.pos.x > 118 && p.pos.z < -26) {
            zone = 'TUBAN PANTURA · JAWA TIMUR';
          } else if (p.pos.x > 114) {
            zone = 'NGAWI & MADIUN (GERBANG TOL JATIM)';
          } else if (p.pos.x >= 105 && p.pos.x <= 114) {
            zone = 'PERBATASAN PROVINSI JATENG ↔ JATIM';
          } else if (p.pos.x >= 87 && p.pos.x < 105.5 && p.pos.z >= -12 && p.pos.z <= 12) {
            zone = 'SOLO – SEMARANG · ARENA JOB #2 (JATENG)';
          } else if (p.pos.x >= 92 && p.pos.x < 105) {
            zone = 'REST AREA KM 519 SRAGEN · TOL JATENG';
          } else if (p.pos.x >= 74 && p.pos.x < 92 && p.pos.z < -39) {
            zone = 'KUDUS, DEMAK & PATI PANTURA · JATENG';
          } else if (
            p.pos.x >= -51.5 &&
            p.pos.x < -30.3 &&
            p.pos.z >= -12.2 &&
            p.pos.z <= -0.8 &&
            p.pos.y > 4.2
          ) {
            zone =
              p.pos.x > -31.6
                ? 'BALKON LANTAI 2 GUDANG BPA'
                : p.pos.x < -42.0
                  ? 'LANTAI 2 · MESS ISTIRAHAT KRU & RAPAT BPA'
                  : 'LANTAI 2 · KANTOR ADMIN BPA';
          } else if (
            p.pos.x >= -51.5 &&
            p.pos.x < -31.6 &&
            p.pos.z >= -12.2 &&
            p.pos.z <= -0.8
          ) {
            zone =
              p.pos.x < -41.2
                ? 'GUDANG BARAT · RAK SOUND, TRUSS & KABEL BPA'
                : 'DALAM GUDANG & WORKSHOP AUDIO BPA (LT. 1)';
          } else if (p.pos.x >= -53.0 && p.pos.x < -27.5 && p.pos.z < -0.6 && p.pos.z > -12.6) {
            zone = 'HALAMAN GUDANG MARKAS AUDIO BPA';
          } else if (p.pos.x < -32.2 && p.pos.z >= 1.7 && p.pos.z <= 12.3) {
            if (p.pos.x < -35.6 && p.pos.z < 6.15) {
              zone = 'KAMAR TIDUR UTAMA RUMAH BPA';
            } else if (p.pos.x < -35.6 && p.pos.z <= 8.4) {
              zone = 'DAPUR RUMAH BPA';
            } else if (p.pos.x < -35.6 && p.pos.z > 8.4) {
              zone = 'KAMAR MANDI / WC RUMAH BPA';
            } else if (p.pos.z < 6.0) {
              zone = 'RUANG MAKAN & MEJA KRU BPA';
            } else {
              zone = 'RUANG TAMU & TV RUMAH BPA';
            }
          } else if (p.pos.x < -29.5 && p.pos.z >= 1.5 && p.pos.z <= 12.5) {
            zone = 'TERAS RUMAH BPA · BANGTO PRO AUDIO';
          } else if (p.pos.x < -38.5 && p.pos.z > 16.5) {
            zone = 'TB. SINAR BAJA & TOKO TRIPLEK SOUND';
          } else if (p.pos.x < -38.5 && p.pos.z < -16.5) {
            zone = 'AGEN BRILINK & KONTER PULSA DESA';
          } else if (p.pos.x < -14.5 && p.pos.x > -24.5 && p.pos.z > 3.8 && p.pos.z < 13.8) {
            zone = 'TAMAN AIR MANCUR & GAZEBO DESA BPA';
          } else if (p.pos.x < -19.0 && p.pos.z >= -12.5 && p.pos.z <= 12.5) {
            zone = 'JALAN MENUJU MARKAS BPA';
          } else if (p.pos.x > 84.8) {
            zone = 'SAWAH TERASERING TIMUR DESA BPA';
          } else if (p.pos.x > 28.0 && p.pos.z > 28.5) {
            zone = p.pos.z > 40 ? 'JALUR LINTAS SELATAN JATENG' : 'SAWAH TERASERING SELATAN DESA BPA';
          } else if (p.pos.x > 28.0 && p.pos.z < -28.5) {
            zone = p.pos.z < -40 ? 'SEMARANG TUGU MUDA & PANTURA' : 'SAWAH TERASERING UTARA DESA BPA';
          } else if (p.pos.x >= 28.5 && p.pos.x < 39.5 && p.pos.z > 17.5) {
            zone = 'ALFAMART 24 JAM & ATM DESA BPA';
          } else if (p.pos.x >= 39.5 && p.pos.x < 50.5 && p.pos.z > 17.5) {
            zone = 'INDOMARET & POINT COFFEE DESA';
          } else if (p.pos.x >= 50.5 && p.pos.x < 62.5 && p.pos.z > 17.5) {
            zone = 'SPBU PERTASHOP & BENGKEL TRUK';
          } else if (p.pos.x >= 62.5 && p.pos.x < 75.0 && p.pos.z > 17.5) {
            zone = 'BALAI DESA JOGLO & KANTOR KEPALA DESA';
          } else if (p.pos.x >= 75.0 && p.pos.z > 17.5) {
            zone = 'PUSKESMAS DESA & AMBULANS SIAGA';
          } else if (p.pos.x >= 29.0 && p.pos.x < 43.5 && p.pos.z < -17.5) {
            zone = 'MASJID AGUNG BAITUL MAKMUR';
          } else if (p.pos.x >= 43.5 && p.pos.x < 58.0 && p.pos.z < -17.5) {
            zone = 'PASAR TRADISIONAL & WARUNG BAKSO SOLO';
          } else if (p.pos.x >= 58.0 && p.pos.x < 73.0 && p.pos.z < -17.5) {
            zone = 'SD NEGERI 01 DESA BPA';
          } else if (p.pos.x >= 73.0 && p.pos.z < -17.5) {
            zone = 'LAPANGAN VOLI KARANG TARUNA';
          } else if (p.pos.x > 35.5) {
            zone = 'JALAN TENGAH & TAMAN DESA BPA';
          } else if (p.pos.x > 13.0 && p.pos.z > 14.0) {
            zone = 'POS RONDA & PEREMPATAN DESA';
          } else if (p.pos.x > 13.0 && p.pos.z > 4.5) {
            zone = 'WARUNG MBAK YANTI & JALAN TIMUR';
          } else if (p.pos.x > 13.0) {
            zone = 'JALAN DESA & KAMPUNG TIMUR';
          } else if (p.pos.z > 13.8) {
            zone = 'JALAN DESA SELATAN & ANGKRINGAN';
          } else if (p.pos.z < -13.0) {
            zone = 'AREA MUSHOLA & KAMPUNG UTARA';
          } else if (p.pos.x < -12.4 && p.pos.z >= -13.0 && p.pos.z <= 13.4) {
            zone = 'HALAMAN LOADING STUDIO & DESA BPA';
          } else if (p.pos.z > 7.6 && p.pos.z < 11.5 && Math.abs(p.pos.x) < 2.8) {
            zone = 'STUDIO SOUND BPA · MEJA OPERATOR FOH';
          } else if (p.pos.x < -2.4 && p.pos.z < 0) {
            zone = 'STUDIO SOUND BPA · STACK SPEAKER KIRI';
          } else if (p.pos.x > 2.4 && p.pos.z < 0) {
            zone = 'STUDIO SOUND BPA · STACK SPEAKER KANAN';
          } else if (p.pos.z < -1.5) {
            zone = 'STUDIO SOUND BPA · DEPAN PANGGUNG';
          }
        }
        if (lastOnStageRef.current !== onStageNow) {
          lastOnStageRef.current = onStageNow;
          setIsOnStage(onStageNow);
        }
        if (lastZoneRef.current !== zone) {
          lastZoneRef.current = zone;
          setPlayerZone(zone);
        }
      }

      if (elapsed - lastUiSyncTime > 0.25) {
        lastUiSyncTime = elapsed;
        if (stateRef.current.isDrivingTruck) {
          const kmh = Math.round(Math.abs(p.truckSpeed) * 6.2);
          if (kmh !== lastSpeedUiRef.current) {
            lastSpeedUiRef.current = kmh;
            setTruckSpeedKmh(kmh);
          }
          const targetGps =
            ETS2_JATENG_JATIM_CITIES.find((c) => c.id === activeGpsCityRef.current) ??
            ETS2_JATENG_JATIM_CITIES[5];
          const distM = Math.round(Math.hypot(targetGps.x - p.pos.x, targetGps.z - p.pos.z));
          if (Math.abs(distM - lastGpsDistUiRef.current) >= 2) {
            lastGpsDistUiRef.current = distM;
            setGpsDistanceM(distM);
          }
        } else if (lastSpeedUiRef.current !== 0) {
          lastSpeedUiRef.current = 0;
          setTruckSpeedKmh(0);
        }

        if (stateRef.current.mixerModalOpen && stateRef.current.isPlaying) {
          setChannels((prev) =>
            prev.map((ch, idx) => ({
              ...ch,
              meter: telemetry.channelMeters[idx] || 0,
            }))
          );
        }
        const curMp3 = soundEngine.getMp3State();
        // Tick 1 Hz integer seconds while MP3 is playing OR Mixer modal is open so floating player & mixer stay live without per-frame churn
        const mp3Sig =
          curMp3.isLoaded && (curMp3.isPlaying || stateRef.current.mixerModalOpen)
            ? `${curMp3.fileName}|${curMp3.playlistIndex ?? 0}/${curMp3.playlistCount ?? 0}|${curMp3.isLoaded}|${curMp3.isPlaying}|${curMp3.isDecoding ? 1 : 0}|${Math.floor(curMp3.currentTime)}|${Math.floor(curMp3.duration)}`
            : `${curMp3.fileName}|${curMp3.playlistIndex ?? 0}/${curMp3.playlistCount ?? 0}|${curMp3.isLoaded}|${curMp3.isPlaying}|${curMp3.isDecoding ? 1 : 0}`;
        if (mp3Sig !== lastMp3SigRef.current) {
          lastMp3SigRef.current = mp3Sig;
          setMp3State(curMp3);
          setIsPlaying(curMp3.isPlaying || soundEngine.isCekSoundActive());
        }

        const pg = telemetry.powerGrid;
        const unitProtSig = stateRef.current.rackUnits
          .map((u) => `${u.power ? '1' : '0'}${u.protect ? 'p' : ''}${u.clip ? 'c' : ''}`)
          .join('');
        // Only trigger full App powerGrid re-renders when Rack modal is open OR fault/warning state changes!
        const powerSig = stateRef.current.rackModalOpen
          ? `${Math.round(pg.voltage)}|${Math.round(pg.loadWatts / 50)}|${pg.mcbTripped ? 1 : 0}|${pg.protectCount}|${unitProtSig}`
          : `${pg.mcbTripped ? 1 : 0}|${pg.protectCount}|${pg.overloadWarning ? 1 : 0}`;
        if (powerSig !== lastPowerSigRef.current) {
          lastPowerSigRef.current = powerSig;
          setPowerGrid({ ...pg });
          if (stateRef.current.rackModalOpen || pg.mcbTripped || pg.protectCount > 0) {
            setRackUnits((prev) =>
              prev.map((u) => ({
                ...u,
              }))
            );
          }
        }
      }

      if (
        !isSoftwareGl &&
        renderer.shadowMap.enabled &&
        (shadowDirtyRef.current ||
          ((stateRef.current.isDrivingTruck ||
            Boolean(p.draggingSpeakerBox) ||
            Boolean(stateRef.current.carriedBoxId)) &&
            elapsed - lastShadowSyncTime > 0.42))
      ) {
        shadowDirtyRef.current = false;
        lastShadowSyncTime = elapsed;
        renderer.shadowMap.needsUpdate = true;
      }

      const dlssActiveNow = lastAppliedDlssMode !== 'off';
      const useGta6Post =
        !isSoftwareGl &&
        Boolean(gta6Pipeline) &&
        (dlssActiveNow ||
          (lastAppliedGraphicsProfile !== 'low' &&
            lastAppliedGraphicsProfile !== 'balanced' &&
            !(lastAppliedGraphicsProfile === 'auto' && autoPerfTier >= 2)));
      // V40 Auto Drone Orbit & Dynamic Bass-Drop Camera Shake (zero allocations inside rAF)
      const v40Cfg = v40Ref.current;
      if (v40Cfg.droneOrbitActive) {
        v40Cfg.droneAngle += dt * 0.24;
        const focusX = stateRef.current.isDrivingTruck ? p.pos.x : 0;
        const focusZ = stateRef.current.isDrivingTruck ? p.pos.z : -3.8;
        const radius = stateRef.current.isDrivingTruck ? 12.5 : 19.5;
        camera.position.set(
          focusX + Math.sin(v40Cfg.droneAngle) * radius,
          stateRef.current.isDrivingTruck ? 5.2 : 6.4 + Math.sin(v40Cfg.droneAngle * 1.4) * 1.4,
          focusZ + Math.cos(v40Cfg.droneAngle) * radius,
        );
        camera.lookAt(focusX, stateRef.current.isDrivingTruck ? 1.8 : 2.6, focusZ);
      } else if (
        v40Cfg.bassShakeEnabled &&
        !stateRef.current.isDrivingTruck &&
        (stateRef.current.isPlaying || stateRef.current.isCekSound || v40Cfg.isBattleActive)
      ) {
        const shakeStrength = v40Cfg.isBattleActive ? 0.022 : stateRef.current.isCekSound ? 0.016 : 0.008;
        const pulse = Math.max(0, Math.sin(elapsed * 14.5));
        camera.position.x += Math.sin(elapsed * 37.0) * shakeStrength * pulse;
        camera.position.y += Math.cos(elapsed * 29.0) * shakeStrength * pulse * 0.85;
      }

      if (useGta6Post && gta6Pipeline) {
        const enableBloom =
          lastAppliedGraphicsProfile !== 'low' &&
          lastAppliedGraphicsProfile !== 'balanced' &&
          lastAppliedGraphicsProfile !== 'medium' &&
          !(lastAppliedGraphicsProfile === 'auto' && autoPerfTier >= 1);
        const ultraClarity =
          lastAppliedGraphicsProfile === 'ultra' ||
          lastAppliedGraphicsProfile === 'cinematic' ||
          lastAppliedDlssMode === 'quality';
        const inStudioNow =
          p.pos.x >= -13.2 && p.pos.x <= 13.2 && p.pos.z >= -13.5 && p.pos.z <= 13.9;
        const curDlssScale = computeDlssInternalScale(
          lastAppliedDlssMode,
          lastAppliedGraphicsProfile,
          autoPerfTier
        );
        gta6Pipeline.updateMood(
          tod,
          wth,
          inStudioNow,
          enableBloom,
          ultraClarity,
          lastAppliedDlssMode,
          curDlssScale
        );
        gta6Pipeline.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(safeTick);
      } else {
        frameId = requestAnimationFrame(safeTick);
      }
    }

      let firstFrameHidden = false;
      function safeTick() {
        try {
          tick();
        } catch (err) {
          setWebglErrorMsg(
            err instanceof Error
              ? err.message
              : 'Render 3D mengalami kendala memori pada perangkat.'
          );
        }
        if (!firstFrameHidden) {
          firstFrameHidden = true;
          bootApi.__bpaSetBootProgress?.(100, 'Siap Dimainkan!');
          bootApi.__bpaHideBootSplash?.();
        }
      }

      safeTick();

      cleanupScene = () => {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onResize);
        document.removeEventListener('visibilitychange', onStageVideoVisibility);
        resizeObserver?.disconnect();
        renderer.domElement.removeEventListener('webglcontextlost', onWebGLContextLost, false);
        renderer.domElement.removeEventListener('webglcontextrestored', onWebGLContextRestored, false);
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        envRenderTargets.day?.dispose();
        envRenderTargets.sore?.dispose();
        envRenderTargets.malam?.dispose();
        gta6Pipeline?.dispose();
        sceneHandles.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(bootRafId);
      cleanupScene?.();
    };
  }, [executeInteractAction, handleUpdateChannel]);

  const activeChannel = channels[selectedChannelIdx] || channels[0];
  const heldCable = cables.find((c) => c.id === heldCableId) || null;
  const selectedBox = speakerBoxes.find((b) => b.id === selectedBoxId) || null;
  const activeTruck =
    (selectedBox?.type === 'sound_truck' ? selectedBox : null) ??
    speakerBoxes.find((b) => b.type === 'sound_truck') ??
    null;
  const truckCargoCount = useMemo(
    () =>
      activeTruck
        ? speakerBoxes.filter((b) => b.loadedOnTruckId === activeTruck.id).length
        : 0,
    [activeTruck, speakerBoxes]
  );
  const gensetPowerOn = useMemo(() => {
    const gensetBoxesForUi = speakerBoxes.filter((b) => b.type === 'power_genset');
    return (
      (gensetBoxesForUi.length === 0 || gensetBoxesForUi.some((b) => b.powerOn !== false)) &&
      !powerGrid.mcbTripped
    );
  }, [speakerBoxes, powerGrid.mcbTripped]);
  const orkesCounts = useMemo(
    () =>
      speakerBoxes.reduce<Partial<Record<SpeakerBoxType, number>>>((acc, b) => {
        acc[b.type] = (acc[b.type] ?? 0) + 1;
        return acc;
      }, {}),
    [speakerBoxes]
  );
  const factoryStockTotal = useMemo(
    () =>
      Object.values(factoryState.stockByProduct).reduce(
        (sum, count) => sum + (count ?? 0),
        0
      ),
    [factoryState.stockByProduct]
  );
  const faultyEquipmentCount = useMemo(
    () =>
      Object.values(equipmentHealthMap).filter((rec) => rec.health < 92 || Boolean(rec.fault))
        .length +
      rackUnits.filter((u) => Boolean(u.protect)).length +
      cables.filter((c) => !c.connected).length,
    [equipmentHealthMap, rackUnits, cables]
  );
  const unpaidCrewCount = useMemo(
    () =>
      CREW_AND_VILLAGE_ROSTER.filter(
        (m) =>
          m.division === 'gudang' &&
          (payrollState.paidMonthsByCrewId[m.id] ?? 0) < payrollState.simMonth
      ).length,
    [payrollState.paidMonthsByCrewId, payrollState.simMonth]
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-zinc-950 select-none">
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        className={`absolute inset-0 h-full w-full ${
          graphicsProfile === 'cinematic' ? 'bpa-cinematic-grade' : ''
        }`}
      />

      {contextLostBanner && !webglErrorMsg && (
        <div className="fixed inset-x-0 top-16 z-50 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-zinc-950/95 px-4 py-2.5 text-xs font-semibold text-amber-200 shadow-2xl">
          <span>Memulihkan grafik 3D perangkat...</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-zinc-950"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {webglErrorMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/95 px-6 text-center">
          <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-zinc-900 p-6 shadow-2xl">
            <h2 className="text-base font-bold tracking-wide text-amber-400">
              Grafik 3D Tidak Dapat Dimuat
            </h2>
            <p className="mt-2 text-xs text-zinc-300">
              Perangkat atau browser Anda membatasi WebGL. Anda tetap bisa beralih ke Mode Hemat
              Grafis atau memuat ulang halaman.
            </p>
            <p className="mt-2 rounded-lg bg-zinc-950 px-3 py-2 text-[11px] text-zinc-400">
              {webglErrorMsg}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem('bpa_graphics_profile_v4', 'low');
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="flex-1 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
              >
                Mode Hemat &amp; Muat Ulang
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Optical Camera Vignette (non-blocking, enhances photorealism depth) */}
      <div
        className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-500 ${
          graphicsProfile === 'cinematic'
            ? 'bpa-optical-vignette-strong opacity-100'
            : 'bpa-optical-vignette opacity-80'
        }`}
      />

      {/* Clean Cinema Camera Mode Controls + Transparent Walking Joystick */}
      {cinemaMode && (
        <>
          {!isDrivingTruck ? (
            <div className="fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] left-[max(0.85rem,env(safe-area-inset-left))] z-30">
              <div
                ref={cinemaJoyBaseRef}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  cinemaJoyTouchIdRef.current = e.pointerId;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const cx = rect.left + rect.width / 2;
                  const cy = rect.top + rect.height / 2;
                  const maxR = rect.width * 0.36;
                  let dx = e.clientX - cx;
                  let dy = e.clientY - cy;
                  const dist = Math.hypot(dx, dy);
                  if (dist > maxR) {
                    dx = (dx / dist) * maxR;
                    dy = (dy / dist) * maxR;
                  }
                  setCinemaJoyKnob({ x: dx, y: dy });
                  playerRef.current.joyX = dx / maxR;
                  playerRef.current.joyY = dy / maxR;
                }}
                onPointerMove={(e) => {
                  if (cinemaJoyTouchIdRef.current !== e.pointerId) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const cx = rect.left + rect.width / 2;
                  const cy = rect.top + rect.height / 2;
                  const maxR = rect.width * 0.36;
                  let dx = e.clientX - cx;
                  let dy = e.clientY - cy;
                  const dist = Math.hypot(dx, dy);
                  if (dist > maxR) {
                    dx = (dx / dist) * maxR;
                    dy = (dy / dist) * maxR;
                  }
                  setCinemaJoyKnob({ x: dx, y: dy });
                  playerRef.current.joyX = dx / maxR;
                  playerRef.current.joyY = dy / maxR;
                }}
                onPointerUp={() => {
                  cinemaJoyTouchIdRef.current = null;
                  setCinemaJoyKnob({ x: 0, y: 0 });
                  playerRef.current.joyX = 0;
                  playerRef.current.joyY = 0;
                }}
                onPointerCancel={() => {
                  cinemaJoyTouchIdRef.current = null;
                  setCinemaJoyKnob({ x: 0, y: 0 });
                  playerRef.current.joyX = 0;
                  playerRef.current.joyY = 0;
                }}
                className="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-black/15 cursor-pointer touch-none"
                title="Joystick Jalan (Mode Sinematik)"
              >
                <div className="pointer-events-none h-11 w-11 rounded-full border border-white/15" />
                <div
                  style={{
                    transform: `translate(${cinemaJoyKnob.x}px, ${cinemaJoyKnob.y}px)`,
                  }}
                  className="pointer-events-none absolute flex h-10 w-10 items-center justify-center rounded-full border border-white/45 bg-white/20"
                >
                  <div className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
                </div>
              </div>
            </div>
          ) : (
            <div className="fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] left-[max(0.85rem,env(safe-area-inset-left))] z-30 flex items-center gap-2">
              <button
                onPointerDown={() => {
                  playerRef.current.driveSteerBtn = 1;
                }}
                onPointerUp={() => {
                  playerRef.current.driveSteerBtn = 0;
                }}
                onPointerLeave={() => {
                  playerRef.current.driveSteerBtn = 0;
                }}
                onPointerCancel={() => {
                  playerRef.current.driveSteerBtn = 0;
                }}
                className="flex h-11 w-12 items-center justify-center rounded-xl border border-white/25 bg-black/20 text-xs font-bold text-white/80 touch-none"
              >
                ◄
              </button>
              <button
                onPointerDown={() => {
                  playerRef.current.driveSteerBtn = -1;
                }}
                onPointerUp={() => {
                  playerRef.current.driveSteerBtn = 0;
                }}
                onPointerLeave={() => {
                  playerRef.current.driveSteerBtn = 0;
                }}
                onPointerCancel={() => {
                  playerRef.current.driveSteerBtn = 0;
                }}
                className="flex h-11 w-12 items-center justify-center rounded-xl border border-white/25 bg-black/20 text-xs font-bold text-white/80 touch-none"
              >
                ►
              </button>
              <button
                onPointerDown={() => {
                  playerRef.current.driveThrottleBtn = 1;
                }}
                onPointerUp={() => {
                  playerRef.current.driveThrottleBtn = 0;
                }}
                onPointerLeave={() => {
                  playerRef.current.driveThrottleBtn = 0;
                }}
                onPointerCancel={() => {
                  playerRef.current.driveThrottleBtn = 0;
                }}
                className="flex h-11 px-3.5 items-center justify-center rounded-xl border border-emerald-400/35 bg-black/20 text-[11px] font-bold text-emerald-300/90 touch-none"
              >
                GAS
              </button>
            </div>
          )}

        </>
      )}

      {/* Hidden Local Video Picker for 9m × 3m Stage LED Videotron (V20 Only) */}
      {!IS_V10_EDITION && (
        <input
          ref={stageVideoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleSelectStageVideoFile(file);
            }
            e.target.value = '';
          }}
        />
      )}

      {/* Floating Quick Toolbar when Studio Move Mode (Geser Mixer/Rak/Lighting/Meja) is Active (V20 Only) */}
      {!IS_V10_EDITION && !cinemaMode && studioGearMoveMode && (
        <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 flex max-w-[96vw] flex-wrap items-center justify-center gap-1.5 rounded-xl border border-cyan-400/70 bg-zinc-950/96 px-3 py-2 text-[11px] text-zinc-100 shadow-2xl">
          <span className="font-bold text-cyan-300 mr-1">
            GESER:{' '}
            {selectedStudioGearId === 'foh_mixer'
              ? 'Mixer Mackie 32·8'
              : selectedStudioGearId === 'foh_acc_rack'
                ? 'Rak ACC Klark'
                : selectedStudioGearId === 'foh_laptop'
                  ? 'Laptop RTA'
                  : selectedStudioGearId === 'studio_lighting_desk'
                    ? 'Meja Lighting DMX'
                    : 'Meja FOH'}
          </span>
          {(
            [
              { id: 'foh_mixer', label: 'Mixer' },
              { id: 'foh_acc_rack', label: 'Rak ACC' },
              { id: 'foh_laptop', label: 'Laptop' },
              { id: 'studio_lighting_desk', label: 'Meja DMX' },
              { id: 'foh_table', label: 'Meja FOH' },
            ] as { id: StudioGearId; label: string }[]
          ).map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedStudioGearId(g.id)}
              className={`rounded px-2 py-1 text-[10px] font-bold border ${
                selectedStudioGearId === g.id
                  ? 'border-cyan-300 bg-cyan-400 text-zinc-950'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-300'
              }`}
            >
              {g.label}
            </button>
          ))}
          {selectedStudioGearId && (
            <>
              <button
                onClick={() => handleMoveStudioGear(selectedStudioGearId, -0.14, 0)}
                className="rounded border border-cyan-400/60 bg-cyan-500/20 px-2 py-1 text-[10px] font-bold text-cyan-200"
                title="Geser Kiri"
              >
                ←
              </button>
              <button
                onClick={() => handleMoveStudioGear(selectedStudioGearId, 0, -0.14)}
                className="rounded border border-cyan-400/60 bg-cyan-500/20 px-2 py-1 text-[10px] font-bold text-cyan-200"
                title="Geser Maju"
              >
                ↑
              </button>
              <button
                onClick={() => handleMoveStudioGear(selectedStudioGearId, 0, 0.14)}
                className="rounded border border-cyan-400/60 bg-cyan-500/20 px-2 py-1 text-[10px] font-bold text-cyan-200"
                title="Geser Mundur"
              >
                ↓
              </button>
              <button
                onClick={() => handleMoveStudioGear(selectedStudioGearId, 0.14, 0)}
                className="rounded border border-cyan-400/60 bg-cyan-500/20 px-2 py-1 text-[10px] font-bold text-cyan-200"
                title="Geser Kanan"
              >
                →
              </button>
              <button
                onClick={() => handleRotateStudioGear(selectedStudioGearId, -15)}
                className="rounded border border-amber-400/60 bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-200"
              >
                ↺ -15°
              </button>
              <button
                onClick={() => handleRotateStudioGear(selectedStudioGearId, 15)}
                className="rounded border border-amber-400/60 bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-200"
              >
                ↻ +15°
              </button>
            </>
          )}
          <button
            onClick={handleResetStudioGear}
            className="rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-[10px] font-bold text-zinc-200"
          >
            Reset
          </button>
          <button
            onClick={handleToggleStudioGearMoveMode}
            className="rounded border border-emerald-400 bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-zinc-950"
          >
            Selesai
          </button>
        </div>
      )}

      {/* Sleek Studio Stage Video & Switchboard Panel (V20 Only) */}
      {!IS_V10_EDITION && !cinemaMode && stageVideoPanelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
          <div className="w-full max-w-md rounded-2xl border border-cyan-500/50 bg-zinc-950/96 p-4 text-zinc-100 shadow-2xl flex flex-col gap-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div>
                <h3 className="text-sm font-extrabold text-cyan-300 tracking-wide">
                  LAYAR PANGGUNG 9×3M &amp; KONTROL STUDIO
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Putar Video Sendiri sesuai ukuran layar · Saklar Studio · Kameramen &amp; Lighting
                </p>
              </div>
              <button
                onClick={() => setStageVideoPanelOpen(false)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-bold text-zinc-300 hover:text-white"
              >
                Tutup
              </button>
            </div>

            {/* Section 1: Custom Video on 9m × 3m Stage LED Screen */}
            <div className="rounded-xl border border-fuchsia-500/40 bg-fuchsia-950/20 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-fuchsia-300">
                  Video Layar Panggung Sendiri (MP4 / WebM)
                </span>
                <button
                  onClick={() => handleToggleStudioSwitch('videotronPower')}
                  className={`rounded px-2 py-0.5 text-[10px] font-bold border ${
                    dmxState.videotronOn
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  Layar: {dmxState.videotronOn ? 'ON' : 'OFF'}
                </button>
              </div>

              <button
                onClick={() => stageVideoInputRef.current?.click()}
                className="w-full rounded-lg border border-cyan-400/70 bg-cyan-500/20 py-2 text-xs font-extrabold text-cyan-200 hover:bg-cyan-500/30"
              >
                {stageVideoState.hasVideo
                  ? `Ganti Video (${stageVideoState.fileName ?? 'Terpasang'})`
                  : 'Pilih Video Sendiri dari Galeri / File'}
              </button>

              {stageVideoState.hasVideo && (
                <>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={handleToggleStageVideoPlay}
                      className="rounded-lg border border-emerald-400/60 bg-emerald-500/20 py-1.5 text-[11px] font-bold text-emerald-200"
                    >
                      {stageVideoState.isPlaying ? 'Pause Video' : 'Play Video'}
                    </button>
                    <button
                      onClick={handleToggleStageVideoMute}
                      className={`rounded-lg border py-1.5 text-[11px] font-bold ${
                        stageVideoState.isMuted
                          ? 'border-zinc-700 bg-zinc-900 text-zinc-300'
                          : 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      }`}
                    >
                      {stageVideoState.isMuted ? 'Suara: Mute' : 'Suara: ON'}
                    </button>
                    <button
                      onClick={handleClearStageVideo}
                      className="rounded-lg border border-rose-500/50 bg-rose-500/15 py-1.5 text-[11px] font-bold text-rose-200"
                    >
                      Hapus Video
                    </button>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-semibold text-zinc-400">
                      Ukuran Video di Layar Panggung (9m × 3m):
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'cover', label: 'Pas Penuh' },
                          { id: 'contain', label: 'Utuh Asli' },
                          { id: 'fill', label: 'Regang 9×3m' },
                        ] as { id: VideotronVideoFitMode; label: string }[]
                      ).map((fm) => (
                        <button
                          key={fm.id}
                          onClick={() => handleSetStageVideoFitMode(fm.id)}
                          className={`rounded-lg py-1 text-[10px] font-bold border ${
                            stageVideoState.fitMode === fm.id
                              ? 'border-amber-300 bg-amber-400 text-zinc-950'
                              : 'border-zinc-700 bg-zinc-900 text-zinc-300'
                          }`}
                        >
                          {fm.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Section 2: Studio Physical Switches ON/OFF */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 flex flex-col gap-2">
              <span className="text-xs font-bold text-amber-300">
                Saklar Studio &amp; Peralatan ON / OFF
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => handleToggleStudioSwitch('workLightsOn')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                    studioSwitches.workLightsOn
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Lampu Studio: {studioSwitches.workLightsOn ? 'ON' : 'GELAP'}
                </button>
                <button
                  onClick={() => setMixerPowerOn((p) => !p)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                    mixerPowerOn
                      ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Mixer Power: {mixerPowerOn ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => handleToggleStudioSwitch('dmxConsolePowerOn')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                    studioSwitches.dmxConsolePowerOn
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Console DMX: {studioSwitches.dmxConsolePowerOn ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => handleToggleStudioSwitch('onAirSignOn')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                    studioSwitches.onAirSignOn
                      ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Sign ON-AIR: {studioSwitches.onAirSignOn ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => handleToggleStudioSwitch('hazeMachineOn')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                    studioSwitches.hazeMachineOn
                      ? 'border-purple-400/70 bg-purple-500/20 text-purple-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Mesin Haze: {studioSwitches.hazeMachineOn ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => handleToggleStudioSwitch('mixerLampOn')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                    studioSwitches.mixerLampOn
                      ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Lampu Mixer: {studioSwitches.mixerLampOn ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => handleToggleStudioSwitch('phantom48vOn')}
                  className={`col-span-2 rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                    studioSwitches.phantom48vOn
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  Phantom Power +48V Mixer: {studioSwitches.phantom48vOn ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Section 3: Studio Crew Cameras & Move Mode */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => {
                  setStageVideoPanelOpen(false);
                  handleToggleStudioGearMoveMode();
                }}
                className="col-span-2 rounded-lg border border-cyan-400/70 bg-cyan-500/20 py-2 text-xs font-extrabold text-cyan-200"
              >
                {studioGearMoveMode
                  ? 'Matikan Mode Geser Mixer / Rak / Lighting'
                  : 'Geser Posisi Mixer, Rak ACC, Laptop & Meja DMX'}
              </button>
              <button
                onClick={() => {
                  setStageVideoPanelOpen(false);
                  handleJumpStudioCamera('cam1');
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 text-[11px] font-bold text-zinc-200"
              >
                Cam 1 Broadcast
              </button>
              <button
                onClick={() => {
                  setStageVideoPanelOpen(false);
                  handleJumpStudioCamera('cam2');
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 text-[11px] font-bold text-zinc-200"
              >
                Cam 2 Gimbal
              </button>
              <button
                onClick={() => {
                  setStageVideoPanelOpen(false);
                  handleJumpStudioCamera('lighting');
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 text-[11px] font-bold text-amber-200"
              >
                Operator Lighting
              </button>
              <button
                onClick={() => {
                  setStageVideoPanelOpen(false);
                  handleJumpStudioCamera('switchboard');
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 text-[11px] font-bold text-emerald-200"
              >
                Panel Saklar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Android Landscape First-Person HUD Overlay */}
      {!cinemaMode && (
      <MobileHud
        playerZone={playerZone}
        isOnStage={isOnStage}
        hovered={hovered}
        heldCable={heldCable}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        isCekSound={isCekSound}
        onToggleCekSound={handleToggleCekSound}
        sourceMode={sourceMode}
        onChangeSource={handleChangeSource}
        onOpenMixer={() => {
          soundEngine.init();
          setMixerModalOpen(true);
        }}
        onOpenRack={() => {
          soundEngine.init();
          setRackModalTab('rack');
          setRackModalOpen(true);
        }}
        onTriggerInteract={() => executeInteractAction(hovered)}
        onToggleStageClimb={handleToggleStageClimb}
        onSelectPreset={handleSelectPreset}
        onJoystickMove={(dx, dy) => {
          playerRef.current.joyX = dx;
          playerRef.current.joyY = dy;
        }}
        selectedChannel={activeChannel}
        onQuickFaderChange={(val) => {
          soundEngine.init();
          handleUpdateChannel(selectedChannelIdx, { fader: val });
        }}
        showRefPhoto={showRefPhoto}
        onToggleRefPhoto={() => setShowRefPhoto((prev) => !prev)}
        timeOfDay={timeOfDay}
        onChangeTimeOfDay={handleChangeTimeOfDay}
        autoTime={autoTime}
        onToggleAutoTime={handleToggleAutoTime}
        weather={weather}
        onChangeWeather={handleChangeWeather}
        autoWeather={autoWeather}
        onToggleAutoWeather={handleToggleAutoWeather}
        clockLabel={clockLabel}
        mp3State={mp3State}
        onUploadMp3={handleUploadMp3}
        onUploadMp3Files={handleUploadMp3Files}
        onNextMp3={handleNextMp3}
        onPrevMp3={handlePrevMp3}
        onSeekMp3={handleSeekMp3}
        onStopMp3={handleStopRewindMp3}
        audioFx={audioFx}
        onUpdateAudioFx={handleUpdateAudioFx}
        selectedBox={selectedBox}
        isCarryingBox={Boolean(carriedBoxId && carriedBoxId === selectedBoxId)}
        onToggleCarryBox={handleToggleCarryBox}
        moveWholeRack={moveWholeRack}
        onToggleMoveWholeRack={() => setMoveWholeRack((prev) => !prev)}
        onSelectBox={handleSelectBoxSafe}
        onMoveSelectedBox={handleMoveSelectedBox}
        onRotateSelectedBox={handleRotateSelectedBox}
        onStraightenSelectedBox={handleStraightenSelectedBox}
        onScaleSelectedBox={handleScaleSelectedBox}
        onDuplicateSelectedBox={handleDuplicateSelectedBox}
        onDeleteSelectedBox={handleDeleteSelectedBox}
        onAddSpeakerBox={handleAddSpeakerBox}
        onResetSpeakerBoxes={handleResetSpeakerBoxes}
        onClearOrkesInstruments={handleClearOrkesInstruments}
        onClearStageAmps={handleClearStageAmps}
        onApplyOrkesPhotoPreset={handleApplyOrkesPhotoPreset}
        backupCount={backupCount}
        savedCustomCount={savedCustomCount}
        onRestorePreviousBoxes={handleRestorePreviousBoxes}
        onSaveCustomLayout={handleSaveCustomLayout}
        onLoadCustomLayout={handleLoadCustomLayout}
        onGetExportLayoutCode={handleGetExportLayoutCode}
        onImportLayoutCode={handleImportLayoutCode}
        orkesCounts={orkesCounts}
        totalBoxesCount={speakerBoxes.length}
        // Tukang Sound & Truck Driving Props
        isSmoking={isSmoking}
        onToggleSmoking={handleToggleSmoking}
        onPuffCigarette={handlePuffCigarette}
        onSipCoffee={handleSipCoffee}
        isDrivingTruck={isDrivingTruck}
        onToggleDriveTruck={handleToggleDriveTruck}
        truckCamMode={truckCamMode}
        onToggleTruckCamMode={() =>
          setTruckCamMode((prev) => (prev === 'cabin' ? 'chase' : 'cabin'))
        }
        truckHeadlightsOn={truckHeadlightsOn}
        onToggleTruckHeadlights={() => setTruckHeadlightsOn((prev) => !prev)}
        onTruckHorn={handleTruckHorn}
        onTruckDriveControl={(throttle, steer) => {
          playerRef.current.driveThrottleBtn = throttle;
          playerRef.current.driveSteerBtn = steer;
        }}
        truckCargoCount={truckCargoCount}
        truckTarpOpen={Boolean(activeTruck?.tarpOpen)}
        truckRearDoorOpen={Boolean(activeTruck?.rearDoorOpen)}
        onLoadBoxToTruck={handleLoadBoxToTruck}
        onUnloadBoxFromTruck={handleUnloadBoxFromTruck}
        onToggleTruckTarp={handleToggleTruckTarp}
        onToggleTruckRearDoor={handleToggleTruckRearDoor}
        onUnloadAllFromTruck={handleUnloadAllFromTruck}
        gensetPowerOn={gensetPowerOn}
        onToggleGensetPower={handleToggleGensetPower}
        gensetAudioEnabled={gensetAudioEnabled}
        onToggleGensetAudio={handleToggleGensetAudio}
        ambientAudioEnabled={ambientAudioEnabled}
        onToggleAmbientAudio={handleToggleAmbientAudio}
        gudangDoorOpen={gudangDoorOpen}
        onToggleGudangDoor={handleToggleGudangDoor}
        studioDoorOpen={studioDoorOpen}
        onToggleStudioDoor={handleToggleStudioDoor}
        onOpenFactory={handleOpenFactory}
        activeFactoryShift={activeFactoryShift}
        factoryDoorOpen={factoryDoorOpen}
        onToggleFactoryDoor={handleToggleFactoryDoor}
        factoryLiftFloor={factoryLiftFloor}
        onSelectFactoryLiftFloor={(fl) => handleSelectFactoryLiftFloor(fl, true)}
        factoryStockTotal={factoryStockTotal}
        onOpenWorkshop={handleOpenWorkshop}
        faultyEquipmentCount={faultyEquipmentCount}
        onOpenCrewPayroll={handleOpenCrewPayroll}
        unpaidCrewCount={unpaidCrewCount}
        kasSaldo={payrollState.kasSaldo}
        simDay={payrollState.simDay}
        simMonth={payrollState.simMonth}
        ownerBalance={payrollState.ownerBalance}
        totalGrossRevenue={payrollState.totalGrossRevenue ?? 0}
        completedJobCount={payrollState.completedJobCount ?? 0}
        activeRentalJob={activeRentalJob}
        activeRentalJobs={activeRentalJobs}
        onWarpToVenueSlot={handleWarpToVenueSlot}
        onTeleportToCoords={handleTeleportToCoords}
        getMapLiveSnapshot={() => ({
          playerX: playerRef.current.pos.x,
          playerZ: playerRef.current.pos.z,
          playerYaw: playerRef.current.yaw,
          trucks: stateRef.current.speakerBoxes
            .filter((b) => b.type === 'sound_truck')
            .map((b) => ({
              id: b.id,
              name: b.name,
              x: b.position[0],
              z: b.position[2],
              rotY: b.rotationY,
            })),
          gensets: stateRef.current.speakerBoxes
            .filter((b) => b.type === 'power_genset')
            .map((b) => ({
              id: b.id,
              name: b.name,
              x: b.position[0],
              z: b.position[2],
            })),
        })}
        onAdvanceSimDay={() => handleAdvanceSimDay(1)}
        powerGrid={powerGrid}
        onResetMcb={handleResetMcb}
        cloudUserEmail={cloudUser?.email ?? null}
        isCloudOwner={isCloudOwnerUser(cloudUser)}
        cloudSyncStatus={cloudSyncStatus}
        cloudRevision={cloudRevision}
        cloudErrorMsg={cloudErrorMsg}
        onCloudSignIn={handleCloudSignIn}
        onCloudSignOut={handleCloudSignOut}
        onSyncLayoutToCloud={handleSyncLayoutToCloud}
        graphicsProfile={graphicsProfile}
        onChangeGraphicsProfile={handleChangeGraphicsProfile}
        dlssMode={dlssMode}
        onChangeDlssMode={handleChangeDlssMode}
        targetFps={targetFps}
        onChangeTargetFps={handleChangeTargetFps}
        cinemaMode={cinemaMode}
        onToggleCinemaMode={() => setCinemaMode((prev) => !prev)}
        dmxState={dmxState}
        onUpdateDmxState={handleUpdateDmxState}
        onTriggerCo2Burst={IS_V10_EDITION ? undefined : handleTriggerCo2Burst}
        onTriggerPyroBurst={IS_V10_EDITION ? undefined : handleTriggerPyroBurst}
        cekPattern={cekPattern}
        onChangeCekPattern={IS_V10_EDITION ? undefined : handleChangeCekPattern}
        onApplyV20MegaStagePreset={IS_V10_EDITION ? undefined : handleApplyV20MegaStagePreset}
        stageVideoState={IS_V10_EDITION ? undefined : stageVideoState}
        onPickStageVideo={IS_V10_EDITION ? undefined : () => stageVideoInputRef.current?.click()}
        onToggleStageVideoPlay={IS_V10_EDITION ? undefined : handleToggleStageVideoPlay}
        onToggleStageVideoMute={IS_V10_EDITION ? undefined : handleToggleStageVideoMute}
        onSetStageVideoFitMode={IS_V10_EDITION ? undefined : handleSetStageVideoFitMode}
        onClearStageVideo={IS_V10_EDITION ? undefined : handleClearStageVideo}
        studioSwitches={IS_V10_EDITION ? undefined : studioSwitches}
        onToggleStudioSwitch={IS_V10_EDITION ? undefined : handleToggleStudioSwitch}
        studioGearMoveMode={IS_V10_EDITION ? false : studioGearMoveMode}
        onToggleStudioGearMoveMode={IS_V10_EDITION ? undefined : handleToggleStudioGearMoveMode}
        onJumpStudioCamera={IS_V10_EDITION ? undefined : handleJumpStudioCamera}
        lifeSim={lifeSim}
        activeGpsCityId={activeGpsCityId}
        gpsDistanceM={gpsDistanceM}
        truckSpeedKmh={truckSpeedKmh}
        onOpenLifeModal={handleOpenLifeModal}
        onSetGpsCity={handleSetGpsCity}
        onTollFastTravelCity={handleTollFastTravelCity}
        onExportFullBackup={handleExportFullSaveBackup}
        onImportFullBackup={handleImportFullSaveBackup}
        onOpenV40Hub={handleOpenV40Hub}
        soundBrandName={soundBrand.soundName}
        onPlayBasuriQuick={handlePlayBasuriQuick}
        onPlayAirBrakeQuick={handlePlayAirBrakeQuick}
        activeBattleRunning={Boolean(battleState?.active)}
        activeRoomCode={activeRoom?.roomCode ?? null}
      />
      )}

      {/* Full Digital Mixing Console + MP3 & Audio FX Modal */}
      <MixerModal
        isOpen={mixerModalOpen}
        onClose={() => setMixerModalOpen(false)}
        channels={channels}
        selectedChannel={selectedChannelIdx}
        onSelectChannel={setSelectedChannelIdx}
        onUpdateChannel={handleUpdateChannel}
        masterL={masterL}
        masterR={masterR}
        onUpdateMaster={(l, r) => {
          setMasterL(l);
          setMasterR(r);
        }}
        sourceMode={sourceMode}
        onChangeSourceMode={handleChangeSource}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onStopMp3={handleStopRewindMp3}
        onResetMix={() => {
          setChannels(INITIAL_CHANNELS);
          setMasterL(0.75);
          setMasterR(0.75);
          setAudioFx(INITIAL_AUDIO_FX);
        }}
        mp3State={mp3State}
        onUploadMp3={handleUploadMp3}
        onUploadMp3Files={handleUploadMp3Files}
        onNextMp3={handleNextMp3}
        onPrevMp3={handlePrevMp3}
        onSeekMp3={handleSeekMp3}
        audioFx={audioFx}
        onUpdateAudioFx={handleUpdateAudioFx}
        isCekSound={isCekSound}
        onToggleCekSound={handleToggleCekSound}
        cekPattern={cekPattern}
        onChangeCekPattern={handleChangeCekPattern}
        customPresets={customMixerPresets}
        onSaveCustomPreset={handleSaveCustomMixerPreset}
        onLoadCustomPreset={handleLoadCustomMixerPreset}
      />

      {/* Full 10U Amplifier & DSP Processor Rack + Cable Patchbay Modal */}
      <RackModal
        isOpen={rackModalOpen}
        onClose={() => setRackModalOpen(false)}
        rackUnits={rackUnits}
        onUpdateRackUnit={handleUpdateRackUnit}
        cables={cables}
        onToggleCable={handleToggleCable}
        powerGrid={powerGrid}
        onResetMcb={handleResetMcb}
        dspState={dspState}
        onUpdateDspState={handleUpdateDspState}
        initialTab={rackModalTab}
        gensetPowerOn={gensetPowerOn}
        onToggleGensetPower={handleToggleGensetPower}
        gensetAudioEnabled={gensetAudioEnabled}
        onToggleGensetAudio={handleToggleGensetAudio}
      />

      {/* Bengkel & Meja Servis Gudang BPA Modal */}
      <WorkshopServiceModal
        isOpen={workshopOpen}
        onClose={() => setWorkshopOpen(false)}
        rackUnits={rackUnits}
        speakerBoxes={speakerBoxes}
        cables={cables}
        powerGrid={powerGrid}
        healthMap={equipmentHealthMap}
        serviceLogs={serviceLogs}
        initialFocusTargetId={workshopFocusId}
        onPerformService={handlePerformWorkshopService}
        onServiceAllFaulty={handleServiceAllFaulty}
        onSimulateFault={handleSimulateWorkshopFault}
      />

      {/* Kru Gudang BPA, Job Rental Truk, Tetangga & Gaji Bulanan Modal */}
      <CrewPayrollModal
        isOpen={crewPayrollOpen}
        onClose={() => setCrewPayrollOpen(false)}
        initialPersonId={crewFocusId}
        payroll={payrollState}
        liveStatuses={crewLiveStatuses}
        activeRentalJob={activeRentalJob}
        activeRentalJobs={activeRentalJobs}
        rentalJobOffers={RENTAL_JOB_OFFERS}
        gudangGearBoxes={speakerBoxes.filter((b) => GUDANG_FLEET_GEAR_IDS.includes(b.id))}
        stageRigStep={stageRigStep}
        crewAutoAcceptJob={crewAutoAcceptJob}
        onToggleCrewAutoAcceptJob={() => setCrewAutoAcceptJob((prev) => !prev)}
        onSetStageRigStep={handleSetStageRigStep}
        onLoadAllGudangToTruck={handleLoadAllGudangToTruck}
        onDeployAllAtLocation={handleDeployAllAtLocation}
        onDismantleAllToGudang={handleDismantleAllToGudang}
        onAdvanceSimDay={handleAdvanceSimDay}
        onStartRentalJob={handleStartRentalJob}
        onFastForwardJobDay={handleFastForwardJobDay}
        onManualLoadGudangGear={handleManualLoadGudangGear}
        onManualUnloadGudangGear={handleManualUnloadGudangGear}
        onPayCrewMonthly={handlePayCrewMonthly}
        onPayAllCrewMonthly={handlePayAllUnpaid}
        onClaimOwnerMonthlySalary={handleClaimOwnerMonthlySalary}
        onSendWifeAllowance={handleSendWifeAllowance}
        onTreatNeighbor={handleTreatNeighbor}
        onPayPerson={handlePayCrewPerson}
        onPayAllUnpaid={handlePayAllUnpaid}
        onTopUpKas={handleTopUpKas}
        onWarpToPerson={handleWarpToCrewPerson}
        onWarpToVenueSlot={handleWarpToVenueSlot}
      />

      {/* Pabrik Audio BPA (Produksi Sound, Sistem Sif & Gaji Karyawan) Modal */}
      <FactoryModal
        isOpen={factoryOpen}
        onClose={() => setFactoryOpen(false)}
        factoryState={factoryState}
        activeShift={activeFactoryShift}
        factoryDoorOpen={factoryDoorOpen}
        payroll={payrollState}
        liveStatuses={crewLiveStatuses}
        onChangeShiftMode={handleChangeFactoryShiftMode}
        onSelectProduct={handleSelectFactoryProduct}
        onToggleLineRunning={handleToggleFactoryLine}
        onFastCompleteBatch={handleFastCompleteFactoryBatch}
        onDeployUnitToArena={handleDeployUnitToArena}
        onSellStockUnit={handleSellStockUnit}
        onDispatchPickupNow={handleDispatchPickupNow}
        onToggleFactoryDoor={handleToggleFactoryDoor}
        onPayPerson={handlePayCrewPerson}
        onPayFactoryShift={handlePayFactoryShift}
        onTopUpKas={handleTopUpKas}
        onWarpToPerson={handleWarpToCrewPerson}
        autoExportAndPayroll={autoExportAndPayroll}
        onToggleAutoExport={() => setAutoExportAndPayroll((prev) => !prev)}
        exportStats={exportStats}
        onWarpToExportTruck={handleWarpToExportTruck}
      />

      {/* Simulator Kehidupan Asli Nyata, Belanja Desa, SPBU, Tagihan & Rute Tol ETS2 */}
      <LifeSimModal
        isOpen={lifeModalOpen}
        onClose={() => setLifeModalOpen(false)}
        initialShopId={lifeModalShopId}
        initialTab={lifeModalTab}
        lifeSim={lifeSim}
        ownerBalance={payrollState.ownerBalance}
        kasSaldo={payrollState.kasSaldo}
        simDay={payrollState.simDay}
        weather={weather}
        activeGpsCityId={activeGpsCityId}
        isDrivingTruck={isDrivingTruck}
        onPurchaseShopItem={handlePurchaseShopItem}
        onUseBagItem={handleUseBagItem}
        onSelectGpsCity={handleSetGpsCity}
        onTollFastTravelCity={handleTollFastTravelCity}
        onSleepBed={handleSleepBed}
        onBathWc={handleBathWc}
        onPrayAction={handlePrayAction}
        onStretchExercise={handleStretchExercise}
        onPayQuickBill={handlePayQuickBill}
      />

      {/* V40.0 Floating Overlays (Battle Sound Duel, Enhanced Record/Drone Bar, Room Mini-Bar) */}
      <V40FloatingBar
        brand={soundBrand}
        liveSplDb={liveSplDb}
        cinemaMode={cinemaMode}
        droneOrbitActive={droneOrbitActive}
        battleState={battleState}
        activeRoom={activeRoom}
        roomPlayers={roomPlayers}
        onToggleDroneOrbit={handleToggleDroneOrbit}
        onExitCinemaMode={() => {
          cinemaJoyTouchIdRef.current = null;
          setCinemaJoyKnob({ x: 0, y: 0 });
          playerRef.current.joyX = 0;
          playerRef.current.joyY = 0;
          playerRef.current.driveThrottleBtn = 0;
          playerRef.current.driveSteerBtn = 0;
          setDroneOrbitActive(false);
          v40Ref.current.droneOrbitActive = false;
          setCinemaMode(false);
        }}
        onTriggerCo2={handleTriggerCo2Burst}
        onTriggerPyro={handleTriggerPyroBurst}
        onPlayBasuriQuick={handlePlayBasuriQuick}
        onStopBattle={handleStopBattle}
        onOpenV40Hub={handleOpenV40Hub}
        onSendQuickRadio={handleSendQuickRadio}
        onLeaveRoom={handleLeaveRoom}
      />

      {/* V40.0 All-in-One Hub Modal */}
      <V40HubModal
        open={v40HubOpen}
        initialTab={v40InitialTab}
        onClose={() => setV40HubOpen(false)}
        brand={soundBrand}
        onChangeBrand={handleChangeSoundBrand}
        liveSplDb={liveSplDb}
        peakSplDb={v40Stats.peakSpl}
        battlesWon={v40Stats.battlesWon}
        kasSaldo={payrollState.kasSaldo}
        cloudUser={cloudUser}
        onRequestGoogleSignIn={() => void handleCloudSignIn()}
        graphicsProfile={graphicsProfile}
        onSelectGraphicsProfile={handleChangeGraphicsProfile}
        droneOrbitActive={droneOrbitActive}
        onToggleDroneOrbit={handleToggleDroneOrbit}
        onEnterCinemaMode={() => setCinemaMode(true)}
        onTriggerCo2={handleTriggerCo2Burst}
        onTriggerPyro={handleTriggerPyroBurst}
        onOpenTutorial={() => setShowV40Onboarding(true)}
        battleState={battleState}
        onStartBattle={handleStartBattle}
        onStopBattle={handleStopBattle}
        activeRoom={activeRoom}
        roomPlayers={roomPlayers}
        roomMessages={roomMessages}
        onSetActiveRoom={setActiveRoom}
        onLeaveRoom={handleLeaveRoom}
        onNotify={showNoticeToast}
      />

      {/* V40.0 First-Time Quick Tutorial */}
      <V40OnboardingModal
        open={showV40Onboarding}
        onFinish={handleFinishV40Onboarding}
      />

      {pickupToast && (
        <div className="pointer-events-none fixed right-[max(0.75rem,env(safe-area-inset-right))] top-12 z-40 max-w-[260px] rounded-lg border border-emerald-400/50 bg-zinc-950/85 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 shadow-xl">
          {pickupToast}
        </div>
      )}

      <OfflineIndicator />
      {typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('privacy') === '1' && (
          <PrivacyPolicyContent
            onClose={() => {
              const url = new URL(window.location.href);
              url.searchParams.delete('privacy');
              window.history.replaceState({}, '', url.toString());
              window.location.reload();
            }}
          />
        )}
      {typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('promo') === '1' && (
          <PromoGalleryModal
            onClose={() => {
              const url = new URL(window.location.href);
              url.searchParams.delete('promo');
              window.history.replaceState({}, '', url.toString());
              window.location.reload();
            }}
          />
        )}
    </div>
  );
}
