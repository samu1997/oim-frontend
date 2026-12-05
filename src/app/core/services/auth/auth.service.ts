import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, catchError, Observable, tap, throwError } from 'rxjs';
import { Router } from '@angular/router';

import { jwtDecode } from 'jwt-decode';
import { MatSnackBar } from '@angular/material/snack-bar';

import { User } from '../../models/user.model';
import { localStorageService } from '../common/localstorage';
import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  // Exposed observables for components to subscribe to
  currentUser$ = this.currentUserSubject.asObservable();
  isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private readonly apiUrl = `${environment.apiUrl}/auth`;

  constructor(
    private readonly http: HttpClient,
    private router: Router,
    private snackBar: MatSnackBar,
    public localStorageService: localStorageService,
  ) {}

  storeToken(token: string): void {
    this.localStorageService.setCustomToken('token', token);
  }
  getToken(): string | null {
    return this.localStorageService.getCustomToken('token');
  }
  deleteToken(): void {
    this.localStorageService.removeCustomToken('token');
  }

  isTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) {
      return true; // Consider token expired if it doesn't exist
    }
    try {
      const decodedToken: { exp?: number } = jwtDecode(token);
      if (!decodedToken.exp) {
        return false;
      }
      const expiryTime = decodedToken.exp * 1000; // Convert to milliseconds
      return expiryTime < Date.now();
    } catch {
      return true;
    }
  }

  login(data: { email: string; password: string }): Observable<any> {
    return this.http.post<{ token: string; user: User }>(`${this.apiUrl}/login`, data).pipe(
      tap(response => {
        this.setSession(response);
        this.currentUserSubject.next(response.user);
        this.isAuthenticatedSubject.next(true);
        this.snackBar.open('Login successful', 'Close', { duration: 3000 });
      }),
      catchError(error => {
        this.snackBar.open(error.error.message || 'Login failed', 'Close', { duration: 3000 });
        return throwError(() => error);
      }),
    );
  }

  activate(data: { activationToken: string; email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/activate`, data);
  }

  logout(): void {
    this.localStorageService.removeCustomToken('token');
    this.localStorageService.removeCustomToken('user');
    this.localStorageService.removeCustomToken('expiresAt');

    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.snackBar.open('You have been logged out', 'Close', { duration: 3000 });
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
    const expiresAt = this.localStorageService.getCustomToken('expiresAt');
    const user = this.localStorageService.getCustomToken('user');

    if (token && expiresAt && new Date().getTime() < +expiresAt) {
      // Token is still valid
      let parsedUser: User | null = null;
      if (user && user !== 'undefined') {
        try {
          parsedUser = JSON.parse(user);
        } catch {
          parsedUser = null;
        }
      }
      this.currentUserSubject.next(parsedUser);
      this.isAuthenticatedSubject.next(true);
    } else if (token) {
      // Token has expired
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

  private setSession(authResult: { token: string; user: User }): void {
    // Set token expiration to 24 hours from now
    const expiresAt = new Date().getTime() + 24 * 60 * 60 * 1000;

    this.localStorageService.setCustomToken('token', authResult.token);
    this.localStorageService.setCustomToken('user', JSON.stringify(authResult.user));
    this.localStorageService.setCustomToken('expiresAt', expiresAt.toString());
  }
}
