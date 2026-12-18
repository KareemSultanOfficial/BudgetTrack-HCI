import { Injectable } from '@angular/core';
import { Expense } from '../models/finance';
import { RecordStore } from './record.store';

@Injectable({ providedIn: 'root' })
export class ExpensesService extends RecordStore<Expense> {
  constructor() { super('expenses'); }
}
