import { Clock, Trash2, X } from 'lucide-react';
import type { QuestionPaper } from '../types/paper';

interface HistorySheetProps {
  open: boolean;
  papers: QuestionPaper[];
  onClose: () => void;
  onSelect: (paper: QuestionPaper) => void;
  onDelete: (id: string) => void;
}

export function HistorySheet({
  open,
  papers,
  onClose,
  onSelect,
  onDelete,
}: HistorySheetProps) {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/30 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Saved question papers"
      onClick={onClose}
    >
      <div
        className="glass-bar sheet-enter flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-400/40 sm:hidden" />

        <div className="flex items-center justify-between border-b border-slate-900/[0.07] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-bold tracking-tight text-slate-900">
              Saved Papers
            </h2>
            <p className="text-[12px] text-slate-500">
              {papers.length} {papers.length === 1 ? 'paper' : 'papers'} stored on this device
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved papers"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {papers.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Clock className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
              <p className="mt-2.5 text-[14px] font-semibold text-slate-700">
                No saved papers yet
              </p>
              <p className="mt-1 text-[13px] text-slate-500">
                Papers you generate are saved here automatically for quick reprinting.
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {papers.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2 rounded-2xl border border-white/70 bg-white/60 p-2 transition-colors hover:bg-white/85"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="min-w-0 flex-1 px-2 py-1.5 text-left"
                  >
                    <p className="truncate text-[14px] font-semibold text-slate-900">
                      {item.paperTitle}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-500 tabular-nums">
                      {item.boardName ? `${item.boardName} · ` : ''}Class {item.classLevel} · {item.subject}
                      {item.bookLabel ? ` (${item.bookLabel.split('(')[0].trim()})` : ''} ·{' '}
                      {item.maxMarks} Marks · {item.difficulty}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Delete ${item.paperTitle}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
