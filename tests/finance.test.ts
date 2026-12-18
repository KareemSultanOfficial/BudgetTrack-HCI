import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Budget, Expense, Goal, Income } from '../src/app/models/finance';
import { addMonths, budgetRows, cents, expenseMonth, percentage, savingsAt, totalBalance, withGoalSnapshot } from '../src/app/shared/finance';

const owner = { id: 'record', userId: 'member' };
const transit: Expense = { ...owner, name: 'Transit', category: 'Transport', date: '2025-01-31', recurring: true, amount: 3500 };

test('monthly recurrence and a day-of-month capped at the end of February', () => {
  assert.equal(expenseMonth([transit], '2024-12').length, 0);
  assert.equal(expenseMonth([transit], '2025-01').length, 1);
  assert.equal(expenseMonth([transit], '2025-02').length, 1);
  assert.equal(totalBalance([], [transit], '2025-01-30'), 0);
  assert.equal(totalBalance([], [transit], '2025-02-27'), -3500);
  assert.equal(totalBalance([], [transit], '2025-02-28'), -7000);
  assert.equal(totalBalance([], [transit], '2025-03-31'), -10500);
});

test('budget calculations isolate both the category and month', () => {
  const budgets: Budget[] = [
    { ...owner, category: 'Transport', limit: 3000, month: '2025-02' },
    { ...owner, category: 'Food', limit: 2000, month: '2025-02' },
    { ...owner, category: 'Bills', limit: 9000, month: '2025-01' }
  ];
  const food: Expense = { ...transit, name: 'Lunch', category: 'Food', date: '2025-01-09', recurring: false };
  const result = budgetRows(budgets, [transit, food], '2025-02');
  assert.deepEqual(result.map(row => [row.spent, row.remaining]), [[0, 2000], [3500, -500]]);
});

test('balance counts entries through the selected date and cents round correctly', () => {
  const received: Income = { ...owner, source: 'Salary', amount: 50000, date: '2025-01-10' };
  const future: Income = { ...received, date: '2025-01-20' };
  assert.equal(totalBalance([received, future], [], '2025-01-10'), 50000);
  assert.equal(cents(1.01), 101);
  assert.equal(percentage(35, 30), 117);
  assert.equal(percentage(35, 0), 0);
  assert.equal(addMonths('2025-01', -1), '2024-12');
});

test('savings reports use the latest saved snapshot at the selected month end', () => {
  const january = { saved: 1000, target: 5000 };
  const march = { saved: 5000, target: 10000 };
  const history = withGoalSnapshot(withGoalSnapshot({}, '2025-01', january), '2025-03', march);
  const goal: Goal = { ...owner, ...march, name: 'Trip', deadline: '2025-05-01', history };
  assert.deepEqual(savingsAt([goal], '2024-12'), { saved: 0, target: 0 });
  assert.deepEqual(savingsAt([goal], '2025-02'), january);
  assert.deepEqual(savingsAt([goal], '2025-03'), march);
});
