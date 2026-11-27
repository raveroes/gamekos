import {
  Hammer,
  Settings,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { playClickSound } from '../../lib/sound';

export type DrawerId =
  | 'bangun'
  | 'penghuni'
  | 'keuangan'
  | 'investasi'
  | 'pengaturan';

export interface BottomDockProps {
  /** Drawer menu yang sedang terbuka (null jika tertutup) */
  activeDrawer: DrawerId | null;
  /** Callback untuk membuka atau menutup drawer menu */
  onSelectDrawer: (drawer: DrawerId | null) => void;
}

interface DockItem {
  id: DrawerId;
  label: string;
  icon: LucideIcon;
}

const DOCK_ITEMS: DockItem[] = [
  { id: 'bangun', label: 'Bangun', icon: Hammer },
  { id: 'penghuni', label: 'Penghuni', icon: Users },
  { id: 'keuangan', label: 'Keuangan', icon: Wallet },
  { id: 'investasi', label: 'Investasi', icon: TrendingUp },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export function BottomDock({ activeDrawer, onSelectDrawer }: BottomDockProps) {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 inset-x-0 z-20 px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <div className="max-w-2xl mx-auto pointer-events-auto bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-1.5 shadow-lg">
        <div className="grid grid-cols-5 gap-1.5">
          {DOCK_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activeDrawer === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  onSelectDrawer(isActive ? null : item.id);
                }}
                aria-pressed={isActive}
                aria-label={item.label}
                className={`min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] px-1 py-1.5 transition-all select-none cursor-pointer active:translate-y-0.5 ${
                  isActive
                    ? 'bg-[#1E293B] border-[#1E293B] border-b-4 text-[#FAF7F2] shadow-xs'
                    : 'bg-[#FAF7F2] border-[#E2D9C8] border-b-4 text-[#1E293B] hover:bg-[#F2ECE1]'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-[#F59E0B]' : 'text-amber-700'
                  }`}
                />
                <span className="text-[11px] font-bold leading-none tracking-tight truncate max-w-full tabular-nums">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
