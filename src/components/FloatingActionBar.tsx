import { Check, Copy, Download, Eye, EyeOff, Loader2, Printer } from 'lucide-react';
import type { PdfExportMode } from '../types/paper';

interface FloatingActionBarProps {
  showAnswerKey: boolean;
  copied: boolean;
  isDownloadingPdf: boolean;
  pdfDownloaded: boolean;
  onToggleAnswerKey: () => void;
  onCopy: () => void;
  onPrint: () => void;
  onDownloadPdf: (mode: PdfExportMode) => void;
}

export function FloatingActionBar({
  showAnswerKey,
  copied,
  isDownloadingPdf,
  pdfDownloaded,
  onToggleAnswerKey,
  onCopy,
  onPrint,
  onDownloadPdf,
}: FloatingActionBarProps) {
  return (
    <div className="no-print pb-safe pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 pt-4 lg:sticky lg:bottom-4 lg:mt-4 lg:px-0 lg:pt-2">
      <div
        role="toolbar"
        aria-label="Paper actions"
        className="glass-liquid-dock pointer-events-auto flex w-full max-w-[600px] items-center gap-1 rounded-full p-1.5 sm:gap-1.5"
      >
        <button
          type="button"
          onClick={onToggleAnswerKey}
          aria-pressed={showAnswerKey}
          className={`aqua-tap flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold sm:px-3 sm:text-[13px] ${
            showAnswerKey
              ? 'bg-emerald-600 text-white shadow-[0_6px_18px_-4px_rgba(5,150,105,0.55)]'
              : 'text-slate-800 hover:bg-slate-900/[0.05] dark:text-slate-100 dark:hover:bg-white/10'
          }`}
        >
          {showAnswerKey ? (
            <>
              <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Hide</span>
              <span className="hidden sm:inline">Hide Key</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Key</span>
              <span className="hidden sm:inline">Answer Key</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onCopy}
          className={`aqua-tap flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold sm:px-3 sm:text-[13px] ${
            copied
              ? 'bg-blue-600 text-white shadow-[0_6px_18px_-4px_rgba(37,99,235,0.55)]'
              : 'text-slate-800 hover:bg-slate-900/[0.05] dark:text-slate-100 dark:hover:bg-white/10'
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
              <span className="sm:hidden">Copy</span>
              <span className="hidden sm:inline">Copy Paper</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onPrint}
          aria-label="Print question paper"
          className="aqua-tap flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold text-slate-800 hover:bg-slate-900/[0.05] dark:text-slate-100 dark:hover:bg-white/10 sm:flex-1 sm:text-[13px]"
        >
          <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Print</span>
        </button>

        <button
          type="button"
          onClick={() => onDownloadPdf(showAnswerKey ? 'combined' : 'student')}
          disabled={isDownloadingPdf}
          data-testid="dock-download-pdf-btn"
          className={`aqua-tap flex min-h-[44px] flex-[1.25] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-85 sm:text-[13px] ${
            pdfDownloaded
              ? 'bg-emerald-600 shadow-[0_6px_18px_-4px_rgba(5,150,105,0.55)]'
              : 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-[0_8px_20px_-6px_rgba(37,99,235,0.6),inset_0_1px_0_rgba(255,255,255,0.3)] hover:from-blue-600 hover:to-indigo-700'
          }`}
        >
          {isDownloadingPdf ? (
            <>
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              <span className="sm:hidden">PDF…</span>
              <span className="hidden sm:inline">Saving PDF…</span>
            </>
          ) : pdfDownloaded ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Saved</span>
              <span className="hidden sm:inline">PDF Saved</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">
                {showAnswerKey ? 'Paper + Key PDF' : 'Student PDF'}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
