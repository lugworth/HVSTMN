import {
  SAVE_VERSION,
  isValidSavePayload,
  summarizeSave,
  type SaveSlot,
  type SaveSummary,
} from './save';

export type CloudSlotId = 'auto' | 'slot1' | 'slot2';

export const CLOUD_SLOT_IDS: readonly CloudSlotId[] = ['auto', 'slot1', 'slot2'] as const;

export const CLOUD_SLOT_LABELS: Record<CloudSlotId, string> = {
  auto: 'Auto-Save',
  slot1: 'Diary Slot 1',
  slot2: 'Diary Slot 2',
};

/**
 * Verbatim schema constraints synchronized with firebase-blueprint.json and firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  uidMaxLen: 128,
  uidPattern: /^[a-zA-Z0-9_-]+$/,
  slotIdPattern: /^(auto|slot1|slot2)$/,
  displayNameMaxLen: 120,
  emailMaxLen: 254,
  photoURLMaxLen: 500,
  farmerMaxLen: 64,
  farmMaxLen: 64,
  mapnameMaxLen: 64,
  mapnamePattern: /^[a-zA-Z0-9_-]+$/,
  versionMin: 1,
  versionMax: 100,
  yearMin: 1,
  yearMax: 9999,
  seasonMin: 0,
  seasonMax: 3,
  dayMin: 1,
  dayMax: 30,
  goldMin: 0,
  goldMax: 999999999,
  payloadMaxKeys: 250,
} as const;

export function toCloudSlotId(slot: SaveSlot): CloudSlotId {
  if (slot === 'auto') return 'auto';
  return slot === 2 ? 'slot2' : 'slot1';
}

export function fromCloudSlotId(slotId: CloudSlotId): SaveSlot {
  if (slotId === 'auto') return 'auto';
  return slotId === 'slot2' ? 2 : 1;
}

export function isValidCloudSlotId(v: unknown): v is CloudSlotId {
  return typeof v === 'string' && BLUEPRINT_LIMITS.slotIdPattern.test(v);
}

/**
 * Native Firestore encoder (NO JSON.stringify):
 * - Strips undefined values
 * - Replaces NaN/Infinity numbers with 0
 * - Converts Set to Array
 * - Wraps nested arrays (arrays directly inside arrays) into `{ __gladeArr: [...] }` maps
 *   because Firestore supports native Maps and Lists but forbids direct array-in-array nesting.
 */
const NESTED_ARRAY_KEY = '__gladeArr';

export function encodeFirestoreValue(value: unknown, insideArray = false): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (value instanceof Set) {
    return encodeFirestoreValue(Array.from(value), insideArray);
  }
  if (Array.isArray(value)) {
    const encoded = value.map((item) => encodeFirestoreValue(item, true));
    return insideArray ? { [NESTED_ARRAY_KEY]: encoded } : encoded;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = encodeFirestoreValue(v, false);
    }
    return out;
  }
  return null;
}

/**
 * Lossless inverse of encodeFirestoreValue, restoring wrapped nested arrays back into real JS arrays.
 */
export function decodeFirestoreValue(value: unknown): unknown {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => decodeFirestoreValue(item));
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length === 1 && keys[0] === NESTED_ARRAY_KEY && Array.isArray(obj[NESTED_ARRAY_KEY])) {
    return (obj[NESTED_ARRAY_KEY] as unknown[]).map((item) => decodeFirestoreValue(item));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

function clampInt(n: unknown, min: number, max: number, fallback: number): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(num)));
}

function sanitizeCleanString(raw: unknown, fallback: string, maxLen: number): string {
  const str = typeof raw === 'string' ? raw.trim() : '';
  const chosen = str || fallback;
  return chosen.slice(0, maxLen);
}

function sanitizeMapname(raw: unknown): string {
  const str = typeof raw === 'string' ? raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  const chosen = str || 'house';
  return chosen.slice(0, BLUEPRINT_LIMITS.mapnameMaxLen);
}

export interface SanitizedUserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

export function sanitizeUserProfileInput(input: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}): SanitizedUserProfileData {
  const uid = String(input.uid || '').trim().slice(0, BLUEPRINT_LIMITS.uidMaxLen);
  if (!uid || !BLUEPRINT_LIMITS.uidPattern.test(uid)) {
    throw new Error('Invalid Firebase user ID.');
  }
  return {
    uid,
    displayName: String(input.displayName || '').trim().slice(0, BLUEPRINT_LIMITS.displayNameMaxLen),
    email: String(input.email || '').trim().slice(0, BLUEPRINT_LIMITS.emailMaxLen),
    photoURL: String(input.photoURL || '').trim().slice(0, BLUEPRINT_LIMITS.photoURLMaxLen),
  };
}

export interface CloudSaveDocumentFields {
  uid: string;
  slotId: CloudSlotId;
  version: number;
  farmer: string;
  farm: string;
  year: number;
  season: number;
  day: number;
  gold: number;
  mapname: string;
  savedAt: number;
  payload: Record<string, unknown>;
}

export interface CloudSaveRecord extends CloudSaveDocumentFields {
  summary: SaveSummary;
  rawPayload: Record<string, any>;
}

/**
 * Prepares and strictly bounds a GLADE save snapshot to match CloudSaveSlot in firebase-blueprint.json.
 */
export function buildCloudSaveDocument(
  uid: string,
  slot: SaveSlot,
  rawSnapshot: Record<string, any>,
): CloudSaveDocumentFields {
  const cleanUid = String(uid || '').trim().slice(0, BLUEPRINT_LIMITS.uidMaxLen);
  if (!cleanUid || !BLUEPRINT_LIMITS.uidPattern.test(cleanUid)) {
    throw new Error('Invalid Firebase user ID.');
  }
  if (!isValidSavePayload(rawSnapshot)) {
    throw new Error('Cannot upload an invalid save snapshot.');
  }

  const slotId = toCloudSlotId(slot);
  const summary = summarizeSave(slot, rawSnapshot);
  const encodedRaw = encodeFirestoreValue(rawSnapshot, false) as Record<string, unknown>;
  const keys = Object.keys(encodedRaw);
  const boundedPayload: Record<string, unknown> = {};
  for (const k of keys.slice(0, BLUEPRINT_LIMITS.payloadMaxKeys)) {
    boundedPayload[k] = encodedRaw[k];
  }
  if (Object.keys(boundedPayload).length === 0) {
    throw new Error('Save payload cannot be empty.');
  }

  const savedAt = Number.isFinite(Number(rawSnapshot.savedAt)) && Number(rawSnapshot.savedAt) >= 0
    ? Math.floor(Number(rawSnapshot.savedAt))
    : Date.now();

  return {
    uid: cleanUid,
    slotId,
    version: clampInt(rawSnapshot._v, BLUEPRINT_LIMITS.versionMin, BLUEPRINT_LIMITS.versionMax, SAVE_VERSION),
    farmer: sanitizeCleanString(summary.farmer, 'Ash', BLUEPRINT_LIMITS.farmerMaxLen),
    farm: sanitizeCleanString(summary.farm, 'Bramble', BLUEPRINT_LIMITS.farmMaxLen),
    year: clampInt(summary.year, BLUEPRINT_LIMITS.yearMin, BLUEPRINT_LIMITS.yearMax, 1),
    season: clampInt(summary.season, BLUEPRINT_LIMITS.seasonMin, BLUEPRINT_LIMITS.seasonMax, 0),
    day: clampInt(summary.day, BLUEPRINT_LIMITS.dayMin, BLUEPRINT_LIMITS.dayMax, 1),
    gold: clampInt(summary.gold, BLUEPRINT_LIMITS.goldMin, BLUEPRINT_LIMITS.goldMax, 0),
    mapname: sanitizeMapname(summary.mapname),
    savedAt,
    payload: boundedPayload,
  };
}

/**
 * Decodes a Firestore CloudSaveSlot document back into a valid GLADE save payload and summary.
 */
export function parseCloudSaveDocument(
  slotId: CloudSlotId,
  docData: Record<string, unknown> | null | undefined,
): CloudSaveRecord | null {
  if (!docData || typeof docData !== 'object') return null;
  if (!docData.payload || typeof docData.payload !== 'object') return null;
  const decoded = decodeFirestoreValue(docData.payload);
  if (!isValidSavePayload(decoded)) return null;

  const slot = fromCloudSlotId(slotId);
  const savedAt =
    Number.isFinite(Number(docData.savedAt)) && Number(docData.savedAt) >= 0
      ? Math.floor(Number(docData.savedAt))
      : Number.isFinite(Number(decoded.savedAt))
        ? Math.floor(Number(decoded.savedAt))
        : 0;

  if (savedAt > 0) {
    decoded.savedAt = savedAt;
  }
  const summary = summarizeSave(slot, decoded);

  return {
    uid: String(docData.uid || ''),
    slotId,
    version: clampInt(docData.version, 1, 100, SAVE_VERSION),
    farmer: summary.farmer,
    farm: summary.farm,
    year: summary.year,
    season: summary.season,
    day: summary.day,
    gold: summary.gold,
    mapname: summary.mapname,
    savedAt,
    payload: docData.payload as Record<string, unknown>,
    summary,
    rawPayload: decoded,
  };
}

export type SlotSyncStatus =
  | 'empty'
  | 'local-only'
  | 'cloud-only'
  | 'in-sync'
  | 'local-newer'
  | 'cloud-newer';

/**
 * Compares a local SaveSummary and cloud CloudSaveRecord to classify sync direction.
 * Uses a 2-second grace tolerance so freshly synced snapshots display as "In sync".
 */
export function compareSlotVersions(
  local: SaveSummary | null,
  cloud: CloudSaveRecord | null,
): SlotSyncStatus {
  if (!local && !cloud) return 'empty';
  if (local && !cloud) return 'local-only';
  if (!local && cloud) return 'cloud-only';

  const localTs = local!.savedAt ?? 0;
  const cloudTs = cloud!.savedAt ?? 0;
  const delta = localTs - cloudTs;
  if (Math.abs(delta) <= 2000) {
    // Also check core game progress in case savedAt was absent on an older save
    const sameProgress =
      local!.year === cloud!.year &&
      local!.season === cloud!.season &&
      local!.day === cloud!.day &&
      local!.gold === cloud!.gold &&
      local!.farmer === cloud!.farmer &&
      local!.farm === cloud!.farm;
    if (sameProgress) return 'in-sync';
    return localTs >= cloudTs ? 'local-newer' : 'cloud-newer';
  }
  return delta > 0 ? 'local-newer' : 'cloud-newer';
}

export function formatSavedTimestamp(savedAt: number | null | undefined, now: number = Date.now()): string {
  if (!savedAt || !Number.isFinite(savedAt) || savedAt <= 0) return 'Saved earlier';
  const diffSec = Math.max(0, Math.floor((now - savedAt) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 7) return `${days}d ago`;
  try {
    return new Date(savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return 'Saved earlier';
  }
}
