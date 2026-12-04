import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from './auth.service';

function createJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should treat missing token as expired', () => {
    expect(service.isTokenExpired()).toBe(true);
  });

  it('should treat unexpired JWT token as valid', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    service.storeToken(createJwt({ exp: futureExp }));

    expect(service.isTokenExpired()).toBe(false);
  });

  it('should treat expired JWT token as expired', () => {
    const pastExp = Math.floor(Date.now() / 1000) - 3600;
    service.storeToken(createJwt({ exp: pastExp }));

    expect(service.isTokenExpired()).toBe(true);
  });

  it('should treat malformed token as expired without throwing', () => {
    service.storeToken('not-a-valid-jwt');

    expect(() => service.isTokenExpired()).not.toThrow();
    expect(service.isTokenExpired()).toBe(true);
  });
});
