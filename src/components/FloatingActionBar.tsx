import { Check, Copy, Eye, EyeOff, Printer } from 'lucide-react';

interface FloatingActionBarProps {
  showAnswerKey: boolean;
  copied: boolean;
  onToggleAnswerKey: () => void;
  onCopy: () => void;
  onPrint: () => void;
}

export function FloatingActionBar({
  showAnswerKey,
  copied,
  onToggleAnswerKey,
  onCopy,
  onPrint,
}: FloatingActionBarProps) {
  return (
    <div className="no-print pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center bg-gradient-to-t from-[#eef3fb]/90 via-[#eef3fb]/45 to-transparent px-3 pt-4 lg:sticky lg:bottom-4 lg:mt-4 lg:bg-none lg:px-0 lg:pt-2">
      <div
        role="toolbar"
        aria-label="Paper actions"
        className="glass-bar pointer-events-auto flex w-full max-w-[540px] items-center gap-1.5 rounded-full p-1.5"
      >
        <button
          type="button"
          onClick={onToggleAnswerKey}
          aria-pressed={showAnswerKey}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-all duration-200 active:scale-[0.96] sm:text-[13px] ${
            showAnswerKey
              ? 'bg-emerald-600 text-white shadow-[0_6px_16px_-4px_rgba(5,150,105,0.5)]'
              : 'text-slate-800 hover:bg-slate-900/[0.05]'
          }`}
        >
          {showAnswerKey ? (
            <>
              <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Hide Key</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Answer Key</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onCopy}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-all duration-200 active:scale-[0.96] sm:text-[13px] ${
            copied
              ? 'bg-blue-600 text-white shadow-[0_6px_16px_-4px_rgba(37,99,235,0.5)]'
              : 'text-slate-800 hover:bg-slate-900/[0.05]'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copy Paper</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900 px-3 text-[12.5px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-slate-800 active:scale-[0.96] sm:text-[13px]"
        >
          <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Print / PDF</span>
        </button>
      </div>
    </div>
  );
}
