import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  DataStatusComponent,
  PageHeadingComponent,
  SummaryCardComponent
} from '../../components/ui';
import { Goal } from '../../models/finance';
import { GoalsService } from '../../services/goals.service';
import { RecordDialogService } from '../../services/record-dialog.service';
import { cents, dollars, localDate, percentage, sum } from '../../shared/finance';
import { UsdPipe } from '../../shared/usd.pipe';

@Component({
  selector: 'app-goals',
  imports: [
    DatePipe,
    UsdPipe,
    MatButtonModule,
    DataStatusComponent,
    PageHeadingComponent,
    SummaryCardComponent
  ],
  templateUrl: './goals.component.html'
})
export class GoalsComponent {
  readonly service = inject(GoalsService);
  private readonly dialogs = inject(RecordDialogService);
  readonly percentage = percentage;

  // Sort goals with the largest target first.
  readonly rows = computed(() => {
    const sorted = [...this.service.state().items];
    sorted.sort((a, b) => {
      if (b.target !== a.target) {
        return b.target - a.target;
      }
      return a.name.localeCompare(b.name);
    });
    return sorted;
  });

  readonly saved = computed(() => {
    return sum(this.rows(), goal => goal.saved);
  });

  // Counts goals that have not reached their target yet.
  readonly active = computed(() => {
    let count = 0;
    for (const goal of this.rows()) {
      if (goal.saved < goal.target) {
        count = count + 1;
      }
    }
    return count;
  });

  edit(goal?: Goal) {
    let title = 'Add goal';
    let nameValue = '';
    let targetValue: number | null = null;
    let savedValue = 0;
    let deadlineValue = localDate();

    if (goal) {
      title = 'Edit goal';
      nameValue = goal.name;
      targetValue = dollars(goal.target);
      savedValue = dollars(goal.saved);
      deadlineValue = goal.deadline;
    }

    this.dialogs.edit({
      title,
      fields: [
        { key: 'name', label: 'Goal name', type: 'text', value: nameValue },
        { key: 'target', label: 'Target amount (USD)', type: 'money', value: targetValue },
        { key: 'saved', label: 'Saved amount (USD)', type: 'savings', value: savedValue },
        { key: 'deadline', label: 'Deadline', type: 'date', value: deadlineValue }
      ],
      save: value => {
        return this.service.saveGoal(
          {
            name: String(value['name']).trim(),
            target: cents(Number(value['target'])),
            saved: cents(Number(value['saved'])),
            deadline: String(value['deadline'])
          },
          goal
        );
      }
    });
  }

  update(goal: Goal) {
    this.dialogs.edit({
      title: 'Update savings',
      action: 'Update savings',
      fields: [
        { key: 'saved', label: 'Saved amount (USD)', type: 'savings', value: dollars(goal.saved) }
      ],
      save: value => {
        return this.service.updateSavings(goal, cents(Number(value['saved'])));
      }
    });
  }

  remove(goal: Goal) {
    this.dialogs.confirm({
      name: goal.name,
      kind: 'goal',
      remove: () => this.service.remove(goal)
    });
  }
}
