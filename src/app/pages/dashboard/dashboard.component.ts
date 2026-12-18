import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { FinanceChartComponent } from '../../components/finance-chart/finance-chart.component';
import {
  DataStatusComponent,
  PageHeadingComponent,
  ProgressComponent,
  SummaryCardComponent
} from '../../components/ui';
import { DemoService } from '../../services/demo.service';
import { ReportsService } from '../../services/reports.service';
import { currentMonth, percentage } from '../../shared/finance';
import { UsdPipe } from '../../shared/usd.pipe';

@Component({
  selector: 'app-dashboard',
  imports: [
    DatePipe,
    UsdPipe,
    MatButtonModule,
    FinanceChartComponent,
    DataStatusComponent,
    PageHeadingComponent,
    ProgressComponent,
    SummaryCardComponent
  ],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent {
  readonly reports = inject(ReportsService);
  private readonly demo = inject(DemoService);

  readonly monthDate = currentMonth() + '-01';
  readonly percentage = percentage;
  readonly busy = signal(false);
  readonly demoError = signal('');

  async loadDemo() {
    this.busy.set(true);
    this.demoError.set('');

    try {
      const loaded = await this.demo.load();
      if (!loaded) {
        this.demoError.set('Demo data has already been loaded for this account.');
      }
    } catch {
      this.demoError.set('Could not load demo data. Check your connection and try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
