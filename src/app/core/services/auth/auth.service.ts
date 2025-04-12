import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiUrl = 'http://localhost:4201/auth';

  constructor(private readonly http: HttpClient) {}

  storeToken(token: string): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('token', token);
    }
  }
  getToken(): string | null {
    if (isPlatformBrowser(this.platformId)) {
      return localStorage.getItem('token');
    }
    return null;
  }
  deleteToken(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('token');
    }
  }

  isTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) {
      return true; // Consider token expired if it doesn't exist
    }
    const decodedToken: any = jwtDecode(token);
    const expiryTime = decodedToken.exp * 1000; // Convert to milliseconds
    return expiryTime < Date.now();
  }

  login(data: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  activate(data: { activationToken: string; email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/activate`, data);
  }
}
