import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth/auth.service';
import { MaterialModule } from '../../material.module';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: AuthService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule],
      declarations: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('navigates to /dashboard when login succeeds with { token, user }', () => {
    const mockUser: User = {
      _id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      role: 'employee',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const loginSpy = vi
      .spyOn(authService, 'login')
      .mockReturnValue(of({ token: 'mock-jwt-token', user: mockUser }));
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'password123',
    });
    component.onSubmit();

    expect(loginSpy).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password123',
    });
    expect(component.isLoading).toBe(false);
    expect(component.loginData).toEqual({ message: '', status: true });
    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('rejects password longer than 256 chars and email longer than 254 chars', () => {
    component.loginForm.setValue({
      email: 'a'.repeat(245) + '@example.com',
      password: 'a'.repeat(257),
    });

    expect(component.email?.hasError('maxlength')).toBe(true);
    expect(component.password?.hasError('maxlength')).toBe(true);
    expect(component.loginForm.valid).toBe(false);
  });
});
