interface ToggleOption<T extends string | number> {
  value: T;
  label: string;
}

interface LiquidSegmentedToggleProps<T extends string | number> {
  label: string;
  options: ToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

export function LiquidSegmentedToggle<T extends string | number>({
  label,
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = true,
}: LiquidSegmentedToggleProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const widthPercent = 100 / options.length;

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`glass-track relative grid rounded-full p-1 select-none ${
        fullWidth ? 'w-full' : 'inline-grid'
      }`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {/* Spring-sliding frosted glass thumb */}
      <div
        aria-hidden="true"
        className="glass-thumb pointer-events-none absolute top-1 bottom-1 left-1 rounded-full"
        style={{
          width: `calc(${widthPercent}% - ${8 / options.length}px)`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />

      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(option.value)}
            className={`aqua-tap relative z-10 flex items-center justify-center rounded-full font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 ${
              size === 'sm' ? 'min-h-[38px] px-2.5 text-[13px]' : 'min-h-[44px] px-3 text-[13.5px]'
            } ${
              isActive
                ? 'text-blue-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
