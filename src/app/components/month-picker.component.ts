import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-month-picker',
  template: `
    <input
      class="month-picker"
      type="month"
      min="1900-01"
      [value]="value()"
      [attr.aria-label]="label()"
      (change)="select($event)"
    >
  `
})
export class MonthPickerComponent {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  readonly monthChange = output<string>();

  select(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    const isValidFormat = /^\d{4}-(0[1-9]|1[0-2])$/.test(inputElement.value);

    if (inputElement.validity.valid && isValidFormat) {
      this.monthChange.emit(inputElement.value);
    } else {
      // Restore the previous valid month if the input was cleared or invalid.
      inputElement.value = this.value();
    }
  }
}
