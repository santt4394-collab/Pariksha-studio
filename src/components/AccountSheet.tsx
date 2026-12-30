import { useState } from 'react';
import {
  ChevronRight,
  Cloud,
  History,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { PaperConfig } from '../types/paper';
import { getBoardById } from '../data/boards';
import type { ThemeMode } from './ThemeToggle';

interface AccountSheetProps {
  open: boolean;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  theme: ThemeMode;
  config: PaperConfig;
  savedCount: number;
  quizCount: number;
  onClose: () => void;
  onToggleTheme: () => void;
  onGoogleSignIn: () => void;
  onEmailAuth: (mode: 'signin' | 'signup', email: string, password: string) => Promise<void>;
  onSignOut: () => void;
  onOpenLibrary: () => void;
}

export function AccountSheet({
  open,
  user,
  authBusy,
  authError,
  theme,
  config,
  savedCount,
  quizCount,
  onClose,
  onToggleTheme,
  onGoogleSignIn,
  onEmailAuth,
  onSignOut,
  onOpenLibrary,
}: AccountSheetProps) {
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open) return null;

  const isDark = theme === 'dark';
  const board = getBoardById(config.boardId);
  const activeError = localError || authError;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    await onEmailAuth(emailMode, trimmedEmail, password);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 p-0 backdrop-blur-md dark:bg-black/65 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account and Settings"
      onClick={onClose}
    >
      <div
        className="glass-bar sheet-enter flex max-h-[88vh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-slate-400/45 dark:bg-white/25 sm:hidden" />

        {/* Sheet Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-[19px] font-bold tracking-tight text-slate-950 dark:text-white">
            {user ? 'Pariksha ID' : 'Sign In & Settings'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account sheet"
            className="aqua-tap flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/[0.06] text-slate-600 hover:bg-slate-900/[0.1] hover:text-slate-950 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15 dark:hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable iOS Settings Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-5 pt-1.5 pb-5">
          {/* Apple ID Hero Card */}
          <div className="ios-group flex flex-col items-center rounded-3xl px-5 py-4.5 text-center">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[22px] bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 text-[24px] font-bold text-white shadow-[0_14px_30px_-8px_rgba(59,130,246,0.55),inset_0_1px_0_rgba(255,255,255,0.45)]">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profile'}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : user ? (
                (user.displayName || user.email || 'U').charAt(0).toUpperCase()
              ) : (
                <UserRound className="h-10 w-10" aria-hidden="true" />
              )}
            </div>

            {user ? (
              <>
                <h3 className="mt-3.5 text-[20px] font-bold tracking-tight text-slate-950 dark:text-white">
                  {user.displayName || 'Student Account'}
                </h3>
                <p className="mt-0.5 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                  {user.email}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-blue-600 dark:text-sky-400">
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cloud sync active</span>
                </p>
              </>
            ) : (
              <>
                <h3 className="mt-3.5 text-[20px] font-bold tracking-tight text-slate-950 dark:text-white">
                  Pariksha ID
                </h3>
                <p className="mt-1 max-w-[280px] text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Sync your saved question papers, quiz scores, and board preferences across every device.
                </p>

                {/* Primary Google Sign-In */}
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    setLocalError(null);
                    onGoogleSignIn();
                  }}
                  className="glass-cta mt-5 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl px-4 text-[14.5px] font-semibold text-white disabled:opacity-70"
                >
                  {authBusy && !showEmailForm ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                  <span>Continue with Google</span>
                </button>

                {/* Email Login Toggle / Squircle Form */}
                {!showEmailForm ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalError(null);
                      setShowEmailForm(true);
                    }}
                    className="aqua-tap mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-900/10 bg-white/70 px-4 text-[13.5px] font-semibold text-slate-800 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15"
                  >
                    <Mail className="h-4 w-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Continue with Email</span>
                  </button>
                ) : (
                  <form onSubmit={handleEmailSubmit} className="mt-4 w-full space-y-2.5 text-left">
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email address"
                        autoComplete="email"
                        className="glass-input min-h-[46px] w-full rounded-2xl py-2 pr-4 pl-10 text-[14px] placeholder:text-slate-400"
                      />
                    </div>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password (min 6 chars)"
                        autoComplete={emailMode === 'signin' ? 'current-password' : 'new-password'}
                        className="glass-input min-h-[46px] w-full rounded-2xl py-2 pr-4 pl-10 text-[14px] placeholder:text-slate-400"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="submit"
                        disabled={authBusy}
                        className="aqua-tap flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-[13.5px] font-semibold text-white hover:bg-slate-800 disabled:opacity-65 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
                      >
                        {authBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        <span>{emailMode === 'signin' ? 'Sign In' : 'Create Account'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLocalError(null);
                          setEmailMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                        }}
                        className="aqua-tap min-h-[44px] whitespace-nowrap rounded-2xl px-3 text-[12.5px] font-semibold text-blue-600 hover:bg-blue-50 dark:text-sky-400 dark:hover:bg-white/10"
                      >
                        {emailMode === 'signin' ? 'New here?' : 'Have account?'}
                      </button>
                    </div>
                  </form>
                )}

                {activeError && (
                  <p
                    role="alert"
                    className="mt-3 w-full rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-left text-[12.5px] leading-snug text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200"
                  >
                    {activeError}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Apple Settings Grouped List 1: Appearance & Library */}
          <div>
            <p className="mb-1.5 px-2 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
              Preferences
            </p>
            <div className="ios-group divide-y divide-slate-900/[0.07] overflow-hidden rounded-3xl dark:divide-white/[0.08]">
              {/* Dark Mode Toggle Row */}
              <div className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isDark
                        ? 'bg-indigo-500/25 text-indigo-300'
                        : 'bg-amber-400/25 text-amber-600'
                    }`}
                  >
                    {isDark ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
                  </span>
                  <div>
                    <p className="text-[14.5px] font-semibold text-slate-900 dark:text-white">
                      Dark Mode
                    </p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400">
                      {isDark ? 'OLED Liquid Glass active' : 'Pastel Aquamorphic active'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isDark}
                  aria-label="Toggle dark mode"
                  onClick={onToggleTheme}
                  className={`aqua-tap relative h-[30px] w-[52px] shrink-0 rounded-full p-0.5 transition-colors ${
                    isDark ? 'bg-blue-500' : 'bg-slate-300/80'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="block h-[26px] w-[26px] rounded-full bg-white shadow-md transition-transform duration-300"
                    style={{
                      transform: isDark ? 'translateX(22px)' : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              {/* Saved Library Row */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLibrary();
                }}
                className="aqua-tap flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-white/40 dark:hover:bg-white/[0.05]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:bg-blue-500/25 dark:text-sky-300">
                    <History className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[14.5px] font-semibold text-slate-900 dark:text-white">
                      Saved Library
                    </p>
                    <p className="text-[12px] text-slate-500 tabular-nums dark:text-slate-400">
                      {savedCount} papers · {quizCount} quiz scores
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Apple Settings Grouped List 2: Current Study Profile */}
          <div>
            <p className="mb-1.5 px-2 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
              Active Syllabus Profile
            </p>
            <div className="ios-group divide-y divide-slate-900/[0.07] overflow-hidden rounded-3xl text-[14px] dark:divide-white/[0.08]">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-slate-500 dark:text-slate-400">Board</span>
                <span className="truncate font-semibold text-slate-900 dark:text-white">
                  {board.shortName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-slate-500 dark:text-slate-400">Class &amp; Subject</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  Class {config.classLevel} · {config.subject}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-slate-500 dark:text-slate-400">Defaults</span>
                <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
                  {config.language} · {config.difficulty} · {config.totalMarks}M
                </span>
              </div>
            </div>
          </div>

          {/* Sign Out Row (when authenticated) */}
          {user && (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignOut}
              className="ios-group aqua-tap flex min-h-[50px] w-full items-center justify-center gap-2 rounded-3xl px-4 text-[14.5px] font-semibold text-rose-600 hover:bg-rose-50/60 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
