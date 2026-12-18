import { inject, Injectable } from '@angular/core';
import { collection, doc, runTransaction } from 'firebase/firestore';
import { Category } from '../models/finance';
import { addMonths, cents, currentMonth, localDate } from '../shared/finance';
import { AuthService } from './auth.service';
import { budgetId } from './budgets.service';
import { FIRESTORE } from './firebase';

@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly db = inject(FIRESTORE);
  private readonly auth = inject(AuthService);

  // Seeds three months of sample data once per user account.
  async load(): Promise<boolean> {
    const userId = this.auth.uid;
    const profileRef = doc(this.db, 'users', userId);
    const month = currentMonth();
    const todayDay = Number(localDate().slice(-2));

    const demoExpenses: { name: string; category: Category; amount: number; day: number; recurring: boolean }[] = [
      { name: 'Shopping and essentials', category: 'Shopping', amount: 1000, day: 15, recurring: false },
      { name: 'Groceries and meals', category: 'Food', amount: 900, day: 14, recurring: false },
      { name: 'Monthly transit', category: 'Transport', amount: 400, day: 13, recurring: true },
      { name: 'Household bills', category: 'Bills', amount: 560, day: 12, recurring: true }
    ];

    const previousMonths = [
      { shift: -2, income: 3980, expenses: 2760 },
      { shift: -1, income: 4070, expenses: 2960 }
    ];

    const demoBudgets: { category: Category; limit: number }[] = [
      { category: 'Food', limit: 1000 },
      { category: 'Transport', limit: 450 },
      { category: 'Bills', limit: 650 },
      { category: 'Shopping', limit: 1100 }
    ];

    const demoGoals = [
      { name: 'Emergency fund', saved: 6800, target: 10000, monthsAhead: 6 },
      { name: 'Vacation', saved: 1200, target: 3000, monthsAhead: 7 },
      { name: 'New laptop', saved: 800, target: 1500, monthsAhead: 3 }
    ];

    return runTransaction(this.db, async transaction => {
      const accountSnap = await transaction.get(profileRef);
      if (!accountSnap.exists()) {
        throw new Error('Sign in again before loading demo data.');
      }
      if (accountSnap.data()['demoLoaded']) {
        return false;
      }

      // Read any existing budgets first (Firestore transactions require all reads before writes).
      const budgetRefs = [];
      for (const plan of demoBudgets) {
        budgetRefs.push(doc(this.db, 'budgets', budgetId(userId, month, plan.category)));
      }
      const existingBudgets = await Promise.all(budgetRefs.map(ref => transaction.get(ref)));

      // Add current month expenses.
      for (const expense of demoExpenses) {
        transaction.set(doc(collection(this.db, 'expenses')), {
          userId,
          name: expense.name,
          category: expense.category,
          amount: cents(expense.amount),
          date: this.formatDemoDate(month, expense.day, month, todayDay),
          recurring: expense.recurring
        });
      }

      // Add previous two months of income and expenses for the dashboard trend chart.
      for (const item of previousMonths) {
        const period = addMonths(month, item.shift);
        transaction.set(doc(collection(this.db, 'income')), {
          userId,
          source: 'Salary',
          amount: cents(item.income),
          date: this.formatDemoDate(period, 12, month, todayDay)
        });
        transaction.set(doc(collection(this.db, 'expenses')), {
          userId,
          name: 'Household spending',
          category: 'Shopping',
          amount: cents(item.expenses),
          date: this.formatDemoDate(period, 14, month, todayDay),
          recurring: false
        });
      }

      // Add current month income sources.
      transaction.set(doc(collection(this.db, 'income')), {
        userId,
        source: 'Salary',
        amount: cents(3800),
        date: this.formatDemoDate(month, 12, month, todayDay)
      });
      transaction.set(doc(collection(this.db, 'income')), {
        userId,
        source: 'Freelance',
        amount: cents(400),
        date: this.formatDemoDate(month, 20, month, todayDay)
      });

      // Add budgets for categories that do not already have one this month.
      for (let index = 0; index < demoBudgets.length; index++) {
        if (!existingBudgets[index].exists()) {
          const plan = demoBudgets[index];
          transaction.set(budgetRefs[index], {
            userId,
            category: plan.category,
            limit: cents(plan.limit),
            month
          });
        }
      }

      // Add savings goals with an initial history snapshot for this month.
      for (const goal of demoGoals) {
        const snapshot = {
          saved: cents(goal.saved),
          target: cents(goal.target)
        };
        transaction.set(doc(collection(this.db, 'goals')), {
          userId,
          name: goal.name,
          saved: snapshot.saved,
          target: snapshot.target,
          deadline: `${addMonths(month, goal.monthsAhead)}-15`,
          history: { [month]: snapshot }
        });
      }

      transaction.update(profileRef, { demoLoaded: true });
      return true;
    });
  }

  // Ensures current-month demo entries are not dated in the future relative to today.
  private formatDemoDate(period: string, day: number, current: string, todayDay: number): string {
    let chosenDay = day;
    if (period === current) {
      chosenDay = Math.min(day, todayDay);
    }
    return `${period}-${String(chosenDay).padStart(2, '0')}`;
  }
}
