import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { homeForRole } from '../../core/auth/auth.guard';
import { UiFormFieldComponent } from '../../shared/ui-form-field/ui-form-field.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, UiFormFieldComponent],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.css'
})
export class LoginPageComponent {
  private readonly authService = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly isSubmitting = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    email: ['admin@medicare.local', [Validators.required, Validators.email]],
    password: ['Admin@123456', [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.isSubmitting.set(true);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (response) => {
        this.isSubmitting.set(false);
        this.router.navigateByUrl(homeForRole(response.user.role));
      },
      error: () => {
        this.isSubmitting.set(false);
        this.errorMessage.set('Email hoặc mật khẩu không đúng. Vui lòng kiểm tra lại.');
      }
    });
  }
}
