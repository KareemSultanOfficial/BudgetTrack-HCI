import { Injectable } from '@angular/core';
import { doc, runTransaction } from 'firebase/firestore';
import { Goal, GoalInput } from '../models/finance';
import { currentMonth, withGoalSnapshot } from '../shared/finance';
import { RecordStore } from './record.store';

@Injectable({ providedIn: 'root' })
export class GoalsService extends RecordStore<Goal> {
  constructor() {
    super('goals');
  }

  // Creates a new goal or edits an existing goal while recording this month's savings snapshot.
  async saveGoal(value: GoalInput, existing?: Goal) {
    if (!existing) {
      const history = withGoalSnapshot({}, currentMonth(), {
        saved: value.saved,
        target: value.target
      });
      await super.save({ ...value, history });
      return;
    }

    this.requireOwner(existing, this.auth.uid);
    const goalRef = doc(this.db, 'goals', existing.id);

    await runTransaction(this.db, async transaction => {
      const snapshot = await transaction.get(goalRef);
      const current = snapshot.data() as Goal | undefined;

      if (!current) {
        throw new Error('This goal was deleted. Close the form and try again.');
      }

      // Keep the latest server saved amount if the user did not change it in the edit form.
      let nextSaved = value.saved;
      if (value.saved === existing.saved) {
        nextSaved = current.saved;
      }

      const updatedFields: GoalInput = {
        name: value.name,
        target: value.target,
        saved: nextSaved,
        deadline: value.deadline
      };

      const updatedHistory = withGoalSnapshot(current.history, currentMonth(), {
        saved: updatedFields.saved,
        target: updatedFields.target
      });

      transaction.update(goalRef, { ...updatedFields, history: updatedHistory });
    });
  }

  // Updates only the saved amount of a goal and records a snapshot for the current month.
  async updateSavings(existing: Goal, newSavedAmount: number) {
    this.requireOwner(existing, this.auth.uid);
    const goalRef = doc(this.db, 'goals', existing.id);

    await runTransaction(this.db, async transaction => {
      const snapshot = await transaction.get(goalRef);
      const current = snapshot.data() as Goal | undefined;

      if (!current) {
        throw new Error('This goal was deleted. Close the form and try again.');
      }

      const updatedHistory = withGoalSnapshot(current.history, currentMonth(), {
        saved: newSavedAmount,
        target: current.target
      });

      transaction.update(goalRef, {
        saved: newSavedAmount,
        history: updatedHistory
      });
    });
  }
}
