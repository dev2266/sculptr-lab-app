import React, { createContext, useContext, useState, useEffect } from 'react';
import { dbService } from '../lib/db';
import { UserSettings } from '../types';
import { haptics } from '../lib/haptics';
import { PROTEIN_GRAMS_PER_KG } from '../lib/calculations';

interface SettingsContextType {
  settings: UserSettings | null;
  updateSetting: (key: keyof UserSettings, value: any) => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  refreshSettings: () => Promise<void>;
  resetSettingsLocal: () => void;
  loading: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSettings = async () => {
    try {
      const saved = await dbService.getSettings();
      if (saved) {
        setSettings(saved);
        if (saved.tempoSignature) {
          haptics.setTempoSignature(saved.tempoSignature);
        }
      } else {
        setSettings(null);
      }
    } catch (e) {
      console.error('Failed to refresh settings', e);
    }
  };

  const resetSettingsLocal = () => {
    setSettings(null);
  };

  useEffect(() => {
    let active = true;
    let settled = false;

    const finish = () => {
      if (!active || settled) return;
      settled = true;
      setLoading(false);
    };

    const timeoutId = window.setTimeout(() => {
      if (!active || settled) return;
      console.warn('[SettingsContext] Loading settings timed out; continuing with defaults.');
      finish();
    }, 4000);

    const loadSettings = async () => {
      try {
        const saved = await dbService.getSettings();
        if (!active) return;
        if (saved) {
          setSettings(saved);
          if (saved.tempoSignature) {
            haptics.setTempoSignature(saved.tempoSignature);
          }
        }
      } catch (e) {
        console.error('Failed to load settings', e);
      } finally {
        window.clearTimeout(timeoutId);
        finish();
      }
    };

    loadSettings();

    const handleDataChanged = (event: Event) => {
      const scope = (event as CustomEvent<{ scope?: string }>).detail?.scope;
      if (scope === 'all' || scope === 'settings') {
        refreshSettings();
      }
    };
    window.addEventListener('sculptr-data-changed', handleDataChanged);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      window.removeEventListener('sculptr-data-changed', handleDataChanged);
    };
  }, []);

  const updateSettings = async (patch: Partial<UserSettings>) => {
    try {
      const current = settings || {
        targetProteinPerKg: PROTEIN_GRAMS_PER_KG,
        targetSleepHours: 8,
        isEncrypted: true,
        hasICloudSync: false,
        activeSplit: [],
        customSplits: {}
      };
      const updated = { ...current, ...patch };
      await dbService.saveSettings(updated);
      setSettings(updated);

      if (typeof patch.tempoSignature === 'number') {
        haptics.setTempoSignature(patch.tempoSignature);
      }
    } catch (e) {
      console.error('Failed to update settings', e);
    }
  };

  const updateSetting = async (key: keyof UserSettings, value: any) => {
    await updateSettings({ [key]: value } as Partial<UserSettings>);
  };

  return (
    <SettingsContext.Provider
      value={{ settings, updateSetting, updateSettings, refreshSettings, resetSettingsLocal, loading }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
