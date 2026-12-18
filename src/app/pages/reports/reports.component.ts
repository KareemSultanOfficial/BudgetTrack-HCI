import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MonthPickerComponent } from '../../components/month-picker.component';
import {
  DataStatusComponent,
  PageHeadingComponent,
  ProgressComponent,
  SummaryCardComponent
} from '../../components/ui';
import { ReportsService } from '../../services/reports.service';
import { currentMonth, dollars, percentage } from '../../shared/finance';
import { UsdPipe } from '../../shared/usd.pipe';

@Component({
  selector: 'app-reports',
  imports: [
    UsdPipe,
    MatButtonModule,
    MonthPickerComponent,
    ProgressComponent,
    DataStatusComponent,
    PageHeadingComponent,
    SummaryCardComponent
  ],
  templateUrl: './reports.component.html'
})
export class ReportsComponent {
  readonly service = inject(ReportsService);
  readonly month = signal(currentMonth());
  readonly report = computed(() => this.service.month(this.month()));
  readonly maximum = computed(() => Math.max(this.report().income, this.report().expenses));
  readonly status = signal('');
  readonly percentage = percentage;
  readonly abs = Math.abs;

  selectMonth(selectedMonth: string) {
    this.status.set('');
    this.month.set(selectedMonth);
  }

  // Builds a one-row CSV summary for the selected month and triggers a file download.
  generate() {
    const report = this.report();
    const formatAmount = (centsValue: number) => dollars(centsValue).toFixed(2);

    let budgetLimitText = '';
    let budgetVarianceText = '';
    if (report.hasBudgets) {
      budgetLimitText = formatAmount(report.limit);
      budgetVarianceText = formatAmount(report.variance);
    }

    const headers = [
      'Month',
      'Income (USD)',
      'Expenses (USD)',
      'Net income (USD)',
      'Budget (USD)',
      'Budget variance (USD)',
      'Savings (USD)',
      'Savings target (USD)',
      'Savings progress (%)'
    ];

    const values = [
      report.month,
      formatAmount(report.income),
      formatAmount(report.expenses),
      formatAmount(report.net),
      budgetLimitText,
      budgetVarianceText,
      formatAmount(report.saved),
      formatAmount(report.target),
      percentage(report.saved, report.target)
    ];

    const csvText = `${headers.join(',')}\r\n${values.join(',')}\r\n`;
    const file = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(file);

    const link = document.createElement('a');
    link.href = url;
    link.download = `budgettrack-${report.month}.csv`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.status.set('Monthly report downloaded.');
  }
}
