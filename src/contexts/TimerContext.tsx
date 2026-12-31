import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { registerPlugin, Capacitor } from '@capacitor/core';

interface TimerPlugin {
  startTimer(options: { duration: number }): Promise<void>;
}

const TimerService = registerPlugin<TimerPlugin>('TimerForegroundService', {
  web: {
    startTimer: async (options) => {
      console.log('Native timer requested (web fallback):', options);
    }
  }
});

export const MAX_REST_END_FUTURE_MS = 2 * 60 * 60 * 1000;

export function parseValidTimestamp(
  raw: string | number | null | undefined,
  maxFutureMs: number = 60_000
): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  // Reject timestamps unreasonably far in the future (configurable so rest-end targets up to 2h persist)
  if (num > Date.now() + maxFutureMs) return null;
  return num;
}

interface TimerContextType {
  showRestTimer: boolean;
  timerDuration: number;
  timeLeft: number;
  isActive: boolean;
  activeExerciseName: string | null;
  timerSourceKey: string | null;
  isLoggingActive: boolean;
  isWorkoutTimerActive: boolean;
  workoutElapsedTime: number;
  workoutStartTime: number | null;
  workoutLastActivity: number | null;
  startTimer: (duration: number, exerciseName?: string, sourceKey?: string) => void;
  stopTimer: () => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  addTime: (deltaSeconds: number) => void;
  setIsLoggingActive: (active: boolean) => void;
  startWorkoutTimer: () => void;
  stopWorkoutTimer: () => void;
  resetWorkoutTimer: () => void;
  restoreWorkoutTimer: (startTime: number, lastActivity?: number | null) => void;
  touchWorkoutActivity: () => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

const WORKOUT_START_KEY = 'sculptr_workout_start_time';
const WORKOUT_LAST_ACTIVITY_KEY = 'sculptr_workout_last_activity';
const REST_END_KEY = 'sculptr_rest_end_time';
const REST_DURATION_KEY = 'sculptr_rest_duration';
const REST_PAUSED_LEFT_KEY = 'sculptr_rest_paused_left';
const REST_EXERCISE_KEY = 'sculptr_rest_exercise';
const REST_SOURCE_KEY = 'sculptr_rest_source_key';
const LOGGING_ACTIVE_KEY = 'sculptr_logging_active';

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [timerDuration, setTimerDuration] = useState(60);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const [activeExerciseName, setActiveExerciseName] = useState<string | null>(null);
  const [timerSourceKey, setTimerSourceKey] = useState<string | null>(null);
  const [isLoggingActive, setIsLoggingActive] = useState(false);
  const [isWorkoutTimerActive, setIsWorkoutTimerActive] = useState(false);
  const [workoutElapsedTime, setWorkoutElapsedTime] = useState(0);
  const [workoutStartTime, setWorkoutStartTime] = useState<number | null>(null);
  const [workoutLastActivity, setWorkoutLastActivity] = useState<number | null>(null);

  // Initialize from storage with safe timestamp validation
  useEffect(() => {
    let rawWorkoutStart: string | null = null;
    let rawLastActivity: string | null = null;
    let restEnd: string | null = null;
    let restDuration: string | null = null;
    let restPausedLeft: string | null = null;
    let restExercise: string | null = null;
    let restSource: string | null = null;
    let loggingActive: string | null = null;

    try {
      rawWorkoutStart = localStorage.getItem(WORKOUT_START_KEY);
      rawLastActivity = localStorage.getItem(WORKOUT_LAST_ACTIVITY_KEY);
      restEnd = localStorage.getItem(REST_END_KEY);
      restDuration = localStorage.getItem(REST_DURATION_KEY);
      restPausedLeft = localStorage.getItem(REST_PAUSED_LEFT_KEY);
      restExercise = localStorage.getItem(REST_EXERCISE_KEY);
      restSource = localStorage.getItem(REST_SOURCE_KEY);
      loggingActive = localStorage.getItem(LOGGING_ACTIVE_KEY);
    } catch {
      // ignore storage errors
    }

    const parsedStart = parseValidTimestamp(rawWorkoutStart);
    const parsedLast = parseValidTimestamp(rawLastActivity);

    if (parsedStart !== null) {
      setWorkoutStartTime(parsedStart);
      setWorkoutLastActivity(parsedLast ?? parsedStart);
      setIsWorkoutTimerActive(true);
      setWorkoutElapsedTime(Math.max(0, Math.floor((Date.now() - parsedStart) / 1000)));
    } else if (rawWorkoutStart !== null) {
      // Clear corrupted timer key safely without deleting any saved workout history
      try {
        localStorage.removeItem(WORKOUT_START_KEY);
        localStorage.removeItem(WORKOUT_LAST_ACTIVITY_KEY);
      } catch {
        // ignore storage errors
      }
    }

    const parsedRestEnd = parseValidTimestamp(restEnd, MAX_REST_END_FUTURE_MS);
    const parsedRestDuration = restDuration ? Number(restDuration) : NaN;
    const parsedPausedLeft = restPausedLeft ? Number(restPausedLeft) : NaN;

    if (Number.isFinite(parsedPausedLeft) && parsedPausedLeft > 0) {
      const dur =
        Number.isFinite(parsedRestDuration) && parsedRestDuration > 0
          ? parsedRestDuration
          : parsedPausedLeft;
      setTimerDuration(dur);
      setTimeLeft(Math.round(parsedPausedLeft));
      setActiveExerciseName(restExercise || null);
      setTimerSourceKey(restSource || null);
      setIsActive(false);
      setShowRestTimer(true);
    } else if (parsedRestEnd !== null && Number.isFinite(parsedRestDuration) && parsedRestDuration > 0) {
      const remaining = Math.ceil((parsedRestEnd - Date.now()) / 1000);
      if (remaining > 0) {
        setTimerDuration(parsedRestDuration);
        setTimeLeft(remaining);
        setActiveExerciseName(restExercise || null);
        setTimerSourceKey(restSource || null);
        setIsActive(true);
        setShowRestTimer(true);
      } else {
        try {
          localStorage.removeItem(REST_END_KEY);
          localStorage.removeItem(REST_DURATION_KEY);
          localStorage.removeItem(REST_EXERCISE_KEY);
          localStorage.removeItem(REST_SOURCE_KEY);
        } catch {
          // ignore
        }
      }
    } else if (restEnd || restDuration || restPausedLeft) {
      try {
        localStorage.removeItem(REST_END_KEY);
        localStorage.removeItem(REST_DURATION_KEY);
        localStorage.removeItem(REST_PAUSED_LEFT_KEY);
        localStorage.removeItem(REST_EXERCISE_KEY);
        localStorage.removeItem(REST_SOURCE_KEY);
      } catch {
        // ignore
      }
    }

    if (loggingActive === 'true') {
      setIsLoggingActive(true);
    }
  }, []);

  // Update Workout Timer
  useEffect(() => {
    if (!isWorkoutTimerActive) return;
    const interval = setInterval(() => {
      try {
        const parsedStart = parseValidTimestamp(localStorage.getItem(WORKOUT_START_KEY));
        if (parsedStart !== null) {
          setWorkoutElapsedTime(Math.max(0, Math.floor((Date.now() - parsedStart) / 1000)));
        }
      } catch {
        // ignore storage errors
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isWorkoutTimerActive]);

  // Update Rest Timer
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      try {
        const endTime = parseValidTimestamp(localStorage.getItem(REST_END_KEY), MAX_REST_END_FUTURE_MS);
        if (endTime !== null) {
          const remaining = Math.ceil((endTime - Date.now()) / 1000);
          if (remaining <= 0) {
            setTimeLeft(0);
            setIsActive(false);
            localStorage.removeItem(REST_END_KEY);
            localStorage.removeItem(REST_DURATION_KEY);
            localStorage.removeItem(REST_PAUSED_LEFT_KEY);
            localStorage.removeItem(REST_EXERCISE_KEY);
            localStorage.removeItem(REST_SOURCE_KEY);
          } else {
            setTimeLeft((prev) => (prev === remaining ? prev : remaining));
          }
        }
      } catch {
        // ignore
      }
    }, 250);
    return () => clearInterval(interval);
  }, [isActive]);

  const startTimer = async (duration: number, exerciseName?: string, sourceKey?: string) => {
    const safeDuration = Math.max(5, Math.round(duration));
    const endTime = Date.now() + safeDuration * 1000;
    try {
      localStorage.removeItem(REST_PAUSED_LEFT_KEY);
      localStorage.setItem(REST_END_KEY, endTime.toString());
      localStorage.setItem(REST_DURATION_KEY, safeDuration.toString());
      if (exerciseName) {
        localStorage.setItem(REST_EXERCISE_KEY, exerciseName);
      } else {
        localStorage.removeItem(REST_EXERCISE_KEY);
      }
      if (sourceKey) {
        localStorage.setItem(REST_SOURCE_KEY, sourceKey);
      } else {
        localStorage.removeItem(REST_SOURCE_KEY);
      }
    } catch {
      // ignore
    }

    setTimerDuration(safeDuration);
    setTimeLeft(safeDuration);
    setActiveExerciseName(exerciseName || null);
    setTimerSourceKey(sourceKey || null);
    setIsActive(true);
    setShowRestTimer(true);

    if (Capacitor.getPlatform() !== 'web') {
      try {
        await TimerService.startTimer({ duration: safeDuration * 1000 });
      } catch (error) {
        console.error("Failed to start native timer:", error);
      }
    }
  };

  const stopTimer = () => {
    try {
      localStorage.removeItem(REST_END_KEY);
      localStorage.removeItem(REST_DURATION_KEY);
      localStorage.removeItem(REST_PAUSED_LEFT_KEY);
      localStorage.removeItem(REST_EXERCISE_KEY);
      localStorage.removeItem(REST_SOURCE_KEY);
    } catch {
      // ignore
    }
    setShowRestTimer(false);
    setIsActive(false);
    setTimerSourceKey(null);
  };

  const toggleTimer = () => {
    if (isActive) {
      let exactRemaining = timeLeft;
      try {
        const endTime = parseValidTimestamp(localStorage.getItem(REST_END_KEY), MAX_REST_END_FUTURE_MS);
        if (endTime !== null) {
          exactRemaining = Math.max(1, Math.ceil((endTime - Date.now()) / 1000));
        }
        localStorage.removeItem(REST_END_KEY);
        localStorage.setItem(REST_PAUSED_LEFT_KEY, exactRemaining.toString());
        localStorage.setItem(REST_DURATION_KEY, timerDuration.toString());
      } catch {
        // ignore
      }
      setTimeLeft(exactRemaining);
      setIsActive(false);
    } else if (timeLeft > 0) {
      const endTime = Date.now() + timeLeft * 1000;
      try {
        localStorage.removeItem(REST_PAUSED_LEFT_KEY);
        localStorage.setItem(REST_END_KEY, endTime.toString());
        localStorage.setItem(REST_DURATION_KEY, timerDuration.toString());
      } catch {
        // ignore
      }
      setIsActive(true);
      setShowRestTimer(true);
    } else {
      startTimer(timerDuration, activeExerciseName || undefined, timerSourceKey || undefined);
    }
  };

  const addTime = (deltaSeconds: number) => {
    const nextLeft = Math.max(5, timeLeft + deltaSeconds);
    const nextDuration = Math.max(timerDuration, nextLeft);
    try {
      localStorage.setItem(REST_DURATION_KEY, nextDuration.toString());
      if (isActive) {
        const endTime = Date.now() + nextLeft * 1000;
        localStorage.removeItem(REST_PAUSED_LEFT_KEY);
        localStorage.setItem(REST_END_KEY, endTime.toString());
      } else {
        localStorage.removeItem(REST_END_KEY);
        localStorage.setItem(REST_PAUSED_LEFT_KEY, nextLeft.toString());
      }
    } catch {
      // ignore
    }
    setTimerDuration(nextDuration);
    setTimeLeft(nextLeft);
    setShowRestTimer(true);
  };

  const resetTimer = () => {
    startTimer(timerDuration, activeExerciseName || undefined, timerSourceKey || undefined);
  };

  const startWorkoutTimer = useCallback(() => {
    const now = Date.now();
    try {
      localStorage.setItem(WORKOUT_START_KEY, now.toString());
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, now.toString());
    } catch {
      // ignore
    }
    setWorkoutStartTime(now);
    setWorkoutLastActivity(now);
    setWorkoutElapsedTime(0);
    setIsWorkoutTimerActive(true);
  }, []);

  const stopWorkoutTimer = useCallback(() => {
    try {
      localStorage.removeItem(WORKOUT_START_KEY);
      localStorage.removeItem(WORKOUT_LAST_ACTIVITY_KEY);
    } catch {
      // ignore
    }
    setWorkoutStartTime(null);
    setWorkoutLastActivity(null);
    setWorkoutElapsedTime(0);
    setIsWorkoutTimerActive(false);
  }, []);

  const resetWorkoutTimer = useCallback(() => {
    const now = Date.now();
    try {
      localStorage.setItem(WORKOUT_START_KEY, now.toString());
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, now.toString());
    } catch {
      // ignore
    }
    setWorkoutStartTime(now);
    setWorkoutLastActivity(now);
    setWorkoutElapsedTime(0);
  }, []);

  const restoreWorkoutTimer = useCallback((startTime: number, lastActivity?: number | null) => {
    if (!Number.isFinite(startTime) || startTime <= 0) return;
    const effectiveLast = lastActivity && Number.isFinite(lastActivity) && lastActivity > 0 ? lastActivity : Date.now();
    try {
      localStorage.setItem(WORKOUT_START_KEY, startTime.toString());
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, effectiveLast.toString());
    } catch {
      // ignore
    }
    setWorkoutStartTime(startTime);
    setWorkoutLastActivity(effectiveLast);
    setWorkoutElapsedTime(Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
    setIsWorkoutTimerActive(true);
  }, []);

  const touchWorkoutActivity = useCallback(() => {
    const now = Date.now();
    try {
      localStorage.setItem(WORKOUT_LAST_ACTIVITY_KEY, now.toString());
    } catch {
      // ignore
    }
    setWorkoutLastActivity(now);
  }, []);

  const handleSetIsLoggingActive = (active: boolean) => {
    setIsLoggingActive(active);
    try {
      localStorage.setItem(LOGGING_ACTIVE_KEY, active.toString());
    } catch {
      // ignore
    }
  };

  return (
    <TimerContext.Provider value={{
      showRestTimer,
      timerDuration,
      timeLeft,
      isActive,
      activeExerciseName,
      timerSourceKey,
      isLoggingActive,
      isWorkoutTimerActive,
      workoutElapsedTime,
      workoutStartTime,
      workoutLastActivity,
      startTimer,
      stopTimer,
      toggleTimer,
      resetTimer,
      addTime,
      setIsLoggingActive: handleSetIsLoggingActive,
      startWorkoutTimer,
      stopWorkoutTimer,
      resetWorkoutTimer,
      restoreWorkoutTimer,
      touchWorkoutActivity
    }}>
      {children}
    </TimerContext.Provider>
  );
};

export const useTimer = () => {
  const context = useContext(TimerContext);
  if (!context) throw new Error('useTimer must be used within a TimerProvider');
  return context;
};
