import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MonthPickerComponent } from '../../components/month-picker.component';
import {
  DataStatusComponent,
  PageHeadingComponent,
  ProgressComponent,
  RecordActionsComponent,
  SummaryCardComponent
} from '../../components/ui';
import { Budget, Category } from '../../models/finance';
import { BudgetsService } from '../../services/budgets.service';
import { ExpensesService } from '../../services/expenses.service';
import { RecordDialogService } from '../../services/record-dialog.service';
import { budgetRows, cents, currentMonth, dollars, percentage, sum } from '../../shared/finance';
import { UsdPipe } from '../../shared/usd.pipe';

@Component({
  selector: 'app-budgets',
  imports: [
    UsdPipe,
    MatButtonModule,
    MonthPickerComponent,
    ProgressComponent,
    DataStatusComponent,
    PageHeadingComponent,
    RecordActionsComponent,
    SummaryCardComponent
  ],
  templateUrl: './budgets.component.html'
})
export class BudgetsComponent {
  private readonly service = inject(BudgetsService);
  private readonly expenses = inject(ExpensesService);
  private readonly dialogs = inject(RecordDialogService);

  readonly month = signal(currentMonth());

  readonly loading = computed(() => {
    return this.service.state().loading || this.expenses.state().loading;
  });

  readonly error = computed(() => {
    if (this.service.state().error) {
      return this.service.state().error;
    }
    return this.expenses.state().error;
  });

  readonly rows = computed(() => {
    return budgetRows(
      this.service.state().items,
      this.expenses.state().items,
      this.month()
    );
  });

  readonly limit = computed(() => {
    return sum(this.rows(), row => row.budget.limit);
  });

  readonly spent = computed(() => {
    return sum(this.rows(), row => row.spent);
  });

  readonly progress = computed(() => {
    return percentage(this.spent(), this.limit());
  });

  refresh() {
    this.service.refresh();
    this.expenses.refresh();
  }

  edit(budget?: Budget) {
    let title = 'Create budget';
    let categoryValue = '';
    let limitValue: number | null = null;
    let monthValue = this.month();

    if (budget) {
      title = 'Edit budget';
      categoryValue = budget.category;
      limitValue = dollars(budget.limit);
      monthValue = budget.month;
    }

    this.dialogs.edit({
      title,
      fields: [
        { key: 'category', label: 'Category', type: 'category', value: categoryValue },
        { key: 'limit', label: 'Spending limit (USD)', type: 'money', value: limitValue },
        { key: 'month', label: 'Budget month', type: 'month', value: monthValue }
      ],
      save: async value => {
        const chosenMonth = String(value['month']);
        await this.service.save(
          {
            month: chosenMonth,
            category: value['category'] as Category,
            limit: cents(Number(value['limit']))
          },
          budget
        );
        // Switch the page view to the saved budget's month so the user sees it right away.
        this.month.set(chosenMonth);
      }
    });
  }

  remove(budget: Budget) {
    this.dialogs.confirm({
      name: budget.category,
      kind: 'budget',
      remove: () => this.service.remove(budget)
    });
  }
}
