import { dbService } from '../lib/db';

export const calculateNextTarget = async (exerciseId: string) => {
  const history = await dbService.getExerciseHistory(exerciseId, 3);
  
  if (history.length < 3) return { action: 'Maintain', reason: 'Insufficient Data' };

  const allGoalsMet = history.every(session => session.actualReps >= session.targetReps);
  const averageVelocity = history.reduce((acc, s) => acc + s.velocity, 0) / 3;

  if (allGoalsMet && averageVelocity > 0.75) {
    const currentWeight = history[0].weight;
    // Calculate 2.5% increase rounded to nearest 2.5kg
    const nextWeight = Math.ceil((currentWeight * 1.025) / 2.5) * 2.5;
    return { action: 'Increase', weight: nextWeight, reason: 'Volume & Velocity Threshold Met' };
  }

  return { action: 'Refine', weight: history[0].weight, reason: 'Focus on Explosive Intent' };
};
