import React from 'react';
import { Lock, Sun, Moon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { UI_TOKENS } from '../../lib/uiTokens';
import { useTheme } from '../../contexts/ThemeContext';

interface PrivacySecurityProps {
  onClose: () => void;
}

export const PrivacySecurity: React.FC<PrivacySecurityProps> = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="px-4 md:px-6 pt-3 pb-4 flex flex-col max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto w-full">
      <div className={cn(UI_TOKENS.card, 'p-4 flex flex-col gap-3')}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-white/[0.06] border border-white/[0.14] flex items-center justify-center text-[#E8964F] shrink-0">
            {theme === 'dark' ? <Moon size={20} /> : theme === 'light' ? <Sun size={20} /> : <Lock size={20} />}
          </div>
          <div>
            <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Interface theme</h3>
            <p className="text-[0.8125rem] text-[#AEB4BD] mt-0.5 capitalize">Current: {theme}</p>
          </div>
        </div>
        <div className="flex gap-1.5 p-1 rounded-full glass-lite">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={cn(
                'flex-1 min-h-[44px] min-w-[44px] rounded-full text-[0.8125rem] font-semibold capitalize transition-colors glass-press cursor-pointer',
                theme === t
                  ? 'glass-primary-cta'
                  : 'text-[#AEB4BD] hover:text-[#F2F2F0]'
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
