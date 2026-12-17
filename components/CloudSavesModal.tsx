'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Cloud, CloudDownload, CloudUpload, LogIn, LogOut, RefreshCw, Trash2, X } from 'lucide-react';
import { useFirebaseCloud } from './FirebaseProvider';
import {
  CLOUD_SLOT_IDS,
  CLOUD_SLOT_LABELS,
  compareSlotVersions,
  formatSavedTimestamp,
  fromCloudSlotId,
  type CloudSlotId,
  type SlotSyncStatus,
} from '@/src/game/cloud-sync';
import {
  formatSaveLine,
  getBrowserStorage,
  listSaveSlots,
  type SaveSlot,
  type SaveSummary,
} from '@/src/game/save';

interface CloudSavesModalProps {
  open: boolean;
  gameStarted: boolean;
  onClose: () => void;
  onLoadedCloudSave: (slot: SaveSlot, data: Record<string, any>) => void;
}

const STATUS_BADGE: Record<SlotSyncStatus, { text: string; color: string }> = {
  empty: { text: 'EMPTY', color: '#0000d8' },
  'in-sync': { text: 'IN SYNC', color: '#00ff00' },
  'local-only': { text: 'LOCAL ONLY', color: '#ffff00' },
  'cloud-only': { text: 'CLOUD ONLY', color: '#00ffff' },
  'local-newer': { text: 'LOCAL NEWER', color: '#ffff00' },
  'cloud-newer': { text: 'CLOUD NEWER', color: '#00ffff' },
};

export default function CloudSavesModal({
  open,
  gameStarted,
  onClose,
  onLoadedCloudSave,
}: CloudSavesModalProps) {
  const {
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
    clearFeedback,
  } = useFirebaseCloud();

  const [localVersion, setLocalVersion] = useState(0);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<CloudSlotId | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      setConfirmDeleteSlot(null);
      return;
    }
    setLocalVersion((v) => v + 1);
    closeBtnRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const localList = listSaveSlots(getBrowserStorage());
  const localById: Record<CloudSlotId, SaveSummary | null> = {
    auto: localList.auto,
    slot1: localList.slot1,
    slot2: localList.slot2,
  };
  // Use localVersion so slot summaries refresh right after download/sync
  void localVersion;

  const handleLoadFromCloud = async (slotId: CloudSlotId) => {
    const slot = fromCloudSlotId(slotId);
    const payload = await downloadSlot(slot);
    if (payload) {
      setLocalVersion((v) => v + 1);
      onLoadedCloudSave(slot, payload);
    }
  };

  const handleSyncAll = async () => {
    const res = await syncAllSlots();
    setLocalVersion((v) => v + 1);
    if (res.downloaded > 0) {
      const storage = getBrowserStorage();
      const autoSlot = listSaveSlots(storage).auto;
      if (autoSlot && !gameStarted) {
        // Trigger title menu refresh when cloud saves arrive
        const cloudAuto = cloudSlots.auto?.rawPayload;
        if (cloudAuto) onLoadedCloudSave('auto', cloudAuto);
      }
    }
  };

  return (
    <div
      className="cloud-backdrop"
      data-ui=""
      role="presentation"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cloud-modal-title"
        className="cloud-modal"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="cloud-header">
          <div className="cloud-title-group">
            <Cloud className="w-4 h-4 text-[#00ffff] shrink-0" aria-hidden="true" />
            <h2 id="cloud-modal-title" className="cloud-title">
              GOOGLE ACCOUNT &amp; CLOUD SAVES
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="cloud-close-btn"
            aria-label="Close cloud saves dialog"
            onClick={onClose}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="cloud-body">
          {/* Account Banner */}
          <div className="cloud-account-box">
            {!authReady ? (
              <div className="cloud-muted">Checking Google account session…</div>
            ) : !user ? (
              <div className="cloud-signed-out">
                <div className="cloud-copy">
                  <div className="cloud-strong">Back up your Brackenford farms across devices</div>
                  <p className="cloud-muted">
                    Sign in with Google to sync Auto-Save, Diary Slot 1, and Diary Slot 2 to your private cloud diary. Local browser saves always stay safe offline.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void signIn()}
                  className="cloud-btn cloud-btn-primary"
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{busy ? 'Signing in…' : 'Sign in with Google'}</span>
                </button>
              </div>
            ) : (
              <div className="cloud-signed-in">
                <div className="cloud-user-meta">
                  <div className="cloud-avatar" aria-hidden="true">
                    {(user.displayName || user.email || 'F').slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="cloud-strong truncate">{user.displayName || 'Google Farmer'}</div>
                    <div className="cloud-muted truncate">{user.email}</div>
                  </div>
                </div>
                <div className="cloud-account-actions">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSyncAll()}
                    className="cloud-btn cloud-btn-primary"
                    title="Upload newer local saves and download newer cloud saves"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{busy ? 'Syncing…' : 'Sync All'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void refreshCloudSlots()}
                    className="cloud-btn"
                    aria-label="Refresh cloud saves"
                    title="Refresh cloud save list"
                  >
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void signOut()}
                    className="cloud-btn cloud-btn-ghost"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Feedback banner */}
          {(syncError || syncNotice) && (
            <div
              role={syncError ? 'alert' : 'status'}
              className={`cloud-banner ${syncError ? 'cloud-banner-err' : 'cloud-banner-ok'}`}
            >
              <span className="min-w-0 break-words">{syncError || syncNotice}</span>
              <button
                type="button"
                className="cloud-banner-dismiss"
                aria-label="Dismiss notice"
                onClick={clearFeedback}
              >
                ×
              </button>
            </div>
          )}

          {/* Save Slots Grid */}
          <div className="cloud-slots">
            {CLOUD_SLOT_IDS.map((slotId) => {
              const slot = fromCloudSlotId(slotId);
              const local = localById[slotId];
              const cloud = user ? cloudSlots[slotId] : null;
              const status = compareSlotVersions(local, cloud);
              const badge = STATUS_BADGE[status];
              const confirmingDelete = confirmDeleteSlot === slotId;

              return (
                <div key={slotId} className="cloud-slot-card">
                  <div className="cloud-slot-top">
                    <span className="cloud-slot-name">{CLOUD_SLOT_LABELS[slotId]}</span>
                    <span className="cloud-slot-badge" style={{ color: badge.color, borderColor: badge.color }}>
                      {badge.text}
                    </span>
                  </div>

                  <div className="cloud-slot-compare">
                    <div className="cloud-side">
                      <div className="cloud-side-label">THIS BROWSER</div>
                      {local ? (
                        <>
                          <div className="cloud-side-line">{formatSaveLine(local)}</div>
                          <div className="cloud-side-sub">
                            {local.gold}G · {formatSavedTimestamp(local.savedAt)}
                          </div>
                        </>
                      ) : (
                        <div className="cloud-side-empty">No local save</div>
                      )}
                    </div>

                    <div className="cloud-side">
                      <div className="cloud-side-label">GOOGLE CLOUD</div>
                      {!user ? (
                        <div className="cloud-side-empty">Sign in to view</div>
                      ) : cloud ? (
                        <>
                          <div className="cloud-side-line">{formatSaveLine(cloud.summary)}</div>
                          <div className="cloud-side-sub">
                            {cloud.gold}G · {formatSavedTimestamp(cloud.savedAt)}
                          </div>
                        </>
                      ) : (
                        <div className="cloud-side-empty">Empty in cloud</div>
                      )}
                    </div>
                  </div>

                  {user && (
                    <div className="cloud-slot-actions">
                      <button
                        type="button"
                        disabled={busy || !local}
                        onClick={() => void uploadSlot(slot)}
                        className="cloud-btn cloud-btn-sm"
                        title={`Upload local ${CLOUD_SLOT_LABELS[slotId]} to Google Cloud`}
                      >
                        <CloudUpload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Upload</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy || !cloud}
                        onClick={() => void handleLoadFromCloud(slotId)}
                        className="cloud-btn cloud-btn-sm cloud-btn-accent"
                        title={`Load cloud ${CLOUD_SLOT_LABELS[slotId]} into GLADE`}
                      >
                        <CloudDownload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{gameStarted ? 'Load Now' : 'Download'}</span>
                      </button>

                      {cloud && !confirmingDelete && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteSlot(slotId)}
                          className="cloud-btn cloud-btn-sm cloud-btn-danger"
                          aria-label={`Delete cloud ${CLOUD_SLOT_LABELS[slotId]}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}

                      {cloud && confirmingDelete && (
                        <div className="cloud-confirm-row">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setConfirmDeleteSlot(null);
                              void removeCloudSlot(slot);
                            }}
                            className="cloud-btn cloud-btn-sm cloud-btn-danger-solid"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmDeleteSlot(null)}
                            className="cloud-btn cloud-btn-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="cloud-footer-note">
            {user && lastSyncedAt
              ? `Auto-sync is active while signed in · Last checked ${formatSavedTimestamp(lastSyncedAt)}`
              : 'Manual diary saves and periodic auto-saves sync automatically while signed in.'}
          </div>
        </div>
      </div>
    </div>
  );
}
