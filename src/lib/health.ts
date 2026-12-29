import { Health, type HealthDataType } from '@capgo/capacitor-health';
import { Capacitor } from '@capacitor/core';
import { createLogger } from './logger';

const logger = createLogger('HealthService');

const READ_ONLY_TYPES: HealthDataType[] = ['weight', 'sleep'];
const NOT_ANDROID_ERROR = 'Health Connect is only available on Android devices.';

function hasAllReadPermissions(readAuthorized: HealthDataType[]): boolean {
  return READ_ONLY_TYPES.every((type) => readAuthorized.includes(type));
}

export const healthService = {
  async checkPermissions(): Promise<{ hasAll: boolean; error?: string }> {
    if (Capacitor.getPlatform() !== 'android') {
      logger.warn('Platform mismatch: Health Connect is only available on Android.');
      return { hasAll: false, error: NOT_ANDROID_ERROR };
    }

    try {
      const availability = await Health.isAvailable();
      if (!availability.available) {
        return {
          hasAll: false,
          error: availability.reason || 'Health Connect is not available on this device.',
        };
      }

      logger.info('Checking Health Connect read permissions...');
      const status = await Health.checkAuthorization({
        read: READ_ONLY_TYPES,
        write: [],
      });
      const hasAll = hasAllReadPermissions(status.readAuthorized);
      logger.info(`Permission status: ${hasAll ? 'GRANTED' : 'DENIED'}`);
      return { hasAll };
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logger.error('Permission check failed:', e);

      if (errorMessage.toLowerCase().includes('not installed')) {
        return {
          hasAll: false,
          error: 'Health Connect app is not installed. Please install it from the Play Store.',
        };
      }
      return {
        hasAll: false,
        error: 'Failed to verify Health Connect permissions. Please ensure the app is up to date.',
      };
    }
  },

  async requestPermissions(): Promise<{ hasAll: boolean; error?: string }> {
    if (Capacitor.getPlatform() !== 'android') {
      return { hasAll: false, error: NOT_ANDROID_ERROR };
    }

    try {
      const availability = await Health.isAvailable();
      if (!availability.available) {
        return {
          hasAll: false,
          error: availability.reason || 'Health Connect is not available on this device.',
        };
      }

      logger.info('Requesting Health Connect read-only permissions for weight and sleep...');
      const status = await Health.requestAuthorization({
        read: READ_ONLY_TYPES,
        write: [],
      });
      const hasAll = hasAllReadPermissions(status.readAuthorized);
      logger.info(`User permission response: ${hasAll ? 'GRANTED' : 'DENIED'}`);
      return { hasAll };
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logger.error('Permission request failed:', e);

      if (errorMessage.toLowerCase().includes('cancel')) {
        return { hasAll: false, error: 'Permission request was canceled.' };
      }
      return {
        hasAll: false,
        error: 'An error occurred while requesting Health Connect permissions.',
      };
    }
  },

  async getLatestWeight(): Promise<number | null> {
    if (Capacitor.getPlatform() !== 'android') {
      return null;
    }

    try {
      const endDate = new Date();
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 30);

      logger.sync('WeightRead', 'start');
      const result = await Health.readSamples({
        dataType: 'weight',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 100,
        ascending: false,
      });

      if (result.samples && result.samples.length > 0) {
        const latest = [...result.samples].sort(
          (a, b) => new Date(b.startDate || 0).getTime() - new Date(a.startDate || 0).getTime()
        )[0];
        const weight = typeof latest?.value === 'number' && Number.isFinite(latest.value) && latest.value > 0
          ? latest.value
          : null;
        logger.sync('WeightRead', 'success', { weight });
        return weight;
      }

      logger.sync('WeightRead', 'success', { info: 'No records found' });
      return null;
    } catch (e) {
      logger.sync('WeightRead', 'failure', e);
      return null;
    }
  },

  async getLatestSleep(): Promise<number | null> {
    if (Capacitor.getPlatform() !== 'android') {
      return null;
    }

    try {
      const endDate = new Date();
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 1); // Last 24 hours

      logger.sync('SleepRead', 'start', { startDate: startDate.toISOString() });
      const result = await Health.readSamples({
        dataType: 'sleep',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 100,
        ascending: false,
      });

      if (result.samples && result.samples.length > 0) {
        // On Android, @capgo/capacitor-health returns SleepSessionRecord duration in minutes.
        const totalMinutes = result.samples.reduce((sum, sample) => {
          const mins = typeof sample?.value === 'number' && Number.isFinite(sample.value) && sample.value > 0
            ? sample.value
            : 0;
          return sum + mins;
        }, 0);
        if (totalMinutes <= 0) {
          logger.sync('SleepRead', 'success', { info: 'No positive sleep duration found' });
          return null;
        }
        const hours = totalMinutes / 60;
        logger.sync('SleepRead', 'success', { hours });
        return hours;
      }

      logger.sync('SleepRead', 'success', { info: 'No records found' });
      return null;
    } catch (e) {
      logger.sync('SleepRead', 'failure', e);
      return null;
    }
  },
};
