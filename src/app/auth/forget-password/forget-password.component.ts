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
      email: ['', [Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    });
    this.themeMode$ = this.themeService.mode$;
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      this.token = params.get('token');
      if (this.token) {
        const decodedToken: { email: string; exp: number; iat: number } = jwtDecode(this.token);
        this.userEmail = decodedToken.email;
        this.resetPasswordForm.patchValue({
          email: this.userEmail,
        });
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
    if (this.password?.value !== this.confirmPassword?.value) {
      this.passwordMismatchError = true;
      return;
    }
    if (this.resetPasswordForm.valid) {
      this.passwordMismatchError = false;

      this.authService
        .activate({
          activationToken: this.token || '',
          password: this.resetPasswordForm.value.password,
          email: this.resetPasswordForm.value.email,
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
