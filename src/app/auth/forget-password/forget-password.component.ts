import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';

import { jwtDecode } from 'jwt-decode';

import { AuthService } from '../../core/services/auth/auth.service';
import { ThemeMode, ThemeService } from '../../core/services/theme/theme.service';

@Component({
  selector: 'app-forget-password',
  standalone: false,
  templateUrl: './forget-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './forget-password.component.scss',
})
export class ForgetPasswordComponent implements OnInit {
  passwordMismatchError: boolean = false;
  tokenInvalid: boolean = false;
  resetPasswordForm: FormGroup;
  token: string | null = null;
  userEmail: string | null = '';
  hide: boolean = true;
  themeMode$: Observable<ThemeMode>;

  constructor(
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private themeService: ThemeService,
  ) {
    this.resetPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.maxLength(256),
          Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,256}$/),
        ],
      ],
      confirmPassword: ['', [Validators.required, Validators.maxLength(256)]],
    });
    this.themeMode$ = this.themeService.mode$;
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      this.token = params.get('token');
      this.tokenInvalid = false;
      this.userEmail = '';
      this.resetPasswordForm.patchValue({ email: '' });

      if (!this.token) {
        this.tokenInvalid = true;
        return;
      }

      try {
        const decodedToken = jwtDecode<{ email?: unknown; exp?: unknown; iat?: unknown }>(
          this.token,
        );
        const hasValidEmail =
          typeof decodedToken.email === 'string' && decodedToken.email.trim().length > 0;
        const hasValidExp =
          typeof decodedToken.exp === 'number' &&
          Number.isFinite(decodedToken.exp) &&
          decodedToken.exp * 1000 > Date.now();

        if (!hasValidEmail || !hasValidExp) {
          this.tokenInvalid = true;
          return;
        }

        this.userEmail = decodedToken.email as string;
        this.resetPasswordForm.patchValue({
          email: this.userEmail,
        });
      } catch {
        this.tokenInvalid = true;
      }
    });
  }

  get email() {
    return this.resetPasswordForm.get('email');
  }

  get password() {
    return this.resetPasswordForm.get('password');
  }

  get confirmPassword() {
    return this.resetPasswordForm.get('confirmPassword');
  }

  toggleTheme(): void {
    this.themeService.toggleMode();
  }

  onSubmit(): void {
    if (!this.token || this.tokenInvalid) {
      return;
    }
    if (this.password?.value !== this.confirmPassword?.value) {
      this.passwordMismatchError = true;
      return;
    }
    if (this.resetPasswordForm.valid) {
      this.passwordMismatchError = false;

      this.authService
        .activate({
          activationToken: this.token,
          password: this.resetPasswordForm.value.password,
          email: this.userEmail ?? '',
        })
        .subscribe({
          next: data => {
            if (data.status) {
              this.router.navigate(['/auth/login']);
            }
          },
        });
    }
  }
}
