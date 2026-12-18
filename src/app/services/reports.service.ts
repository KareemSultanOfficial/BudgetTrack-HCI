import { computed, inject, Injectable } from '@angular/core';
import { Goal, ListState } from '../models/finance';
import {
  addMonths,
  budgetRows,
  categorySpending,
  currentMonth,
  expenseMonth,
  incomeMonth,
  savingsAt,
  sum,
  totalBalance
} from '../shared/finance';
import { BudgetsService } from './budgets.service';
import { ExpensesService } from './expenses.service';
import { GoalsService } from './goals.service';
import { IncomeService } from './income.service';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly expenses = inject(ExpensesService);
  private readonly income = inject(IncomeService);
  private readonly budgets = inject(BudgetsService);
  private readonly goals = inject(GoalsService);

  readonly status = computed(() => {
    return this.combineStatus([
      this.expenses.state(),
      this.income.state(),
      this.budgets.state(),
      this.goals.state()
    ]);
  });

  readonly dashboardStatus = computed(() => {
    return this.combineStatus([
      this.expenses.state(),
      this.income.state(),
      this.goals.state()
    ]);
  });

  // Builds the summary values, 3-month trend, category chart, and top goal for the dashboard.
  readonly dashboard = computed(() => {
    const month = currentMonth();
    const allIncome = this.income.state().items;
    const allExpenses = this.expenses.state().items;
    const allGoals = this.goals.state().items;

    const trend: { month: string; income: number; expenses: number }[] = [];
    for (let shift = -2; shift <= 0; shift++) {
      const period = addMonths(month, shift);
      const periodIncome = sum(incomeMonth(allIncome, period), item => item.amount);
      const periodExpenses = sum(expenseMonth(allExpenses, period), item => item.amount);
      trend.push({
        month: period,
        income: periodIncome,
        expenses: periodExpenses
      });
    }

    const thisMonthIncome = sum(incomeMonth(allIncome, month), item => item.amount);
    const thisMonthExpensesList = expenseMonth(allExpenses, month);
    const thisMonthExpenses = sum(thisMonthExpensesList, item => item.amount);
    const spendingByCategory = categorySpending(thisMonthExpensesList);

    // Highlight the goal with the largest target on the dashboard.
    let featuredGoal: Goal | undefined;
    const sortedGoals = [...allGoals].sort((a, b) => {
      if (b.target !== a.target) {
        return b.target - a.target;
      }
      return a.name.localeCompare(b.name);
    });
    if (sortedGoals.length > 0) {
      featuredGoal = sortedGoals[0];
    }

    const hasData = allIncome.length > 0 || allExpenses.length > 0 || allGoals.length > 0;

    return {
      balance: totalBalance(allIncome, allExpenses),
      income: thisMonthIncome,
      expenses: thisMonthExpenses,
      spending: spendingByCategory,
      goal: featuredGoal,
      hasData,
      trend
    };
  });

  // Calculates all report numbers for a selected YYYY-MM month.
  month(selectedMonth: string) {
    const budgetsForMonth = budgetRows(
      this.budgets.state().items,
      this.expenses.state().items,
      selectedMonth
    );

    const monthIncome = sum(incomeMonth(this.income.state().items, selectedMonth), item => item.amount);
    const monthExpenses = sum(expenseMonth(this.expenses.state().items, selectedMonth), item => item.amount);
    const totalLimit = sum(budgetsForMonth, row => row.budget.limit);
    const savings = savingsAt(this.goals.state().items, selectedMonth);

    return {
      month: selectedMonth,
      income: monthIncome,
      expenses: monthExpenses,
      net: monthIncome - monthExpenses,
      limit: totalLimit,
      variance: monthExpenses - totalLimit,
      hasBudgets: budgetsForMonth.length > 0,
      saved: savings.saved,
      target: savings.target
    };
  }

  refresh() {
    this.expenses.refresh();
    this.income.refresh();
    this.budgets.refresh();
    this.goals.refresh();
  }

  private combineStatus(states: ListState<unknown>[]) {
    let loading = false;
    let error = '';

    for (const state of states) {
      if (state.loading) {
        loading = true;
      }
      if (!error && state.error) {
        error = state.error;
      }
    }

    return { loading, error };
  }
}
