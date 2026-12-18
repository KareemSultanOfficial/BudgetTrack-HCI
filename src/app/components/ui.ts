import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';

// Displays the page title and subtitle at the top of each screen.
@Component({
  selector: 'app-page-heading',
  template: `
    <header class="page-heading">
      <h1>{{ title() }}</h1>
      <p class="muted">{{ description() }}</p>
    </header>
  `
})
export class PageHeadingComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}

// Displays a small KPI card with a label and formatted value.
@Component({
  selector: 'app-summary-card',
  template: `
    <div class="panel summary-card">
      <p class="muted">{{ label() }}</p>
      <strong>{{ value() }}</strong>
    </div>
  `
})
export class SummaryCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
}

// Renders Edit and Delete action links for a table row.
@Component({
  selector: 'app-record-actions',
  template: `
    <div class="record-actions">
      <button type="button" class="text-action" [attr.aria-label]="'Edit ' + name()" (click)="edit.emit()">Edit</button>
      <span aria-hidden="true"> / </span>
      <button type="button" class="text-action" [attr.aria-label]="'Delete ' + name()" (click)="remove.emit()">Delete</button>
    </div>
  `
})
export class RecordActionsComponent {
  readonly name = input.required<string>();
  readonly edit = output<void>();
  readonly remove = output<void>();
}

// Displays either a loading progress bar or a connection error banner with a retry button.
@Component({
  selector: 'app-data-status',
  imports: [MatButtonModule, MatProgressBarModule],
  template: `
    @if (error()) {
      <div class="panel data-state" role="alert">
        <p>{{ error() }}</p>
        <button mat-stroked-button type="button" (click)="retry.emit()">Try again</button>
      </div>
    } @else if (loading()) {
      <div class="panel data-state" role="status">
        <p>Loading {{ label() }}…</p>
        <mat-progress-bar mode="indeterminate" [attr.aria-label]="'Loading ' + label()" />
      </div>
    }
  `
})
export class DataStatusComponent {
  readonly label = input.required<string>();
  readonly loading = input(false);
  readonly error = input('');
  readonly retry = output<void>();
}

// Wraps Angular Material's progress bar and keeps values clamped between 0 and 100.
@Component({
  selector: 'app-progress',
  imports: [MatProgressBarModule],
  template: `
    <mat-progress-bar
      [value]="bounded()"
      [attr.aria-label]="label()"
      [class.over-budget]="over()"
      [class.trackless]="trackless()"
    />
  `
})
export class ProgressComponent {
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  readonly over = input(false);
  readonly trackless = input(false);

  readonly bounded = computed(() => {
    const current = this.value();
    if (current < 0) {
      return 0;
    }
    if (current > 100) {
      return 100;
    }
    return current;
  });
}
