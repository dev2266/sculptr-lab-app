import { dbService } from '../lib/db';
import { WorkoutLog } from '../types';
import { isSameDay } from 'date-fns';

export const historyService = {
  async getWorkoutsForDate(date: Date): Promise<WorkoutLog[]> {
    const allWorkouts = await dbService.getWorkouts();
    return allWorkouts.filter(w => isSameDay(new Date(w.date), date));
  }
};
