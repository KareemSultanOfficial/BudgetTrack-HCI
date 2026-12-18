// List of supported spending and budget categories.
export const CATEGORIES = [
  'Food',
  'Transport',
  'Bills',
  'Shopping',
  'Housing',
  'Health',
  'Entertainment',
  'Other'
] as const;

export type Category = (typeof CATEGORIES)[number];

// Base fields shared by every record stored for a signed-in user in Firestore.
export interface OwnedRecord {
  id: string;
  userId: string;
}

export interface Expense extends OwnedRecord {
  name: string;
  amount: number; // Stored in integer cents to avoid rounding errors.
  category: Category;
  date: string; // Local date formatted as YYYY-MM-DD.
  recurring: boolean;
}

export interface Income extends OwnedRecord {
  source: string;
  amount: number; // Stored in integer cents.
  date: string; // Local date formatted as YYYY-MM-DD.
}

export interface Budget extends OwnedRecord {
  category: Category;
  limit: number; // Stored in integer cents.
  month: string; // Month formatted as YYYY-MM.
}

export interface GoalSnapshot {
  saved: number;
  target: number;
}

export interface Goal extends OwnedRecord {
  name: string;
  target: number; // Stored in integer cents.
  saved: number; // Stored in integer cents.
  deadline: string; // Local date formatted as YYYY-MM-DD.
  history: Record<string, GoalSnapshot>;
}

// Form input shapes (same fields as the records, without id and userId).
export interface ExpenseInput {
  name: string;
  amount: number;
  category: Category;
  date: string;
  recurring: boolean;
}

export interface IncomeInput {
  source: string;
  amount: number;
  date: string;
}

export interface BudgetInput {
  category: Category;
  limit: number;
  month: string;
}

export interface GoalInput {
  name: string;
  target: number;
  saved: number;
  deadline: string;
}

export type RecordInput<T extends OwnedRecord> = Omit<T, keyof OwnedRecord>;

// Loading, data, and error state for a Firestore collection.
export interface ListState<T> {
  items: T[];
  loading: boolean;
  error: string;
}
