import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="liquid-mesh-bg flex min-h-screen items-center justify-center p-6">
          <div className="glass-card max-w-md rounded-3xl p-7 text-center">
            <h2 className="text-[20px] font-bold text-slate-900 dark:text-white">
              Something went wrong
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              {this.state.message.includes('Quota exceeded')
                ? 'Daily Firestore quota has been reached. It resets at midnight Pacific.'
                : 'We ran into an unexpected error while syncing your data. Please reload the app.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="glass-cta mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-[14px] font-semibold text-white"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
