import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, X } from 'lucide-react';
import { SHEET_MOTION_PROPS } from '../lib/motion';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';
import { ProfileEditor } from './settings/ProfileEditor';
import { PrivacySecurity } from './settings/PrivacySecurity';
import { Notifications } from './settings/Notifications';
import { VaultDetails } from './settings/VaultDetails';
import { SettingsDashboard } from './settings/SettingsDashboard';

import { PrivacyPage } from './settings/PrivacyPage';
import { TermsPage } from './settings/TermsPage';
import { AboutPage } from './settings/AboutPage';

type SettingsView = 'main' | 'profile' | 'privacy' | 'notifications' | 'vault' | 'privacy-policy' | 'terms' | 'about';

interface SettingsOverlayProps {
  onClose: () => void;
  onReplaySetup?: () => void;
  onLocalDataCleared?: () => void;
}

const VIEW_TITLES: Record<SettingsView, string> = {
  main: 'Settings',
  profile: 'Edit profile',
  privacy: 'Appearance',
  notifications: 'Notifications',
  vault: 'Storage details',
  'privacy-policy': 'Privacy',
  terms: 'Terms',
  about: 'About',
};

export const SettingsOverlay: React.FC<SettingsOverlayProps> = ({
  onClose,
  onReplaySetup,
  onLocalDataCleared,
}) => {
  const [activeView, setActiveView] = useState<SettingsView>('main');

  return (
    <motion.div
      {...SHEET_MOTION_PROPS}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-overlay-title"
      className="fixed inset-0 z-[500] bg-[#0E0F10] flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] overflow-x-hidden"
    >
      <div aria-hidden="true" className="app-ambient-backdrop" />

      <div className="relative z-10 glass-strong rounded-none border-x-0 border-t-0 shrink-0">
        <div className="flex items-center justify-between gap-2 px-4 md:px-6 h-[52px] sm:h-[56px] max-w-2xl md:max-w-3xl lg:max-w-[1180px] box-border mx-auto w-full">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {activeView !== 'main' && (
              <button
                type="button"
                onClick={() => setActiveView('main')}
                aria-label="Back to settings"
                className={UI_TOKENS.iconCircleNested}
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[11px] sm:text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#AEB4BD] leading-none">
                Sculptr Lab
              </div>
              <h1
                id="settings-overlay-title"
                className="text-[15px] sm:text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight truncate mt-0.5"
              >
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className={UI_TOKENS.iconCircleNested}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {activeView === 'main' ? (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col">
          <SettingsDashboard
            onNavigate={setActiveView}
            onReplaySetup={onReplaySetup}
            onLocalDataCleared={() => {
              onClose();
              onLocalDataCleared?.();
            }}
          />
        </div>
      ) : (
        <div className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar pb-[max(calc(env(safe-area-inset-bottom)+24px),24px)]">
          {activeView === 'profile' && <ProfileEditor onClose={() => setActiveView('main')} />}
          {activeView === 'privacy' && <PrivacySecurity onClose={() => setActiveView('main')} />}
          {activeView === 'notifications' && <Notifications onClose={() => setActiveView('main')} />}
          {activeView === 'vault' && <VaultDetails onClose={() => setActiveView('main')} />}
          {activeView === 'privacy-policy' && <PrivacyPage onBack={() => setActiveView('main')} />}
          {activeView === 'terms' && <TermsPage onBack={() => setActiveView('main')} />}
          {activeView === 'about' && <AboutPage onBack={() => setActiveView('main')} />}
        </div>
      )}
    </motion.div>
  );
};
