import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CATEGORIES } from '../../models/finance';
import { writeError } from '../../shared/errors';
import { MAX_AMOUNT } from '../../shared/finance';
import { money, nonBlank, validDate, validMonth } from '../../shared/validators';

export type FieldValue = string | number | boolean | null;
export type FieldType = 'text' | 'money' | 'savings' | 'date' | 'month' | 'category' | 'checkbox';

export interface RecordField {
  key: string;
  label: string;
  type: FieldType;
  value: FieldValue;
}

export interface RecordDialogData {
  title: string;
  action?: string;
  fields: RecordField[];
  save: (fields: Record<string, FieldValue>) => Promise<void>;
}

@Component({
  selector: 'app-record-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule
  ],
  templateUrl: './record-dialog.component.html'
})
export class RecordDialogComponent {
  readonly data = inject<RecordDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<RecordDialogComponent, boolean>>(MatDialogRef);

  readonly categories = CATEGORIES;
  readonly maxAmount = MAX_AMOUNT;
  readonly saving = signal(false);
  readonly error = signal('');
  readonly form = new FormGroup<Record<string, FormControl<FieldValue>>>({});

  constructor() {
    // Build one FormControl for each field passed into the dialog.
    for (const field of this.data.fields) {
      const validators = this.getValidators(field.type);
      this.form.addControl(field.key, new FormControl(field.value, validators));
    }
  }

  getErrorMessage(type: FieldType): string {
    switch (type) {
      case 'text':
        return 'Enter a name of up to 100 characters.';
      case 'money':
        return 'Enter $0.01 to $1,000,000 with up to two decimal places.';
      case 'savings':
        return 'Enter $0 to $1,000,000 with up to two decimal places.';
      case 'date':
        return 'Enter a valid date.';
      case 'month':
        return 'Enter a valid month.';
      case 'category':
        return 'Choose a category.';
      case 'checkbox':
        return '';
    }
  }

  getMinAmount(type: FieldType): number {
    if (type === 'money') {
      return 0.01;
    }
    return 0;
  }

  getSubmitLabel(): string {
    if (this.saving()) {
      return 'Saving…';
    }
    if (this.data.action) {
      return this.data.action;
    }
    return 'Save';
  }

  async submit() {
    if (this.saving()) {
      return;
    }

    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const formValues = this.form.getRawValue();
    this.saving.set(true);
    this.error.set('');
    this.form.disable();
    this.dialogRef.disableClose = true;

    try {
      await this.data.save(formValues);
      this.dialogRef.close(true);
    } catch (error) {
      this.error.set(
        writeError(error, 'Could not save this record. Check your connection and try again.')
      );
    } finally {
      this.form.enable();
      this.dialogRef.disableClose = false;
      this.saving.set(false);
    }
  }

  private getValidators(type: FieldType): ValidatorFn[] {
    switch (type) {
      case 'text':
        return [Validators.required, nonBlank, Validators.maxLength(100)];
      case 'money':
        return [money(0.01)];
      case 'savings':
        return [money(0)];
      case 'date':
        return [Validators.required, validDate];
      case 'month':
        return [Validators.required, validMonth];
      case 'category':
        return [Validators.required];
      case 'checkbox':
        return [];
    }
  }
}
