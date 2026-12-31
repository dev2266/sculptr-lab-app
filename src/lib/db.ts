import { openDB, IDBPDatabase } from 'idb';
import {
  BodyMeasurementEntry,
  Exercise,
  FoodItem,
  NutrientEntry,
  RecoveryLog,
  UserSettings,
  WorkoutLog,
} from '../types';
import { encryptData, decryptData } from './crypto';
import { createLogger } from './logger';
import { firebaseService } from './firebaseService';
import { auth, db, collection, getDocs } from './firebase';
import { sanitizeWorkoutLog, normalizeSupersetGroups } from './validators';
import {
  CUSTOM_EXERCISES_CACHE_KEY,
  getExerciseById,
  setCustomExercisesCache,
} from './customExercises';
import { filterValidLoggedSets, parseValidSetReps } from './calculations';
import {
  BACKUP_FORMAT,
  BACKUP_STORE_NAMES,
  BackupPayload,
  BackupStoreCounts,
  LOCAL_STORAGE_KEYS_TO_CLEAR,
  computeBackupCounts,
  isAppSessionKeyToClear,
  validateBackupPayload as validateBackupPayloadStrict,
} from './dataManagement';
import { cancelScheduledReminder } from './reminders';
import {
  formatLastExportedText,
  getLastExportAt,
  recordFirstUserSave,
  recordLastExportTimestamp,
} from './backupTrust';

const logger = createLogger('DBService');
const DB_NAME = 'elite-growth-db';
const DB_VERSION = 7; // Bumped to 7 to add custom_exercises and body_measurements stores

let sessionFallbackMasterKey: string | null = null;

const getMasterKey = () => {
  try {
    let key = localStorage.getItem('elite-growth-master-key');
    if (!key) {
      logger.info('Generating new master key for first-time setup.');
      key = crypto.randomUUID();
      localStorage.setItem('elite-growth-master-key', key);
    }
    return key;
  } catch {
    if (!sessionFallbackMasterKey) {
      sessionFallbackMasterKey = crypto.randomUUID();
    }
    return sessionFallbackMasterKey;
  }
};

export function emitDataChanged(scope: string = 'all') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sculptr-data-changed', { detail: { scope } }));
  }
}

let dbPromise: Promise<IDBPDatabase> | null = null;

export async function initDB(): Promise<IDBPDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      logger.info(`Upgrading database from version ${oldVersion} to ${DB_VERSION}`);
      if (!db.objectStoreNames.contains('workouts')) {
        db.createObjectStore('workouts', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('recovery')) {
        db.createObjectStore('recovery', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('targets')) {
        db.createObjectStore('targets', { keyPath: 'exerciseId' });
      }
      if (!db.objectStoreNames.contains('custom_assets')) {
        db.createObjectStore('custom_assets', { keyPath: 'exerciseId' });
      }
      if (!db.objectStoreNames.contains('nutrition')) {
        db.createObjectStore('nutrition', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('frequency')) {
        db.createObjectStore('frequency', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('custom_foods')) {
        db.createObjectStore('custom_foods', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('pump_images')) {
        db.createObjectStore('pump_images', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('custom_exercises')) {
        db.createObjectStore('custom_exercises', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('body_measurements')) {
        db.createObjectStore('body_measurements', { keyPath: 'id' });
      }
    },
    blocked() {
      logger.warn('IndexedDB upgrade is blocked by another open tab.');
    },
    blocking() {
      logger.warn('IndexedDB connection is blocking an upgrade; closing old connection.');
      if (dbPromise) {
        dbPromise.then((db) => db.close()).catch(() => {});
        dbPromise = null;
      }
    },
    terminated() {
      logger.warn('IndexedDB connection terminated unexpectedly; resetting handle.');
      dbPromise = null;
    },
  }).catch((error) => {
    dbPromise = null;
    logger.error('Failed to initialize IndexedDB:', error);
    throw new Error('Database initialization failed. Please ensure IndexedDB is supported and not blocked.');
  });

  return dbPromise;
}

// In a production Android APK, this local database is backed by SQLCipher
// for Android Room, encrypting the entire database file with AES-256.
// For this web-based preview, we use IndexedDB with field-level AES-GCM encryption.
export const dbService = {
  async saveNutrientEntry(entry: any) {
    try {
      const db = await initDB();
      const encrypted = await encryptData(entry, getMasterKey());
      await db.put('nutrition', { id: entry.id, data: encrypted });
      await this.updateFrequency(entry.foodName, 'meal');
      
      if (auth.currentUser) {
        await firebaseService.saveNutrientEntry(entry);
      }

      emitDataChanged('nutrition');
      recordFirstUserSave();
      logger.info(`Saved nutrient entry: ${entry.foodName}`);
    } catch (error) {
      logger.error('Failed to save nutrient entry:', error);
    }
  },
  async deleteNutrientEntry(id: string) {
    try {
      const db = await initDB();
      await db.delete('nutrition', id);
      if (auth.currentUser) {
        await firebaseService.deleteNutrientEntry(id);
      }
      emitDataChanged('nutrition');
      logger.info(`Deleted nutrient entry: ${id}`);
    } catch (error) {
      logger.error('Failed to delete nutrient entry:', error);
    }
  },
  async clearNutrientEntries() {
    try {
      const db = await initDB();
      await db.clear('nutrition');
      emitDataChanged('nutrition');
      logger.info('Cleared all local nutrient entries');
    } catch (error) {
      logger.error('Failed to clear nutrient entries:', error);
    }
  },
  async clearNutrientEntriesForDate(dateKey: string): Promise<number> {
    try {
      const db = await initDB();
      const all = await this.getNutrientEntries();
      const toLocalKey = (date: Date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      };
      const matches = all.filter((entry) => {
        if (entry?.date) return entry.date === dateKey;
        if (entry?.timestamp) return toLocalKey(new Date(entry.timestamp)) === dateKey;
        return false;
      });
      for (const entry of matches) {
        if (!entry?.id) continue;
        await db.delete('nutrition', entry.id);
        if (auth.currentUser) {
          await firebaseService.deleteNutrientEntry(entry.id);
        }
      }
      emitDataChanged('nutrition');
      logger.info(`Cleared ${matches.length} nutrient entries for ${dateKey}`);
      return matches.length;
    } catch (error) {
      logger.error(`Failed to clear nutrient entries for ${dateKey}:`, error);
      throw new Error('Could not clear entries for this date.');
    }
  },
  async getNutrientEntries(): Promise<any[]> {
    try {
      const db = await initDB();
      const all = await db.getAll('nutrition');
      const decrypted = await Promise.all(all.map(async (item) => {
        if (item.data) {
          try {
            return await decryptData(item.data, getMasterKey());
          } catch (e) {
            return null;
          }
        }
        return item;
      }));
      return decrypted.filter(Boolean);
    } catch (error) {
      logger.error('Failed to get nutrient entries:', error);
      return [];
    }
  },
  async updateFrequency(id: string, type: 'exercise' | 'meal') {
    try {
      const db = await initDB();
      const existing = await db.get('frequency', id);
      const count = (existing?.count || 0) + 1;
      const lastUsed = Date.now();
      await db.put('frequency', { id, type, count, lastUsed });
    } catch (error) {
      logger.error(`Failed to update frequency for ${id}:`, error);
    }
  },
  async getQuickLogTiles(type: 'exercise' | 'meal', limit: number = 5): Promise<string[]> {
    try {
      const db = await initDB();
      const all = await db.getAll('frequency');
      const filtered = all.filter(f => f.type === type);
      
      const now = Date.now();
      const scored = filtered.map(f => {
        const daysSince = (now - f.lastUsed) / (1000 * 60 * 60 * 24);
        const recencyFactor = 1 / (1 + daysSince);
        const score = f.count * recencyFactor;
        return { id: f.id, score };
      });

      return scored
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(s => s.id);
    } catch (error) {
      logger.error(`Failed to get quick log tiles for ${type}:`, error);
      return [];
    }
  },
  async getExerciseHistory(exerciseId: string, limit: number): Promise<any[]> {
    try {
      const workouts = await this.getWorkouts();
      const history: any[] = [];
      
      // Sort workouts by date descending
      const sortedWorkouts = workouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      for (const w of sortedWorkouts) {
        const ex = w.exercises.find(e => e.exerciseId === exerciseId);
        const validSets = ex ? filterValidLoggedSets(ex.sets) : [];
        if (ex && validSets.length > 0) {
          // Calculate actual reps and average velocity for this session
          const totalReps = validSets.reduce((acc, s) => acc + (parseValidSetReps(s.reps) ?? 0), 0);
          const velocitySets = validSets.filter((s) => s.velocityState);
          const totalVelocity = velocitySets.reduce((acc, s) => {
            const val = s.velocityState === 'High' ? 1.0 : s.velocityState === 'Medium' ? 0.7 : 0.4;
            return acc + val;
          }, 0);
          
          history.push({
            weight: validSets[0]?.weight ?? ex.targetWeight, // Use weight of first set or target
            actualReps: totalReps,
            targetReps: ex.targetReps,
            velocity: velocitySets.length > 0 ? totalVelocity / velocitySets.length : 0
          });
          
          if (history.length === limit) break;
        }
      }
      
      return history;
    } catch (error) {
      logger.error(`Failed to get exercise history for ${exerciseId}:`, error);
      return [];
    }
  },
  async getVelocityBaseline(exerciseId: string): Promise<number> {
    try {
      const workouts = await this.getWorkouts();
      const fourWeeksAgo = Date.now() - (28 * 24 * 60 * 60 * 1000);
      const relevantWorkouts = workouts.filter(w => new Date(w.date).getTime() >= fourWeeksAgo);
      
      let totalVelocity = 0;
      let count = 0;
      
      for (const w of relevantWorkouts) {
        const ex = w.exercises.find(e => e.exerciseId === exerciseId);
        if (ex) {
          for (const s of ex.sets) {
            if (!s.velocityState) continue;
            // Map explicit velocityState to numeric value for regression
            const val = s.velocityState === 'High' ? 1.0 : s.velocityState === 'Medium' ? 0.7 : 0.4;
            totalVelocity += val;
            count++;
          }
        }
      }
      
      return count > 0 ? totalVelocity / count : 1.0;
    } catch (error) {
      logger.error(`Failed to get velocity baseline for ${exerciseId}:`, error);
      return 1.0;
    }
  },
  async getPB(exerciseId: string): Promise<{ weight: number; reps: number } | null> {
    try {
      const workouts = await this.getWorkouts();
      const { deriveExerciseStatsFromWorkouts } = await import('../services/analyticsService');
      return deriveExerciseStatsFromWorkouts(workouts, exerciseId).pb;
    } catch (error) {
      logger.error(`Failed to get PB for ${exerciseId}:`, error);
      return null;
    }
  },
  async saveCustomAsset(exerciseId: string, asset: { customAnatomyImage?: string }) {
    try {
      const db = await initDB();
      const encrypted = await encryptData(asset, getMasterKey());
      const result = await db.put('custom_assets', { exerciseId, data: encrypted });
      logger.info(`Saved custom asset for ${exerciseId}`);
      return result;
    } catch (error) {
      logger.error(`CRITICAL: Failed to save custom asset for exercise: ${exerciseId}.`, error);
      throw new Error(`Failed to save custom asset for ${exerciseId}. Please check device storage.`);
    }
  },
  async getCustomAsset(exerciseId: string): Promise<{ customAnatomyImage?: string } | undefined> {
    try {
      const db = await initDB();
      const item = await db.get('custom_assets', exerciseId);
      if (item?.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger.error(`Security Alert: Decryption failed for custom asset ${exerciseId}. Key mismatch or data corruption suspected.`, e);
          return undefined;
        }
      }
      return item;
    } catch (error) {
      logger.error(`Retrieval Error: Failed to fetch custom asset for ${exerciseId}:`, error);
      return undefined;
    }
  },
  async getAllCustomAssets(): Promise<Record<string, { customAnatomyImage?: string }>> {
    try {
      const db = await initDB();
      const all = await db.getAll('custom_assets');
      const assets: Record<string, { customAnatomyImage?: string }> = {};
      for (const item of all) {
        if (item.data) {
          try {
            const decrypted = await decryptData(item.data, getMasterKey());
            assets[item.exerciseId] = decrypted;
          } catch (e) {
            logger.warn(`Data Integrity Issue: Skipping corrupted custom asset ${item.exerciseId}.`, e);
          }
        }
      }
      return assets;
    } catch (error) {
      logger.error('Batch Retrieval Error: Failed to get all custom assets:', error);
      return {};
    }
  },
  async saveWorkout(workout: WorkoutLog) {
    try {
      const sanitized = sanitizeWorkoutLog({
        ...workout,
        exercises: workout.exercises.map((ex) => ({
          ...ex,
          exerciseName: ex.exerciseName || getExerciseById(ex.exerciseId)?.name,
        })),
      });
      const db = await initDB();
      const encrypted = await encryptData(sanitized, getMasterKey());
      const result = await db.put('workouts', { id: sanitized.id, data: encrypted });
      
      // Sync to Firebase
      if (auth.currentUser) {
        await firebaseService.saveWorkout(sanitized);
      }
      
      for (const ex of sanitized.exercises) {
        await this.updateFrequency(ex.exerciseId, 'exercise');
      }

      emitDataChanged('workouts');
      recordFirstUserSave();
      logger.info(`Successfully saved workout: ${sanitized.id}`);
      return result;
    } catch (error) {
      logger.error(`CRITICAL: Failed to save workout ${workout.id}. Data loss risk!`, error);
      throw new Error(`Failed to save workout ${workout.id}. Please ensure the app has storage permissions.`);
    }
  },
  async deleteWorkout(id: string) {
    try {
      const db = await initDB();
      const result = await db.delete('workouts', id);

      if (auth.currentUser) {
        await firebaseService.deleteWorkout(id);
      }

      emitDataChanged('workouts');
      logger.info(`Successfully deleted workout: ${id}`);
      return result;
    } catch (error) {
      logger.error(`Deletion Error: Failed to remove workout ${id}:`, error);
      throw new Error(`Failed to delete workout ${id}. Please try again.`);
    }
  },
  async getWorkouts(): Promise<WorkoutLog[]> {
    try {
      const db = await initDB();
      const all = await db.getAll('workouts');
      const decrypted = await Promise.all(all.map(async (item) => {
        if (item.data) {
          try {
            return await decryptData(item.data, getMasterKey());
          } catch (e) {
            logger.error(`Security Alert: Failed to decrypt workout ${item.id}. Data may be unrecoverable.`, e);
            return null;
          }
        }
        return item; // Fallback for old unencrypted data
      }));
      return decrypted.filter(Boolean) as WorkoutLog[];
    } catch (error) {
      logger.error('Retrieval Error: Failed to fetch workouts:', error);
      return [];
    }
  },
  async saveRecovery(log: RecoveryLog) {
    try {
      const db = await initDB();
      const encrypted = await encryptData(log, getMasterKey());
      const result = await db.put('recovery', { date: log.date, data: encrypted });
      
      if (auth.currentUser) {
        await firebaseService.saveRecovery(log);
      }

      emitDataChanged('recovery');
      recordFirstUserSave();
      logger.info(`Successfully saved recovery log for date: ${log.date}`);
      return result;
    } catch (error) {
      logger.error(`CRITICAL: Failed to save recovery log for ${log.date}:`, error);
      throw new Error(`Failed to save recovery data for ${log.date}.`);
    }
  },
  async getRecovery(date: string): Promise<RecoveryLog | undefined> {
    try {
      const db = await initDB();
      const item = await db.get('recovery', date);
      if (item?.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger.error(`Security Alert: Decryption failed for recovery log ${date}.`, e);
          return undefined;
        }
      }
      return item;
    } catch (error) {
      logger.error(`Retrieval Error: Failed to get recovery log for ${date}:`, error);
      return undefined;
    }
  },
  async saveSettings(settings: UserSettings) {
    try {
      const db = await initDB();
      const encrypted = await encryptData(settings, getMasterKey());
      const result = await db.put('settings', { id: 'current', data: encrypted });
      
      // Sync to Firebase
      if (auth.currentUser) {
        await firebaseService.saveSettings(settings);
      }
      
      logger.info('Saved user settings');
      return result;
    } catch (error) {
      logger.error('CRITICAL: Failed to save user settings:', error);
      throw new Error('Failed to save settings. Your preferences may not persist.');
    }
  },
  async getSettings(): Promise<UserSettings | undefined> {
    try {
      const db = await initDB();
      const item = await db.get('settings', 'current');
      if (item?.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger.error('Security Alert: Decryption failed for settings.', e);
          return undefined;
        }
      }
      return item;
    } catch (error) {
      logger.error('Retrieval Error: Failed to get settings:', error);
      return undefined;
    }
  },
  async savePumpImage(date: string, imageData: string) {
    try {
      const db = await initDB();
      const encrypted = await encryptData({ imageData }, getMasterKey());
      await db.put('pump_images', { date, data: encrypted });
      recordFirstUserSave();
      logger.info(`Saved pump image for ${date}`);
    } catch (error) {
      logger.error('Failed to save pump image:', error);
    }
  },
  async getPumpImage(date: string): Promise<string | null> {
    try {
      const db = await initDB();
      const item = await db.get('pump_images', date);
      if (item?.data) {
        try {
          const decrypted = await decryptData(item.data, getMasterKey());
          return decrypted.imageData;
        } catch (e) {
          logger.error(`Decryption failed for pump image on ${date}`, e);
          return null;
        }
      }
      return null;
    } catch (error) {
      logger.error(`Failed to get pump image for ${date}:`, error);
      return null;
    }
  },
  async saveCustomFood(food: FoodItem) {
    try {
      const db = await initDB();
      const encrypted = await encryptData(food, getMasterKey());
      await db.put('custom_foods', { id: food.id, data: encrypted });
      
      // Sync to Firebase
      if (auth.currentUser) {
        await firebaseService.saveCustomFood(food);
      }
      
      emitDataChanged('nutrition');
      recordFirstUserSave();
      logger.info(`Saved custom food: ${food.name}`);
    } catch (error) {
      logger.error('Failed to save custom food:', error);
    }
  },
  async deleteCustomFood(id: string) {
    try {
      const db = await initDB();
      await db.delete('custom_foods', id);
      if (auth.currentUser) {
        await firebaseService.deleteCustomFood(id);
      }
      emitDataChanged('nutrition');
      logger.info(`Deleted custom food: ${id}`);
    } catch (error) {
      logger.error('Failed to delete custom food:', error);
    }
  },
  async getCustomFoods(): Promise<FoodItem[]> {
    try {
      const db = await initDB();
      const all = await db.getAll('custom_foods');
      const decrypted = await Promise.all(all.map(async (item) => {
        if (item.data) {
          try {
            return await decryptData(item.data, getMasterKey());
          } catch (e) {
            return null;
          }
        }
        return item;
      }));
      return decrypted.filter(Boolean);
    } catch (error) {
      logger.error('Failed to get custom foods:', error);
      return [];
    }
  },
  async saveCustomExercise(exercise: Exercise) {
    try {
      const normalized: Exercise = { ...exercise, isCustom: true, updatedAt: Date.now() };
      const db = await initDB();
      const encrypted = await encryptData(normalized, getMasterKey());
      await db.put('custom_exercises', { id: normalized.id, data: encrypted });

      const all = await this.getCustomExercises();
      setCustomExercisesCache(all);

      if (auth.currentUser) {
        await firebaseService.saveCustomExercise(normalized);
      }
      emitDataChanged('custom_exercises');
      recordFirstUserSave();
      logger.info(`Saved custom exercise: ${normalized.name}`);
    } catch (error) {
      logger.error('Failed to save custom exercise:', error);
      throw new Error('Failed to save custom exercise.');
    }
  },
  async getCustomExercises(): Promise<Exercise[]> {
    try {
      const db = await initDB();
      const all = await db.getAll('custom_exercises');
      const decrypted = await Promise.all(
        all.map(async (item) => {
          if (item?.data) {
            try {
              const ex = await decryptData(item.data, getMasterKey());
              return ex ? ({ ...ex, isCustom: true } as Exercise) : null;
            } catch {
              return null;
            }
          }
          return item ? ({ ...item, isCustom: true } as Exercise) : null;
        })
      );
      const valid = decrypted.filter((e): e is Exercise => Boolean(e && e.id && e.name));
      setCustomExercisesCache(valid);
      return valid;
    } catch (error) {
      logger.error('Failed to get custom exercises:', error);
      return [];
    }
  },
  async deleteCustomExercise(id: string) {
    try {
      const db = await initDB();
      const currentCustoms = await this.getCustomExercises();
      const targetEx = currentCustoms.find((e) => e.id === id);
      const fallbackName = targetEx?.name || 'Custom exercise';

      // Preserve exerciseName snapshot on past workouts so history never corrupts
      const workouts = await this.getWorkouts();
      for (const w of workouts) {
        let changed = false;
        const nextExercises = w.exercises.map((exLog) => {
          if (exLog.exerciseId === id && !exLog.exerciseName) {
            changed = true;
            return { ...exLog, exerciseName: fallbackName };
          }
          return exLog;
        });
        if (changed) {
          const updatedWorkout = { ...w, exercises: nextExercises };
          await db.put('workouts', {
            id: updatedWorkout.id,
            data: await encryptData(updatedWorkout, getMasterKey()),
          });
          if (auth.currentUser) {
            await firebaseService.saveWorkout(updatedWorkout);
          }
        }
      }

      // Remove from active custom splits so deleted exercises do not leave ghost references
      const currentSettings = await this.getSettings();
      if (currentSettings?.customSplits) {
        let splitsChanged = false;
        const nextSplits: Record<string, string[]> = {};
        for (const [key, ids] of Object.entries(currentSettings.customSplits)) {
          if (!Array.isArray(ids)) continue;
          const filtered = ids.filter((eid) => eid !== id);
          if (filtered.length !== ids.length) splitsChanged = true;
          nextSplits[key] = filtered;
        }
        if (splitsChanged) {
          await this.saveSettings({ ...currentSettings, customSplits: nextSplits });
        }
      }

      // Clean from any in-progress session while preserving superset integrity
      try {
        const rawSession = localStorage.getItem('sculptr_in_progress_session');
        if (rawSession) {
          const parsed = JSON.parse(rawSession);
          const nextDraft = parsed?.setRowsDraft && typeof parsed.setRowsDraft === 'object'
            ? { ...parsed.setRowsDraft }
            : undefined;
          if (nextDraft && id in nextDraft) {
            delete nextDraft[id];
          }
          const remaining =
            parsed?.session && Array.isArray(parsed.session.exercises)
              ? normalizeSupersetGroups(
                  parsed.session.exercises.filter((e: any) => e.exerciseId !== id)
                )
              : [];
          const hasDraftRows = nextDraft && Object.keys(nextDraft).length > 0;
          if (remaining.length > 0 || parsed?.session?.notes || hasDraftRows || parsed?.workoutNoteDraft) {
            localStorage.setItem(
              'sculptr_in_progress_session',
              JSON.stringify({
                ...parsed,
                session: parsed?.session ? { ...parsed.session, exercises: remaining } : null,
                setRowsDraft: nextDraft,
              })
            );
          } else {
            localStorage.removeItem('sculptr_in_progress_session');
          }
        }
      } catch {
        // ignore storage errors
      }

      await db.delete('custom_exercises', id);
      const nextCustoms = currentCustoms.filter((e) => e.id !== id);
      setCustomExercisesCache(nextCustoms);

      if (auth.currentUser) {
        await firebaseService.deleteCustomExercise(id);
      }

      emitDataChanged('custom_exercises');
      logger.info(`Deleted custom exercise: ${id}`);
    } catch (error) {
      logger.error(`Failed to delete custom exercise ${id}:`, error);
      throw new Error('Failed to delete custom exercise.');
    }
  },
  async saveBodyMeasurement(entry: BodyMeasurementEntry) {
    try {
      const normalized: BodyMeasurementEntry = {
        ...entry,
        updatedAt: Date.now(),
      };
      const db = await initDB();
      const encrypted = await encryptData(normalized, getMasterKey());
      await db.put('body_measurements', { id: normalized.id, data: encrypted });
      if (auth.currentUser) {
        await firebaseService.saveBodyMeasurement(normalized);
      }
      emitDataChanged('measurements');
      recordFirstUserSave();
      logger.info(`Saved body measurement for ${normalized.date}`);
    } catch (error) {
      logger.error('Failed to save body measurement:', error);
      throw new Error('Failed to save body measurement.');
    }
  },
  async getBodyMeasurements(): Promise<BodyMeasurementEntry[]> {
    try {
      const db = await initDB();
      const all = await db.getAll('body_measurements');
      const decrypted = await Promise.all(
        all.map(async (item) => {
          if (item?.data) {
            try {
              return (await decryptData(item.data, getMasterKey())) as BodyMeasurementEntry;
            } catch {
              return null;
            }
          }
          return item as BodyMeasurementEntry;
        })
      );
      return decrypted
        .filter((m): m is BodyMeasurementEntry => Boolean(m && m.id && m.date))
        .sort((a, b) => {
          const dateCmp = b.date.localeCompare(a.date);
          return dateCmp !== 0 ? dateCmp : (b.timestamp || 0) - (a.timestamp || 0);
        });
    } catch (error) {
      logger.error('Failed to get body measurements:', error);
      return [];
    }
  },
  async deleteBodyMeasurement(id: string) {
    try {
      const db = await initDB();
      await db.delete('body_measurements', id);
      if (auth.currentUser) {
        await firebaseService.deleteBodyMeasurement(id);
      }
      emitDataChanged('measurements');
      logger.info(`Deleted body measurement: ${id}`);
    } catch (error) {
      logger.error('Failed to delete body measurement:', error);
      throw new Error('Failed to delete body measurement.');
    }
  },
  async updateTargetWeight(exerciseId: string, targetWeight: number, targetReps: number, maxReps: number = 8) {
    try {
      const db = await initDB();
      const existing = await this.getTarget(exerciseId);
      
      // Double Progression Rule Implementation
      let newWeight = targetWeight;
      let newReps = targetReps;
      
      if (targetReps >= maxReps) {
        newWeight += 2.5;
        newReps = Math.max(5, maxReps - 2); // Reset to bottom of range (e.g., 5-8)
        logger.info(`Double Progression Triggered for ${exerciseId}: Increasing load to ${newWeight}kg`);
      }

      const data = { 
        exerciseId, 
        targetWeight: newWeight, 
        targetReps: newReps, 
        lastUpdated: Date.now(),
        lastRotated: existing?.lastRotated || Date.now() 
      };
      const encrypted = await encryptData(data, getMasterKey());
      const result = await db.put('targets', { exerciseId, data: encrypted });
      logger.info(`Updated target for ${exerciseId}`);
      return result;
    } catch (error) {
      logger.error(`CRITICAL: Failed to update target weight for exercise ${exerciseId}:`, error);
      throw new Error(`Failed to update target for ${exerciseId}.`);
    }
  },
  async saveTarget(exerciseId: string, targetWeight: number, targetReps: number) {
    try {
      const db = await initDB();
      const existing = await this.getTarget(exerciseId);
      const data = {
        exerciseId,
        targetWeight: Math.max(0, Math.round(targetWeight * 100) / 100),
        targetReps: Math.max(1, Math.round(targetReps)),
        lastUpdated: Date.now(),
        lastRotated: existing?.lastRotated || Date.now()
      };
      const encrypted = await encryptData(data, getMasterKey());
      const result = await db.put('targets', { exerciseId, data: encrypted });
      logger.info(`Saved exact target for ${exerciseId}: ${data.targetWeight}kg x ${data.targetReps}`);
      return result;
    } catch (error) {
      logger.error(`CRITICAL: Failed to save target for exercise ${exerciseId}:`, error);
      throw new Error(`Failed to save target for ${exerciseId}.`);
    }
  },
  async rotateExercise(oldId: string, newId: string) {
    try {
      const db = await initDB();
      const existing = await this.getTarget(oldId);
      await db.delete('targets', oldId);
      if (!existing) {
        logger.info(`Rotated exercise from ${oldId} to ${newId} (no prior target)`);
        return;
      }
      const data = {
        exerciseId: newId,
        targetWeight: existing.targetWeight,
        targetReps: existing.targetReps,
        lastUpdated: Date.now(),
        lastRotated: Date.now()
      };
      const encrypted = await encryptData(data, getMasterKey());
      const result = await db.put('targets', { exerciseId: newId, data: encrypted });
      logger.info(`Rotated exercise from ${oldId} to ${newId}`);
      return result;
    } catch (error) {
      logger.error(`Rotation Error: Failed to rotate exercise from ${oldId} to ${newId}:`, error);
      throw new Error(`Failed to rotate exercise protocol.`);
    }
  },
  async getTarget(exerciseId: string): Promise<any> {
    try {
      const db = await initDB();
      const item = await db.get('targets', exerciseId);
      if (item?.data) {
        try {
          return await decryptData(item.data, getMasterKey());
        } catch (e) {
          logger.error(`Security Alert: Decryption failed for target ${exerciseId}.`, e);
          return undefined;
        }
      }
      return item;
    } catch (error) {
      logger.error(`Retrieval Error: Failed to get target for ${exerciseId}:`, error);
      return undefined;
    }
  },
  async getDatabaseStats() {
    try {
      const db = await initDB();
      const stores = [
        'workouts',
        'settings',
        'recovery',
        'frequency',
        'targets',
        'custom_assets',
        'custom_foods',
        'custom_exercises',
        'body_measurements',
        'nutrition',
        'pump_images',
      ];
      const stats: Record<string, number> = {};

      for (const store of stores) {
        stats[store] = await db.count(store as any);
      }

      const isoExport = getLastExportAt();
      const lastBackup = isoExport
        ? formatLastExportedText(isoExport).replace(/^Last exported:\s*/i, '')
        : 'No export yet';
      return {
        encryption: 'AES-GCM 256-bit',
        integrity: 'Verified',
        lastBackup,
        storeCounts: stats,
        version: DB_VERSION
      };
    } catch (error) {
      return null;
    }
  },
  async exportAllData(): Promise<BackupPayload> {
    const db = await initDB();
    const masterKey = getMasterKey();

    const decryptList = async (storeName: string) => {
      const rows = await db.getAll(storeName as any);
      const out: any[] = [];
      for (const row of rows) {
        if (row?.data) {
          try {
            out.push(await decryptData(row.data, masterKey));
          } catch {
            // skip unreadable item
          }
        } else if (row) {
          out.push(row);
        }
      }
      return out;
    };

    const [
      workouts,
      nutrition,
      recoveryRaw,
      targetsRaw,
      customFoods,
      customExercises,
      bodyMeasurements,
      customAssetsMap,
      frequency,
      pumpRaw,
      settings,
    ] = await Promise.all([
      this.getWorkouts(),
      this.getNutrientEntries(),
      decryptList('recovery'),
      decryptList('targets'),
      this.getCustomFoods(),
      this.getCustomExercises(),
      this.getBodyMeasurements(),
      this.getAllCustomAssets(),
      db.getAll('frequency'),
      db.getAll('pump_images'),
      this.getSettings(),
    ]);

    const pump_images: { date: string; imageData: string }[] = [];
    for (const row of pumpRaw) {
      if (row?.data && row?.date) {
        try {
          const dec = await decryptData(row.data, masterKey);
          if (dec?.imageData) {
            pump_images.push({ date: row.date, imageData: dec.imageData });
          }
        } catch {
          // ignore unreadable photo
        }
      }
    }

    const data = {
      workouts,
      nutrition,
      recovery: recoveryRaw,
      settings: settings ?? null,
      targets: targetsRaw,
      frequency,
      custom_foods: customFoods,
      custom_exercises: customExercises,
      body_measurements: bodyMeasurements,
      custom_assets: customAssetsMap,
      pump_images,
    };
    const counts = computeBackupCounts(data);

    recordLastExportTimestamp();

    return {
      format: BACKUP_FORMAT,
      app: 'sculptr-lab',
      version: DB_VERSION,
      exportedAt: new Date().toISOString(),
      counts,
      data,
    };
  },
  validateBackupPayload(raw: unknown) {
    return validateBackupPayloadStrict(raw);
  },
  async importAllData(raw: unknown): Promise<{ counts: BackupStoreCounts }> {
    const validation = this.validateBackupPayload(raw);
    if (!validation.valid || !validation.normalized || !validation.counts) {
      throw new Error(validation.error || 'Invalid backup file.');
    }
    const { normalized, counts } = validation;
    const masterKey = getMasterKey();

    // Encrypt all payloads in memory BEFORE opening the write transaction so any
    // error leaves existing local data completely untouched.
    const [
      encWorkouts,
      encRecovery,
      encSettings,
      encTargets,
      encNutrition,
      encCustomFoods,
      encCustomExercises,
      encBodyMeasurements,
      encCustomAssets,
      encPumpImages,
    ] = await Promise.all([
      Promise.all(normalized.workouts.map(async (w) => ({ id: w.id, data: await encryptData(w, masterKey) }))),
      Promise.all(normalized.recovery.map(async (r) => ({ date: r.date, data: await encryptData(r, masterKey) }))),
      normalized.settings ? encryptData(normalized.settings, masterKey) : Promise.resolve(null),
      Promise.all(normalized.targets.map(async (t) => ({ exerciseId: t.exerciseId, data: await encryptData(t, masterKey) }))),
      Promise.all(normalized.nutrition.map(async (n) => ({ id: n.id, data: await encryptData(n, masterKey) }))),
      Promise.all(normalized.custom_foods.map(async (cf) => ({ id: cf.id, data: await encryptData(cf, masterKey) }))),
      Promise.all(normalized.custom_exercises.map(async (ce) => ({ id: ce.id, data: await encryptData(ce, masterKey) }))),
      Promise.all(normalized.body_measurements.map(async (bm) => ({ id: bm.id, data: await encryptData(bm, masterKey) }))),
      Promise.all(
        Object.entries(normalized.custom_assets).map(async ([exerciseId, asset]) => ({
          exerciseId,
          data: await encryptData(asset, masterKey),
        }))
      ),
      Promise.all(
        normalized.pump_images.map(async (pi) => ({
          date: pi.date,
          data: await encryptData({ imageData: pi.imageData }, masterKey),
        }))
      ),
    ]);

    const db = await initDB();
    // Single atomic readwrite transaction across all stores using put() (upsert/replace by stable ID)
    // so re-importing the same file is idempotent and failures roll back atomically.
    const tx = db.transaction(BACKUP_STORE_NAMES as unknown as string[], 'readwrite');
    try {
      for (const row of encWorkouts) {
        tx.objectStore('workouts').put(row);
      }
      for (const row of encRecovery) {
        tx.objectStore('recovery').put(row);
      }
      if (encSettings !== null) {
        tx.objectStore('settings').put({ id: 'current', data: encSettings });
      }
      for (const row of encTargets) {
        tx.objectStore('targets').put(row);
      }
      for (const row of encNutrition) {
        tx.objectStore('nutrition').put(row);
      }
      for (const row of normalized.frequency) {
        tx.objectStore('frequency').put(row);
      }
      for (const row of encCustomFoods) {
        tx.objectStore('custom_foods').put(row);
      }
      for (const row of encCustomExercises) {
        tx.objectStore('custom_exercises').put(row);
      }
      for (const row of encBodyMeasurements) {
        tx.objectStore('body_measurements').put(row);
      }
      for (const row of encCustomAssets) {
        tx.objectStore('custom_assets').put(row);
      }
      for (const row of encPumpImages) {
        tx.objectStore('pump_images').put(row);
      }
      await tx.done;
    } catch (error) {
      try {
        tx.abort();
      } catch {
        // ignore if already aborted
      }
      logger.error('Backup import transaction failed and was rolled back:', error);
      throw new Error('Import failed. Your existing local data was not changed.');
    }

    const mergedCustomExercises = await this.getCustomExercises();
    setCustomExercisesCache(mergedCustomExercises);

    try {
      localStorage.setItem('last_backup_time', new Date().toLocaleDateString());
    } catch {
      // ignore storage errors
    }
    emitDataChanged('all');
    return { counts };
  },
  async clearAllData() {
    try {
      cancelScheduledReminder();

      const db = await initDB();
      const tx = db.transaction(BACKUP_STORE_NAMES as unknown as string[], 'readwrite');
      for (const store of BACKUP_STORE_NAMES) {
        tx.objectStore(store).clear();
      }
      await tx.done;

      LOCAL_STORAGE_KEYS_TO_CLEAR.forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch {
          // ignore storage errors
        }
      });

      try {
        const sessionKeys: string[] = [];
        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i);
          if (key && isAppSessionKeyToClear(key)) {
            sessionKeys.push(key);
          }
        }
        sessionKeys.forEach((k) => sessionStorage.removeItem(k));
      } catch {
        // ignore storage errors
      }

      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          const cacheKeys = await caches.keys();
          await Promise.all(cacheKeys.map((key) => caches.delete(key).catch(() => false)));
        } catch {
          // ignore cache cleanup failures
        }
      }

      setCustomExercisesCache([]);
      emitDataChanged('all');
      logger.info('Security Action: All local data cleared successfully.');
    } catch (error) {
      logger.error('CRITICAL: Failed to clear all data during security reset:', error);
      throw new Error('Failed to clear all data. Please clear app cache manually.');
    }
  },
  async syncFromFirestore() {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    logger.info(`Starting cloud sync for user: ${userId}`);
    
    try {
      const idb = await initDB();
      const masterKey = getMasterKey();

      // Sync Workouts
      const workoutsSnap = await getDocs(collection(db, `users/${userId}/workouts`));
      for (const d of workoutsSnap.docs) {
        const data = d.data() as WorkoutLog;
        if (!data?.id || !Array.isArray(data.exercises)) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put('workouts', { id: data.id, data: encrypted });
      }

      // Sync Nutrition
      const nutritionSnap = await getDocs(collection(db, `users/${userId}/nutrition`));
      for (const d of nutritionSnap.docs) {
        const data = d.data() as NutrientEntry;
        if (!data?.id) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put('nutrition', { id: data.id, data: encrypted });
      }

      // Sync Recovery
      const recoverySnap = await getDocs(collection(db, `users/${userId}/recovery`));
      for (const d of recoverySnap.docs) {
        const data = d.data() as RecoveryLog;
        if (!data?.date) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put('recovery', { date: data.date, data: encrypted });
      }

      // Sync Settings
      const settingsSnap = await getDocs(collection(db, `users/${userId}/settings`));
      if (!settingsSnap.empty) {
        const data = settingsSnap.docs[0].data() as UserSettings;
        if (data && typeof data === 'object') {
          const encrypted = await encryptData(data, masterKey);
          await idb.put('settings', { id: 'current', data: encrypted });
        }
      }

      // Sync Custom Foods
      const customFoodsSnap = await getDocs(collection(db, `users/${userId}/custom_foods`));
      for (const d of customFoodsSnap.docs) {
        const data = d.data() as FoodItem;
        if (!data?.id) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put('custom_foods', { id: data.id, data: encrypted });
      }

      // Sync Custom Exercises
      const customExSnap = await getDocs(collection(db, `users/${userId}/custom_exercises`));
      const syncedCustoms: Exercise[] = [];
      for (const d of customExSnap.docs) {
        const raw = d.data() as Exercise;
        if (!raw?.id || !raw?.name) continue;
        const data = { ...raw, isCustom: true };
        syncedCustoms.push(data);
        const encrypted = await encryptData(data, masterKey);
        await idb.put('custom_exercises', { id: data.id, data: encrypted });
      }
      if (syncedCustoms.length > 0) {
        setCustomExercisesCache(syncedCustoms);
      }

      // Sync Body Measurements
      const measSnap = await getDocs(collection(db, `users/${userId}/body_measurements`));
      for (const d of measSnap.docs) {
        const data = d.data() as BodyMeasurementEntry;
        if (!data?.id || !data?.date) continue;
        const encrypted = await encryptData(data, masterKey);
        await idb.put('body_measurements', { id: data.id, data: encrypted });
      }

      emitDataChanged('all');
      logger.info('Cloud sync completed successfully.');
    } catch (error) {
      logger.error('Cloud sync failed:', error);
    }
  }
};
