'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/src/lib/firebase';
import {
  deleteCloudSave,
  emptyCloudSlotMap,
  ensureUserProfile,
  fetchCloudSaves,
  signInWithGoogle,
  signOutGoogle,
  uploadCloudSave,
  type CloudSlotMap,
} from '@/src/lib/cloudSaves';
import { formatFriendlyCloudError } from '@/src/lib/firestoreErrors';
import {
  CLOUD_SLOT_IDS,
  compareSlotVersions,
  fromCloudSlotId,
  toCloudSlotId,
  type CloudSaveRecord,
  type CloudSlotId,
} from '@/src/game/cloud-sync';
import {
  getBrowserStorage,
  listSaveSlots,
  readSaveSlot,
  writeSaveSlot,
  type SaveSlot,
} from '@/src/game/save';

export interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  cloudSlots: CloudSlotMap;
  busy: boolean;
  syncNotice: string | null;
  syncError: string | null;
  lastSyncedAt: number | null;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshCloudSlots: () => Promise<CloudSlotMap | null>;
  uploadSlot: (slot: SaveSlot, explicitSnapshot?: Record<string, any>) => Promise<CloudSaveRecord | null>;
  downloadSlot: (slot: SaveSlot) => Promise<Record<string, any> | null>;
  removeCloudSlot: (slot: SaveSlot) => Promise<boolean>;
  syncAllSlots: () => Promise<{ uploaded: number; downloaded: number }>;
  queueAutoUpload: (slot: SaveSlot, snapshot: Record<string, any>) => void;
  clearFeedback: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

const AUTO_CLOUD_THROTTLE_MS = 25_000;

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSlots, setCloudSlots] = useState<CloudSlotMap>(emptyCloudSlotMap);
  const [busy, setBusy] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const userRef = useRef<User | null>(null);
  const cloudSlotsRef = useRef<CloudSlotMap>(emptyCloudSlotMap());
  const lastAutoUploadAtRef = useRef<number>(0);
  const lastUploadedStampRef = useRef<Record<CloudSlotId, number>>({ auto: 0, slot1: 0, slot2: 0 });
  const pendingAutoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingAutoDataRef = useRef<Record<string, any> | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    cloudSlotsRef.current = cloudSlots;
  }, [cloudSlots]);

  const clearFeedback = useCallback(() => {
    setSyncNotice(null);
    setSyncError(null);
  }, []);

  const refreshCloudSlotsForUser = useCallback(async (activeUser: User): Promise<CloudSlotMap | null> => {
    setBusy(true);
    setSyncError(null);
    try {
      const slots = await fetchCloudSaves(activeUser);
      setCloudSlots(slots);
      cloudSlotsRef.current = slots;
      for (const id of CLOUD_SLOT_IDS) {
        if (slots[id]?.savedAt) {
          lastUploadedStampRef.current[id] = slots[id]!.savedAt;
        }
      }
      setLastSyncedAt(Date.now());
      return slots;
    } catch (err) {
      setSyncError(formatFriendlyCloudError(err));
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  // Auth readiness gate: subscribe once on mount, fetch cloud slots only when authenticated.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      userRef.current = nextUser;
      setAuthReady(true);
      if (nextUser) {
        void (async () => {
          try {
            await ensureUserProfile(nextUser);
            await refreshCloudSlotsForUser(nextUser);
          } catch (err) {
            setSyncError(formatFriendlyCloudError(err));
          }
        })();
      } else {
        const empty = emptyCloudSlotMap();
        setCloudSlots(empty);
        cloudSlotsRef.current = empty;
        lastUploadedStampRef.current = { auto: 0, slot1: 0, slot2: 0 };
        setLastSyncedAt(null);
      }
    });
    return () => {
      unsubscribe();
      if (pendingAutoTimerRef.current) clearTimeout(pendingAutoTimerRef.current);
    };
  }, [refreshCloudSlotsForUser]);

  const signIn = useCallback(async (): Promise<boolean> => {
    setBusy(true);
    setSyncError(null);
    setSyncNotice(null);
    try {
      const signedUser = await signInWithGoogle();
      setUser(signedUser);
      userRef.current = signedUser;
      await refreshCloudSlotsForUser(signedUser);
      setSyncNotice(`Signed in as ${signedUser.displayName || signedUser.email || 'Google account'}.`);
      return true;
    } catch (err) {
      setSyncError(formatFriendlyCloudError(err));
      return false;
    } finally {
      setBusy(false);
    }
  }, [refreshCloudSlotsForUser]);

  const signOut = useCallback(async (): Promise<void> => {
    setBusy(true);
    setSyncError(null);
    setSyncNotice(null);
    if (pendingAutoTimerRef.current) {
      clearTimeout(pendingAutoTimerRef.current);
      pendingAutoTimerRef.current = null;
    }
    pendingAutoDataRef.current = null;
    try {
      await signOutGoogle();
      const empty = emptyCloudSlotMap();
      setCloudSlots(empty);
      cloudSlotsRef.current = empty;
      setSyncNotice('Signed out. Local browser saves remain untouched.');
    } catch (err) {
      setSyncError(formatFriendlyCloudError(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const refreshCloudSlots = useCallback(async (): Promise<CloudSlotMap | null> => {
    const active = userRef.current;
    if (!active) return null;
    return refreshCloudSlotsForUser(active);
  }, [refreshCloudSlotsForUser]);

  const uploadSlot = useCallback(
    async (slot: SaveSlot, explicitSnapshot?: Record<string, any>): Promise<CloudSaveRecord | null> => {
      const active = userRef.current;
      if (!active) {
        setSyncError('Sign in with Google to upload cloud saves.');
        return null;
      }
      const data = explicitSnapshot ?? readSaveSlot(getBrowserStorage(), slot);
      if (!data) {
        setSyncError('No local save found in that slot to upload.');
        return null;
      }
      const slotId = toCloudSlotId(slot);
      setBusy(true);
      setSyncError(null);
      try {
        const knownExists = Boolean(cloudSlotsRef.current[slotId]);
        const record = await uploadCloudSave(active, slot, data, knownExists);
        setCloudSlots((prev) => {
          const next = { ...prev, [slotId]: record };
          cloudSlotsRef.current = next;
          return next;
        });
        lastUploadedStampRef.current[slotId] = record.savedAt;
        setLastSyncedAt(Date.now());
        setSyncNotice(`Uploaded ${slot === 'auto' ? 'Auto-Save' : `Diary Slot ${slot}`} to Google Cloud.`);
        return record;
      } catch (err) {
        setSyncError(formatFriendlyCloudError(err));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const downloadSlot = useCallback(async (slot: SaveSlot): Promise<Record<string, any> | null> => {
    const slotId = toCloudSlotId(slot);
    const record = cloudSlotsRef.current[slotId];
    if (!record) {
      setSyncError('No cloud save available in that slot.');
      return null;
    }
    const res = writeSaveSlot(getBrowserStorage(), slot, record.rawPayload);
    if (!res.ok) {
      setSyncError(res.error || 'Could not write downloaded save to browser storage.');
      return null;
    }
    setSyncError(null);
    setSyncNotice(`Loaded ${slot === 'auto' ? 'Auto-Save' : `Diary Slot ${slot}`} from Google Cloud.`);
    return record.rawPayload;
  }, []);

  const removeCloudSlot = useCallback(async (slot: SaveSlot): Promise<boolean> => {
    const active = userRef.current;
    if (!active) return false;
    const slotId = toCloudSlotId(slot);
    setBusy(true);
    setSyncError(null);
    try {
      await deleteCloudSave(active, slot);
      setCloudSlots((prev) => {
        const next = { ...prev, [slotId]: null };
        cloudSlotsRef.current = next;
        return next;
      });
      lastUploadedStampRef.current[slotId] = 0;
      setSyncNotice(`Removed ${slot === 'auto' ? 'Auto-Save' : `Diary Slot ${slot}`} from Google Cloud.`);
      return true;
    } catch (err) {
      setSyncError(formatFriendlyCloudError(err));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const syncAllSlots = useCallback(async (): Promise<{ uploaded: number; downloaded: number }> => {
    const active = userRef.current;
    if (!active) return { uploaded: 0, downloaded: 0 };
    setBusy(true);
    setSyncError(null);
    let uploaded = 0;
    let downloaded = 0;
    try {
      const latestCloud = await fetchCloudSaves(active);
      const storage = getBrowserStorage();
      const localList = listSaveSlots(storage);
      const localMap = {
        auto: localList.auto,
        slot1: localList.slot1,
        slot2: localList.slot2,
      };
      const updatedCloud: CloudSlotMap = { ...latestCloud };

      for (const slotId of CLOUD_SLOT_IDS) {
        const slot = fromCloudSlotId(slotId);
        const status = compareSlotVersions(localMap[slotId], latestCloud[slotId]);
        if (status === 'local-only' || status === 'local-newer') {
          const localData = readSaveSlot(storage, slot);
          if (localData) {
            const rec = await uploadCloudSave(active, slot, localData, Boolean(latestCloud[slotId]));
            updatedCloud[slotId] = rec;
            lastUploadedStampRef.current[slotId] = rec.savedAt;
            uploaded++;
          }
        } else if (status === 'cloud-only' || status === 'cloud-newer') {
          const rec = latestCloud[slotId];
          if (rec) {
            const res = writeSaveSlot(storage, slot, rec.rawPayload);
            if (res.ok) downloaded++;
          }
        }
      }

      setCloudSlots(updatedCloud);
      cloudSlotsRef.current = updatedCloud;
      setLastSyncedAt(Date.now());
      if (uploaded === 0 && downloaded === 0) {
        setSyncNotice('All save slots are already up to date.');
      } else {
        const parts: string[] = [];
        if (uploaded) parts.push(`uploaded ${uploaded}`);
        if (downloaded) parts.push(`downloaded ${downloaded}`);
        setSyncNotice(`Cloud sync complete: ${parts.join(', ')}.`);
      }
    } catch (err) {
      setSyncError(formatFriendlyCloudError(err));
    } finally {
      setBusy(false);
    }
    return { uploaded, downloaded };
  }, []);

  /**
   * Background sync hook invoked by the Game engine on save/autosave.
   * Manual diary saves upload promptly; autosaves are throttled to protect Firestore write quota.
   */
  const queueAutoUpload = useCallback((slot: SaveSlot, snapshot: Record<string, any>) => {
    const active = userRef.current;
    if (!active) return;
    const slotId = toCloudSlotId(slot);
    const stamp = Number(snapshot?.savedAt) || Date.now();
    if (stamp <= lastUploadedStampRef.current[slotId]) return;

    const runUpload = async (targetSlot: SaveSlot, payload: Record<string, any>) => {
      const current = userRef.current;
      if (!current) return;
      const targetId = toCloudSlotId(targetSlot);
      try {
        const knownExists = Boolean(cloudSlotsRef.current[targetId]);
        const record = await uploadCloudSave(current, targetSlot, payload, knownExists);
        setCloudSlots((prev) => {
          const next = { ...prev, [targetId]: record };
          cloudSlotsRef.current = next;
          return next;
        });
        lastUploadedStampRef.current[targetId] = record.savedAt;
        setLastSyncedAt(Date.now());
      } catch (err) {
        setSyncError(formatFriendlyCloudError(err));
      }
    };

    if (slot !== 'auto') {
      void runUpload(slot, snapshot);
      return;
    }

    const now = Date.now();
    const elapsed = now - lastAutoUploadAtRef.current;
    if (elapsed >= AUTO_CLOUD_THROTTLE_MS) {
      lastAutoUploadAtRef.current = now;
      pendingAutoDataRef.current = null;
      if (pendingAutoTimerRef.current) {
        clearTimeout(pendingAutoTimerRef.current);
        pendingAutoTimerRef.current = null;
      }
      void runUpload('auto', snapshot);
      return;
    }

    pendingAutoDataRef.current = snapshot;
    if (!pendingAutoTimerRef.current) {
      pendingAutoTimerRef.current = setTimeout(() => {
        pendingAutoTimerRef.current = null;
        const queued = pendingAutoDataRef.current;
        pendingAutoDataRef.current = null;
        if (queued && userRef.current) {
          lastAutoUploadAtRef.current = Date.now();
          void runUpload('auto', queued);
        }
      }, AUTO_CLOUD_THROTTLE_MS - elapsed);
    }
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        cloudSlots,
        busy,
        syncNotice,
        syncError,
        lastSyncedAt,
        signIn,
        signOut,
        refreshCloudSlots,
        uploadSlot,
        downloadSlot,
        removeCloudSlot,
        syncAllSlots,
        queueAutoUpload,
        clearFeedback,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebaseCloud(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebaseCloud must be used inside FirebaseProvider.');
  }
  return ctx;
}
