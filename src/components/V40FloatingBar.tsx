import React from 'react';
import {
  Flame,
  LogOut,
  Megaphone,
  Orbit,
  Radio,
  Square,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import type {
  BattleSoundState,
  MultiplayerPlayerDoc,
  MultiplayerRoomDoc,
  SoundBrandConfig,
} from '../types/v40';

interface V40FloatingBarProps {
  brand: SoundBrandConfig;
  liveSplDb: number;
  cinemaMode: boolean;
  droneOrbitActive: boolean;
  battleState: BattleSoundState | null;
  activeRoom: MultiplayerRoomDoc | null;
  roomPlayers: MultiplayerPlayerDoc[];
  onToggleDroneOrbit: () => void;
  onExitCinemaMode: () => void;
  onTriggerCo2: () => void;
  onTriggerPyro: () => void;
  onPlayBasuriQuick: () => void;
  onStopBattle: () => void;
  onOpenV40Hub: (tab?: 'branding' | 'battle' | 'multiplayer' | 'leaderboard' | 'audio') => void;
  onSendQuickRadio: (text: string) => void;
  onLeaveRoom: () => void;
}

export const V40FloatingBar: React.FC<V40FloatingBarProps> = ({
  brand,
  liveSplDb,
  cinemaMode,
  droneOrbitActive,
  battleState,
  activeRoom,
  roomPlayers,
  onToggleDroneOrbit,
  onExitCinemaMode,
  onTriggerCo2,
  onTriggerPyro,
  onPlayBasuriQuick,
  onStopBattle,
  onOpenV40Hub,
  onSendQuickRadio,
  onLeaveRoom,
}) => {
  const showBattleOverlay = Boolean(battleState && battleState.active);
  const showRoomBar = Boolean(activeRoom && !cinemaMode && !showBattleOverlay);

  return (
    <>
      {/* Active Battle Sound Duel HUD */}
      {showBattleOverlay && battleState && (
        <div className="pointer-events-auto fixed left-1/2 top-16 z-[68] w-[min(94vw,430px)] -translate-x-1/2 rounded-2xl border border-amber-500/60 bg-zinc-950/95 p-3 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
            <span className="flex items-center gap-1.5 text-amber-400">
              <Swords className="h-3.5 w-3.5" />
              BATTLE SOUND · {battleState.timeLeftSec}d
            </span>
            <span className="rounded bg-zinc-800 px-2 py-0.5 text-zinc-200">
              Hype {Math.round(battleState.hypePct)}%
            </span>
            <button
              type="button"
              onClick={onStopBattle}
              className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-300 hover:bg-red-600 hover:text-white"
            >
              Stop
            </button>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5">
              <div className="truncate text-[10px] font-bold text-amber-300">{brand.soundName}</div>
              <div className="text-lg font-black tabular-nums leading-tight text-white">
                {battleState.playerSplDb.toFixed(1)} <span className="text-[10px] font-semibold text-amber-300">dB</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(0, ((battleState.playerSplDb - 75) / 75) * 100))}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5">
              <div className="truncate text-[10px] font-bold text-rose-300">{battleState.opponent.name}</div>
              <div className="text-lg font-black tabular-nums leading-tight text-white">
                {battleState.opponentSplDb.toFixed(1)} <span className="text-[10px] font-semibold text-rose-300">dB</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-rose-400 transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(0, ((battleState.opponentSplDb - 75) / 75) * 100))}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onTriggerCo2}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-cyan-500/20 px-2 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/30"
            >
              <Wind className="h-3.5 w-3.5" /> CO2 Boost
            </button>
            <button
              type="button"
              onClick={onTriggerPyro}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-orange-500/20 px-2 py-1.5 text-[11px] font-bold text-orange-200 hover:bg-orange-500/30"
            >
              <Flame className="h-3.5 w-3.5" /> Kembang Api
            </button>
            <button
              type="button"
              onClick={onPlayBasuriQuick}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500/20 px-2 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30"
            >
              <Megaphone className="h-3.5 w-3.5" /> Basuri
            </button>
          </div>
        </div>
      )}

      {/* Enhanced Record / Cinema Mode Bar (No backdrop-blur over WebGL) */}
      {cinemaMode && (
        <div className="pointer-events-auto fixed bottom-4 left-1/2 z-[69] flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-zinc-700 bg-zinc-950/95 px-2.5 py-2 text-white shadow-2xl">
          <div className="hidden pr-1 sm:block">
            <div className="text-[10px] font-bold text-amber-400">{brand.soundName}</div>
            <div className="text-[10px] tabular-nums text-zinc-400">{liveSplDb.toFixed(1)} dB</div>
          </div>
          <button
            type="button"
            onClick={onToggleDroneOrbit}
            className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold ${
              droneOrbitActive
                ? 'bg-emerald-500 text-zinc-950'
                : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
            }`}
          >
            <Orbit className="h-3.5 w-3.5" />
            {droneOrbitActive ? 'Orbit ON' : 'Drone'}
          </button>
          <button
            type="button"
            onClick={onPlayBasuriQuick}
            className="flex items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/35"
            aria-label="Bunyikan Basuri"
          >
            <Megaphone className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTriggerCo2}
            className="flex items-center gap-1 rounded-xl bg-cyan-500/20 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/35"
            aria-label="Semprot CO2"
          >
            <Wind className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTriggerPyro}
            className="flex items-center gap-1 rounded-xl bg-orange-500/20 px-2.5 py-1.5 text-[11px] font-bold text-orange-200 hover:bg-orange-500/35"
            aria-label="Kembang Api"
          >
            <Flame className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onExitCinemaMode}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 hover:bg-red-600 hover:text-white"
            aria-label="Keluar Mode Rekam"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      )}

      {/* Active Multiplayer Room Mini-bar */}
      {showRoomBar && activeRoom && (
        <div className="pointer-events-auto fixed bottom-3 left-1/2 z-[64] flex max-w-[95vw] -translate-x-1/2 items-center gap-2 rounded-xl border border-emerald-500/50 bg-zinc-950/95 px-2.5 py-1.5 text-[11px] text-white shadow-xl">
          <Radio className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span className="font-bold text-emerald-300">{activeRoom.roomCode}</span>
          <span className="text-zinc-400">({roomPlayers.length || activeRoom.playerCount})</span>
          <button
            type="button"
            onClick={() => onSendQuickRadio('Gas cek sound glerr!')}
            className="rounded-md bg-zinc-800 px-2 py-0.5 font-semibold text-zinc-200 hover:bg-zinc-700"
          >
            HT
          </button>
          <button
            type="button"
            onClick={() => onOpenV40Hub('multiplayer')}
            className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-200 hover:bg-emerald-500/35"
          >
            Ruang
          </button>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="rounded-md p-1 text-zinc-400 hover:bg-red-600/30 hover:text-red-200"
            aria-label="Keluar ruang konvoi"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Battle finished result compact banner */}
      {battleState && !battleState.active && battleState.result !== 'none' && !cinemaMode && (
        <div className="pointer-events-auto fixed left-1/2 top-16 z-[68] flex w-[min(92vw,380px)] -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border border-zinc-700 bg-zinc-950/95 px-3.5 py-2.5 text-white shadow-2xl">
          <div>
            <div className="text-xs font-extrabold text-amber-400">
              {battleState.result === 'win'
                ? 'MENANG BATTLE SOUND!'
                : battleState.result === 'draw'
                  ? 'SERI BATTLE SOUND'
                  : 'KALAH TIPIS — COBA LAGI'}
            </div>
            <div className="text-[11px] text-zinc-300">
              Puncak SPL kamu: <strong className="text-white">{battleState.playerPeakDb.toFixed(1)} dB</strong>
              {battleState.result === 'win' ? ` · +Rp ${battleState.opponent.rewardKas.toLocaleString('id-ID')}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={onStopBattle}
            className="flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700"
          >
            <Square className="h-3 w-3" /> Tutup
          </button>
        </div>
      )}
    </>
  );
};
