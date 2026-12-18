import { Injectable } from '@angular/core';
import { doc, runTransaction } from 'firebase/firestore';
import { Budget, BudgetInput } from '../models/finance';
import { RecordStore } from './record.store';

// Builds a unique Firestore ID so each user can only have one budget per month and category.
export function budgetId(uid: string, month: string, category: string): string {
  return `${uid}_${month}_${category}`;
}

@Injectable({ providedIn: 'root' })
export class BudgetsService extends RecordStore<Budget> {
  constructor() {
    super('budgets');
  }

  override async save(value: BudgetInput, existing?: Budget) {
    const userId = this.auth.uid;

    if (existing) {
      this.requireOwner(existing, userId);
    }

    const nextDocRef = doc(this.db, 'budgets', budgetId(userId, value.month, value.category));
    const previousDocRef = existing ? doc(this.db, 'budgets', existing.id) : null;

    await runTransaction(this.db, async transaction => {
      const destinationSnap = await transaction.get(nextDocRef);
      const isMovingDoc = previousDocRef !== null && previousDocRef.id !== nextDocRef.id;

      // Check that the budget being edited was not deleted by another session.
      if (existing) {
        const sourceSnap = isMovingDoc ? await transaction.get(previousDocRef) : destinationSnap;
        if (!sourceSnap.exists()) {
          throw new Error('This budget was deleted. Close the form and try again.');
        }
      }

      // Prevent two budgets for the same category in the same month.
      if ((!existing || isMovingDoc) && destinationSnap.exists()) {
        throw new Error('This category already has a budget for the selected month.');
      }

      transaction.set(nextDocRef, { ...value, userId });

      if (isMovingDoc && previousDocRef) {
        transaction.delete(previousDocRef);
      }
    });
  }
}
