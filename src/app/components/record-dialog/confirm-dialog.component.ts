import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { writeError } from '../../shared/errors';

export interface ConfirmData {
  name: string;
  kind: string;
  remove: () => Promise<void>;
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>Delete {{ data.kind }}?</h2>
    <mat-dialog-content>
      <p>Delete <strong>{{ data.name }}</strong> from your records?</p>
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button" [disabled]="busy()">Cancel</button>
      <button mat-flat-button class="danger-button" type="button" [disabled]="busy()" (click)="confirm()">
        {{ getDeleteLabel() }}
      </button>
    </mat-dialog-actions>
  `
})
export class ConfirmDialogComponent {
  readonly data = inject<ConfirmData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<ConfirmDialogComponent, boolean>>(MatDialogRef);
  readonly busy = signal(false);
  readonly error = signal('');

  getDeleteLabel(): string {
    if (this.busy()) {
      return 'Deleting…';
    }
    return 'Delete';
  }

  async confirm() {
    this.busy.set(true);
    this.error.set('');
    this.dialogRef.disableClose = true;

    try {
      await this.data.remove();
      this.dialogRef.close(true);
    } catch (error) {
      this.error.set(
        writeError(error, 'Could not delete this record. Check your connection and try again.')
      );
    } finally {
      this.dialogRef.disableClose = false;
      this.busy.set(false);
    }
  }
}
