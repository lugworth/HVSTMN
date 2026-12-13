import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  buildCloudSaveDocument,
  compareSlotVersions,
  decodeFirestoreValue,
  encodeFirestoreValue,
  formatSavedTimestamp,
  fromCloudSlotId,
  isValidCloudSlotId,
  parseCloudSaveDocument,
  sanitizeUserProfileInput,
  toCloudSlotId,
} from './cloud-sync';
import { Screen } from './screen';
import { Game } from './engine';
import { summarizeSave } from './save';

describe('cloud save encoding, blueprint constraints, and sync diffing', () => {
  test('slot ID mapping handles auto, 1, and 2 cleanly', () => {
    assert.equal(toCloudSlotId('auto'), 'auto');
    assert.equal(toCloudSlotId(1), 'slot1');
    assert.equal(toCloudSlotId(2), 'slot2');
    assert.equal(fromCloudSlotId('auto'), 'auto');
    assert.equal(fromCloudSlotId('slot1'), 1);
    assert.equal(fromCloudSlotId('slot2'), 2);
    assert.equal(isValidCloudSlotId('slot1'), true);
    assert.equal(isValidCloudSlotId('evil_slot'), false);
  });

  test('encodeFirestoreValue wraps nested arrays without JSON.stringify and decodes losslessly', () => {
    const input = {
      name: 'Ash',
      grid: [
        [1, 2],
        [3, 4],
      ],
      crops: { '10,10': ['Turnip', 2] },
      badNum: Number.NaN,
      skip: undefined,
      tags: new Set(['a', 'b']),
    };
    const encoded = encodeFirestoreValue(input) as Record<string, any>;
    assert.equal('skip' in encoded, false);
    assert.equal(encoded.badNum, 0);
    // No array may directly contain another array for Firestore compatibility
    assert.ok(Array.isArray(encoded.grid));
    assert.equal(Array.isArray(encoded.grid[0]), false);
    assert.deepEqual(encoded.crops['10,10'], ['Turnip', 2]);

    const decoded = decodeFirestoreValue(encoded) as Record<string, any>;
    assert.deepEqual(decoded.grid, [
      [1, 2],
      [3, 4],
    ]);
    assert.deepEqual(decoded.crops['10,10'], ['Turnip', 2]);
    assert.deepEqual(decoded.tags, ['a', 'b']);
  });

  test('real Game.snapshot() encodes cleanly within blueprint limits and round-trips into a valid save', () => {
    const g = new Game(new Screen(80, 24), true);
    g.new_game('Rowan', 'Cedar');
    g.gold = 1250;
    const snap = g.snapshot();

    const doc = buildCloudSaveDocument('user_abc123', 1, snap);
    assert.equal(doc.uid, 'user_abc123');
    assert.equal(doc.slotId, 'slot1');
    assert.equal(doc.farmer, 'Rowan');
    assert.equal(doc.farm, 'Cedar');
    assert.equal(doc.gold, 1250);
    assert.ok(Object.keys(doc.payload).length <= BLUEPRINT_LIMITS.payloadMaxKeys);

    // Ensure no direct array-in-array exists anywhere in payload
    const hasNestedArray = (v: unknown, inArr = false): boolean => {
      if (Array.isArray(v)) {
        if (inArr) return true;
        return v.some((x) => hasNestedArray(x, true));
      }
      if (v && typeof v === 'object') {
        return Object.values(v as Record<string, unknown>).some((x) => hasNestedArray(x, false));
      }
      return false;
    };
    assert.equal(hasNestedArray(doc.payload), false, 'Firestore payload must never contain nested arrays');

    const parsed = parseCloudSaveDocument('slot1', doc as unknown as Record<string, unknown>);
    assert.ok(parsed);
    assert.equal(parsed!.farmer, 'Rowan');
    assert.equal(parsed!.farm, 'Cedar');
    assert.equal(parsed!.gold, 1250);
    assert.equal(parsed!.rawPayload.name, 'Rowan');
  });

  test('blueprint sanitization truncates long fields and rejects invalid UIDs or payloads', () => {
    assert.throws(() => sanitizeUserProfileInput({ uid: 'bad uid!' }));
    const profile = sanitizeUserProfileInput({
      uid: 'uid_99',
      displayName: 'A'.repeat(200),
      email: 'farmer@example.com',
      photoURL: 'https://example.com/' + 'x'.repeat(600),
    });
    assert.equal(profile.displayName.length, BLUEPRINT_LIMITS.displayNameMaxLen);
    assert.equal(profile.photoURL.length, BLUEPRINT_LIMITS.photoURLMaxLen);

    const doc = buildCloudSaveDocument('uid_99', 'auto', {
      name: 'F'.repeat(100),
      farm: 'B'.repeat(100),
      year: 5,
      season: 2,
      day: 14,
      gold: 999999999999,
      mapname: 'farm map!',
      savedAt: 1700000000000,
    });
    assert.equal(doc.farmer.length, BLUEPRINT_LIMITS.farmerMaxLen);
    assert.equal(doc.farm.length, BLUEPRINT_LIMITS.farmMaxLen);
    assert.equal(doc.gold, BLUEPRINT_LIMITS.goldMax);
    assert.match(doc.mapname, BLUEPRINT_LIMITS.mapnamePattern);
  });

  test('compareSlotVersions detects empty, local-only, cloud-only, in-sync, local-newer, and cloud-newer', () => {
    const base = { name: 'Ash', farm: 'Bramble', year: 1, season: 0, day: 2, gold: 500, savedAt: 10_000 };
    const local = summarizeSave(1, base);
    const cloudDoc = buildCloudSaveDocument('u1', 1, base);
    const cloud = parseCloudSaveDocument('slot1', cloudDoc as unknown as Record<string, unknown>)!;

    assert.equal(compareSlotVersions(null, null), 'empty');
    assert.equal(compareSlotVersions(local, null), 'local-only');
    assert.equal(compareSlotVersions(null, cloud), 'cloud-only');
    assert.equal(compareSlotVersions(local, cloud), 'in-sync');

    const newerLocal = summarizeSave(1, { ...base, savedAt: 20_000 });
    assert.equal(compareSlotVersions(newerLocal, cloud), 'local-newer');

    const olderLocal = summarizeSave(1, { ...base, savedAt: 2_000 });
    assert.equal(compareSlotVersions(olderLocal, cloud), 'cloud-newer');
  });

  test('formatSavedTimestamp renders human-readable relative times', () => {
    const now = 1_700_000_000_000;
    assert.equal(formatSavedTimestamp(now - 10_000, now), 'Just now');
    assert.equal(formatSavedTimestamp(now - 5 * 60_000, now), '5m ago');
    assert.equal(formatSavedTimestamp(now - 3 * 3600_000, now), '3h ago');
    assert.equal(formatSavedTimestamp(now - 2 * 86400_000, now), '2d ago');
  });
});
