import React from 'react';
import { LogIn, UserPlus, Dumbbell, AlertCircle, RotateCcw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';

export const LoginScreen: React.FC = () => {
  const { signIn, skipAuth, authError, retryAuth } = useAuth();

  return (
    <div className="relative min-h-[100dvh] bg-[#0E0F10] flex flex-col items-center justify-center p-4 text-center overflow-hidden">
      <div aria-hidden="true" className="app-ambient-backdrop" />

      <div className={cn(UI_TOKENS.card, 'relative z-10 w-full max-w-sm p-4 sm:p-5 space-y-3.5 sm:space-y-4')}>
        <div className="space-y-3">
          <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto rounded-[16px] sm:rounded-[18px] bg-white/[0.06] border border-white/[0.14] flex items-center justify-center">
            <Dumbbell size={24} className="text-[#E8964F] sm:w-[28px] sm:h-[28px]" />
          </div>
          <div className="space-y-1">
            <span className="text-[11px] sm:text-[0.75rem] font-semibold tracking-[0.22em] uppercase text-[#AEB4BD] block">
              SCULPTR LAB
            </span>
            <h1 className="text-[1.25rem] sm:text-[1.375rem] leading-[1.2] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Sign in</h1>
          </div>
          <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
            Sign in to sync your workouts across devices, or continue in guest mode. All features are free.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="rounded-[16px] glass-dense border-[#E8964F]/55 p-3 text-left flex flex-col gap-2"
          >
            <div className="flex items-start gap-2 text-[0.75rem] text-[#F2F2F0]">
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#E8964F]" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={retryAuth}
              className={cn(UI_TOKENS.secondaryBtnNested, 'self-start px-4')}
            >
              <RotateCcw size={16} />
              <span>Retry</span>
            </button>
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            onClick={signIn}
            className={cn(UI_TOKENS.primaryBtn, 'w-full px-4')}
          >
            <LogIn size={16} />
            <span>Sign in with Google</span>
          </button>

          <button
            type="button"
            onClick={skipAuth}
            className={cn(UI_TOKENS.secondaryBtnNested, 'w-full px-4')}
          >
            <UserPlus size={16} className="text-[#AEB4BD]" />
            <span>Continue as guest</span>
          </button>
        </div>
      </div>
    </div>
  );
};
