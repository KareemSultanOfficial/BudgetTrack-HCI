import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConfirmData, ConfirmDialogComponent } from '../components/record-dialog/confirm-dialog.component';
import { RecordDialogComponent, RecordDialogData } from '../components/record-dialog/record-dialog.component';

@Injectable({ providedIn: 'root' })
export class RecordDialogService {
  private readonly dialog = inject(MatDialog);
  private readonly snackbar = inject(MatSnackBar);

  // Opens the add/edit dialog and shows a confirmation snack bar when saved.
  edit(data: RecordDialogData) {
    const dialogRef = this.dialog.open<RecordDialogComponent, RecordDialogData, boolean>(
      RecordDialogComponent,
      {
        data,
        width: '440px',
        maxWidth: 'calc(100vw - 32px)',
        ariaLabel: data.title
      }
    );

    dialogRef.afterClosed().subscribe(saved => {
      if (saved) {
        this.snackbar.open('Changes saved.', 'Dismiss', { duration: 3500 });
      }
    });
  }

  // Opens the delete confirmation dialog and shows a snack bar after deletion.
  confirm(data: ConfirmData) {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmData, boolean>(
      ConfirmDialogComponent,
      {
        data,
        width: '400px',
        maxWidth: 'calc(100vw - 32px)',
        ariaLabel: `Delete ${data.kind}`,
        role: 'alertdialog'
      }
    );

    dialogRef.afterClosed().subscribe(deleted => {
      if (deleted) {
        this.snackbar.open('Record deleted.', 'Dismiss', { duration: 3500 });
      }
    });
  }
}
