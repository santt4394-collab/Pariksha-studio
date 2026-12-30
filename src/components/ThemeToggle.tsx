import { Moon, Sun } from 'lucide-react';

export type ThemeMode = 'light' | 'dark';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
}

export function ThemeToggle({ theme, onToggle, compact = false }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onToggle}
      data-testid="theme-toggle"
      className={`glass-track aqua-tap relative inline-flex shrink-0 items-center rounded-full p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
        compact ? 'h-[36px] w-[62px]' : 'h-[38px] w-[68px]'
      }`}
    >
      {/* Spring-sliding Control Center indicator */}
      <span
        aria-hidden="true"
        className={`glass-thumb pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 rounded-full ${
          compact ? 'w-[28px]' : 'w-[30px]'
        }`}
        style={{
          transform: isDark
            ? `translateX(${compact ? '28px' : '32px'})`
            : 'translateX(0px)',
        }}
      />

      <span
        className={`relative z-10 flex flex-1 items-center justify-center transition-colors duration-200 ${
          !isDark ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <Sun className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      </span>

      <span
        className={`relative z-10 flex flex-1 items-center justify-center transition-colors duration-200 ${
          isDark ? 'text-sky-300' : 'text-slate-500'
        }`}
      >
        <Moon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      </span>
    </button>
  );
}
