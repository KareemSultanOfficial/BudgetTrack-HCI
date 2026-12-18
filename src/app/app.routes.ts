import { Routes } from '@angular/router';
import { ShellComponent } from './components/shell/shell.component';
import { signedIn, signedOut } from './guards/auth.guard';

import { AuthComponent } from './pages/auth/auth.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ExpensesComponent } from './pages/expenses/expenses.component';
import { IncomeComponent } from './pages/income/income.component';
import { BudgetsComponent } from './pages/budgets/budgets.component';
import { GoalsComponent } from './pages/goals/goals.component';
import { ReportsComponent } from './pages/reports/reports.component';

export const routes: Routes = [
  { path: 'login', title: 'Login | BudgetTrack', canActivate: [signedOut], component: AuthComponent },
  { path: 'register', title: 'Register | BudgetTrack', canActivate: [signedOut], data: { register: true }, component: AuthComponent },
  {
    path: '', component: ShellComponent, canActivate: [signedIn], canActivateChild: [signedIn],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', title: 'Dashboard | BudgetTrack', loadComponent: () => import('./pages/dashboard/dashboard.component').then(page => page.DashboardComponent) },
      { path: 'expenses', title: 'Expenses | BudgetTrack', loadComponent: () => import('./pages/expenses/expenses.component').then(page => page.ExpensesComponent) },
      { path: 'income', title: 'Income | BudgetTrack', loadComponent: () => import('./pages/income/income.component').then(page => page.IncomeComponent) },
      { path: 'budgets', title: 'Budgets | BudgetTrack', loadComponent: () => import('./pages/budgets/budgets.component').then(page => page.BudgetsComponent) },
      { path: 'goals', title: 'Goals | BudgetTrack', loadComponent: () => import('./pages/goals/goals.component').then(page => page.GoalsComponent) },
      { path: 'reports', title: 'Reports | BudgetTrack', loadComponent: () => import('./pages/reports/reports.component').then(page => page.ReportsComponent) }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
