import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  DataStatusComponent,
  PageHeadingComponent,
  RecordActionsComponent,
  SummaryCardComponent
} from '../../components/ui';
import { CATEGORIES, Category, Expense } from '../../models/finance';
import { ExpensesService } from '../../services/expenses.service';
import { RecordDialogService } from '../../services/record-dialog.service';
import { cents, currentMonth, dollars, expenseMonth, localDate, sum } from '../../shared/finance';
import { UsdPipe } from '../../shared/usd.pipe';

@Component({
  selector: 'app-expenses',
  imports: [
    DatePipe,
    UsdPipe,
    DataStatusComponent,
    PageHeadingComponent,
    RecordActionsComponent,
    SummaryCardComponent,
    MatButtonModule
  ],
  templateUrl: './expenses.component.html'
})
export class ExpensesComponent {
  readonly service = inject(ExpensesService);
  private readonly dialogs = inject(RecordDialogService);

  readonly categories = CATEGORIES;
  readonly filter = signal('');

  // Returns expenses matching the selected category filter, sorted newest first.
  readonly rows = computed(() => {
    const selectedCategory = this.filter();
    const allExpenses = this.service.state().items;
    const filtered: Expense[] = [];

    for (const expense of allExpenses) {
      if (!selectedCategory || expense.category === selectedCategory) {
        filtered.push(expense);
      }
    }

    filtered.sort((a, b) => {
      const dateOrder = b.date.localeCompare(a.date);
      if (dateOrder !== 0) {
        return dateOrder;
      }
      return a.name.localeCompare(b.name);
    });

    return filtered;
  });

  readonly monthlyTotal = computed(() => {
    const thisMonthExpenses = expenseMonth(this.service.state().items, currentMonth());
    return sum(thisMonthExpenses, item => item.amount);
  });

  setFilter(event: Event) {
    const selectElement = event.target as HTMLSelectElement;
    this.filter.set(selectElement.value);
  }

  edit(expense?: Expense) {
    let title = 'Add expense';
    let nameValue = '';
    let amountValue: number | null = null;
    let categoryValue = '';
    let dateValue = localDate();
    let recurringValue = false;

    if (expense) {
      title = 'Edit expense';
      nameValue = expense.name;
      amountValue = dollars(expense.amount);
      categoryValue = expense.category;
      dateValue = expense.date;
      recurringValue = expense.recurring;
    }

    this.dialogs.edit({
      title,
      fields: [
        { key: 'name', label: 'Expense name', type: 'text', value: nameValue },
        { key: 'amount', label: 'Amount (USD)', type: 'money', value: amountValue },
        { key: 'category', label: 'Category', type: 'category', value: categoryValue },
        { key: 'date', label: 'Date', type: 'date', value: dateValue },
        { key: 'recurring', label: 'Repeat monthly', type: 'checkbox', value: recurringValue }
      ],
      save: value => {
        return this.service.save(
          {
            name: String(value['name']).trim(),
            amount: cents(Number(value['amount'])),
            category: value['category'] as Category,
            date: String(value['date']),
            recurring: value['recurring'] === true
          },
          expense
        );
      }
    });
  }

  remove(expense: Expense) {
    this.dialogs.confirm({
      name: expense.name,
      kind: 'expense',
      remove: () => this.service.remove(expense)
    });
  }
}
