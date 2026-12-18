import { Budget, CATEGORIES, Category, Expense, Goal, GoalSnapshot, Income } from '../models/finance';

export const MAX_AMOUNT = 1_000_000;

function padTwoDigits(value: number): string {
  if (value < 10) {
    return '0' + value;
  }
  return String(value);
}

// Returns a local calendar date in YYYY-MM-DD format.
export function localDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = padTwoDigits(date.getMonth() + 1);
  const day = padTwoDigits(date.getDate());
  return `${year}-${month}-${day}`;
}

// Returns the current local month in YYYY-MM format.
export function currentMonth(): string {
  return localDate().slice(0, 7);
}

// Moves a YYYY-MM string forward or backward by a number of months.
export function addMonths(month: string, shift: number): string {
  const parts = month.split('-');
  const year = Number(parts[0]);
  const monthNumber = Number(parts[1]);
  const shiftedDate = new Date(year, monthNumber - 1 + shift, 1);
  return localDate(shiftedDate).slice(0, 7);
}

// Converts stored integer cents into dollars for display or form inputs.
export function dollars(amountInCents: number): number {
  return amountInCents / 100;
}

// Converts a dollar number from a form into integer cents for accurate math.
export function cents(amountInDollars: number): number {
  return Math.round(amountInDollars * 100);
}

export function percentage(value: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((value / total) * 100);
}

export function sum<T>(items: readonly T[], getValue: (item: T) => number): number {
  let total = 0;
  for (const item of items) {
    total = total + getValue(item);
  }
  return total;
}

// Returns expenses that belong to the given month (including earlier recurring expenses).
export function expenseMonth(expenses: readonly Expense[], month: string): Expense[] {
  const result: Expense[] = [];

  for (const expense of expenses) {
    const startMonth = expense.date.slice(0, 7);
    if (startMonth === month) {
      result.push(expense);
    } else if (expense.recurring && startMonth < month) {
      result.push(expense);
    }
  }

  return result;
}

export function incomeMonth(income: readonly Income[], month: string): Income[] {
  const result: Income[] = [];

  for (const entry of income) {
    if (entry.date.startsWith(month)) {
      result.push(entry);
    }
  }

  return result;
}

export function monthDifference(start: string, end: string): number {
  const startParts = start.split('-');
  const endParts = end.split('-');
  const startYear = Number(startParts[0]);
  const startMonth = Number(startParts[1]);
  const endYear = Number(endParts[0]);
  const endMonth = Number(endParts[1]);
  return (endYear - startYear) * 12 + (endMonth - startMonth);
}

// Calculates total balance up to a given date, counting elapsed recurring expenses.
export function totalBalance(
  income: readonly Income[],
  expenses: readonly Expense[],
  through = localDate()
): number {
  let totalIncome = 0;
  for (const entry of income) {
    if (entry.date <= through) {
      totalIncome = totalIncome + entry.amount;
    }
  }

  const currentPeriod = through.slice(0, 7);
  const periodParts = currentPeriod.split('-');
  const year = Number(periodParts[0]);
  const monthNumber = Number(periodParts[1]);
  const lastDayOfMonth = new Date(year, monthNumber, 0).getDate();
  const currentDay = Number(through.slice(8));

  let totalSpent = 0;

  for (const expense of expenses) {
    if (expense.date > through) {
      continue;
    }

    if (!expense.recurring) {
      totalSpent = totalSpent + expense.amount;
      continue;
    }

    // Cap recurring day at the end of shorter months (e.g. Jan 31 -> Feb 28).
    const startDay = Number(expense.date.slice(8));
    const recurringDay = Math.min(startDay, lastDayOfMonth);
    const elapsedMonths = monthDifference(expense.date, currentPeriod);

    let occurrences = elapsedMonths;
    if (currentDay >= recurringDay) {
      occurrences = occurrences + 1;
    }

    totalSpent = totalSpent + expense.amount * occurrences;
  }

  return totalIncome - totalSpent;
}

// Groups expenses by category in the standard category order.
export function categorySpending(expenses: readonly Expense[]): { category: Category; amount: number }[] {
  const result: { category: Category; amount: number }[] = [];

  for (const category of CATEGORIES) {
    let total = 0;
    for (const expense of expenses) {
      if (expense.category === category) {
        total = total + expense.amount;
      }
    }
    if (total > 0) {
      result.push({ category, amount: total });
    }
  }

  return result;
}

export interface BudgetRow {
  budget: Budget;
  spent: number;
  remaining: number;
}

// Combines a month's budgets with actual spending in each budgeted category.
export function budgetRows(
  budgets: readonly Budget[],
  expenses: readonly Expense[],
  month: string
): BudgetRow[] {
  const monthExpenses = expenseMonth(expenses, month);
  const spendingByCategory = categorySpending(monthExpenses);
  const rows: BudgetRow[] = [];

  for (const budget of budgets) {
    if (budget.month !== month) {
      continue;
    }

    let spent = 0;
    for (const item of spendingByCategory) {
      if (item.category === budget.category) {
        spent = item.amount;
        break;
      }
    }

    rows.push({
      budget,
      spent,
      remaining: budget.limit - spent
    });
  }

  // Sort rows to match the standard order of CATEGORIES.
  rows.sort((a, b) => CATEGORIES.indexOf(a.budget.category) - CATEGORIES.indexOf(b.budget.category));
  return rows;
}

// Computes total savings and targets as of the selected month using each goal's history.
export function savingsAt(goals: readonly Goal[], month: string): { saved: number; target: number } {
  let saved = 0;
  let target = 0;

  for (const goal of goals) {
    let latestMonth = '';

    for (const snapshotMonth of Object.keys(goal.history)) {
      if (snapshotMonth <= month && snapshotMonth > latestMonth) {
        latestMonth = snapshotMonth;
      }
    }

    if (latestMonth !== '') {
      saved = saved + goal.history[latestMonth].saved;
      target = target + goal.history[latestMonth].target;
    }
  }

  return { saved, target };
}

export function withGoalSnapshot(
  history: Goal['history'],
  month: string,
  snapshot: GoalSnapshot
): Record<string, GoalSnapshot> {
  return {
    ...history,
    [month]: snapshot
  };
}
