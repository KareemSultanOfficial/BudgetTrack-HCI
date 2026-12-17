import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  DataStatusComponent,
  PageHeadingComponent,
  RecordActionsComponent,
  SummaryCardComponent
} from '../../components/ui';
import { Income } from '../../models/finance';
import { IncomeService } from '../../services/income.service';
import { RecordDialogService } from '../../services/record-dialog.service';
import { cents, currentMonth, dollars, incomeMonth, localDate, sum } from '../../shared/finance';
import { UsdPipe } from '../../shared/usd.pipe';

@Component({
  selector: 'app-income',
  imports: [
    DatePipe,
    UsdPipe,
    MatButtonModule,
    DataStatusComponent,
    PageHeadingComponent,
    RecordActionsComponent,
    SummaryCardComponent
  ],
  templateUrl: './income.component.html'
})
export class IncomeComponent {
  readonly service = inject(IncomeService);
  private readonly dialogs = inject(RecordDialogService);

  // Sort income entries from newest to oldest.
  readonly rows = computed(() => {
    const sorted = [...this.service.state().items];
    sorted.sort((a, b) => {
      const dateOrder = b.date.localeCompare(a.date);
      if (dateOrder !== 0) {
        return dateOrder;
      }
      return a.source.localeCompare(b.source);
    });
    return sorted;
  });

  readonly monthlyTotal = computed(() => {
    const thisMonthIncome = incomeMonth(this.rows(), currentMonth());
    return sum(thisMonthIncome, entry => entry.amount);
  });

  // Counts unique income source names (case-insensitive).
  readonly sources = computed(() => {
    const uniqueSources = new Set<string>();
    for (const item of this.rows()) {
      uniqueSources.add(item.source.toLocaleLowerCase());
    }
    return uniqueSources.size;
  });

  edit(entry?: Income) {
    let title = 'Add income';
    let sourceValue = '';
    let amountValue: number | null = null;
    let dateValue = localDate();

    if (entry) {
      title = 'Edit income';
      sourceValue = entry.source;
      amountValue = dollars(entry.amount);
      dateValue = entry.date;
    }

    this.dialogs.edit({
      title,
      fields: [
        { key: 'source', label: 'Income source', type: 'text', value: sourceValue },
        { key: 'amount', label: 'Amount (USD)', type: 'money', value: amountValue },
        { key: 'date', label: 'Date', type: 'date', value: dateValue }
      ],
      save: value => {
        return this.service.save(
          {
            source: String(value['source']).trim(),
            amount: cents(Number(value['amount'])),
            date: String(value['date'])
          },
          entry
        );
      }
    });
  }

  remove(entry: Income) {
    this.dialogs.confirm({
      name: entry.source,
      kind: 'income',
      remove: () => this.service.remove(entry)
    });
  }
}
