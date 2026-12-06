import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import {
  ActivatedRoute,
  convertToParamMap,
  ParamMap,
  provideRouter,
  Router,
} from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../core/services/auth/auth.service';
import { MaterialModule } from '../../material.module';
import { ForgetPasswordComponent } from './forget-password.component';

function createJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('ForgetPasswordComponent', () => {
  let component: ForgetPasswordComponent;
  let fixture: ComponentFixture<ForgetPasswordComponent>;
  let queryParamMap$: BehaviorSubject<ParamMap>;
  let authService: AuthService;
  let router: Router;

  beforeEach(async () => {
    queryParamMap$ = new BehaviorSubject<ParamMap>(convertToParamMap({}));

    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule],
      declarations: [ForgetPasswordComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParamMap$.asObservable() },
        },
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ForgetPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('requires email on resetPasswordForm', () => {
    component.resetPasswordForm.patchValue({ email: '' });
    expect(component.email?.hasError('required')).toBe(true);
  });

  it('sets tokenInvalid=true when ?token= is missing', () => {
    expect(component.tokenInvalid).toBe(true);
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    const submitBtn = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement | null;
    expect(alert?.textContent).toContain('This password reset link is invalid or has expired.');
    expect(submitBtn?.disabled).toBe(true);
  });

  it('handles malformed ?token= without throwing and sets tokenInvalid=true', () => {
    expect(() => {
      queryParamMap$.next(convertToParamMap({ token: 'not-a-jwt' }));
    }).not.toThrow();
    expect(component.tokenInvalid).toBe(true);
  });

  it('sets tokenInvalid=true when ?token= is missing email or exp', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    queryParamMap$.next(convertToParamMap({ token: createJwt({ exp: futureExp }) }));
    expect(component.tokenInvalid).toBe(true);

    queryParamMap$.next(convertToParamMap({ token: createJwt({ email: 'user@example.com' }) }));
    expect(component.tokenInvalid).toBe(true);

    queryParamMap$.next(convertToParamMap({ token: createJwt({ email: '   ', exp: futureExp }) }));
    expect(component.tokenInvalid).toBe(true);
  });

  it('does not call AuthService.activate() when token is missing or expired', () => {
    const activateSpy = vi.spyOn(authService, 'activate').mockReturnValue(of({ status: true }));

    // Missing token case
    component.resetPasswordForm.setValue({
      email: 'user@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    });
    component.onSubmit();
    expect(activateSpy).not.toHaveBeenCalled();

    // Expired JWT case
    const pastExp = Math.floor(Date.now() / 1000) - 60;
    queryParamMap$.next(
      convertToParamMap({ token: createJwt({ email: 'user@example.com', exp: pastExp }) }),
    );
    expect(component.tokenInvalid).toBe(true);

    component.resetPasswordForm.setValue({
      email: 'user@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    });
    component.onSubmit();
    expect(activateSpy).not.toHaveBeenCalled();
  });

  it('decodes valid token, sets tokenInvalid=false, and calls AuthService.activate() on submit', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const validToken = createJwt({ email: 'user@example.com', exp: futureExp });
    const activateSpy = vi.spyOn(authService, 'activate').mockReturnValue(of({ status: true }));
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    queryParamMap$.next(convertToParamMap({ token: validToken }));

    expect(component.tokenInvalid).toBe(false);
    expect(component.userEmail).toBe('user@example.com');
    expect(component.email?.value).toBe('user@example.com');

    component.resetPasswordForm.patchValue({
      password: 'newPassword123!',
      confirmPassword: 'newPassword123!',
    });
    component.onSubmit();

    expect(activateSpy).toHaveBeenCalledTimes(1);
    expect(activateSpy).toHaveBeenCalledWith({
      activationToken: validToken,
      email: 'user@example.com',
      password: 'newPassword123!',
    });
    expect(navigateSpy).toHaveBeenCalledWith(['/auth/login']);
  });

  it('enforces 8..256 chars and lower/upper/digit/special char on password', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    queryParamMap$.next(
      convertToParamMap({ token: createJwt({ email: 'user@example.com', exp: futureExp }) }),
    );

    component.resetPasswordForm.patchValue({ password: 'weak', confirmPassword: 'weak' });
    expect(component.password?.valid).toBe(false);

    component.resetPasswordForm.patchValue({
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(component.password?.valid).toBe(false); // missing special char

    component.resetPasswordForm.patchValue({
      password: 'A1!' + 'a'.repeat(254),
      confirmPassword: 'A1!' + 'a'.repeat(254),
    });
    expect(component.password?.hasError('maxlength')).toBe(true);

    component.resetPasswordForm.patchValue({
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    expect(component.password?.valid).toBe(true);
  });
});
