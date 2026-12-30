import {
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from '../firebase';
import type {
  AudioEffectsState,
  DspCrossoverState,
  FactoryLogEntry,
  FactoryPickupOrder,
  FactoryPickupStatus,
  FactoryProductId,
  FactoryProductionState,
  FactoryShiftControlMode,
  PayrollLedgerState,
  PayrollRecordEntry,
  SpeakerBoxItem,
  SpeakerBoxType,
} from '../types/sound';
import { createDefaultPayrollState } from '../data/crewRoster';
import { FACTORY_PRODUCT_BY_ID } from '../data/factoryCatalog';

export const OWNER_ADMIN_EMAIL = 'tegarprayogo0312@gmail.com';
export const PUBLIC_STAGE_DOC_PATH = 'layouts/public_stage';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isCloudOwnerUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()
  );
}

export function isOfflineOrTransientError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code ?? '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('network-request-failed') ||
    msg.includes('Could not reach Cloud Firestore backend')
  );
}

let connectionHealthy = false;
let lastFailedCheckMs = 0;
let inFlightConnectionCheck: Promise<boolean> | null = null;
const OFFLINE_RETRY_COOLDOWN_MS = 15_000;

export function markFirestoreOffline(): void {
  connectionHealthy = false;
  lastFailedCheckMs = Date.now();
}

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => {
    markFirestoreOffline();
  });
  window.addEventListener('online', () => {
    lastFailedCheckMs = 0;
  });
}

export async function testFirestoreConnection(forceRetry = false): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    markFirestoreOffline();
    return false;
  }
  if (!forceRetry && connectionHealthy) return true;
  if (!forceRetry && lastFailedCheckMs > 0 && Date.now() - lastFailedCheckMs < OFFLINE_RETRY_COOLDOWN_MS) {
    return false;
  }
  if (inFlightConnectionCheck) return inFlightConnectionCheck;

  inFlightConnectionCheck = (async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      connectionHealthy = true;
      lastFailedCheckMs = 0;
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      // Permission-denied proves the backend is reachable and rules are active
      if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
        connectionHealthy = true;
        lastFailedCheckMs = 0;
        return true;
      }
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        return false;
      }
      markFirestoreOffline();
      return false;
    } finally {
      inFlightConnectionCheck = null;
    }
  })();

  return inFlightConnectionCheck;
}

const r3 = (n: number): number => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0;
};

export function sanitizeBoxForCloud(box: SpeakerBoxItem): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    id: String(box.id || `box_${Date.now()}`).slice(0, 80),
    type: String(box.type || 'sub_double').slice(0, 60),
    name: String(box.name || box.type || 'Unit').slice(0, 100),
    side: box.side === 'left' || box.side === 'right' ? box.side : 'stage',
    position: [
      r3(box.position?.[0] ?? 0),
      r3(box.position?.[1] ?? 0),
      r3(box.position?.[2] ?? 0),
    ],
    rotationY: r3(box.rotationY ?? 0),
    dimensions: [
      Math.max(0.05, r3(box.dimensions?.[0] ?? 0.5)),
      Math.max(0.05, r3(box.dimensions?.[1] ?? 0.5)),
      Math.max(0.05, r3(box.dimensions?.[2] ?? 0.5)),
    ],
  };
  if (typeof box.rackGroup === 'string' && box.rackGroup.length > 0) {
    clean.rackGroup = box.rackGroup.slice(0, 80);
  }
  if (typeof box.loadedOnTruckId === 'string' && box.loadedOnTruckId.length > 0) {
    clean.loadedOnTruckId = box.loadedOnTruckId.slice(0, 80);
  }
  if (Array.isArray(box.loadedOffset) && box.loadedOffset.length === 3) {
    clean.loadedOffset = [
      r3(box.loadedOffset[0]),
      r3(box.loadedOffset[1]),
      r3(box.loadedOffset[2]),
    ];
  }
  if (typeof box.tarpOpen === 'boolean') {
    clean.tarpOpen = box.tarpOpen;
  }
  if (typeof box.rearDoorOpen === 'boolean') {
    clean.rearDoorOpen = box.rearDoorOpen;
  }
  if (typeof box.powerOn === 'boolean') {
    clean.powerOn = box.powerOn;
  }
  return clean;
}

export function normalizeCloudBoxes(raw: unknown): SpeakerBoxItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): SpeakerBoxItem | null => {
      if (!item || typeof item !== 'object') return null;
      const b = item as Record<string, unknown>;
      const type = typeof b.type === 'string' ? (b.type as SpeakerBoxType) : null;
      const pos = Array.isArray(b.position) && b.position.length === 3 ? b.position : null;
      const dims = Array.isArray(b.dimensions) && b.dimensions.length === 3 ? b.dimensions : null;
      if (!type || !pos || !dims) return null;
      const sideRaw = typeof b.side === 'string' ? b.side : 'stage';
      const side: 'left' | 'right' | 'stage' =
        sideRaw === 'left' || sideRaw === 'right' || sideRaw === 'stage' ? sideRaw : 'stage';
      const itemOut: SpeakerBoxItem = {
        id: typeof b.id === 'string' && b.id ? b.id : `box_cloud_${idx}`,
        type,
        name: typeof b.name === 'string' && b.name ? b.name : type,
        side,
        position: [Number(pos[0]) || 0, Number(pos[1]) || 0, Number(pos[2]) || 0],
        rotationY: Number(b.rotationY) || 0,
        dimensions: [
          Math.max(0.05, Number(dims[0]) || 0.5),
          Math.max(0.05, Number(dims[1]) || 0.5),
          Math.max(0.05, Number(dims[2]) || 0.5),
        ],
      };
      if (typeof b.rackGroup === 'string' && b.rackGroup) {
        itemOut.rackGroup = b.rackGroup;
      }
      if (typeof b.loadedOnTruckId === 'string' && b.loadedOnTruckId) {
        itemOut.loadedOnTruckId = b.loadedOnTruckId;
      }
      if (Array.isArray(b.loadedOffset) && b.loadedOffset.length === 3) {
        itemOut.loadedOffset = [
          Number(b.loadedOffset[0]) || 0,
          Number(b.loadedOffset[1]) || 0,
          Number(b.loadedOffset[2]) || 0,
        ];
      }
      if (typeof b.tarpOpen === 'boolean') {
        itemOut.tarpOpen = b.tarpOpen;
      }
      if (typeof b.rearDoorOpen === 'boolean') {
        itemOut.rearDoorOpen = b.rearDoorOpen;
      }
      if (typeof b.powerOn === 'boolean') {
        itemOut.powerOn = b.powerOn;
      }
      return itemOut;
    })
    .filter((x): x is SpeakerBoxItem => x !== null);
}

export interface CloudStageSnapshot {
  title: string;
  ownerId: string;
  boxes: SpeakerBoxItem[];
  audioFx?: Partial<AudioEffectsState>;
  dspState?: Partial<DspCrossoverState>;
  revision: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function subscribePublicStageLayout(
  onUpdate: (snap: CloudStageSnapshot | null) => void,
  onError?: (err: Error) => void
): () => void {
  const ref = doc(db, 'layouts', 'public_stage');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onUpdate(null);
        return;
      }
      const data = snapshot.data() as Record<string, unknown>;
      const boxes = normalizeCloudBoxes(data.boxes);
      if (boxes.length === 0) {
        onUpdate(null);
        return;
      }
      onUpdate({
        title: typeof data.title === 'string' ? data.title : 'BPA Stage Live',
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
        boxes,
        audioFx:
          data.audioFx && typeof data.audioFx === 'object'
            ? (data.audioFx as Partial<AudioEffectsState>)
            : undefined,
        dspState:
          data.dspState && typeof data.dspState === 'object'
            ? (data.dspState as Partial<DspCrossoverState>)
            : undefined,
        revision: typeof data.revision === 'number' ? data.revision : 1,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt : undefined,
        updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : undefined,
      });
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      const code = (error as { code?: string } | null)?.code ?? '';
      if (
        code === 'unavailable' ||
        msg.includes('network-request-failed') ||
        msg.includes('the client is offline')
      ) {
        if (onError) {
          onError(new Error('Mode offline: menggunakan susunan tersimpan di browser.'));
        }
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, PUBLIC_STAGE_DOC_PATH);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function fetchPersonalStageLayout(uid: string): Promise<CloudStageSnapshot | null> {
  const docPath = `users/${uid}/layouts/personal_stage`;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'layouts', 'personal_stage'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const boxes = normalizeCloudBoxes(data.boxes);
    if (boxes.length === 0) return null;
    return {
      title: typeof data.title === 'string' ? data.title : 'Susunan Pribadi',
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
      boxes,
      audioFx:
        data.audioFx && typeof data.audioFx === 'object'
          ? (data.audioFx as Partial<AudioEffectsState>)
          : undefined,
      dspState:
        data.dspState && typeof data.dspState === 'object'
          ? (data.dspState as Partial<DspCrossoverState>)
          : undefined,
      revision: typeof data.revision === 'number' ? data.revision : 1,
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt : undefined,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : undefined,
    };
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      markFirestoreOffline();
      return null;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

async function upsertStageDoc(
  docPathSegments: ['layouts', string] | ['users', string, 'layouts', string],
  docPathString: string,
  user: User,
  title: string,
  boxes: SpeakerBoxItem[],
  audioFx: AudioEffectsState,
  dspState: DspCrossoverState
): Promise<number> {
  const ref =
    docPathSegments.length === 2
      ? doc(db, docPathSegments[0], docPathSegments[1])
      : doc(db, docPathSegments[0], docPathSegments[1], docPathSegments[2], docPathSegments[3]);

  const sanitizedBoxes = boxes.slice(0, 220).map(sanitizeBoxForCloud);
  if (sanitizedBoxes.length === 0) {
    throw new Error('Minimal harus ada 1 unit untuk disimpan ke cloud.');
  }

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      markFirestoreOffline();
      throw new Error('Koneksi cloud sedang offline. Susunan tetap aman tersimpan di perangkat ini.');
    }
    handleFirestoreError(error, OperationType.GET, docPathString);
  }

  const cleanFx: Record<string, unknown> = {
    subHoregBoost: r3(audioFx.subHoregBoost),
    outdoorReverb: r3(audioFx.outdoorReverb),
    slapDelay: r3(audioFx.slapDelay),
    bassShakeEnabled: Boolean(audioFx.bassShakeEnabled),
    hdPhotoTextureEnabled: Boolean(audioFx.hdPhotoTextureEnabled),
  };

  const cleanDsp: Record<string, unknown> = {
    subHpfHz: Math.round(dspState.subHpfHz),
    subLpfHz: Math.round(dspState.subLpfHz),
    midHighSplitHz: Math.round(dspState.midHighSplitHz),
    subGainDb: r3(dspState.subGainDb),
    midGainDb: r3(dspState.midGainDb),
    highGainDb: r3(dspState.highGainDb),
    subMute: Boolean(dspState.subMute),
    midHighMute: Boolean(dspState.midHighMute),
    monMute: Boolean(dspState.monMute),
    geqBands: Array.isArray(dspState.geqBands)
      ? dspState.geqBands.slice(0, 15).map((g) => r3(g))
      : [],
  };

  if (existingSnap && existingSnap.exists()) {
    const prevData = existingSnap.data() as Record<string, unknown>;
    const prevRev = typeof prevData.revision === 'number' ? prevData.revision : 1;
    const nextRev = Math.min(1000000, prevRev + 1);
    try {
      await updateDoc(ref, {
        title: title.slice(0, 80),
        boxes: sanitizedBoxes,
        audioFx: cleanFx,
        dspState: cleanDsp,
        revision: nextRev,
        updatedAt: serverTimestamp(),
      });
      return nextRev;
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        throw new Error('Koneksi cloud sedang offline. Susunan tetap aman tersimpan di perangkat ini.');
      }
      handleFirestoreError(error, OperationType.UPDATE, docPathString);
    }
  } else {
    try {
      await setDoc(ref, {
        title: title.slice(0, 80),
        ownerId: user.uid,
        boxes: sanitizedBoxes,
        audioFx: cleanFx,
        dspState: cleanDsp,
        revision: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return 1;
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        throw new Error('Koneksi cloud sedang offline. Susunan tetap aman tersimpan di perangkat ini.');
      }
      handleFirestoreError(error, OperationType.CREATE, docPathString);
    }
  }
}

export async function saveStageLayoutToCloud(params: {
  user: User;
  boxes: SpeakerBoxItem[];
  audioFx: AudioEffectsState;
  dspState: DspCrossoverState;
  publishPublic?: boolean;
}): Promise<{ personalRevision: number; publicRevision: number | null }> {
  const { user, boxes, audioFx, dspState, publishPublic } = params;
  const personalRev = await upsertStageDoc(
    ['users', user.uid, 'layouts', 'personal_stage'],
    `users/${user.uid}/layouts/personal_stage`,
    user,
    'Susunan Panggung BPA',
    boxes,
    audioFx,
    dspState
  );

  let publicRev: number | null = null;
  if (publishPublic && isCloudOwnerUser(user)) {
    publicRev = await upsertStageDoc(
      ['layouts', 'public_stage'],
      PUBLIC_STAGE_DOC_PATH,
      user,
      'BPA Live Stage Default',
      boxes,
      audioFx,
      dspState
    );
  }
  return { personalRevision: personalRev, publicRevision: publicRev };
}

function sanitizeNumberMap(raw: unknown, maxKeys = 150): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= maxKeys) break;
    if (typeof k === 'string' && k.length > 0 && k.length <= 64 && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[k] = Math.round(v);
      count++;
    }
  }
  return out;
}

const ALLOWED_PAYROLL_KINDS = new Set<PayrollRecordEntry['kind']>([
  'gaji',
  'bonus',
  'topup',
  'job_kas',
  'owner_gaji',
  'owner_komisi',
  'nafkah',
]);

function sanitizeBoolMonthMap(raw: unknown, maxKeys = 120): Record<number, boolean> {
  if (!raw || typeof raw !== 'object') return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([, v]) => typeof v === 'boolean')
    .map(([k, v]) => [Number(k), Boolean(v)] as const)
    .filter(([numKey]) => Number.isInteger(numKey) && numKey >= 1)
    .sort((a, b) => b[0] - a[0])
    .slice(0, maxKeys);
  const out: Record<number, boolean> = {};
  for (const [numKey, v] of entries) {
    out[numKey] = v;
  }
  return out;
}

function sanitizePayrollHistory(raw: unknown): PayrollRecordEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: PayrollRecordEntry[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawKind = typeof rec.kind === 'string' ? (rec.kind as PayrollRecordEntry['kind']) : 'gaji';
    const kind: PayrollRecordEntry['kind'] = ALLOWED_PAYROLL_KINDS.has(rawKind) ? rawKind : 'gaji';
    const amount = typeof rec.amount === 'number' && Number.isFinite(rec.amount) ? Math.max(0, Math.round(rec.amount)) : 0;
    const timestamp = typeof rec.timestamp === 'number' && Number.isFinite(rec.timestamp) ? Math.round(rec.timestamp) : Date.now();
    out.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id.slice(0, 64) : `pay_${timestamp}_${out.length}`,
      personId: typeof rec.personId === 'string' ? rec.personId.slice(0, 64) : 'kas_bpa',
      personName: typeof rec.personName === 'string' ? rec.personName.slice(0, 80) : 'Kas BPA',
      amount,
      kind,
      note: typeof rec.note === 'string' ? rec.note.slice(0, 120) : '',
      timestamp,
    });
  }
  return out;
}

export async function loadUserPayrollFromCloud(uid: string): Promise<PayrollLedgerState | null> {
  const docPath = `users/${uid}/payroll/ledger`;
  const fallback = createDefaultPayrollState();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'payroll', 'ledger'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const kasSaldo =
      typeof data.kasSaldo === 'number' && Number.isFinite(data.kasSaldo)
        ? Math.max(0, Math.min(1_000_000_000, Math.round(data.kasSaldo)))
        : fallback.kasSaldo;
    const totalSpent =
      typeof data.totalSpent === 'number' && Number.isFinite(data.totalSpent)
        ? Math.max(0, Math.min(1_000_000_000, Math.round(data.totalSpent)))
        : 0;
    const simDay =
      typeof data.simDay === 'number' && Number.isFinite(data.simDay)
        ? Math.max(1, Math.min(30, Math.round(data.simDay)))
        : fallback.simDay;
    const simMonth =
      typeof data.simMonth === 'number' && Number.isFinite(data.simMonth)
        ? Math.max(1, Math.round(data.simMonth))
        : fallback.simMonth;
    const ownerBalance =
      typeof data.ownerBalance === 'number' && Number.isFinite(data.ownerBalance)
        ? Math.max(0, Math.min(1_000_000_000, Math.round(data.ownerBalance)))
        : fallback.ownerBalance;
    const ownerMonthlySalary =
      typeof data.ownerMonthlySalary === 'number' && Number.isFinite(data.ownerMonthlySalary)
        ? Math.max(0, Math.round(data.ownerMonthlySalary))
        : fallback.ownerMonthlySalary;
    const ownerTotalEarned =
      typeof data.ownerTotalEarned === 'number' && Number.isFinite(data.ownerTotalEarned)
        ? Math.max(0, Math.min(1_000_000_000, Math.round(data.ownerTotalEarned)))
        : fallback.ownerTotalEarned;
    const totalGrossRevenue =
      typeof data.totalGrossRevenue === 'number' && Number.isFinite(data.totalGrossRevenue)
        ? Math.max(0, Math.min(50_000_000_000, Math.round(data.totalGrossRevenue)))
        : fallback.totalGrossRevenue;
    const completedJobCount =
      typeof data.completedJobCount === 'number' && Number.isFinite(data.completedJobCount)
        ? Math.max(0, Math.min(100_000, Math.round(data.completedJobCount)))
        : fallback.completedJobCount;
    return {
      kasSaldo,
      totalSpent,
      paidCountById: sanitizeNumberMap(data.paidCountById),
      totalReceivedById: sanitizeNumberMap(data.totalReceivedById),
      lastPaidAtById: sanitizeNumberMap(data.lastPaidAtById),
      history: sanitizePayrollHistory(data.history),
      simDay,
      simMonth,
      paidMonthsByCrewId: sanitizeNumberMap(data.paidMonthsByCrewId),
      ownerBalance,
      ownerMonthlySalary,
      ownerTotalEarned,
      totalGrossRevenue,
      completedJobCount,
      ownerPaidMonths: sanitizeBoolMonthMap(data.ownerPaidMonths),
      wifeAllowancePaidMonths: sanitizeBoolMonthMap(data.wifeAllowancePaidMonths),
    };
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      markFirestoreOffline();
      return null;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveUserPayrollToCloud(
  user: User,
  ledger: PayrollLedgerState
): Promise<void> {
  const online = await testFirestoreConnection();
  if (!online) return;

  const docPath = `users/${user.uid}/payroll/ledger`;
  const ref = doc(db, 'users', user.uid, 'payroll', 'ledger');

  const cleanPayload = {
    kasSaldo: Math.max(0, Math.min(1_000_000_000, Math.round(ledger.kasSaldo))),
    totalSpent: Math.max(0, Math.min(1_000_000_000, Math.round(ledger.totalSpent))),
    paidCountById: sanitizeNumberMap(ledger.paidCountById),
    totalReceivedById: sanitizeNumberMap(ledger.totalReceivedById),
    lastPaidAtById: sanitizeNumberMap(ledger.lastPaidAtById),
    history: sanitizePayrollHistory(ledger.history),
    simDay: Math.max(1, Math.min(30, Math.round(ledger.simDay))),
    simMonth: Math.max(1, Math.min(100_000, Math.round(ledger.simMonth))),
    paidMonthsByCrewId: sanitizeNumberMap(ledger.paidMonthsByCrewId),
    ownerBalance: Math.max(0, Math.min(1_000_000_000, Math.round(ledger.ownerBalance))),
    ownerMonthlySalary: Math.max(0, Math.min(1_000_000_000, Math.round(ledger.ownerMonthlySalary))),
    ownerTotalEarned: Math.max(0, Math.min(1_000_000_000, Math.round(ledger.ownerTotalEarned))),
    totalGrossRevenue: Math.max(0, Math.min(50_000_000_000, Math.round(ledger.totalGrossRevenue ?? 0))),
    completedJobCount: Math.max(0, Math.min(100_000, Math.round(ledger.completedJobCount ?? 0))),
    ownerPaidMonths: sanitizeBoolMonthMap(ledger.ownerPaidMonths),
    wifeAllowancePaidMonths: sanitizeBoolMonthMap(ledger.wifeAllowancePaidMonths),
  };

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      markFirestoreOffline();
      return;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (existingSnap && existingSnap.exists()) {
    try {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        return;
      }
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(ref, {
        ownerId: user.uid,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        return;
      }
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

function sanitizeFactoryLogs(raw: unknown): FactoryLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: FactoryLogEntry[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const action =
      rec.action === 'sold' || rec.action === 'deployed' || rec.action === 'pickup_queued'
        ? rec.action
        : 'produced';
    const amount =
      typeof rec.amount === 'number' && Number.isFinite(rec.amount)
        ? Math.max(0, Math.round(rec.amount))
        : 0;
    const timestamp =
      typeof rec.timestamp === 'number' && Number.isFinite(rec.timestamp)
        ? Math.round(rec.timestamp)
        : Date.now();
    out.push({
      id:
        typeof rec.id === 'string' && rec.id
          ? rec.id.slice(0, 64)
          : `fac_${timestamp}_${out.length}`,
      productId: (typeof rec.productId === 'string' && rec.productId
        ? rec.productId.slice(0, 48)
        : 'bpa_sub') as FactoryProductId,
      productName:
        typeof rec.productName === 'string'
          ? rec.productName.slice(0, 80)
          : 'Box Sub 2x18 [BPA]',
      shiftLabel:
        typeof rec.shiftLabel === 'string' ? rec.shiftLabel.slice(0, 40) : 'Shift 1 · Pagi',
      action,
      amount,
      timestamp,
    });
  }
  return out;
}

function sanitizePendingPickups(raw: unknown): FactoryPickupOrder[] {
  if (!Array.isArray(raw)) return [];
  const out: FactoryPickupOrder[] = [];
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const prodRaw = typeof rec.productId === 'string' ? rec.productId : 'bpa_sub';
    const productId: FactoryProductId =
      prodRaw in FACTORY_PRODUCT_BY_ID ? (prodRaw as FactoryProductId) : 'bpa_sub';
    const statusRaw = rec.status;
    const status: FactoryPickupStatus =
      statusRaw === 'loading' || statusRaw === 'departing' ? statusRaw : 'waiting_truck';
    const createdAt =
      typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt)
        ? Math.round(rec.createdAt)
        : Date.now();
    out.push({
      id:
        typeof rec.id === 'string' && rec.id
          ? rec.id.slice(0, 64)
          : `pk_${createdAt}_${out.length}`,
      productId,
      productName:
        typeof rec.productName === 'string' && rec.productName
          ? rec.productName.slice(0, 80)
          : FACTORY_PRODUCT_BY_ID[productId].name,
      qty:
        typeof rec.qty === 'number' && Number.isFinite(rec.qty)
          ? Math.max(1, Math.min(1000, Math.round(rec.qty)))
          : 1,
      totalPrice:
        typeof rec.totalPrice === 'number' && Number.isFinite(rec.totalPrice)
          ? Math.max(0, Math.min(10_000_000_000, Math.round(rec.totalPrice)))
          : 0,
      buyerName:
        typeof rec.buyerName === 'string' && rec.buyerName
          ? rec.buyerName.slice(0, 80)
          : 'Rental Audio Nusantara',
      status,
      createdAt,
    });
  }
  return out;
}

export async function loadUserFactoryFromCloud(
  uid: string
): Promise<FactoryProductionState | null> {
  const docPath = `users/${uid}/factory/state`;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'factory', 'state'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const modeRaw = typeof data.shiftControlMode === 'string' ? data.shiftControlMode : 'auto';
    const shiftControlMode: FactoryShiftControlMode =
      modeRaw === 's1' || modeRaw === 's2' || modeRaw === 's3' || modeRaw === 'lembur_all'
        ? modeRaw
        : 'auto';
    const prodRaw =
      typeof data.activeProductId === 'string' ? data.activeProductId : 'bpa_sub';
    const activeProductId: FactoryProductId =
      prodRaw in FACTORY_PRODUCT_BY_ID ? (prodRaw as FactoryProductId) : 'bpa_sub';
    return {
      shiftControlMode,
      activeProductId,
      productionProgress:
        typeof data.productionProgress === 'number' && Number.isFinite(data.productionProgress)
          ? Math.max(0, Math.min(100, Math.round(data.productionProgress)))
          : 0,
      isLineRunning: typeof data.isLineRunning === 'boolean' ? data.isLineRunning : true,
      stockByProduct: sanitizeNumberMap(data.stockByProduct, 40),
      totalProduced:
        typeof data.totalProduced === 'number' && Number.isFinite(data.totalProduced)
          ? Math.max(0, Math.min(1_000_000, Math.round(data.totalProduced)))
          : 0,
      totalSoldRevenue:
        typeof data.totalSoldRevenue === 'number' && Number.isFinite(data.totalSoldRevenue)
          ? Math.max(0, Math.min(10_000_000_000, Math.round(data.totalSoldRevenue)))
          : 0,
      pendingPickups: sanitizePendingPickups(data.pendingPickups),
      logs: sanitizeFactoryLogs(data.logs),
    };
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      markFirestoreOffline();
      return null;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveUserFactoryToCloud(
  user: User,
  state: FactoryProductionState
): Promise<void> {
  const online = await testFirestoreConnection();
  if (!online) return;

  const docPath = `users/${user.uid}/factory/state`;
  const ref = doc(db, 'users', user.uid, 'factory', 'state');

  const cleanPayload = {
    shiftControlMode: state.shiftControlMode,
    activeProductId: state.activeProductId,
    productionProgress: Math.max(0, Math.min(100, Math.round(state.productionProgress))),
    isLineRunning: Boolean(state.isLineRunning),
    stockByProduct: sanitizeNumberMap(state.stockByProduct, 40),
    totalProduced: Math.max(0, Math.min(1_000_000, Math.round(state.totalProduced))),
    totalSoldRevenue: Math.max(0, Math.min(10_000_000_000, Math.round(state.totalSoldRevenue))),
    pendingPickups: sanitizePendingPickups(state.pendingPickups),
    logs: sanitizeFactoryLogs(state.logs),
  };

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      markFirestoreOffline();
      return;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (existingSnap && existingSnap.exists()) {
    try {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        return;
      }
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(ref, {
        ownerId: user.uid,
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        return;
      }
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

export const PERMANENT_DOWNLOAD_PORTAL_URL =
  'https://ais-pre-kqs5i2bj5jh76gwxcjdjmv-228567500791.asia-east1.run.app/?download=1';

export const PERMANENT_MOBILE_INSTALLER_URL =
  'https://ais-pre-kqs5i2bj5jh76gwxcjdjmv-228567500791.asia-east1.run.app/download.html';

export const GOFILE_APK_DOWNLOAD_URL = 'https://gofile.io/d/29YsUmXv';

export const GOFILE_PROMO_VIDEO_URL = 'https://gofile.io/d/xk7PQKWC';

export const APK_RELEASES_DOC_PATH = 'app_config/apk_releases';

export interface ApkReleaseEntry {
  version: string;
  title: string;
  sizeLabel: string;
  downloadUrl: string;
  releaseDate: string;
  highlights: string;
  isRecommended?: boolean;
}

export interface ApkReleasesCatalog {
  latestVersion: string;
  releases: ApkReleaseEntry[];
  source: 'cloud' | 'default';
  updatedAtMs?: number;
}

export const DEFAULT_APK_RELEASES: ApkReleaseEntry[] = [
  {
    version: 'v40.0.0',
    title: 'V40.0.0 FULL · Branding Livery, Battle Sound, Konvoi Mabar & Basuri (Tanpa PW)',
    sizeLabel: '72.87 MB',
    downloadUrl: GOFILE_APK_DOWNLOAD_URL,
    releaseDate: '30 Des 2026',
    highlights:
      'Upgrade besar V40.0.0 FULL (Signed Resmi · Bebas Password): Branding & Livery Truk Kustom, 5 Tipe Box Subwoofer (CLA/CBS/Planar/Turbo/Scoop), Battle Sound Duel AI + SPL Meter dB + Hadiah Kas BPA, Ruang Konvoi Multiplayer & Radio HT, Leaderboard Global & Preset Komunitas, Klakson Basuri/Telolet & Rem Angin, Mode Rekam Bersih + Drone Orbit otomatis + Getar Bass Kamera.',
    isRecommended: true,
  },
  {
    version: 'v20.5.0',
    title: 'V20.5.0 FULL REAL-LIFE · Arsip Lama',
    sizeLabel: '43.2 MB',
    downloadUrl: 'https://gofile.io/d/9rte4TqE',
    releaseDate: '08 Des 2026',
    highlights:
      'Versi arsip V20.5.0 (sebelum upgrade V40.0.0). Disarankan pakai V40.0.0 terbaru di atas.',
    isRecommended: false,
  },
];

function parseReleaseSemverScore(version: string): number {
  const m = version.trim().match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/i);
  if (!m) return 0;
  const major = Number(m[1] || 0);
  const minor = Number(m[2] || 0);
  const patch = Number(m[3] || 0);
  return major * 1_000_000 + minor * 1_000 + patch;
}

function sanitizeApkReleaseEntry(raw: unknown): ApkReleaseEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const version = typeof r.version === 'string' ? r.version.trim().slice(0, 32) : '';
  const title = typeof r.title === 'string' ? r.title.trim().slice(0, 120) : '';
  const sizeLabel = typeof r.sizeLabel === 'string' ? r.sizeLabel.trim().slice(0, 32) : '';
  const downloadUrl = typeof r.downloadUrl === 'string' ? r.downloadUrl.trim().slice(0, 512) : '';
  const releaseDate = typeof r.releaseDate === 'string' ? r.releaseDate.trim().slice(0, 40) : '';
  const highlights = typeof r.highlights === 'string' ? r.highlights.trim().slice(0, 420) : '';
  if (!version || !title || !sizeLabel || !releaseDate || !/^https:\/\/.+/.test(downloadUrl)) {
    return null;
  }
  return {
    version,
    title,
    sizeLabel,
    downloadUrl,
    releaseDate,
    highlights,
    isRecommended: Boolean(r.isRecommended),
  };
}

export async function loadApkReleasesCatalog(): Promise<ApkReleasesCatalog> {
  const builtInLatest = DEFAULT_APK_RELEASES[0];
  const builtInScore = parseReleaseSemverScore(builtInLatest.version);
  try {
    const snap = await getDoc(doc(db, 'app_config', 'apk_releases'));
    if (!snap.exists()) {
      return {
        latestVersion: builtInLatest.version,
        releases: DEFAULT_APK_RELEASES,
        source: 'default',
      };
    }
    const data = snap.data() as Record<string, unknown>;
    const rawList = Array.isArray(data.releases) ? data.releases : [];
    const cleaned = rawList
      .slice(0, 25)
      .map(sanitizeApkReleaseEntry)
      .filter(
        (item): item is ApkReleaseEntry =>
          item !== null &&
          !/^v?10(\.|$)/i.test(item.version.trim()) &&
          !item.downloadUrl.includes('Pe86Xxza')
      );
    if (cleaned.length === 0) {
      return {
        latestVersion: builtInLatest.version,
        releases: DEFAULT_APK_RELEASES,
        source: 'default',
      };
    }
    const rawLatest =
      typeof data.latestVersion === 'string' && data.latestVersion.trim()
        ? data.latestVersion.trim().slice(0, 32)
        : cleaned[0].version;
    let latestVersion = cleaned.some((r) => r.version === rawLatest)
      ? rawLatest
      : cleaned[0].version;
    let mergedReleases = cleaned;
    const cloudLatestScore = parseReleaseSemverScore(latestVersion);
    if (cloudLatestScore < builtInScore && !cleaned.some((r) => r.version === builtInLatest.version)) {
      mergedReleases = [builtInLatest, ...cleaned];
      latestVersion = builtInLatest.version;
    }
    const updatedAtMs =
      data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : undefined;
    return {
      latestVersion,
      releases: mergedReleases,
      source: 'cloud',
      updatedAtMs,
    };
  } catch (error) {
    console.warn('Gagal memuat daftar rilis APK dari cloud, menggunakan daftar bawaan:', error);
    return {
      latestVersion: builtInLatest.version,
      releases: DEFAULT_APK_RELEASES,
      source: 'default',
    };
  }
}

export async function saveApkReleasesCatalog(
  user: User,
  params: { latestVersion: string; releases: ApkReleaseEntry[] }
): Promise<ApkReleasesCatalog> {
  if (!isCloudOwnerUser(user)) {
    throw new Error('Hanya akun pemilik resmi yang dapat memperbarui daftar versi APK.');
  }
  const cleaned = params.releases
    .slice(0, 25)
    .map(sanitizeApkReleaseEntry)
    .filter((item): item is ApkReleaseEntry => item !== null);

  if (cleaned.length === 0) {
    throw new Error('Minimal harus ada 1 versi APK dengan link https:// yang valid.');
  }

  const latestVersion = (params.latestVersion || cleaned[0].version).trim().slice(0, 32);
  const normalizedReleases = cleaned.map((item) => ({
    version: item.version,
    title: item.title,
    sizeLabel: item.sizeLabel,
    downloadUrl: item.downloadUrl,
    releaseDate: item.releaseDate,
    highlights: item.highlights,
    isRecommended: item.version === latestVersion,
  }));

  const ref = doc(db, 'app_config', 'apk_releases');
  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      markFirestoreOffline();
      throw new Error('Koneksi cloud sedang offline. Silakan coba simpan lagi saat online.');
    }
    handleFirestoreError(error, OperationType.GET, APK_RELEASES_DOC_PATH);
  }

  if (existingSnap && existingSnap.exists()) {
    try {
      await updateDoc(ref, {
        latestVersion,
        releases: normalizedReleases,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        throw new Error('Koneksi cloud sedang offline. Silakan coba simpan lagi saat online.');
      }
      handleFirestoreError(error, OperationType.UPDATE, APK_RELEASES_DOC_PATH);
    }
  } else {
    try {
      await setDoc(ref, {
        ownerId: user.uid,
        latestVersion,
        releases: normalizedReleases,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (isOfflineOrTransientError(error)) {
        markFirestoreOffline();
        throw new Error('Koneksi cloud sedang offline. Silakan coba simpan lagi saat online.');
      }
      handleFirestoreError(error, OperationType.CREATE, APK_RELEASES_DOC_PATH);
    }
  }

  return {
    latestVersion,
    releases: normalizedReleases,
    source: 'cloud',
    updatedAtMs: Date.now(),
  };
}


