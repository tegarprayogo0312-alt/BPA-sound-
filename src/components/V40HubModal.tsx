import React, { useEffect, useState } from 'react';
import {
  Award,
  Camera,
  CloudUpload,
  Flame,
  HelpCircle,
  Heart,
  LogOut,
  Megaphone,
  Orbit,
  Palette,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Swords,
  Trophy,
  Users,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  BASURI_MELODIES,
  BATTLE_OPPONENTS,
  BOX_STYLE_OPTIONS,
  LED_MODE_OPTIONS,
  LIVERY_PRESETS,
  type BasuriMelodyId,
  type BattleOpponent,
  type BattleSoundState,
  type CommunityPresetEntry,
  type LeaderboardEntry,
  type MultiplayerMessageDoc,
  type MultiplayerPlayerDoc,
  type MultiplayerRoomDoc,
  type SoundBrandConfig,
  type V40HubTabId,
} from '../types/v40';
import type { GraphicsProfile } from '../types/sound';
import { basuriAndSfx } from '../audio/BasuriAndSfx';
import {
  createMultiplayerRoom,
  fetchCommunityPresets,
  fetchLeaderboard,
  joinMultiplayerRoom,
  likeCommunityPreset,
  listPublicRooms,
  publishCommunityPreset,
  sendRoomMessage,
  submitLeaderboardScore,
} from '../cloud/v40Cloud';

interface V40HubModalProps {
  open: boolean;
  initialTab: V40HubTabId;
  onClose: () => void;
  brand: SoundBrandConfig;
  onChangeBrand: (next: SoundBrandConfig) => void;
  liveSplDb: number;
  peakSplDb: number;
  battlesWon: number;
  kasSaldo: number;
  cloudUser: User | null;
  onRequestGoogleSignIn?: () => void;
  graphicsProfile: GraphicsProfile;
  onSelectGraphicsProfile: (profile: GraphicsProfile) => void;
  droneOrbitActive: boolean;
  onToggleDroneOrbit: () => void;
  onEnterCinemaMode: () => void;
  onTriggerCo2: () => void;
  onTriggerPyro: () => void;
  onOpenTutorial: () => void;
  battleState: BattleSoundState | null;
  onStartBattle: (opponent: BattleOpponent) => void;
  onStopBattle: () => void;
  activeRoom: MultiplayerRoomDoc | null;
  roomPlayers: MultiplayerPlayerDoc[];
  roomMessages: MultiplayerMessageDoc[];
  onSetActiveRoom: (room: MultiplayerRoomDoc | null) => void;
  onLeaveRoom: () => void;
  onNotify: (msg: string) => void;
}

const TABS: Array<{ id: V40HubTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'branding', label: 'Branding', icon: Palette },
  { id: 'battle', label: 'Battle', icon: Swords },
  { id: 'multiplayer', label: 'Konvoi', icon: Users },
  { id: 'leaderboard', label: 'Rank', icon: Trophy },
  { id: 'audio', label: 'Pro HP', icon: Volume2 },
];

const QUICK_HT_CHATS = [
  'Gas cek sound glerr!',
  'Siap konvoi jalur selatan',
  'Basuri dulu bosku!',
  'Tarik sub 35Hz full',
  'Mantap soundnya, juara!',
];

export const V40HubModal: React.FC<V40HubModalProps> = ({
  open,
  initialTab,
  onClose,
  brand,
  onChangeBrand,
  liveSplDb,
  peakSplDb,
  battlesWon,
  kasSaldo,
  cloudUser,
  onRequestGoogleSignIn,
  graphicsProfile,
  onSelectGraphicsProfile,
  droneOrbitActive,
  onToggleDroneOrbit,
  onEnterCinemaMode,
  onTriggerCo2,
  onTriggerPyro,
  onOpenTutorial,
  battleState,
  onStartBattle,
  onStopBattle,
  activeRoom,
  roomPlayers,
  roomMessages,
  onSetActiveRoom,
  onLeaveRoom,
  onNotify,
}) => {
  const [tab, setTab] = useState<V40HubTabId>(initialTab);
  const [region, setRegion] = useState('Jawa Timur');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [presets, setPresets] = useState<CommunityPresetEntry[]>([]);
  const [publicRooms, setPublicRooms] = useState<MultiplayerRoomDoc[]>([]);
  const [roomNameInput, setRoomNameInput] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomMode, setRoomMode] = useState<'konvoi' | 'battle' | 'cek_sound'>('konvoi');
  const [chatInput, setChatInput] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const loadRankAndPresets = async () => {
    setBusy(true);
    try {
      const [lb, pr] = await Promise.all([fetchLeaderboard(25), fetchCommunityPresets(20)]);
      setLeaderboard(lb);
      setPresets(pr);
    } finally {
      setBusy(false);
    }
  };

  const loadRooms = async () => {
    setBusy(true);
    try {
      const rooms = await listPublicRooms(16);
      setPublicRooms(rooms);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    if (tab === 'leaderboard') void loadRankAndPresets();
    if (tab === 'multiplayer' && !activeRoom) void loadRooms();
  }, [open, tab, activeRoom]);

  if (!open) return null;

  const handlePlayBasuri = (id: BasuriMelodyId) => {
    basuriAndSfx.playBasuri(id);
    if (activeRoom && cloudUser) {
      void sendRoomMessage({
        user: cloudUser,
        roomId: activeRoom.id,
        brand,
        kind: 'horn',
        text: `Membunyikan klakson ${id.replace('_', ' ').toUpperCase()}!`,
      });
    }
  };

  const handleSubmitScore = async () => {
    if (!cloudUser) {
      onRequestGoogleSignIn?.();
      onNotify('Silakan login Google dulu untuk kirim skor ke Leaderboard.');
      return;
    }
    setBusy(true);
    const ok = await submitLeaderboardScore({
      user: cloudUser,
      brand,
      region,
      splDb: Math.max(peakSplDb, liveSplDb),
      battlesWon,
    });
    setBusy(false);
    if (ok) {
      onNotify('Skor SPL berhasil masuk Leaderboard global!');
      void loadRankAndPresets();
    } else {
      onNotify('Belum bisa kirim skor (cek koneksi internet).');
    }
  };

  const handlePublishPreset = async () => {
    if (!cloudUser) {
      onRequestGoogleSignIn?.();
      onNotify('Login Google dulu untuk membagikan preset livery.');
      return;
    }
    setBusy(true);
    const ok = await publishCommunityPreset({
      user: cloudUser,
      brand,
      splPeakDb: Math.max(peakSplDb, liveSplDb),
    });
    setBusy(false);
    if (ok) {
      onNotify('Preset branding & livery berhasil dibagikan!');
      void loadRankAndPresets();
    } else {
      onNotify('Gagal membagikan preset saat offline.');
    }
  };

  const handleCreateRoom = async () => {
    if (!cloudUser) {
      onRequestGoogleSignIn?.();
      onNotify('Login Google dulu untuk membuat ruang Konvoi Multiplayer.');
      return;
    }
    setBusy(true);
    const room = await createMultiplayerRoom({
      user: cloudUser,
      roomName: roomNameInput || `Konvoi ${brand.soundName}`,
      mode: roomMode,
      brand,
      splDb: liveSplDb,
    });
    setBusy(false);
    if (room) {
      onSetActiveRoom(room);
      setRoomNameInput('');
      onNotify(`Ruang ${room.roomCode} siap! Bagikan kodenya ke teman.`);
    } else {
      onNotify('Gagal membuat ruang (cek koneksi atau status verifikasi email).');
    }
  };

  const handleJoinRoom = async (code: string) => {
    if (!cloudUser) {
      onRequestGoogleSignIn?.();
      onNotify('Login Google dulu untuk gabung ruang Konvoi.');
      return;
    }
    if (!code.trim()) return;
    setBusy(true);
    const room = await joinMultiplayerRoom({
      user: cloudUser,
      roomCodeOrId: code,
      brand,
      splDb: liveSplDb,
    });
    setBusy(false);
    if (room) {
      onSetActiveRoom(room);
      setJoinCodeInput('');
      onNotify(`Bergabung ke ruang ${room.roomCode}!`);
    } else {
      onNotify('Ruang tidak ditemukan atau sudah selesai.');
    }
  };

  const handleSendChat = async (text: string) => {
    if (!activeRoom || !cloudUser || !text.trim()) return;
    basuriAndSfx.playRadioChirp();
    setChatInput('');
    await sendRoomMessage({
      user: cloudUser,
      roomId: activeRoom.id,
      brand,
      kind: 'radio',
      text,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="BPA Sound Simulator V40 Hub"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-zinc-700 bg-zinc-950 text-zinc-100 shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-zinc-950">
                V40.0
              </span>
              <h2 className="text-sm font-extrabold tracking-wide text-white">
                {brand.soundName}
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              SPL <strong className="text-amber-400">{liveSplDb.toFixed(1)} dB</strong> · Puncak{' '}
              <strong className="text-zinc-200">{peakSplDb.toFixed(1)} dB</strong> · Menang{' '}
              <strong className="text-emerald-400">{battlesWon}x</strong> · Kas{' '}
              <strong className="text-zinc-200">Rp {Math.round(kasSaldo).toLocaleString('id-ID')}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            aria-label="Tutup menu V40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-5 border-b border-zinc-800 bg-zinc-900/80 px-2 pt-1.5">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center gap-1 rounded-t-lg border-b-2 px-1 py-2 text-[10px] font-bold transition-colors ${
                  active
                    ? 'border-amber-400 bg-zinc-950 text-amber-400'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {/* TAB 1: BRANDING & LIVERY */}
          {tab === 'branding' && (
            <>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 text-[11px] font-bold text-amber-400">IDENTITAS SOUND & MODE MAIN</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">Nama Sound System</span>
                    <input
                      type="text"
                      maxLength={28}
                      value={brand.soundName}
                      onChange={(e) => onChangeBrand({ ...brand, soundName: e.target.value })}
                      placeholder="Contoh: GLERR NUSANTARA"
                      className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-zinc-400">Tagline / Kota</span>
                    <input
                      type="text"
                      maxLength={44}
                      value={brand.tagline}
                      onChange={(e) => onChangeBrand({ ...brand, tagline: e.target.value })}
                      placeholder="KARNAVAL FULL HOREG"
                      className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                  </label>
                </div>

                <div className="mt-3 flex gap-2">
                  {(['sandbox', 'career'] as const).map((gm) => (
                    <button
                      key={gm}
                      type="button"
                      onClick={() => onChangeBrand({ ...brand, gameMode: gm })}
                      className={`flex-1 rounded-lg border px-3 py-2 text-left text-[11px] font-bold ${
                        brand.gameMode === gm
                          ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      <div>{gm === 'sandbox' ? 'Mode Bebas (Sandbox)' : 'Mode Karir'}</div>
                      <div className="text-[10px] font-normal text-zinc-400">
                        {gm === 'sandbox' ? 'Eksplor semua rig & efek' : 'Fokus job & hadiah battle'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 text-[11px] font-bold text-zinc-200">LIVERY & WARNA TRUK</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {LIVERY_PRESETS.map((preset) => {
                    const selected = brand.liveryPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChangeBrand({
                            ...brand,
                            liveryPresetId: preset.id,
                            truckColorHex: preset.truckColorHex,
                            accentColorHex: preset.accentColorHex,
                            ledColorHex: preset.ledColorHex,
                            tagline: preset.tagline,
                          })
                        }
                        className={`flex items-center gap-2 rounded-lg border p-2 text-left ${
                          selected ? 'border-amber-400 bg-zinc-800' : 'border-zinc-800 bg-zinc-950'
                        }`}
                      >
                        <span
                          className="h-6 w-6 shrink-0 rounded-md border border-white/20"
                          style={{
                            background: `linear-gradient(135deg, ${preset.truckColorHex} 50%, ${preset.accentColorHex} 50%)`,
                          }}
                        />
                        <span className="truncate text-[10px] font-bold text-zinc-200">{preset.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 text-[11px] font-bold text-zinc-200">KARAKTER BOX SUBWOOFER</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {BOX_STYLE_OPTIONS.map((box) => (
                    <button
                      key={box.id}
                      type="button"
                      onClick={() => onChangeBrand({ ...brand, boxStyle: box.id })}
                      className={`rounded-lg border p-2 text-center ${
                        brand.boxStyle === box.id
                          ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                      }`}
                    >
                      <div className="text-xs font-black">{box.label}</div>
                      <div className="text-[9px] text-zinc-400">{box.freqLabel}</div>
                      <div className="mt-0.5 text-[9px] font-bold text-emerald-400">+{box.splBonus} dB</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 text-[11px] font-bold text-zinc-200">MODE LED RGB & EFEK</div>
                <div className="flex flex-wrap gap-1.5">
                  {LED_MODE_OPTIONS.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onChangeBrand({ ...brand, ledMode: mode.id })}
                      className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold ${
                        brand.ledMode === mode.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeBrand({ ...brand, bassShakeEnabled: !brand.bassShakeEnabled })}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${
                      brand.bassShakeEnabled ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    Getar Bass Kamera: {brand.bassShakeEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={handlePublishPreset}
                    disabled={busy}
                    className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                  >
                    <CloudUpload className="h-3.5 w-3.5" /> Bagikan Preset
                  </button>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: BATTLE SOUND */}
          {tab === 'battle' && (
            <>
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-amber-300">SPL METER LIVE</div>
                    <div className="text-3xl font-black tabular-nums text-white">
                      {liveSplDb.toFixed(1)} <span className="text-sm font-semibold text-amber-300">dB</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-zinc-300">
                    <div>Box: <strong className="uppercase text-white">{brand.boxStyle}</strong></div>
                    <div>Rekor: <strong className="text-emerald-400">{peakSplDb.toFixed(1)} dB</strong></div>
                    <div>Menang: <strong className="text-amber-300">{battlesWon}x</strong></div>
                  </div>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-900">
                  <div
                    className="h-full bg-amber-400 transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.max(0, ((liveSplDb - 50) / 100) * 100))}%` }}
                  />
                </div>
                <p className="mt-2 text-[10px] text-amber-100/80">
                  Tips: Putar musik dari DJ Deck / MP3 lalu picu CO2 & Kembang Api saat duel 30 detik untuk menaikkan Hype penonton dan skor dB!
                </p>
              </div>

              <div className="space-y-2">
                {BATTLE_OPPONENTS.map((opp) => (
                  <div
                    key={opp.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-white">{opp.name}</span>
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                          {opp.difficulty}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        {opp.region} · Box {opp.boxStyle.toUpperCase()} · Target ~{opp.baseSplDb} dB
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold text-emerald-400">
                        Hadiah Menang: Rp {opp.rewardKas.toLocaleString('id-ID')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onStartBattle(opp);
                        onClose();
                      }}
                      disabled={Boolean(battleState?.active)}
                      className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      <Swords className="h-3.5 w-3.5" /> Tantang
                    </button>
                  </div>
                ))}
              </div>

              {battleState?.active && (
                <button
                  type="button"
                  onClick={onStopBattle}
                  className="w-full rounded-xl bg-red-600/20 py-2 text-xs font-bold text-red-300 hover:bg-red-600/35"
                >
                  Hentikan Duel Saat Ini
                </button>
              )}
            </>
          )}

          {/* TAB 3: MULTIPLAYER KONVOI & RADIO HT */}
          {tab === 'multiplayer' && (
            <>
              {!cloudUser && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-amber-100">
                  <div className="font-bold">Login Google untuk Konvoi Online</div>
                  <p className="mt-1 text-[11px] text-amber-100/80">
                    Mode offline tetap berjalan penuh. Masuk dengan Google jika ingin membuat atau bergabung ke ruang konvoi & Radio HT bersama teman.
                  </p>
                  {onRequestGoogleSignIn && (
                    <button
                      type="button"
                      onClick={onRequestGoogleSignIn}
                      className="mt-2 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-black text-zinc-950"
                    >
                      Masuk dengan Google
                    </button>
                  )}
                </div>
              )}

              {activeRoom ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/10 p-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                        <Radio className="h-4 w-4" />
                        {activeRoom.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-300">
                        Kode Ruang: <strong className="tracking-widest text-white">{activeRoom.roomCode}</strong> · Mode {activeRoom.mode.toUpperCase()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-600/30"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Keluar
                    </button>
                  </div>

                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                    <div className="mb-2 text-[11px] font-bold text-zinc-300">
                      PESERTA AKTIF ({roomPlayers.length}/{activeRoom.maxPlayers})
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {roomPlayers.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-sm border border-white/20"
                              style={{ background: p.accentColorHex }}
                            />
                            <div className="truncate">
                              <div className="truncate text-[11px] font-bold text-white">{p.soundName}</div>
                              <div className="truncate text-[10px] text-zinc-400">{p.displayName}</div>
                            </div>
                          </div>
                          <span className="shrink-0 text-[10px] font-bold tabular-nums text-amber-400">
                            {p.splDb.toFixed(0)} dB
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                    <div className="mb-2 text-[11px] font-bold text-zinc-300">RADIO HT KONVOI</div>
                    <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg bg-zinc-950 p-2">
                      {roomMessages.length === 0 ? (
                        <div className="py-4 text-center text-[11px] text-zinc-500">
                          Belum ada pesan HT. Kirim sapaan cepat di bawah!
                        </div>
                      ) : (
                        roomMessages.map((m) => (
                          <div key={m.id} className="text-[11px]">
                            <span className="font-bold text-amber-400">{m.soundName}</span>
                            <span className="text-zinc-500"> ({m.senderName}): </span>
                            <span className={m.kind === 'horn' ? 'text-cyan-300' : 'text-zinc-200'}>{m.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {QUICK_HT_CHATS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void handleSendChat(q)}
                          className="rounded-md bg-zinc-800 px-2 py-1 text-[10px] font-semibold text-zinc-200 hover:bg-zinc-700"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSendChat(chatInput);
                        }}
                        placeholder="Ketik pesan HT..."
                        className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-400"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSendChat(chatInput)}
                        className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-zinc-950"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                    <div className="mb-2 text-[11px] font-bold text-emerald-400">BUAT RUANG BARU</div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        maxLength={48}
                        value={roomNameInput}
                        onChange={(e) => setRoomNameInput(e.target.value)}
                        placeholder="Nama ruang konvoi..."
                        className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white sm:col-span-2"
                      />
                      <select
                        value={roomMode}
                        onChange={(e) => setRoomMode(e.target.value as 'konvoi' | 'battle' | 'cek_sound')}
                        className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-xs text-white"
                      >
                        <option value="konvoi">Konvoi</option>
                        <option value="battle">Battle</option>
                        <option value="cek_sound">Cek Sound</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCreateRoom()}
                      disabled={busy}
                      className="mt-2 w-full rounded-xl bg-emerald-500 py-2 text-xs font-black text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      Buat Ruang Multiplayer
                    </button>
                  </div>

                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                    <div className="mb-2 text-[11px] font-bold text-zinc-200">GABUNG PAKAI KODE</div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={10}
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                        placeholder="Contoh: A7K9P2"
                        className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs uppercase tracking-widest text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleJoinRoom(joinCodeInput)}
                        disabled={busy}
                        className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-black text-zinc-950 disabled:opacity-50"
                      >
                        Gabung
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-zinc-200">RUANG PUBLIK AKTIF</span>
                      <button
                        type="button"
                        onClick={() => void loadRooms()}
                        className="flex items-center gap-1 text-[10px] font-bold text-amber-400"
                      >
                        <RefreshCw className="h-3 w-3" /> Refresh
                      </button>
                    </div>
                    {publicRooms.length === 0 ? (
                      <div className="py-3 text-center text-[11px] text-zinc-500">
                        Belum ada ruang publik aktif — buat ruang pertamamu di atas!
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {publicRooms.map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2"
                          >
                            <div>
                              <div className="font-bold text-white">{r.name}</div>
                              <div className="text-[10px] text-zinc-400">
                                {r.roomCode} · {r.mode.toUpperCase()} · {r.playerCount}/{r.maxPlayers} pemain
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleJoinRoom(r.roomCode)}
                              className="rounded-lg bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300"
                            >
                              Masuk
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 4: LEADERBOARD & COMMUNITY PRESETS */}
          {tab === 'leaderboard' && (
            <>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 text-[11px] font-bold text-amber-400">KIRIM REKOR SPL-MU</div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    maxLength={40}
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Kota / Daerah"
                    className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSubmitScore()}
                    disabled={busy}
                    className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-black text-zinc-950 disabled:opacity-50"
                  >
                    <Award className="h-3.5 w-3.5" /> Kirim ({Math.max(peakSplDb, liveSplDb).toFixed(1)} dB)
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-200">TOP SOUND SYSTEM GLOBAL</span>
                  <button
                    type="button"
                    onClick={() => void loadRankAndPresets()}
                    className="flex items-center gap-1 text-[10px] font-bold text-amber-400"
                  >
                    <RefreshCw className="h-3 w-3" /> Muat Ulang
                  </button>
                </div>
                {leaderboard.length === 0 ? (
                  <div className="py-3 text-center text-[11px] text-zinc-500">
                    Belum ada data ranking atau sedang offline. Jadilah yang pertama!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {leaderboard.map((row, idx) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 text-center text-xs font-black text-amber-400">#{idx + 1}</span>
                          <div>
                            <div className="font-bold text-white">{row.soundName}</div>
                            <div className="text-[10px] text-zinc-400">
                              {row.displayName} · {row.region} · {row.boxStyle.toUpperCase()}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-black tabular-nums text-amber-300">{row.splDb.toFixed(1)} dB</div>
                          <div className="text-[10px] text-emerald-400">{row.battlesWon} menang</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-200">PRESET LIVERY KOMUNITAS</span>
                  <button
                    type="button"
                    onClick={() => void handlePublishPreset()}
                    disabled={busy}
                    className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white"
                  >
                    + Bagikan Punya Saya
                  </button>
                </div>
                {presets.length === 0 ? (
                  <div className="py-3 text-center text-[11px] text-zinc-500">
                    Belum ada preset komunitas tersimpan.
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {presets.map((p) => (
                      <div key={p.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <span
                              className="h-5 w-5 shrink-0 rounded border border-white/20"
                              style={{
                                background: `linear-gradient(135deg, ${p.truckColorHex} 50%, ${p.accentColorHex} 50%)`,
                              }}
                            />
                            <div className="truncate">
                              <div className="truncate text-[11px] font-bold text-white">{p.soundName}</div>
                              <div className="truncate text-[10px] text-zinc-400">
                                {p.authorName} · {p.boxStyle.toUpperCase()}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await likeCommunityPreset(p.id);
                              if (ok) {
                                setPresets((prev) =>
                                  prev.map((item) =>
                                    item.id === p.id ? { ...item, likes: item.likes + 1 } : item,
                                  ),
                                );
                              }
                            }}
                            className="flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-rose-300"
                          >
                            <Heart className="h-3 w-3" /> {p.likes}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onChangeBrand({
                              ...brand,
                              soundName: p.soundName,
                              tagline: p.tagline,
                              boxStyle: p.boxStyle,
                              truckColorHex: p.truckColorHex,
                              accentColorHex: p.accentColorHex,
                              ledMode: p.ledMode,
                              ledColorHex: p.ledColorHex,
                            });
                            onNotify(`Preset "${p.soundName}" dipasang!`);
                          }}
                          className="mt-2 w-full rounded-md bg-amber-500/20 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500/35"
                        >
                          Pakai Preset Ini
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 5: AUDIO PRO & HP ANDROID */}
          {tab === 'audio' && (
            <>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 text-[11px] font-bold text-amber-400">
                  KLAKSON BASURI / TELOLET & SFX
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {BASURI_MELODIES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handlePlayBasuri(m.id)}
                      className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-left hover:border-amber-400"
                    >
                      <div>
                        <div className="text-[11px] font-bold text-white">{m.name}</div>
                        <div className="text-[9px] text-amber-400">{m.tag}</div>
                      </div>
                      <Megaphone className="h-3.5 w-3.5 text-amber-400" />
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => basuriAndSfx.playAirBrake()}
                    className="rounded-lg bg-zinc-800 py-2 text-[10px] font-bold text-zinc-200 hover:bg-zinc-700"
                  >
                    Rem Angin
                  </button>
                  <button
                    type="button"
                    onClick={onTriggerCo2}
                    className="flex items-center justify-center gap-1 rounded-lg bg-cyan-500/20 py-2 text-[10px] font-bold text-cyan-200"
                  >
                    <Wind className="h-3 w-3" /> CO2 Jet
                  </button>
                  <button
                    type="button"
                    onClick={onTriggerPyro}
                    className="flex items-center justify-center gap-1 rounded-lg bg-orange-500/20 py-2 text-[10px] font-bold text-orange-200"
                  >
                    <Flame className="h-3 w-3" /> Kembang Api
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
                  PRESET GRAFIS HP ANDROID
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { id: 'auto', label: 'Auto Pintar', desc: 'Adaptif FPS' },
                      { id: 'low', label: 'HP Kentang', desc: 'Ringan & adem' },
                      { id: 'medium', label: 'Sedang', desc: 'Seimbang HD' },
                      { id: 'ultra', label: 'Ultra HD', desc: 'HDR sinematik' },
                    ] as Array<{ id: GraphicsProfile; label: string; desc: string }>
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onSelectGraphicsProfile(g.id);
                        onNotify(`Preset grafis diubah ke ${g.label}`);
                      }}
                      className={`rounded-lg border p-2 text-left ${
                        graphicsProfile === g.id
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{g.label}</div>
                      <div className="text-[9px] text-zinc-400">{g.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                <div className="mb-2 text-[11px] font-bold text-zinc-200">KAMERA KONTEN TIKTOK & INFO</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onEnterCinemaMode();
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-[11px] font-black text-zinc-950"
                  >
                    <Camera className="h-3.5 w-3.5" /> Mode Rekam Bersih
                  </button>
                  <button
                    type="button"
                    onClick={onToggleDroneOrbit}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[11px] font-bold ${
                      droneOrbitActive
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-800 text-zinc-200'
                    }`}
                  >
                    <Orbit className="h-3.5 w-3.5" /> Drone Orbit: {droneOrbitActive ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTutorial();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200"
                  >
                    <HelpCircle className="h-3.5 w-3.5" /> Panduan V40
                  </button>
                  <a
                    href="/privacy-policy.html"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 py-2 text-[11px] font-semibold text-zinc-200"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Kebijakan Privasi
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
