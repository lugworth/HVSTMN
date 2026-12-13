import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Security rules specification & Dirty Dozen verifier for GLADE's firestore.rules.
 * Mirrors every predicate in firestore.rules + checks structural invariants directly against
 * firestore.rules and firebase-blueprint.json so security regressions fail immediately.
 */

type AuthContext = { uid: string; email_verified: boolean } | null;
type TimestampToken = { __ts: number };
const SERVER_TIME: TimestampToken = { __ts: 1700000000 };

const ID_RE = /^[a-zA-Z0-9_-]+$/;
const SLOT_RE = /^(auto|slot1|slot2)$/;
const MAP_RE = /^[a-zA-Z0-9_-]+$/;

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_RE.test(id);
}

function isValidSlotId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 4 && id.length <= 16 && SLOT_RE.test(id);
}

function isOwner(auth: AuthContext, userId: string): boolean {
  return auth !== null && auth.email_verified === true && auth.uid === userId;
}

function isTimestamp(v: unknown): v is TimestampToken {
  return typeof v === 'object' && v !== null && typeof (v as any).__ts === 'number';
}

function hasExactKeys(data: Record<string, unknown>, allowed: string[]): boolean {
  const keys = Object.keys(data);
  return allowed.every((k) => k in data) && keys.every((k) => allowed.includes(k));
}

function affectedKeys(next: Record<string, unknown>, prev: Record<string, unknown>): string[] {
  const all = new Set([...Object.keys(next), ...Object.keys(prev)]);
  const diff: string[] = [];
  for (const k of all) {
    if (JSON.stringify(next[k]) !== JSON.stringify(prev[k])) diff.push(k);
  }
  return diff;
}

function isValidUserProfile(auth: AuthContext, data: Record<string, unknown>, userId: string): boolean {
  const keys = ['uid', 'displayName', 'email', 'photoURL', 'createdAt', 'updatedAt'];
  if (!hasExactKeys(data, keys)) return false;
  return (
    isValidId(data.uid) &&
    auth !== null &&
    data.uid === auth.uid &&
    data.uid === userId &&
    typeof data.displayName === 'string' && data.displayName.length <= 120 &&
    typeof data.email === 'string' && data.email.length <= 254 &&
    typeof data.photoURL === 'string' && data.photoURL.length <= 500 &&
    isTimestamp(data.createdAt) &&
    isTimestamp(data.updatedAt)
  );
}

function isValidCloudSave(auth: AuthContext, data: Record<string, unknown>, userId: string, slotId: string): boolean {
  const keys = [
    'uid', 'slotId', 'version', 'farmer', 'farm',
    'year', 'season', 'day', 'gold', 'mapname',
    'savedAt', 'payload', 'createdAt', 'updatedAt',
  ];
  if (!hasExactKeys(data, keys)) return false;
  return (
    isValidId(data.uid) &&
    auth !== null &&
    data.uid === auth.uid &&
    data.uid === userId &&
    isValidSlotId(data.slotId) &&
    data.slotId === slotId &&
    Number.isInteger(data.version) && (data.version as number) >= 1 && (data.version as number) <= 100 &&
    typeof data.farmer === 'string' && data.farmer.length >= 1 && data.farmer.length <= 64 &&
    typeof data.farm === 'string' && data.farm.length >= 1 && data.farm.length <= 64 &&
    Number.isInteger(data.year) && (data.year as number) >= 1 && (data.year as number) <= 9999 &&
    Number.isInteger(data.season) && (data.season as number) >= 0 && (data.season as number) <= 3 &&
    Number.isInteger(data.day) && (data.day as number) >= 1 && (data.day as number) <= 30 &&
    Number.isInteger(data.gold) && (data.gold as number) >= 0 && (data.gold as number) <= 999999999 &&
    typeof data.mapname === 'string' && data.mapname.length >= 1 && data.mapname.length <= 64 && MAP_RE.test(data.mapname) &&
    Number.isInteger(data.savedAt) && (data.savedAt as number) >= 0 &&
    typeof data.payload === 'object' && data.payload !== null && !Array.isArray(data.payload) &&
    Object.keys(data.payload).length >= 1 && Object.keys(data.payload).length <= 250 &&
    isTimestamp(data.createdAt) &&
    isTimestamp(data.updatedAt)
  );
}

function evalUserRule(
  op: 'get' | 'list' | 'create' | 'update' | 'delete',
  auth: AuthContext,
  userId: string,
  incoming?: Record<string, unknown>,
  existing?: Record<string, unknown>,
): boolean {
  if (op === 'list') return false;
  if (!isOwner(auth, userId) || !isValidId(userId)) return false;
  if (op === 'get' || op === 'delete') return true;
  if (op === 'create') {
    return (
      Boolean(incoming) &&
      isValidUserProfile(auth, incoming!, userId) &&
      incoming!.createdAt === SERVER_TIME &&
      incoming!.updatedAt === SERVER_TIME
    );
  }
  if (!incoming || !existing) return false;
  const changed = affectedKeys(incoming, existing);
  const allowed = ['displayName', 'email', 'photoURL', 'updatedAt'];
  return (
    isValidUserProfile(auth, incoming, userId) &&
    incoming.uid === existing.uid &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === SERVER_TIME &&
    changed.every((k) => allowed.includes(k))
  );
}

function evalSaveRule(
  op: 'get' | 'list' | 'create' | 'update' | 'delete',
  auth: AuthContext,
  userId: string,
  slotId: string,
  hasParentProfile: boolean,
  incoming?: Record<string, unknown>,
  existing?: Record<string, unknown>,
): boolean {
  if (!isOwner(auth, userId) || !isValidId(userId)) return false;
  if (op === 'list') {
    return Boolean(existing && existing.uid === auth!.uid) && hasParentProfile;
  }
  if (!isValidSlotId(slotId)) return false;
  if (op === 'get' || op === 'delete') return hasParentProfile;
  if (op === 'create') {
    return (
      Boolean(incoming) &&
      isValidCloudSave(auth, incoming!, userId, slotId) &&
      incoming!.createdAt === SERVER_TIME &&
      incoming!.updatedAt === SERVER_TIME &&
      hasParentProfile
    );
  }
  if (!incoming || !existing) return false;
  const changed = affectedKeys(incoming, existing);
  const allowed = [
    'version', 'farmer', 'farm', 'year', 'season', 'day',
    'gold', 'mapname', 'savedAt', 'payload', 'updatedAt',
  ];
  return (
    isValidCloudSave(auth, incoming, userId, slotId) &&
    incoming.uid === existing.uid &&
    incoming.slotId === existing.slotId &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === SERVER_TIME &&
    changed.every((k) => allowed.includes(k)) &&
    hasParentProfile
  );
}

const alice: AuthContext = { uid: 'alice_123', email_verified: true };
const bob: AuthContext = { uid: 'bob_456', email_verified: true };
const unverifiedAlice: AuthContext = { uid: 'alice_123', email_verified: false };

const validProfile = (uid = 'alice_123') => ({
  uid,
  displayName: 'Alice Farmer',
  email: 'alice@example.com',
  photoURL: 'https://example.com/avatar.png',
  createdAt: SERVER_TIME,
  updatedAt: SERVER_TIME,
});

const validSave = (uid = 'alice_123', slotId = 'slot1') => ({
  uid,
  slotId,
  version: 2,
  farmer: 'Ash',
  farm: 'Bramble',
  year: 1,
  season: 0,
  day: 3,
  gold: 500,
  mapname: 'farm',
  savedAt: 1700000000000,
  payload: { name: 'Ash', farm: 'Bramble', year: 1, season: 0, day: 3, gold: 500 },
  createdAt: SERVER_TIME,
  updatedAt: SERVER_TIME,
});

describe('Firestore security rules & blueprint synchronicity', () => {
  test('firestore.rules includes default deny, verified email gate, Master Gate, and blueprint bounds', () => {
    const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
    const bp = JSON.parse(fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'));

    assert.match(rules, /rules_version = '2';/);
    assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
    assert.match(rules, /request\.auth\.token\.email_verified == true/);
    assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);
    assert.match(rules, /allow list: if false;/);
    assert.match(rules, /existing\(\)\.uid == request\.auth\.uid/);
    assert.equal(bp.entities.CloudSaveSlot.properties.farmer.maxLength, 64);
    assert.equal(bp.entities.CloudSaveSlot.properties.slotId.pattern, '^(auto|slot1|slot2)$');
    assert.match(rules, /data\.farmer\.size\(\) <= 64/);
    assert.match(rules, /data\.slotId\.matches\('\^\(auto\|slot1\|slot2\)\$'\)/);
  });

  test('valid owner operations succeed across profile and cloud save slots', () => {
    const p0 = validProfile();
    assert.equal(evalUserRule('create', alice, 'alice_123', p0), true);
    assert.equal(evalUserRule('get', alice, 'alice_123'), true);
    assert.equal(evalUserRule('update', alice, 'alice_123', { ...p0, displayName: 'Alice New' }, p0), true);

    const s0 = validSave();
    assert.equal(evalSaveRule('create', alice, 'alice_123', 'slot1', true, s0), true);
    assert.equal(evalSaveRule('get', alice, 'alice_123', 'slot1', true), true);
    assert.equal(evalSaveRule('list', alice, 'alice_123', 'slot1', true, undefined, s0), true);
    assert.equal(evalSaveRule('update', alice, 'alice_123', 'slot1', true, { ...s0, gold: 900 }, s0), true);
    assert.equal(evalSaveRule('delete', alice, 'alice_123', 'slot1', true), true);
  });

  test('Dirty Dozen #1–#4: unauthenticated, unverified email, cross-user PII, and user listing are denied', () => {
    assert.equal(evalUserRule('get', null, 'alice_123'), false);
    assert.equal(evalSaveRule('get', null, 'alice_123', 'slot1', true), false);
    assert.equal(evalUserRule('create', unverifiedAlice, 'alice_123', validProfile()), false);
    assert.equal(evalUserRule('get', bob, 'alice_123'), false);
    assert.equal(evalUserRule('list', alice, 'alice_123'), false);
  });

  test('Dirty Dozen #5–#8: identity spoofing, shadow fields, orphaned subcollection writes, and ID poisoning are denied', () => {
    assert.equal(evalSaveRule('create', alice, 'alice_123', 'slot1', true, validSave('bob_456', 'slot1')), false);
    assert.equal(evalUserRule('create', alice, 'alice_123', { ...validProfile(), isAdmin: true }), false);
    assert.equal(evalSaveRule('create', alice, 'alice_123', 'slot1', false, validSave()), false);
    assert.equal(evalSaveRule('create', alice, 'alice_123', 'evil_slot_999', true, validSave('alice_123', 'evil_slot_999')), false);
  });

  test('Dirty Dozen #9–#12: forged timestamps, immutable field tampering, value poisoning, and cross-user delete are denied', () => {
    const s0 = validSave();
    const forgedTime: TimestampToken = { __ts: 9999 };
    assert.equal(evalSaveRule('create', alice, 'alice_123', 'slot1', true, { ...s0, createdAt: forgedTime }), false);
    assert.equal(evalSaveRule('update', alice, 'alice_123', 'slot1', true, { ...s0, createdAt: forgedTime }, s0), false);
    assert.equal(evalSaveRule('update', alice, 'alice_123', 'slot1', true, { ...s0, farmer: '' }, s0), false);
    assert.equal(evalSaveRule('update', alice, 'alice_123', 'slot1', true, { ...s0, season: 9 }, s0), false);
    assert.equal(evalSaveRule('update', alice, 'alice_123', 'slot1', true, { ...s0, farmer: 'x'.repeat(65) }, s0), false);
    assert.equal(evalSaveRule('delete', bob, 'alice_123', 'slot1', true), false);
  });
});
