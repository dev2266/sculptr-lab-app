import React, { useState, useEffect, useRef, Suspense } from 'react';
import { AnimatePresence } from 'motion/react';
import { Home, Dumbbell, Library, TrendingUp, Calendar, Trophy, Settings, Activity } from 'lucide-react';
import { cn } from '../lib/utils';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { ErrorBoundary } from './ErrorBoundary';
import { usePrefersReducedMotion } from './Reveal';

const SettingsOverlay = lazyWithRetry(() => import('./SettingsOverlay').then(m => ({ default: m.SettingsOverlay })));

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  settingsOpen?: boolean;
  onOpenSettings?: () => void;
  onCloseSettings?: () => void;
  onReplaySetup?: () => void;
  onLocalDataCleared?: () => void;
}

const TABS = [
  { id: 'protocol', label: 'Home', icon: Home },
  { id: 'training', label: 'Train', icon: Dumbbell },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'foundation', label: 'Body', icon: Activity },
  { id: 'history', label: 'Logs', icon: Calendar },
  { id: 'hall-of-fame', label: 'Vault', icon: Trophy },
];

const SCROLL_KEY_PREFIX = 'sculptr_scroll_';

const DEFAULT_SCROLL_REF: React.RefObject<HTMLDivElement | null> = { current: null };

const LayoutActionsContext = React.createContext<{
  openSettings: () => void;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}>({
  openSettings: () => {},
  scrollContainerRef: DEFAULT_SCROLL_REF,
});

export const useOpenSettings = () => React.useContext(LayoutActionsContext).openSettings;
export const useScrollContainerRef = () => React.useContext(LayoutActionsContext).scrollContainerRef;

export const Layout: React.FC<LayoutProps> = ({
  children,
  activeTab,
  onTabChange,
  settingsOpen,
  onOpenSettings,
  onCloseSettings,
  onReplaySetup,
  onLocalDataCleared,
}) => {
  const [internalShowSettings, setInternalShowSettings] = useState(false);
  const showSettings = settingsOpen !== undefined ? settingsOpen : internalShowSettings;
  const openSettings = onOpenSettings ?? (() => setInternalShowSettings(true));
  const closeSettings = onCloseSettings ?? (() => setInternalShowSettings(false));
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isHome = activeTab === 'protocol';
  const isReduced = usePrefersReducedMotion();
  const initialTabRef = useRef(activeTab);
  const hasSwitchedTabRef = useRef(false);
  if (activeTab !== initialTabRef.current) {
    hasSwitchedTabRef.current = true;
  }

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || activeTab === 'protocol') return;

    let savedTop = 0;
    try {
      const raw = sessionStorage.getItem(`${SCROLL_KEY_PREFIX}${activeTab}`);
      savedTop = raw ? parseInt(raw, 10) : 0;
    } catch {
      savedTop = 0;
    }

    if (!Number.isFinite(savedTop) || savedTop <= 0) {
      el.scrollTop = 0;
      return;
    }

    const raf1 = requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = savedTop;
      }
    });
    const timer = window.setTimeout(() => {
      if (scrollContainerRef.current && Math.abs(scrollContainerRef.current.scrollTop - savedTop) > 4) {
        scrollContainerRef.current.scrollTop = savedTop;
      }
    }, 250);

    return () => {
      cancelAnimationFrame(raf1);
      clearTimeout(timer);
    };
  }, [activeTab]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || activeTab === 'protocol') return;

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        try {
          sessionStorage.setItem(`${SCROLL_KEY_PREFIX}${activeTab}`, String(Math.round(el.scrollTop)));
        } catch {
          // ignore storage failure
        }
      });
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [activeTab]);

  return (
    <div
      ref={scrollContainerRef}
      className={cn(
        'flex flex-col h-[100dvh] bg-[#0B0C0E] text-[#F2F2F0] relative overflow-y-auto no-scrollbar',
        isHome && 'overscroll-y-contain',
        activeTab === 'training' && 'scroll-pt-[128px]'
      )}
    >
      {/* Single subtle fixed ambient glow layer behind app content */}
      <div aria-hidden="true" className="app-ambient-backdrop" />

      {!isHome && (() => {
        const activeTabMeta = TABS.find((t) => t.id === activeTab);
        return (
          <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)] glass rounded-none border-x-0 border-t-0 will-change-transform shrink-0">
            <div className="h-[52px] sm:h-[56px] px-4 md:px-6 max-w-2xl md:max-w-3xl lg:max-w-[1180px] box-border mx-auto flex items-center justify-between gap-3">
              <div className="min-w-0 flex flex-col justify-center">
                <span className="text-[11px] sm:text-[12px] font-semibold tracking-[0.16em] uppercase text-[#AEB4BD] leading-none whitespace-nowrap">
                  SCULPTR LAB
                </span>
                <span className="text-[15px] sm:text-[17px] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight truncate mt-0.5">
                  {activeTabMeta?.label || 'Sculptr Lab'}
                </span>
              </div>

              <button
                type="button"
                onClick={openSettings}
                aria-label="Open settings"
                className="w-[40px] h-[40px] min-w-[40px] min-h-[40px] sm:w-[44px] sm:h-[44px] sm:min-w-[44px] sm:min-h-[44px] rounded-full glass glass-press flex items-center justify-center text-[#F2F2F0] shrink-0 cursor-pointer"
              >
                <Settings size={20} strokeWidth={1.75} />
              </button>
            </div>
          </header>
        );
      })()}

      <main
        className="relative w-full pb-[calc(78px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))] sm:pb-[calc(88px+env(safe-area-inset-bottom)+var(--rest-bar-offset,0px))]"
      >
        <LayoutActionsContext.Provider
          value={{ openSettings, scrollContainerRef }}
        >
          <div
            key={activeTab}
            className={!isReduced && hasSwitchedTabRef.current ? 'animate-tab-enter' : undefined}
          >
            {children}
          </div>
        </LayoutActionsContext.Provider>
      </main>

      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 h-[calc(58px+env(safe-area-inset-bottom))] sm:h-[calc(64px+env(safe-area-inset-bottom))] bg-[#0C0D11]/75 bg-[linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.08))] backdrop-blur-[20px] backdrop-saturate-[165%] border-t border-white/[0.16] rounded-t-[20px] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_-8px_32px_rgba(0,0,0,0.35)] px-1 sm:px-1.5 md:px-6 pb-[env(safe-area-inset-bottom)] z-50 will-change-transform"
      >
        <div className="flex items-center justify-between gap-0.5 sm:gap-1 h-[58px] sm:h-[64px] max-w-2xl md:max-w-3xl lg:max-w-[1180px] box-border mx-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex-1 min-w-0 min-h-[44px] h-[46px] sm:h-[48px] my-auto flex flex-col items-center justify-center gap-0.5 sm:gap-1 px-0.5 sm:px-1.5 rounded-[12px] sm:rounded-[14px] glass-press cursor-pointer transition-colors',
                  isActive
                    ? 'bg-[rgba(232,150,79,0.22)] border border-[#E8964F]/40 text-[#E8964F] shadow-[inset_0_1px_0_rgba(255,220,185,0.2)]'
                    : 'text-[#B9BFC8] hover:text-[#F2F2F0] border border-transparent'
                )}
              >
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                <span className="text-[11px] font-medium leading-none tracking-[-0.01em] whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      <AnimatePresence>
        {showSettings && (
          <ErrorBoundary resetKey="settings" onRetry={closeSettings}>
            <Suspense
              fallback={
                <div
                  aria-busy="true"
                  aria-label="Loading settings"
                  className="fixed inset-0 z-[100] glass-strong rounded-none border-0 flex flex-col"
                >
                  <div className="h-[56px] px-4 md:px-6 border-b border-white/[0.14]">
                    <div className="h-full max-w-2xl md:max-w-3xl lg:max-w-[1180px] box-border mx-auto flex items-center justify-between">
                      <div className="h-4 w-24 rounded bg-white/10 animate-pulse" />
                      <div className="w-10 h-10 rounded-full glass-lite animate-pulse" />
                    </div>
                  </div>
                  <div className="p-4 md:px-6 space-y-3 max-w-2xl md:max-w-3xl lg:max-w-[1180px] box-border w-full mx-auto">
                    <div className="h-[112px] glass-card animate-pulse" />
                    <div className="h-[168px] glass-card animate-pulse" />
                  </div>
                </div>
              }
            >
              <SettingsOverlay
                onClose={closeSettings}
                onReplaySetup={
                  onReplaySetup
                    ? () => {
                        closeSettings();
                        onReplaySetup();
                      }
                    : undefined
                }
                onLocalDataCleared={onLocalDataCleared}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </AnimatePresence>
    </div>
  );
};
