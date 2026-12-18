import { formatCurrency } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

// Formats an integer amount in cents into a US dollar string (for example, 1250 -> $12.50).
@Pipe({ name: 'usd' })
export class UsdPipe implements PipeTransform {
  transform(amountInCents: number, digits?: string): string {
    let format = digits;
    if (!format) {
      if (amountInCents % 100 === 0) {
        format = '1.0-0';
      } else {
        format = '1.2-2';
      }
    }

    return formatCurrency(amountInCents / 100, 'en-US', '$', 'USD', format);
  }
}
