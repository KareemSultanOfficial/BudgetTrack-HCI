import { Injectable } from '@angular/core';
import { Income } from '../models/finance';
import { RecordStore } from './record.store';

@Injectable({ providedIn: 'root' })
export class IncomeService extends RecordStore<Income> {
  constructor() { super('income'); }
}
