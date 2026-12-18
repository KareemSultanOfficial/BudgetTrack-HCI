import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { cents, MAX_AMOUNT } from './finance';

// Ensures a text field is not empty or made of spaces only.
export const nonBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  if (typeof control.value === 'string' && control.value.trim().length > 0) {
    return null;
  }
  return { blank: true };
};

// Ensures an amount is within bounds and has at most two decimal places.
export function money(minimum: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { money: true };
    }
    if (value < minimum || value > MAX_AMOUNT) {
      return { money: true };
    }
    if (Math.abs(value * 100 - cents(value)) >= 0.00001) {
      return { money: true };
    }

    return null;
  };
}

// Ensures a date string is a real YYYY-MM-DD calendar date from 1900 onward.
export const validDate: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;

  if (typeof value !== 'string') {
    return { calendar: true };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') {
    return { calendar: true };
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime())) {
    return { calendar: true };
  }

  if (parsed.toISOString().slice(0, 10) !== value) {
    return { calendar: true };
  }

  return null;
};

// Ensures a month string uses YYYY-MM format from 1900-01 onward.
export const validMonth: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;

  if (typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= '1900-01') {
    return null;
  }
  return { month: true };
};
