export type GameModeId = 'sandbox' | 'career';

export type BoxEnclosureStyle = 'cla' | 'cbs' | 'planar' | 'turbo' | 'scoop';

export type LedRgbMode = 'off' | 'static' | 'music_sync' | 'rainbow' | 'strobo';

export type BasuriMelodyId =
  | 'basuri_v3'
  | 'alzifa'
  | 'maulaya'
  | 'strawberry'
  | 'susi'
  | 'fuso_air';

export type V40HubTabId =
  | 'branding'
  | 'battle'
  | 'multiplayer'
  | 'leaderboard'
  | 'audio';

export interface SoundBrandConfig {
  soundName: string;
  tagline: string;
  liveryPresetId: string;
  truckColorHex: string;
  accentColorHex: string;
  boxStyle: BoxEnclosureStyle;
  ledMode: LedRgbMode;
  ledColorHex: string;
  gameMode: GameModeId;
  bassShakeEnabled: boolean;
  droneOrbitEnabled: boolean;
  spatialAudioEnabled: boolean;
  updatedAtMs: number;
}

export interface LiveryPreset {
  id: string;
  name: string;
  truckColorHex: string;
  accentColorHex: string;
  ledColorHex: string;
  tagline: string;
}

export const LIVERY_PRESETS: LiveryPreset[] = [
  {
    id: 'bpa_gold',
    name: 'BPA Gold Edition',
    truckColorHex: '#18181b',
    accentColorHex: '#f59e0b',
    ledColorHex: '#fbbf24',
    tagline: 'KARNAVAL FULL HOREG JATIM',
  },
  {
    id: 'brewog_red',
    name: 'Merah Racing Horeg',
    truckColorHex: '#991b1b',
    accentColorHex: '#fde047',
    ledColorHex: '#ef4444',
    tagline: 'SUBWOOFER ANTI KENDOR',
  },
  {
    id: 'sumber_blue',
    name: 'Biru Malam Elektrik',
    truckColorHex: '#1e3a8a',
    accentColorHex: '#22d3ee',
    ledColorHex: '#38bdf8',
    tagline: 'SPL TINGGI BASS GLERR',
  },
  {
    id: 'emerald_pro',
    name: 'Hijau Sultan Pro',
    truckColorHex: '#065f46',
    accentColorHex: '#a3e635',
    ledColorHex: '#34d399',
    tagline: 'DUEL KARNAVAL MALAM',
  },
  {
    id: 'pearl_white',
    name: 'Putih Mutiara Clean',
    truckColorHex: '#e5e7eb',
    accentColorHex: '#dc2626',
    ledColorHex: '#f43f5e',
    tagline: 'PRO AUDIO TOURING RIG',
  },
  {
    id: 'violet_cyber',
    name: 'Ungu Neon Arena',
    truckColorHex: '#3b0764',
    accentColorHex: '#f472b6',
    ledColorHex: '#c084fc',
    tagline: 'GLERR SEPANJANG JALAN',
  },
];

export const BOX_STYLE_OPTIONS: Array<{
  id: BoxEnclosureStyle;
  label: string;
  desc: string;
  splBonus: number;
  freqLabel: string;
}> = [
  { id: 'cla', label: 'CLA', desc: 'Punch nendang & jarak jauh', splBonus: 3.2, freqLabel: '38–90 Hz' },
  { id: 'cbs', label: 'CBS', desc: 'Glerr bulat khas karnaval', splBonus: 2.8, freqLabel: '32–85 Hz' },
  { id: 'planar', label: 'Planar', desc: 'Low bersih merata lapangan', splBonus: 3.0, freqLabel: '35–100 Hz' },
  { id: 'turbo', label: 'Turbo', desc: 'Sensitivitas tinggi mid-sub', splBonus: 3.5, freqLabel: '40–110 Hz' },
  { id: 'scoop', label: 'Scoop', desc: 'Sub dalam getar tanah', splBonus: 3.8, freqLabel: '28–75 Hz' },
];

export const LED_MODE_OPTIONS: Array<{ id: LedRgbMode; label: string }> = [
  { id: 'music_sync', label: 'Sync Beat' },
  { id: 'strobo', label: 'Strobo' },
  { id: 'rainbow', label: 'RGB' },
  { id: 'static', label: 'Statis' },
  { id: 'off', label: 'Mati' },
];

export const BASURI_MELODIES: Array<{
  id: BasuriMelodyId;
  name: string;
  tag: string;
}> = [
  { id: 'basuri_v3', name: 'Basuri V3', tag: 'Klasik' },
  { id: 'alzifa', name: 'Alzifa', tag: 'Viral' },
  { id: 'maulaya', name: 'Maulaya', tag: 'Karnaval' },
  { id: 'strawberry', name: 'Strawberry', tag: 'Ceria' },
  { id: 'susi', name: 'Susi Mengular', tag: 'Panjang' },
  { id: 'fuso_air', name: 'Fuso Air Horn', tag: 'Tegas' },
];

export interface BattleOpponent {
  id: string;
  name: string;
  region: string;
  boxStyle: BoxEnclosureStyle;
  baseSplDb: number;
  rewardKas: number;
  difficulty: 'Pemula' | 'Menengah' | 'Raja Horeg';
}

export const BATTLE_OPPONENTS: BattleOpponent[] = [
  {
    id: 'opp_malang_jr',
    name: 'GLERR MALANG JR',
    region: 'Malang Selatan',
    boxStyle: 'cbs',
    baseSplDb: 118,
    rewardKas: 250000,
    difficulty: 'Pemula',
  },
  {
    id: 'opp_blitar_turbo',
    name: 'BINTANG TURBO',
    region: 'Blitar Kota',
    boxStyle: 'turbo',
    baseSplDb: 127,
    rewardKas: 600000,
    difficulty: 'Menengah',
  },
  {
    id: 'opp_jember_raja',
    name: 'RAJA SCOOP JEMBER',
    region: 'Jember Timur',
    boxStyle: 'scoop',
    baseSplDb: 136,
    rewardKas: 1500000,
    difficulty: 'Raja Horeg',
  },
];

export interface BattleSoundState {
  active: boolean;
  opponent: BattleOpponent;
  timeLeftSec: number;
  durationSec: number;
  playerSplDb: number;
  opponentSplDb: number;
  playerPeakDb: number;
  playerScore: number;
  opponentScore: number;
  hypePct: number;
  result: 'none' | 'win' | 'lose' | 'draw';
  rewardClaimed: boolean;
}

export interface MultiplayerRoomDoc {
  id: string;
  roomCode: string;
  name: string;
  hostUid: string;
  hostName: string;
  mode: 'konvoi' | 'battle' | 'cek_sound';
  status: 'waiting' | 'active' | 'finished';
  isPublic: boolean;
  playerCount: number;
  maxPlayers: number;
  winnerName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MultiplayerPlayerDoc {
  id: string;
  roomId: string;
  ownerId: string;
  displayName: string;
  soundName: string;
  boxStyle: BoxEnclosureStyle;
  truckColorHex: string;
  accentColorHex: string;
  splDb: number;
  posX: number;
  posZ: number;
  ready: boolean;
  isHost: boolean;
  updatedAt?: unknown;
}

export interface MultiplayerMessageDoc {
  id: string;
  roomId: string;
  ownerId: string;
  senderName: string;
  soundName: string;
  kind: 'radio' | 'horn' | 'system';
  text: string;
  createdAt?: unknown;
}

export interface LeaderboardEntry {
  id: string;
  ownerId: string;
  displayName: string;
  soundName: string;
  region: string;
  boxStyle: BoxEnclosureStyle;
  splDb: number;
  battlesWon: number;
  isPublic: boolean;
  updatedAt?: unknown;
}

export interface CommunityPresetEntry {
  id: string;
  ownerId: string;
  authorName: string;
  soundName: string;
  tagline: string;
  boxStyle: BoxEnclosureStyle;
  truckColorHex: string;
  accentColorHex: string;
  ledMode: LedRgbMode;
  ledColorHex: string;
  splPeakDb: number;
  likes: number;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const V40_STORAGE_KEYS = {
  brand: 'bpa_v40_sound_brand_v1',
  onboardingDone: 'bpa_v40_onboarding_done_v1',
  battlesWon: 'bpa_v40_battles_won_v1',
  peakSpl: 'bpa_v40_peak_spl_v1',
} as const;

export const DEFAULT_SOUND_BRAND: SoundBrandConfig = {
  soundName: 'BPA SOUND PRO',
  tagline: 'KARNAVAL FULL HOREG JATIM',
  liveryPresetId: 'bpa_gold',
  truckColorHex: '#18181b',
  accentColorHex: '#f59e0b',
  boxStyle: 'scoop',
  ledMode: 'music_sync',
  ledColorHex: '#fbbf24',
  gameMode: 'sandbox',
  bassShakeEnabled: true,
  droneOrbitEnabled: false,
  spatialAudioEnabled: true,
  updatedAtMs: 0,
};

export function loadSoundBrand(): SoundBrandConfig {
  try {
    const raw = window.localStorage.getItem(V40_STORAGE_KEYS.brand);
    if (!raw) return { ...DEFAULT_SOUND_BRAND };
    const parsed = JSON.parse(raw) as Partial<SoundBrandConfig>;
    return {
      soundName:
        typeof parsed.soundName === 'string' && parsed.soundName.trim().length > 0
          ? parsed.soundName.slice(0, 28)
          : DEFAULT_SOUND_BRAND.soundName,
      tagline:
        typeof parsed.tagline === 'string'
          ? parsed.tagline.slice(0, 44)
          : DEFAULT_SOUND_BRAND.tagline,
      liveryPresetId:
        typeof parsed.liveryPresetId === 'string'
          ? parsed.liveryPresetId
          : DEFAULT_SOUND_BRAND.liveryPresetId,
      truckColorHex:
        typeof parsed.truckColorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.truckColorHex)
          ? parsed.truckColorHex
          : DEFAULT_SOUND_BRAND.truckColorHex,
      accentColorHex:
        typeof parsed.accentColorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accentColorHex)
          ? parsed.accentColorHex
          : DEFAULT_SOUND_BRAND.accentColorHex,
      boxStyle: BOX_STYLE_OPTIONS.some((b) => b.id === parsed.boxStyle)
        ? (parsed.boxStyle as BoxEnclosureStyle)
        : DEFAULT_SOUND_BRAND.boxStyle,
      ledMode: LED_MODE_OPTIONS.some((l) => l.id === parsed.ledMode)
        ? (parsed.ledMode as LedRgbMode)
        : DEFAULT_SOUND_BRAND.ledMode,
      ledColorHex:
        typeof parsed.ledColorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.ledColorHex)
          ? parsed.ledColorHex
          : DEFAULT_SOUND_BRAND.ledColorHex,
      gameMode: parsed.gameMode === 'career' ? 'career' : 'sandbox',
      bassShakeEnabled: parsed.bassShakeEnabled !== false,
      droneOrbitEnabled: Boolean(parsed.droneOrbitEnabled),
      spatialAudioEnabled: parsed.spatialAudioEnabled !== false,
      updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : 0,
    };
  } catch {
    return { ...DEFAULT_SOUND_BRAND };
  }
}

export function saveSoundBrand(config: SoundBrandConfig): void {
  try {
    window.localStorage.setItem(
      V40_STORAGE_KEYS.brand,
      JSON.stringify({ ...config, updatedAtMs: Date.now() }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function getOnboardingDone(): boolean {
  try {
    return window.localStorage.getItem(V40_STORAGE_KEYS.onboardingDone) === '1';
  } catch {
    return false;
  }
}

export function setOnboardingDone(done: boolean): void {
  try {
    window.localStorage.setItem(V40_STORAGE_KEYS.onboardingDone, done ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalStats(): { battlesWon: number; peakSpl: number } {
  try {
    const battlesWon = Math.max(0, Number(window.localStorage.getItem(V40_STORAGE_KEYS.battlesWon) || '0') || 0);
    const peakSpl = Math.max(0, Number(window.localStorage.getItem(V40_STORAGE_KEYS.peakSpl) || '0') || 0);
    return { battlesWon, peakSpl };
  } catch {
    return { battlesWon: 0, peakSpl: 0 };
  }
}

export function recordLocalStats(battlesWonDelta: number, splDb: number): { battlesWon: number; peakSpl: number } {
  const prev = getLocalStats();
  const next = {
    battlesWon: prev.battlesWon + Math.max(0, Math.floor(battlesWonDelta)),
    peakSpl: Math.max(prev.peakSpl, Math.round(splDb * 10) / 10),
  };
  try {
    window.localStorage.setItem(V40_STORAGE_KEYS.battlesWon, String(next.battlesWon));
    window.localStorage.setItem(V40_STORAGE_KEYS.peakSpl, String(next.peakSpl));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
