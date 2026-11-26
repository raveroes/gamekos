// ─── GameKos – Cloud Sync Hook ─────────────────────────────────────
import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '../store/useGameStore';
import { saveToCloud, loadCloudSave, getServerTime } from '../lib/supabase';
import { migrateSaveState } from '../types/game';

const AUTOSAVE_INTERVAL_MS = 20_000; // 20 seconds debounced

export function useCloudSync(userId: string | null) {
  const getState = useGameStore.getState;
  const loadState = useGameStore(s => s.loadState);
  const processOfflineCatchUp = useGameStore(s => s.processOfflineCatchUp);
  const saveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSaveRef = useRef<string>('');

  // ── Save function (debounced by hash) ──────────────────────────
  const doSave = useCallback(async () => {
    if (!userId) return;
    const state = getState().getSerializableState();
    const hash = JSON.stringify(state);
    if (hash === lastSaveRef.current) return; // skip if unchanged
    lastSaveRef.current = hash;
    await saveToCloud(userId, state);
    console.log('[GameKos] Auto-saved to cloud');
  }, [userId, getState]);

  // ── Force save (for big transactions) ──────────────────────────
  const forceSave = useCallback(() => {
    doSave();
  }, [doSave]);

  // ── Initial load + offline catch-up ────────────────────────────
  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    (async () => {
      // Load cloud save
      const cloudData = await loadCloudSave(userId);
      if (cancelled) return;

      if (cloudData) {
        const migrated = migrateSaveState(cloudData as unknown as Record<string, unknown>);
        loadState(migrated as unknown as Record<string, unknown>);
      }

      // Get server time & process offline
      const serverTime = await getServerTime();
      if (cancelled) return;
      processOfflineCatchUp(serverTime);
    })();

    return () => { cancelled = true; };
  }, [userId, loadState, processOfflineCatchUp]);

  // ── Autosave interval ──────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    saveTimerRef.current = setInterval(doSave, AUTOSAVE_INTERVAL_MS);
    return () => {
      if (saveTimerRef.current) clearInterval(saveTimerRef.current);
    };
  }, [userId, doSave]);

  // ── Save on visibility hidden ──────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        doSave();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [userId, doSave]);

  return { forceSave };
}
