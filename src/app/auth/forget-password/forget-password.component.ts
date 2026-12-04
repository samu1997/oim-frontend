import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { jwtDecode } from 'jwt-decode';

import { AuthService } from '../../core/services/auth/auth.service';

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

  constructor(
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    this.resetPasswordForm = this.fb.group({
      email: ['', [Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    });
  }

  ngOnInit() {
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

  // Getter methods for form controls (for easy access in template)
  get email() {
    return this.resetPasswordForm.get('email');
  }
  get password() {
    return this.resetPasswordForm.get('password');
  }
  get confirmPassword() {
    return this.resetPasswordForm.get('confirmPassword');
  }

  onSubmit() {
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
