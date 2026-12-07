import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, OnDestroy, PLATFORM_ID } from '@angular/core';

import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, catchError, EMPTY, finalize, Observable, tap, throwError } from 'rxjs';
import { Router } from '@angular/router';

import { jwtDecode } from 'jwt-decode';
import { MatSnackBar } from '@angular/material/snack-bar';

import { User, UserRole } from '../../models/user.model';
import { localStorageService } from '../common/localstorage';
import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class AuthService implements OnDestroy {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  // Exposed observables for components to subscribe to
  currentUser$ = this.currentUserSubject.asObservable();
  isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly storageListener = (event: StorageEvent): void => {
    if (event.key === null || (event.key === 'token' && event.newValue === null)) {
      this.currentUserSubject.next(null);
      this.isAuthenticatedSubject.next(false);
      return;
    }

    if (event.key === 'token' || event.key === 'user' || event.key === 'expiresAt') {
      this.checkAuthStatus();
    }
  };

  constructor(
    private readonly http: HttpClient,
    private router: Router,
    private snackBar: MatSnackBar,
    public localStorageService: localStorageService,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('storage', this.storageListener);
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('storage', this.storageListener);
    }
  }

  storeToken(token: string): void {
    this.localStorageService.setCustomToken('token', token);
  }
  getToken(): string | null {
    return this.localStorageService.getCustomToken('token');
  }
  deleteToken(): void {
    this.localStorageService.removeCustomToken('token');
  }

  isTokenExpired(tokenOverride?: string | null): boolean {
    const token = tokenOverride !== undefined ? tokenOverride : this.getToken();
    if (!token) {
      return true; // Consider token expired if it doesn't exist
    }
    try {
      const decodedToken = jwtDecode<{ exp?: unknown }>(token);
      if (
        typeof decodedToken.exp !== 'number' ||
        !Number.isFinite(decodedToken.exp) ||
        decodedToken.exp <= 0
      ) {
        return true;
      }
      const expiryTime = decodedToken.exp * 1000; // Convert to milliseconds
      return expiryTime <= Date.now();
    } catch {
      return true;
    }
  }

  login(data: { email: string; password: string }): Observable<{ token: string; user: User }> {
    return this.http.post<{ token: string; user: User }>(`${this.apiUrl}/login`, data).pipe(
      tap(response => {
        if (
          !response?.token ||
          !this.isValidUser(response?.user) ||
          this.isTokenExpired(response.token)
        ) {
          throw new Error('Invalid login response');
        }
        const normalizedUser: User = {
          ...response.user,
          _id: response.user._id || response.user.id || '',
        };
        this.setSession({ ...response, user: normalizedUser });
        this.currentUserSubject.next(normalizedUser);
        this.isAuthenticatedSubject.next(true);
        this.snackBar.open('Login successful', 'Close', { duration: 3000 });
      }),
      catchError(error => {
        this.snackBar.open(error?.error?.message || 'Login failed', 'Close', { duration: 3000 });
        return throwError(() => error);
      }),
    );
  }

  activate(data: { activationToken: string; email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/activate`, data).pipe(
      tap(() => {
        this.clearLocalSession();
      }),
    );
  }

  logout(): void {
    const token = this.getToken();
    if (!token) {
      this.finishLogout();
      return;
    }

    this.http
      .post(`${this.apiUrl}/logout`, {})
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.finishLogout()),
      )
      .subscribe();
  }

  private clearLocalSession(): void {
    this.localStorageService.removeCustomToken('token');
    this.localStorageService.removeCustomToken('user');
    this.localStorageService.removeCustomToken('expiresAt');
    this.localStorageService.removeCustomToken('cart');

    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
  }

  private finishLogout(): void {
    this.clearLocalSession();
    this.snackBar.open('You have been logged out', 'Close', { duration: 3000 });
    if (this.router.url.startsWith('/auth/login')) {
      return;
    }
    this.router
      .navigate(['/auth/login'], { replaceUrl: true })
      .then(navigated => {
        if (!navigated) {
          window.location.assign('/auth/login');
        }
      })
      .catch(() => window.location.assign('/auth/login'));
  }

  checkAuthStatus(): void {
    const token = this.localStorageService.getCustomToken('token');
    const user = this.localStorageService.getCustomToken('user');

    if (token && !this.isTokenExpired(token)) {
      let parsedUser: User | null = null;
      if (user && user !== 'undefined') {
        try {
          const candidate: unknown = JSON.parse(user);
          if (this.isValidUser(candidate)) {
            parsedUser = {
              ...candidate,
              _id: candidate._id || candidate.id || '',
            };
          }
        } catch {
          parsedUser = null;
        }
      }

      if (parsedUser) {
        this.currentUserSubject.next(parsedUser);
        this.isAuthenticatedSubject.next(true);
        return;
      }

      this.logout();
    } else if (token) {
      // Token has expired or is invalid
      this.logout();
    }
  }

  // Helper method to get current user
  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  // Helper method to check if user is admin
  isAdmin(): boolean {
    return this.currentUser?.role === 'admin' || this.currentUser?.role === 'superAdmin';
  }

  isManager(): boolean {
    return this.currentUser?.role === 'manager';
  }

  isWarehouse(): boolean {
    return this.currentUser?.role === 'warehouse';
  }

  hasAnyRole(roles: readonly UserRole[]): boolean {
    return !!this.currentUser && roles.includes(this.currentUser.role);
  }

  private isValidUser(value: unknown): value is User {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const candidate = value as Partial<User>;
    if (candidate.isActive === false) {
      return false;
    }
    const validRoles: readonly string[] = [
      'employee',
      'manager',
      'warehouse',
      'admin',
      'superAdmin',
    ];
    const hasId =
      (typeof candidate._id === 'string' && candidate._id.trim().length > 0) ||
      (typeof candidate.id === 'string' && candidate.id.trim().length > 0);
    return (
      hasId &&
      typeof candidate.email === 'string' &&
      candidate.email.trim().length > 0 &&
      typeof candidate.role === 'string' &&
      validRoles.includes(candidate.role)
    );
  }

  private setSession(authResult: { token: string; user: User }): void {
    let expiresAt = Date.now();
    try {
      const decoded = jwtDecode<{ exp?: unknown }>(authResult.token);
      if (typeof decoded.exp === 'number' && Number.isFinite(decoded.exp) && decoded.exp > 0) {
        expiresAt = decoded.exp * 1000;
      }
    } catch {
      expiresAt = Date.now();
    }

    this.localStorageService.setCustomToken('user', JSON.stringify(authResult.user));
    this.localStorageService.setCustomToken('expiresAt', expiresAt.toString());
    this.localStorageService.setCustomToken('token', authResult.token);
  }
}
