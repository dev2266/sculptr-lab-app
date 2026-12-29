import { db, auth, doc, setDoc, handleFirestoreError, OperationType, deleteDoc } from './firebase';
import {
  BodyMeasurementEntry,
  Exercise,
  FoodItem,
  NutrientEntry,
  RecoveryLog,
  UserSettings,
  WorkoutLog,
} from '../types';

export const firebaseService = {
  async saveWorkout(workout: WorkoutLog) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/workouts/${workout.id}`;
    try {
      await setDoc(doc(db, path), { ...workout, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteWorkout(workoutId: string) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/workouts/${workoutId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async saveNutrientEntry(entry: NutrientEntry) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/nutrition/${entry.id}`;
    try {
      await setDoc(doc(db, path), { ...entry, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteNutrientEntry(entryId: string) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/nutrition/${entryId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async saveRecovery(log: RecoveryLog) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/recovery/${log.date}`;
    try {
      await setDoc(doc(db, path), { ...log, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async saveSettings(settings: UserSettings) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/settings/current`;
    try {
      await setDoc(doc(db, path), { ...settings, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async saveCustomFood(food: FoodItem) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_foods/${food.id}`;
    try {
      await setDoc(doc(db, path), { ...food, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteCustomFood(foodId: string) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_foods/${foodId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async saveCustomExercise(exercise: Exercise) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_exercises/${exercise.id}`;
    try {
      await setDoc(doc(db, path), { ...exercise, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteCustomExercise(exerciseId: string) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/custom_exercises/${exerciseId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async saveBodyMeasurement(entry: BodyMeasurementEntry) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/body_measurements/${entry.id}`;
    try {
      await setDoc(doc(db, path), { ...entry, uid: auth.currentUser.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteBodyMeasurement(entryId: string) {
    if (!auth.currentUser) return;
    const path = `users/${auth.currentUser.uid}/body_measurements/${entryId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
