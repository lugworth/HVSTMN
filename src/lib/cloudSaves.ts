'use client';

import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  buildCloudSaveDocument,
  CLOUD_SLOT_IDS,
  parseCloudSaveDocument,
  sanitizeUserProfileInput,
  toCloudSlotId,
  type CloudSaveRecord,
  type CloudSlotId,
} from '@/src/game/cloud-sync';
import type { SaveSlot } from '@/src/game/save';

export type CloudSlotMap = Record<CloudSlotId, CloudSaveRecord | null>;

export function emptyCloudSlotMap(): CloudSlotMap {
  return { auto: null, slot1: null, slot2: null };
}

/** Tracks UIDs whose `/users/{uid}` profile doc was already verified this session to avoid redundant reads. */
const ensuredProfileUids = new Set<string>();

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user?.uid) return;
  const profilePath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const clean = sanitizeUserProfileInput({
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Farmer',
    email: user.email || '',
    photoURL: user.photoURL || '',
  });

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      ensuredProfileUids.add(user.uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
    return;
  }

  const prev = snap.data() as Record<string, unknown>;
  const changed =
    prev.displayName !== clean.displayName ||
    prev.email !== clean.email ||
    prev.photoURL !== clean.photoURL;

  if (changed) {
    try {
      await updateDoc(ref, {
        displayName: clean.displayName,
        email: clean.email,
        photoURL: clean.photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }
  ensuredProfileUids.add(user.uid);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  ensuredProfileUids.clear();
  await signOut(auth);
}

/**
 * Fetches all cloud save slots (`auto`, `slot1`, `slot2`) for the authenticated owner in a single
 * bounded query aligned with `allow list: if existing().uid == request.auth.uid`.
 */
export async function fetchCloudSaves(user: User): Promise<CloudSlotMap> {
  if (!user?.uid) return emptyCloudSlotMap();
  if (!ensuredProfileUids.has(user.uid)) {
    await ensureUserProfile(user);
  }
  const savesPath = `users/${user.uid}/saves`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'saves'),
      where('uid', '==', user.uid),
      limit(10),
    );
    const snap = await getDocs(q);
    const result = emptyCloudSlotMap();
    for (const d of snap.docs) {
      if ((CLOUD_SLOT_IDS as readonly string[]).includes(d.id)) {
        const slotId = d.id as CloudSlotId;
        result[slotId] = parseCloudSaveDocument(slotId, d.data() as Record<string, unknown>);
      }
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, savesPath);
  }
}

/**
 * Uploads a validated GLADE save snapshot into `/users/{uid}/saves/{slotId}` using native Maps/Lists.
 */
export async function uploadCloudSave(
  user: User,
  slot: SaveSlot,
  rawSnapshot: Record<string, any>,
  knownExists?: boolean,
): Promise<CloudSaveRecord> {
  if (!user?.uid) {
    throw new Error('Sign in with Google before uploading cloud saves.');
  }
  if (!ensuredProfileUids.has(user.uid)) {
    await ensureUserProfile(user);
  }

  const docFields = buildCloudSaveDocument(user.uid, slot, rawSnapshot);
  const slotId = toCloudSlotId(slot);
  const docPath = `users/${user.uid}/saves/${slotId}`;
  const ref = doc(db, 'users', user.uid, 'saves', slotId);

  let exists = knownExists;
  if (exists === undefined) {
    try {
      const existingSnap = await getDoc(ref);
      exists = existingSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        ...docFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  } else {
    try {
      await updateDoc(ref, {
        version: docFields.version,
        farmer: docFields.farmer,
        farm: docFields.farm,
        year: docFields.year,
        season: docFields.season,
        day: docFields.day,
        gold: docFields.gold,
        mapname: docFields.mapname,
        savedAt: docFields.savedAt,
        payload: docFields.payload,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  const parsed = parseCloudSaveDocument(slotId, docFields as unknown as Record<string, unknown>);
  if (!parsed) {
    throw new Error('Cloud save uploaded but failed local summary decoding.');
  }
  return parsed;
}

export async function deleteCloudSave(user: User, slot: SaveSlot): Promise<void> {
  if (!user?.uid) return;
  const slotId = toCloudSlotId(slot);
  const docPath = `users/${user.uid}/saves/${slotId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'saves', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
