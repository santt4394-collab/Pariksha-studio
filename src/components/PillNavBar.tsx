import { BookOpen, BotMessageSquare, FileText, ListChecks } from 'lucide-react';
import type { AppTab } from '../types/paper';

interface PillNavBarProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
  variant: 'desktop' | 'mobile';
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof FileText }> = [
  { id: 'paper', label: 'Paper', icon: FileText },
  { id: 'quiz', label: 'Quiz', icon: ListChecks },
  { id: 'pdf', label: 'Book PDF', icon: BookOpen },
  { id: 'assistant', label: 'AI Guide', icon: BotMessageSquare },
];

export function PillNavBar({ activeTab, onChange, variant }: PillNavBarProps) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeTab)
  );

  if (variant === 'desktop') {
    return (
      <nav
        aria-label="Primary navigation"
        className="glass-track relative hidden items-center rounded-full p-1 lg:grid lg:grid-cols-4"
      >
        <div
          aria-hidden="true"
          className="glass-liquid-pill pointer-events-none absolute top-1 bottom-1 left-1 rounded-full"
          style={{
            width: 'calc(25% - 2px)',
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onChange(id)}
              className={`relative z-10 inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/50 ${
                isActive ? 'text-blue-700' : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="no-print pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pt-2 lg:hidden">
      <nav
        aria-label="Primary navigation"
        className="glass-liquid-dock pointer-events-auto relative grid w-full max-w-[372px] grid-cols-4 rounded-full p-1.5"
      >
        <div
          aria-hidden="true"
          className="glass-liquid-pill pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-full"
          style={{
            width: 'calc(25% - 3px)',
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onChange(id)}
              className={`relative z-10 inline-flex min-h-[46px] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-full px-1 text-[10.5px] font-semibold transition-colors duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/50 ${
                isActive ? 'text-blue-700' : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
