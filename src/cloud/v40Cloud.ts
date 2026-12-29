import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase';
import {
  handleFirestoreError,
  isOfflineOrTransientError,
  markFirestoreOffline,
  OperationType,
} from './stageCloudSync';
import type {
  CommunityPresetEntry,
  LeaderboardEntry,
  MultiplayerMessageDoc,
  MultiplayerPlayerDoc,
  MultiplayerRoomDoc,
  SoundBrandConfig,
} from '../types/v40';

function safeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split('@')[0] || 'Crew BPA').trim();
  return raw.slice(0, 48) || 'Crew BPA';
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function fetchLeaderboard(maxItems = 25): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      orderBy('splDb', 'desc'),
      limit(Math.min(50, Math.max(1, maxItems))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LeaderboardEntry, 'id'>),
    }));
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return [];
    }
    // Fallback without orderBy in case composite index is still building
    try {
      const fallbackQ = query(
        collection(db, path),
        where('isPublic', '==', true),
        limit(Math.min(50, Math.max(1, maxItems))),
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LeaderboardEntry, 'id'>),
        }))
        .sort((a, b) => b.splDb - a.splDb);
    } catch (innerErr) {
      if (isOfflineOrTransientError(innerErr)) {
        markFirestoreOffline();
        return [];
      }
      handleFirestoreError(innerErr, OperationType.LIST, path);
      return [];
    }
  }
}

export async function submitLeaderboardScore(params: {
  user: User;
  brand: SoundBrandConfig;
  region: string;
  splDb: number;
  battlesWon: number;
}): Promise<boolean> {
  const { user, brand, region, splDb, battlesWon } = params;
  const path = `leaderboard/${user.uid}`;
  const ref = doc(db, 'leaderboard', user.uid);
  const clampedSpl = Math.max(0, Math.min(165, Math.round(splDb * 10) / 10));
  const clampedWins = Math.max(0, Math.min(100000, Math.floor(battlesWon)));
  const safeRegion = (region.trim() || 'Jawa Timur').slice(0, 40);
  const safeSound = (brand.soundName.trim() || 'BPA SOUND').slice(0, 32);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const prev = existingSnap.data() as Partial<LeaderboardEntry>;
      await updateDoc(ref, {
        displayName: safeDisplayName(user),
        soundName: safeSound,
        region: safeRegion,
        boxStyle: brand.boxStyle,
        splDb: Math.max(clampedSpl, typeof prev.splDb === 'number' ? prev.splDb : 0),
        battlesWon: Math.max(clampedWins, typeof prev.battlesWon === 'number' ? prev.battlesWon : 0),
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName: safeDisplayName(user),
        soundName: safeSound,
        region: safeRegion,
        boxStyle: brand.boxStyle,
        splDb: clampedSpl,
        battlesWon: clampedWins,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return false;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

export async function fetchCommunityPresets(maxItems = 24): Promise<CommunityPresetEntry[]> {
  const path = 'community_presets';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(Math.min(40, Math.max(1, maxItems))),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CommunityPresetEntry, 'id'>),
      }))
      .sort((a, b) => (b.likes || 0) - (a.likes || 0));
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return [];
    }
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

export async function publishCommunityPreset(params: {
  user: User;
  brand: SoundBrandConfig;
  splPeakDb: number;
}): Promise<boolean> {
  const { user, brand, splPeakDb } = params;
  const presetId = `preset_${user.uid.slice(0, 12)}_${Date.now()}`;
  const path = `community_presets/${presetId}`;
  try {
    await setDoc(doc(db, 'community_presets', presetId), {
      ownerId: user.uid,
      authorName: safeDisplayName(user),
      soundName: (brand.soundName.trim() || 'BPA SOUND').slice(0, 32),
      tagline: brand.tagline.trim().slice(0, 48),
      boxStyle: brand.boxStyle,
      truckColorHex: brand.truckColorHex,
      accentColorHex: brand.accentColorHex,
      ledMode: brand.ledMode,
      ledColorHex: brand.ledColorHex,
      splPeakDb: Math.max(0, Math.min(165, Math.round(splPeakDb * 10) / 10)),
      likes: 0,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return false;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
    return false;
  }
}

export async function likeCommunityPreset(presetId: string): Promise<boolean> {
  const path = `community_presets/${presetId}`;
  try {
    await updateDoc(doc(db, 'community_presets', presetId), {
      likes: increment(1),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return false;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
    return false;
  }
}

export async function listPublicRooms(maxItems = 20): Promise<MultiplayerRoomDoc[]> {
  const path = 'multiplayer_rooms';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      where('status', 'in', ['waiting', 'active']),
      limit(Math.min(30, Math.max(1, maxItems))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MultiplayerRoomDoc, 'id'>),
    }));
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return [];
    }
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

export async function createMultiplayerRoom(params: {
  user: User;
  roomName: string;
  mode: 'konvoi' | 'battle' | 'cek_sound';
  brand: SoundBrandConfig;
  splDb: number;
}): Promise<MultiplayerRoomDoc | null> {
  const { user, roomName, mode, brand, splDb } = params;
  const roomCode = generateRoomCode();
  const roomId = `ROOM_${roomCode}`;
  const path = `multiplayer_rooms/${roomId}`;

  const roomData = {
    roomCode,
    name: (roomName.trim() || `Konvoi ${brand.soundName}`).slice(0, 48),
    hostUid: user.uid,
    hostName: safeDisplayName(user),
    mode,
    status: 'waiting' as const,
    isPublic: true,
    playerCount: 1,
    maxPlayers: 8,
    winnerName: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'multiplayer_rooms', roomId), roomData);
    await setDoc(doc(db, 'multiplayer_rooms', roomId, 'players', user.uid), {
      roomId,
      ownerId: user.uid,
      displayName: safeDisplayName(user),
      soundName: (brand.soundName.trim() || 'BPA SOUND').slice(0, 32),
      boxStyle: brand.boxStyle,
      truckColorHex: brand.truckColorHex,
      accentColorHex: brand.accentColorHex,
      splDb: Math.max(0, Math.min(165, Math.round(splDb * 10) / 10)),
      posX: 0,
      posZ: 0,
      ready: true,
      isHost: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: roomId, ...roomData };
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return null;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
    return null;
  }
}

export async function joinMultiplayerRoom(params: {
  user: User;
  roomCodeOrId: string;
  brand: SoundBrandConfig;
  splDb: number;
}): Promise<MultiplayerRoomDoc | null> {
  const { user, roomCodeOrId, brand, splDb } = params;
  const normalized = roomCodeOrId.trim().toUpperCase().replace(/^ROOM_/, '');
  if (!/^[A-Z0-9]{4,10}$/.test(normalized)) return null;
  const roomId = `ROOM_${normalized}`;
  const path = `multiplayer_rooms/${roomId}`;

  try {
    const roomRef = doc(db, 'multiplayer_rooms', roomId);
    const snap = await getDoc(roomRef);
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<MultiplayerRoomDoc, 'id'>;
    if (data.status === 'finished') return null;

    const playerRef = doc(db, 'multiplayer_rooms', roomId, 'players', user.uid);
    const existingPlayer = await getDoc(playerRef);
    await setDoc(playerRef, {
      roomId,
      ownerId: user.uid,
      displayName: safeDisplayName(user),
      soundName: (brand.soundName.trim() || 'BPA SOUND').slice(0, 32),
      boxStyle: brand.boxStyle,
      truckColorHex: brand.truckColorHex,
      accentColorHex: brand.accentColorHex,
      splDb: Math.max(0, Math.min(165, Math.round(splDb * 10) / 10)),
      posX: 0,
      posZ: 0,
      ready: true,
      isHost: data.hostUid === user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (!existingPlayer.exists() && data.playerCount < data.maxPlayers) {
      await updateDoc(roomRef, {
        playerCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    return { id: roomId, ...data };
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return null;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
    return null;
  }
}

export async function leaveMultiplayerRoom(params: {
  user: User;
  roomId: string;
}): Promise<void> {
  const { user, roomId } = params;
  const path = `multiplayer_rooms/${roomId}/players/${user.uid}`;
  try {
    const roomRef = doc(db, 'multiplayer_rooms', roomId);
    const playerRef = doc(db, 'multiplayer_rooms', roomId, 'players', user.uid);
    const pSnap = await getDoc(playerRef);
    if (pSnap.exists()) {
      await deleteDoc(playerRef);
      const rSnap = await getDoc(roomRef);
      if (rSnap.exists()) {
        const count = Number((rSnap.data() as MultiplayerRoomDoc).playerCount || 1);
        if (count > 0) {
          await updateDoc(roomRef, {
            playerCount: Math.max(0, count - 1),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return;
    }
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updatePlayerPresence(params: {
  user: User;
  roomId: string;
  brand: SoundBrandConfig;
  splDb: number;
  posX: number;
  posZ: number;
}): Promise<void> {
  const { user, roomId, brand, splDb, posX, posZ } = params;
  const path = `multiplayer_rooms/${roomId}/players/${user.uid}`;
  try {
    await updateDoc(doc(db, 'multiplayer_rooms', roomId, 'players', user.uid), {
      displayName: safeDisplayName(user),
      soundName: (brand.soundName.trim() || 'BPA SOUND').slice(0, 32),
      boxStyle: brand.boxStyle,
      truckColorHex: brand.truckColorHex,
      accentColorHex: brand.accentColorHex,
      splDb: Math.max(0, Math.min(165, Math.round(splDb * 10) / 10)),
      posX: Math.max(-2000, Math.min(2000, Math.round(posX * 10) / 10)),
      posZ: Math.max(-2000, Math.min(2000, Math.round(posZ * 10) / 10)),
      ready: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function sendRoomMessage(params: {
  user: User;
  roomId: string;
  brand: SoundBrandConfig;
  kind: 'radio' | 'horn' | 'system';
  text: string;
}): Promise<boolean> {
  const { user, roomId, brand, kind, text } = params;
  const trimmed = text.trim().slice(0, 140);
  if (!trimmed) return false;
  const msgId = `msg_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  const path = `multiplayer_rooms/${roomId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'multiplayer_rooms', roomId, 'messages', msgId), {
      roomId,
      ownerId: user.uid,
      senderName: safeDisplayName(user),
      soundName: (brand.soundName.trim() || 'BPA SOUND').slice(0, 32),
      kind,
      text: trimmed,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      markFirestoreOffline();
      return false;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
    return false;
  }
}

export function subscribeRoomPlayers(
  roomId: string,
  onPlayers: (players: MultiplayerPlayerDoc[]) => void,
): Unsubscribe {
  const path = `multiplayer_rooms/${roomId}/players`;
  const q = query(
    collection(db, path),
    where('roomId', '==', roomId),
    limit(12),
  );
  return onSnapshot(
    q,
    (snap) => {
      onPlayers(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MultiplayerPlayerDoc, 'id'>),
        })),
      );
    },
    (err) => {
      if (isOfflineOrTransientError(err)) {
        markFirestoreOffline();
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export function subscribeRoomMessages(
  roomId: string,
  onMessages: (messages: MultiplayerMessageDoc[]) => void,
): Unsubscribe {
  const path = `multiplayer_rooms/${roomId}/messages`;
  const q = query(
    collection(db, path),
    where('roomId', '==', roomId),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MultiplayerMessageDoc, 'id'>),
      }));
      msgs.sort((a, b) => a.id.localeCompare(b.id));
      onMessages(msgs.slice(-25));
    },
    (err) => {
      if (isOfflineOrTransientError(err)) {
        markFirestoreOffline();
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}
