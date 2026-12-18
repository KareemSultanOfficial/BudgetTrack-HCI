import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="app-layout">
      <a class="skip-link" href="#main-content">Skip to content</a>
      <aside class="sidebar">
        <a class="brand" routerLink="/dashboard">BudgetTrack</a>
        <nav aria-label="Main navigation">
          @for (page of pages; track page.path) {
            <a [routerLink]="page.path" routerLinkActive="active" ariaCurrentWhenActive="page">{{ page.label }}</a>
          }
        </nav>
        <button class="logout text-action" type="button" [disabled]="leaving()" (click)="logout()">Log out</button>
        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
      </aside>
      <main id="main-content" class="main-content" tabindex="-1">
        <router-outlet />
      </main>
    </div>
  `
})
export class ShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly leaving = signal(false);
  readonly error = signal('');
  readonly pages = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Expenses', path: '/expenses' },
    { label: 'Income', path: '/income' },
    { label: 'Budgets', path: '/budgets' },
    { label: 'Goals', path: '/goals' },
    { label: 'Reports', path: '/reports' }
  ];

  constructor() {
    // Redirect to the login page immediately when the user logs out.
    effect(() => {
      if (this.auth.user() === null) {
        this.router.navigateByUrl('/login', { replaceUrl: true });
      }
    });
  }

  async logout() {
    this.leaving.set(true);
    this.error.set('');

    try {
      await this.auth.logout();
    } catch {
      this.error.set('Could not log out. Try again.');
    } finally {
      this.leaving.set(false);
    }
  }
}
