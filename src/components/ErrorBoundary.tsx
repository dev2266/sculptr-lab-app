import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, Check, Copy, RefreshCw, RotateCcw } from 'lucide-react';
import { isChunkLoadError } from '../lib/lazyWithRetry';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  resetKey?: string;
  onRetry?: () => void;
  fullScreen?: boolean;
}

interface State {
  hasError: boolean;
  isChunkError: boolean;
  errorMessage: string;
  errorStack: string;
  copied: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;

  public state: State = {
    hasError: false,
    isChunkError: false,
    errorMessage: '',
    errorStack: '',
    copied: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
      errorMessage: error?.message || String(error || 'Unknown error'),
      errorStack: error?.stack || '',
      copied: false,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught error:', error, errorInfo);
    const combinedStack = [error?.stack, errorInfo?.componentStack].filter(Boolean).join('\n');
    this.setState({
      errorMessage: error?.message || String(error || 'Unknown error'),
      errorStack: combinedStack,
    });
  }

  public componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.clearCopiedTimer();
      this.setState({
        hasError: false,
        isChunkError: false,
        errorMessage: '',
        errorStack: '',
        copied: false,
      });
    }
  }

  public componentWillUnmount() {
    this.clearCopiedTimer();
  }

  private clearCopiedTimer() {
    if (this.copiedTimer) {
      clearTimeout(this.copiedTimer);
      this.copiedTimer = null;
    }
  }

  private handleRetry = () => {
    this.clearCopiedTimer();
    this.setState({
      hasError: false,
      isChunkError: false,
      errorMessage: '',
      errorStack: '',
      copied: false,
    });
    this.props.onRetry?.();
  };

  private handleReload = () => {
    this.clearCopiedTimer();
    this.setState({
      hasError: false,
      isChunkError: false,
      errorMessage: '',
      errorStack: '',
      copied: false,
    });
    window.location.reload();
  };

  private handleCopyError = async () => {
    const details = [
      `Error: ${this.state.errorMessage || 'Unknown error'}`,
      this.state.errorStack ? `\nStack:\n${this.state.errorStack}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let ok = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(details);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = details;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      this.setState({ copied: true });
      this.clearCopiedTimer();
      this.copiedTimer = setTimeout(() => {
        this.setState({ copied: false });
      }, 2000);
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { isChunkError, errorMessage, copied } = this.state;

      return (
        <div
          role="alert"
          className={cn(
            this.props.fullScreen ? 'min-h-[100dvh] bg-[#0E0F10] relative' : 'min-h-[60vh]',
            'w-full max-w-full flex flex-col items-center justify-center p-4 gap-4 text-center box-border'
          )}
        >
          {this.props.fullScreen && (
            <div aria-hidden="true" className="app-ambient-backdrop" />
          )}

          <div className={cn(UI_TOKENS.card, 'relative z-10 w-full max-w-sm p-5 flex flex-col items-center gap-4')}>
            <div className="w-12 h-12 rounded-[16px] bg-white/[0.06] border border-white/[0.14] flex items-center justify-center shrink-0">
              {isChunkError ? (
                <RefreshCw size={20} className="text-[#E8964F]" aria-hidden="true" />
              ) : (
                <AlertTriangle size={20} className="text-[#E8964F]" aria-hidden="true" />
              )}
            </div>

            <div className="space-y-2 w-full min-w-0">
              <h1 className="text-[1.375rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] break-words">
                {isChunkError ? 'Update available' : 'Something went wrong'}
              </h1>
              <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed break-words">
                {isChunkError
                  ? 'A newer version of this screen is available. Reload to load the latest update.'
                  : 'This screen hit an unexpected error. Your saved data is safe.'}
              </p>
              {errorMessage && (
                <div className="w-full max-h-28 overflow-auto rounded-[16px] glass-dense px-3 py-2 text-left">
                  <p className="text-[0.75rem] text-[#AEB4BD] font-mono break-words whitespace-pre-wrap">
                    {errorMessage}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5 w-full min-w-0">
              <button
                type="button"
                onClick={this.handleReload}
                aria-label="Reload app"
                className={cn(UI_TOKENS.primaryBtn, 'w-full px-4')}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>Reload</span>
              </button>

              <div className="flex flex-col sm:flex-row items-stretch gap-2.5 w-full">
                <button
                  type="button"
                  onClick={this.handleCopyError}
                  aria-label="Copy error details"
                  className={cn(UI_TOKENS.secondaryBtnNested, 'flex-1 px-3 whitespace-nowrap')}
                >
                  {copied ? (
                    <Check size={16} className="text-[#E8964F]" aria-hidden="true" />
                  ) : (
                    <Copy size={16} aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy error'}</span>
                </button>

                <button
                  type="button"
                  onClick={this.handleRetry}
                  aria-label="Try again"
                  className={cn(UI_TOKENS.secondaryBtnNested, 'flex-1 px-3 whitespace-nowrap')}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Try again</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
