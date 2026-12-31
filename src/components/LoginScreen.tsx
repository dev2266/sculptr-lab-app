import React from 'react';
import { LogIn, UserPlus, Dumbbell, AlertCircle, RotateCcw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LoginScreen: React.FC = () => {
  const { signIn, skipAuth, authError, retryAuth } = useAuth();

  return (
    <div className="min-h-[100dvh] bg-[#0E0F10] flex flex-col items-center justify-center p-4 text-center">
      <div className="w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-4">
        <div className="space-y-3">
          <div className="w-16 h-16 mx-auto rounded-[16px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center">
            <Dumbbell size={28} className="text-[#C87533]" />
          </div>
          <div className="space-y-1">
            <span className="text-[0.75rem] font-semibold tracking-[0.22em] uppercase text-[#B5B5B5] block">
              SCULPTR LAB
            </span>
            <h1 className="text-[1.375rem] leading-[1.2] font-semibold tracking-[-0.02em] text-[#F2F2F0]">Sign in</h1>
          </div>
          <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
            Sign in to sync your workouts across devices, or continue in guest mode. All features are free.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="rounded-[12px] bg-[#0E0F10] border border-[#C87533]/50 p-3 text-left flex flex-col gap-2"
          >
            <div className="flex items-start gap-2 text-[0.75rem] text-[#F2F2F0]">
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#C87533]" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={retryAuth}
              className="self-start h-[48px] inline-flex items-center gap-2 px-4 rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-medium text-[#F2F2F0]"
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
            className="w-full h-[48px] flex items-center justify-center gap-2 px-4 bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem] transition-colors"
          >
            <LogIn size={16} />
            <span>Sign in with Google</span>
          </button>

          <button
            type="button"
            onClick={skipAuth}
            className="w-full h-[48px] flex items-center justify-center gap-2 px-4 bg-[#17181A] text-[#F2F2F0] rounded-[12px] font-medium text-[0.9375rem] border border-[#26282C] transition-colors"
          >
            <UserPlus size={16} className="text-[#B5B5B5]" />
            <span>Continue as guest</span>
          </button>
        </div>
      </div>
    </div>
  );
};
