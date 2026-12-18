import { DatePipe } from '@angular/common';
import { Component, effect, ElementRef, input, viewChild } from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  LinearScale,
  Tooltip
} from 'chart.js';
import { dollars } from '../../shared/finance';
import { UsdPipe } from '../../shared/usd.pipe';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const currencyFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0
});

const monthFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC'
});

export interface TrendItem {
  month: string;
  income: number;
  expenses: number;
}

export interface SpendingItem {
  category: string;
  amount: number;
}

@Component({
  selector: 'app-finance-chart',
  imports: [DatePipe, UsdPipe],
  templateUrl: './finance-chart.component.html'
})
export class FinanceChartComponent {
  readonly kind = input.required<'trend' | 'spending'>();
  readonly trend = input<TrendItem[]>([]);
  readonly spending = input<SpendingItem[]>([]);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    // Redraw the Chart.js canvas whenever the chart inputs change.
    effect(onCleanup => {
      const canvasElement = this.canvas();
      if (!canvasElement) {
        return;
      }

      let config: ChartConfiguration<'bar', number[], string>;
      if (this.kind() === 'trend') {
        config = this.buildTrendConfig(this.trend());
      } else {
        config = this.buildSpendingConfig(this.spending());
      }

      const chart = new Chart(canvasElement.nativeElement, config);
      onCleanup(() => {
        chart.destroy();
      });
    });
  }

  private buildTrendConfig(items: TrendItem[]): ChartConfiguration<'bar', number[], string> {
    const labels: string[] = [];
    const incomeValues: number[] = [];
    const expenseValues: number[] = [];

    for (const item of items) {
      labels.push(monthFormat.format(new Date(item.month + '-01T00:00:00Z')));
      incomeValues.push(dollars(item.income));
      expenseValues.push(dollars(item.expenses));
    }

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Income', data: incomeValues, backgroundColor: '#168047' },
          { label: 'Expenses', data: expenseValues, backgroundColor: '#a7dfc0' }
        ]
      },
      options: {
        animation: false,
        maintainAspectRatio: false,
        datasets: {
          bar: {
            borderRadius: 4,
            borderSkipped: false,
            barPercentage: 0.76,
            categoryPercentage: 0.8,
            maxBarThickness: 48
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: '#58635d',
              font: { family: 'Inter Variable', size: 14 },
              padding: 12
            }
          },
          y: {
            display: false,
            beginAtZero: true
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: item => {
                const value = item.parsed.y ?? 0;
                return `${item.dataset.label}: ${currencyFormat.format(value)}`;
              }
            }
          }
        }
      }
    };
  }

  private buildSpendingConfig(items: SpendingItem[]): ChartConfiguration<'bar', number[], string> {
    const labels: string[] = [];
    const values: number[] = [];
    let maxDollars = 1;

    for (const item of items) {
      const amountInDollars = dollars(item.amount);
      labels.push(item.category);
      values.push(amountInDollars);
      if (amountInDollars > maxDollars) {
        maxDollars = amountInDollars;
      }
    }

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: '#168047',
            borderRadius: 6,
            borderSkipped: false,
            barThickness: 10
          }
        ]
      },
      options: {
        animation: false,
        maintainAspectRatio: false,
        indexAxis: 'y',
        events: [],
        layout: {
          padding: { top: 15 }
        },
        scales: {
          x: {
            display: false,
            beginAtZero: true,
            max: maxDollars * 2.15
          },
          y: {
            display: false
          }
        }
      },
      // Draws each category name and formatted dollar amount directly above its horizontal bar.
      plugins: [
        {
          id: 'spending-labels',
          afterDatasetsDraw(chart) {
            const { ctx, chartArea } = chart;
            const bars = chart.getDatasetMeta(0).data;

            ctx.save();
            ctx.font = '15px "Inter Variable", sans-serif';
            ctx.fillStyle = '#18221c';
            ctx.textBaseline = 'bottom';

            for (let index = 0; index < bars.length; index++) {
              const bar = bars[index];
              const item = items[index];
              const labelText = `${item.category} · ${currencyFormat.format(dollars(item.amount))}`;
              ctx.fillText(labelText, chartArea.left, bar.y - 12);
            }

            ctx.restore();
          }
        }
      ]
    };
  }
}
