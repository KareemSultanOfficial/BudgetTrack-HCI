import { booleanAttribute, Component, inject, input, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { authError } from '../../shared/errors';
import { nonBlank } from '../../shared/validators';

// Form-level validator used on the registration form to check that both passwords match.
function passwordsMatch(form: AbstractControl): ValidationErrors | null {
  const password = form.get('password')?.value;
  const confirmPassword = form.get('confirmPassword')?.value;

  if (password === confirmPassword) {
    return null;
  }
  return { mismatch: true };
}

@Component({
  selector: 'app-auth',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule],
  templateUrl: './auth.component.html'
})
export class AuthComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  // Bound from the route's data ({ register: true }) in app.routes.ts.
  readonly register = input(false, { transform: booleanAttribute });
  readonly busy = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    name: this.fb.control('', [Validators.required, nonBlank, Validators.maxLength(100)]),
    email: this.fb.control('', [Validators.required, Validators.email]),
    password: this.fb.control('', [Validators.required]),
    confirmPassword: this.fb.control('', [Validators.required])
  });

  ngOnInit() {
    // Registration requires at least 6 characters and matching passwords.
    if (this.register()) {
      this.form.controls.password.addValidators(Validators.minLength(6));
      this.form.controls.password.updateValueAndValidity();
      this.form.addValidators(passwordsMatch);
      this.form.updateValueAndValidity();
    }
  }

  getSubmitLabel(): string {
    if (this.busy()) {
      if (this.register()) {
        return 'Creating account…';
      }
      return 'Logging in…';
    }

    if (this.register()) {
      return 'Create account';
    }
    return 'Log in';
  }

  async submit() {
    if (this.busy()) {
      return;
    }

    this.form.markAllAsTouched();
    this.error.set('');

    const isRegister = this.register();
    const controls = this.form.controls;

    if (isRegister) {
      if (this.form.invalid) {
        return;
      }
    } else {
      if (controls.email.invalid || controls.password.invalid) {
        return;
      }
    }

    this.busy.set(true);
    const values = this.form.getRawValue();

    try {
      if (isRegister) {
        await this.auth.register(values.name.trim(), values.email.trim(), values.password);
      } else {
        await this.auth.login(values.email.trim(), values.password);
      }
      await this.router.navigateByUrl('/dashboard', { replaceUrl: true });
    } catch (error) {
      this.error.set(authError(error));
    } finally {
      this.busy.set(false);
    }
  }
}
