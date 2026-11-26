// ─── GameKos – Game Tick Hook ──────────────────────────────────────
import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

/**
 * Runs the game tick loop using requestAnimationFrame.
 * Calls store.tick() which checks elapsed time internally.
 */
export function useGameTick() {
  const tick = useGameStore(s => s.tick);
  const timeSpeed = useGameStore(s => s.timeSpeed);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (timeSpeed === 0) return; // paused

    const loop = () => {
      tick();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(rafRef.current);
  }, [tick, timeSpeed]);
}
