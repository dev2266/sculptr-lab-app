import React, { useState, useEffect, Suspense } from 'react';
import { Layout } from './components/Layout';
import { TimerProvider, useTimer } from './contexts/TimerContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { RestTimer } from './components/RestTimer';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { App as CapApp } from '@capacitor/app';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { securityService } from './lib/security';
import { createLogger } from './lib/logger';
import { ErrorBoundary } from './components/ErrorBoundary';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { dbService } from './lib/db';
import {
  ONBOARDING_VERSION,
  detectExistingUserData,
  hasCompletedOnboarding,
  inferDaysFromPlan,
  writeOnboardingCompletedFlag,
} from './lib/onboarding';
import { getStoredActivePlan, toLocalDateKey } from './lib/splitTemplates';
import { OnboardingFlow } from './components/OnboardingFlow';
import { syncReminderOnAppOpen } from './lib/reminders';
import {
  buildHashForState,
  parseHashRoute,
  syncWindowHash,
  VALID_TAB_IDS,
} from './lib/hashRouter';

const ProtocolTab = lazyWithRetry(() => import('./components/ProtocolTab').then(m => ({ default: m.ProtocolTab })));
const TrainingTab = lazyWithRetry(() => import('./components/TrainingTab').then(m => ({ default: m.TrainingTab })));
const HallOfFame = lazyWithRetry(() => import('./components/HallOfFame').then(m => ({ default: m.HallOfFame })));
const LibraryTab = lazyWithRetry(() => import('./components/LibraryTab').then(m => ({ default: m.LibraryTab })));
const FoundationTab = lazyWithRetry(() => import('./components/FoundationTab').then(m => ({ default: m.FoundationTab })));
const JournalTab = lazyWithRetry(() => import('./components/JournalTab').then(m => ({ default: m.JournalTab })));
const ProgressTab = lazyWithRetry(() => import('./components/ProgressTab').then(m => ({ default: m.ProgressTab })));
const LoginScreen = lazyWithRetry(() => import('./components/LoginScreen').then(m => ({ default: m.LoginScreen })));

const ACTIVE_TAB_KEY = 'sculptr_active_tab';

function getInitialRouteState() {
  if (typeof window !== 'undefined') {
    const parsed = parseHashRoute(window.location.hash);
    if (parsed.isCanonical) {
      return {
        tab: parsed.tab,
        exerciseId: parsed.exerciseId,
        settingsOpen: parsed.settingsOpen,
      };
    }
    // Empty or unknown hash: fall back cleanly to Home
    if (window.location.hash && window.location.hash !== '#' && window.location.hash !== '#/') {
      return { tab: 'protocol', exerciseId: null, settingsOpen: false };
    }
  }
  try {
    const saved = sessionStorage.getItem(ACTIVE_TAB_KEY);
    if (saved && VALID_TAB_IDS.has(saved)) {
      return { tab: saved, exerciseId: null, settingsOpen: false };
    }
  } catch {
    // ignore storage errors
  }
  return { tab: 'protocol', exerciseId: null, settingsOpen: false };
}

const TabLoadingFallback = () => (
  <div
    aria-busy="true"
    aria-label="Loading view"
    className="w-full max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6 pt-3 pb-4 flex flex-col gap-3 bg-[#0E0F10]"
  >
    <div className="flex items-center justify-between gap-2">
      <div className="h-3.5 w-32 rounded bg-[#17181A] border border-[#26282C] animate-pulse" />
      <div className="h-7 w-20 rounded-full bg-[#17181A] border border-[#26282C] animate-pulse" />
    </div>
    <div className="h-[116px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
    <div className="grid grid-cols-2 gap-3">
      <div className="h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
      <div className="h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
    </div>
    <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden">
      {[1, 2, 3].map((idx) => (
        <div key={idx} className="h-[60px] px-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-[#26282C] animate-pulse shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 w-2/5 rounded bg-[#26282C] animate-pulse" />
            <div className="h-3 w-3/5 rounded bg-[#26282C] animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const logger = createLogger('App');

const AppContent = () => {
  const { user, loading, isGuest } = useAuth();
  const { settings, loading: settingsLoading, updateSettings } = useSettings();
  const { showToast } = useToast();
  const initialRoute = React.useMemo(() => getInitialRouteState(), []);
  const [activeTab, setActiveTabState] = useState<string>(initialRoute.tab);
  const [selectedExerciseId, setSelectedExerciseIdState] = useState<string | null>(initialRoute.exerciseId);
  const [showSettings, setShowSettingsState] = useState<boolean>(initialRoute.settingsOpen);
  const [tabRetryKey, setTabRetryKey] = useState(0);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isReplayOnboarding, setIsReplayOnboarding] = useState(false);
  const [replayBodyWeightKg, setReplayBodyWeightKg] = useState<number | null>(null);
  const { showRestTimer } = useTimer();

  const navigateToTab = React.useCallback((nextTab: string) => {
    const safeTab = VALID_TAB_IDS.has(nextTab) ? nextTab : 'protocol';
    setActiveTabState(safeTab);
    setSelectedExerciseIdState(null);
    setShowSettingsState(false);
    syncWindowHash(buildHashForState({ tab: safeTab, exerciseId: null, settingsOpen: false }));
  }, []);

  const handleSelectExerciseId = React.useCallback((id: string | null) => {
    setSelectedExerciseIdState(id);
    setActiveTabState('library');
    setShowSettingsState(false);
    syncWindowHash(buildHashForState({ tab: 'library', exerciseId: id, settingsOpen: false }));
  }, []);

  const handleOpenSettings = React.useCallback(() => {
    setShowSettingsState(true);
    syncWindowHash(buildHashForState({ tab: activeTab, exerciseId: null, settingsOpen: true }));
  }, [activeTab]);

  const handleCloseSettings = React.useCallback(() => {
    setShowSettingsState(false);
    syncWindowHash(buildHashForState({ tab: activeTab, exerciseId: selectedExerciseId, settingsOpen: false }));
  }, [activeTab, selectedExerciseId]);

  useEffect(() => {
    try {
      if (VALID_TAB_IDS.has(activeTab)) {
        sessionStorage.setItem(ACTIVE_TAB_KEY, activeTab);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const parsed = parseHashRoute(window.location.hash);
    if (!parsed.isCanonical) {
      syncWindowHash(
        buildHashForState({ tab: activeTab, exerciseId: selectedExerciseId, settingsOpen: showSettings }),
        true
      );
    }

    const handleHashNavigation = () => {
      const next = parseHashRoute(window.location.hash);
      if (next.settingsOpen) {
        setShowSettingsState(true);
        return;
      }
      setShowSettingsState(false);
      setActiveTabState(next.tab);
      setSelectedExerciseIdState(next.exerciseId);
      if (!next.isCanonical) {
        syncWindowHash('#/home', true);
      }
    };

    window.addEventListener('hashchange', handleHashNavigation);
    window.addEventListener('popstate', handleHashNavigation);
    return () => {
      window.removeEventListener('hashchange', handleHashNavigation);
      window.removeEventListener('popstate', handleHashNavigation);
    };
  }, []);

  useEffect(() => {
    const checkSecurity = async () => {
      try {
        logger.info('Starting security integrity verification...');
        const { success, error } = await securityService.verifyIntegrity();
        if (!success) {
          logger.error('Security Integrity Check Failed:', error);
          showToast(error || "Security check failed. Device may be compromised.", "error");
        } else {
          logger.info('Security integrity verified. Initializing SSL Pinning...');
          await securityService.setupSSLPinning();
        }
      } catch (e) {
        logger.error('CRITICAL: Security verification process crashed:', e);
        showToast("Security initialization failed. Please restart the app.", "error");
      }
    };
    checkSecurity();
    dbService.getCustomExercises().catch(() => {});
  }, []);

  useEffect(() => {
    const backHandler = CapApp.addListener('backButton', () => {
      if (showSettings) {
        handleCloseSettings();
      } else if (activeTab === 'library' && selectedExerciseId) {
        handleSelectExerciseId(null);
      } else if (activeTab !== 'protocol') {
        navigateToTab('protocol');
      } else {
        CapApp.exitApp();
      }
    });
    return () => {
      backHandler.then(h => h.remove());
    };
  }, [activeTab, selectedExerciseId, showSettings, handleCloseSettings, handleSelectExerciseId, navigateToTab]);

  // First-launch onboarding gating: runs once after auth + settings finish loading.
  useEffect(() => {
    if (loading || settingsLoading || (!user && !isGuest) || onboardingChecked) return;

    let cancelled = false;
    let settled = false;

    const timeoutId = window.setTimeout(() => {
      if (cancelled || settled) return;
      settled = true;
      setShowOnboarding(false);
      setOnboardingChecked(true);
    }, 4000);

    const evaluateOnboarding = async () => {
      try {
        const creationTime = user?.metadata?.creationTime;
        const lastSignInTime = user?.metadata?.lastSignInTime;
        const isReturningAuthUser = Boolean(
          user && creationTime && lastSignInTime && creationTime !== lastSignInTime
        );

        const alreadyExisting = await detectExistingUserData({
          settings,
          isReturningAuthUser,
        });

        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timeoutId);

        if (alreadyExisting) {
          if (!hasCompletedOnboarding(settings)) {
            writeOnboardingCompletedFlag();
            updateSettings({ onboardingCompletedVersion: ONBOARDING_VERSION }).catch(() => {});
          }
          setShowOnboarding(false);
        } else {
          setIsReplayOnboarding(false);
          setReplayBodyWeightKg(null);
          setShowOnboarding(true);
        }
        setOnboardingChecked(true);
      } catch (err) {
        logger.warn('Onboarding check failed; continuing to app.', err);
        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        setShowOnboarding(false);
        setOnboardingChecked(true);
      }
    };

    evaluateOnboarding();
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [loading, settingsLoading, user, isGuest, onboardingChecked, settings, updateSettings]);

  // Re-check local workout reminder schedule silently on app open (never requests permission).
  useEffect(() => {
    if (settingsLoading) return;
    syncReminderOnAppOpen(settings, getStoredActivePlan());
  }, [settingsLoading, settings]);

  const handleReplaySetup = async () => {
    let savedWeight: number | null =
      typeof settings?.bodyWeightKg === 'number' &&
      Number.isFinite(settings.bodyWeightKg) &&
      settings.bodyWeightKg > 0
        ? settings.bodyWeightKg
        : null;

    if (savedWeight === null) {
      try {
        const todayRecovery = await dbService.getRecovery(toLocalDateKey(new Date()));
        if (
          todayRecovery &&
          Number.isFinite(todayRecovery.bodyWeightKg) &&
          todayRecovery.bodyWeightKg > 0
        ) {
          savedWeight = todayRecovery.bodyWeightKg;
        }
      } catch {
        // ignore lookup failure
      }
    }

    setReplayBodyWeightKg(savedWeight);
    setIsReplayOnboarding(true);
    setShowOnboarding(true);
  };

  const handleCloseOnboarding = (navigateHome: boolean) => {
    setShowOnboarding(false);
    setIsReplayOnboarding(false);
    if (navigateHome) {
      navigateToTab('protocol');
    }
  };

  const handleLocalDataCleared = () => {
    navigateToTab('protocol');
    setTabRetryKey((k) => k + 1);
    setIsReplayOnboarding(false);
    setReplayBodyWeightKg(null);
    if (isGuest || !user) {
      setShowOnboarding(true);
      setOnboardingChecked(true);
    } else {
      setShowOnboarding(false);
      setOnboardingChecked(true);
    }
  };

  if (loading || ((user || isGuest) && (settingsLoading || !onboardingChecked))) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading Sculptr Lab"
        className="min-h-[100dvh] bg-[#0E0F10] flex flex-col"
      >
        <div className="h-[56px] px-4 border-b border-[#26282C] flex items-center justify-between">
          <div className="h-4 w-28 rounded bg-[#17181A] animate-pulse" />
          <div className="w-10 h-10 rounded-full bg-[#17181A] animate-pulse" />
        </div>
        <div className="flex-1 w-full max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto px-4 md:px-6 pt-3 pb-6 flex flex-col gap-3">
          <div className="h-[116px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
            <div className="h-[76px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
          </div>
          <div className="h-[168px] rounded-[16px] bg-[#17181A] border border-[#26282C] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user && !isGuest) {
    return (
      <ErrorBoundary resetKey="login" fullScreen>
        <Suspense
          fallback={
            <div
              aria-busy="true"
              aria-label="Loading sign in"
              className="min-h-[100dvh] bg-[#0E0F10] flex items-center justify-center p-4"
            >
              <div className="w-full max-w-sm rounded-[16px] bg-[#17181A] border border-[#26282C] p-6 space-y-4">
                <div className="h-6 w-36 rounded bg-[#26282C] animate-pulse mx-auto" />
                <div className="h-4 w-52 rounded bg-[#26282C] animate-pulse mx-auto" />
                <div className="h-[48px] w-full rounded-[12px] bg-[#26282C] animate-pulse" />
                <div className="h-[48px] w-full rounded-[12px] bg-[#26282C] animate-pulse" />
              </div>
            </div>
          }
        >
          <LoginScreen />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'protocol': return <ProtocolTab onTabChange={navigateToTab} />;
      case 'training': return <TrainingTab />;
      case 'progress': return <ProgressTab onTabChange={navigateToTab} />;
      case 'hall-of-fame': return <HallOfFame />;
      case 'library': return <LibraryTab selectedExerciseId={selectedExerciseId} onSelectExerciseId={handleSelectExerciseId} />;
      case 'foundation': return <FoundationTab />;
      case 'history': return <JournalTab onTabChange={navigateToTab} />;
      default: return <ProtocolTab onTabChange={navigateToTab} />;
    }
  };

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={navigateToTab}
      settingsOpen={showSettings}
      onOpenSettings={handleOpenSettings}
      onCloseSettings={handleCloseSettings}
      onReplaySetup={handleReplaySetup}
      onLocalDataCleared={handleLocalDataCleared}
    >
      <ErrorBoundary resetKey={`${activeTab}-${tabRetryKey}`} onRetry={() => setTabRetryKey(k => k + 1)}>
        <Suspense fallback={<TabLoadingFallback />}>
          <div key={tabRetryKey}>
            {renderTab()}
          </div>
        </Suspense>
      </ErrorBoundary>
      <AnimatePresence>
        {showRestTimer && <RestTimer />}
      </AnimatePresence>
      {showOnboarding && (
        <OnboardingFlow
          isReplay={isReplayOnboarding}
          initialGoal={isReplayOnboarding ? settings?.fitnessGoal ?? null : null}
          initialDays={
            isReplayOnboarding
              ? settings?.targetDaysPerWeek ?? inferDaysFromPlan(getStoredActivePlan())
              : null
          }
          initialBodyWeightKg={isReplayOnboarding ? replayBodyWeightKg : null}
          onSkip={() => handleCloseOnboarding(!isReplayOnboarding)}
          onFinish={() => handleCloseOnboarding(true)}
        />
      )}
    </Layout>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <SettingsProvider>
            <TimerProvider>
              <ThemeProvider>
                <AppContent />
              </ThemeProvider>
            </TimerProvider>
          </SettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
