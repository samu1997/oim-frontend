import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { environment } from '../../../../environments/environments';
import { User } from '../../models/user.model';
import { AuthService } from './auth.service';

function createJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

function createMockUser(): User {
  return {
    _id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    role: 'employee',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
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

  describe('AuthService token expiration & session', () => {
    it('treats token without exp claim as expired', () => {
      service.storeToken(createJwt({ sub: 'user-1' }));

      expect(service.isTokenExpired()).toBe(true);
    });

    it('treats token with exp=0 or non-numeric exp as expired', () => {
      service.storeToken(createJwt({ exp: 0 }));
      expect(service.isTokenExpired()).toBe(true);

      service.storeToken(createJwt({ exp: '9999999999' }));
      expect(service.isTokenExpired()).toBe(true);

      service.storeToken(createJwt({ exp: -100 }));
      expect(service.isTokenExpired()).toBe(true);
    });

    it('supports tokenOverride in isTokenExpired()', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      const pastExp = Math.floor(Date.now() / 1000) - 3600;

      expect(service.isTokenExpired(createJwt({ exp: futureExp }))).toBe(false);
      expect(service.isTokenExpired(createJwt({ exp: pastExp }))).toBe(true);
      expect(service.isTokenExpired(null)).toBe(true);
    });

    it('logs out in checkAuthStatus when stored JWT exp is expired even if expiresAt is future', () => {
      const pastExp = Math.floor(Date.now() / 1000) - 60;
      const futureExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
      service.localStorageService.setCustomToken('token', createJwt({ exp: pastExp }));
      service.localStorageService.setCustomToken('expiresAt', futureExpiresAt.toString());
      service.localStorageService.setCustomToken('user', JSON.stringify(createMockUser()));

      const logoutSpy = vi.spyOn(service, 'logout').mockImplementation(() => {});

      service.checkAuthStatus();

      expect(logoutSpy).toHaveBeenCalledTimes(1);
      expect(service.currentUser).toBeNull();
    });

    it('logs out in checkAuthStatus when stored user is invalid or missing', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      service.localStorageService.setCustomToken('token', createJwt({ exp: futureExp }));
      service.localStorageService.setCustomToken('user', 'not-valid-json');

      const logoutSpy = vi.spyOn(service, 'logout').mockImplementation(() => {});

      service.checkAuthStatus();

      expect(logoutSpy).toHaveBeenCalledTimes(1);
    });

    it('hydrates session in checkAuthStatus when token and user are valid', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      const mockUser = createMockUser();
      service.localStorageService.setCustomToken('token', createJwt({ exp: futureExp }));
      service.localStorageService.setCustomToken('user', JSON.stringify(mockUser));

      const logoutSpy = vi.spyOn(service, 'logout').mockImplementation(() => {});

      service.checkAuthStatus();

      expect(logoutSpy).not.toHaveBeenCalled();
      expect(service.currentUser?._id).toBe(mockUser._id);
      expect(service.currentUser?.role).toBe('employee');
    });

    it('rejects malformed response in login() without calling setSession', () => {
      let receivedError: unknown;
      service.login({ email: 'test@example.com', password: 'secret' }).subscribe({
        error: err => {
          receivedError = err;
        },
      });

      const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
      req.flush({});

      expect(receivedError).toBeTruthy();
      expect(service.getToken()).toBeNull();
      expect(service.currentUser).toBeNull();
    });

    it('derives expiresAt from JWT exp * 1000 on login instead of hardcoded 24h', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 1800; // 30 minutes
      const token = createJwt({ exp: futureExp });
      const user = createMockUser();

      service.login({ email: 'test@example.com', password: 'secret' }).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
      req.flush({ token, user });

      expect(service.getToken()).toBe(token);
      expect(service.localStorageService.getCustomToken('expiresAt')).toBe(
        (futureExp * 1000).toString(),
      );
    });

    it('rejects login() when token is expired or user role is invalid', () => {
      const pastExp = Math.floor(Date.now() / 1000) - 60;
      let expiredError: unknown;
      service.login({ email: 'test@example.com', password: 'secret' }).subscribe({
        error: err => {
          expiredError = err;
        },
      });
      const expiredReq = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
      expiredReq.flush({ token: createJwt({ exp: pastExp }), user: createMockUser() });
      expect(expiredError).toBeTruthy();
      expect(service.getToken()).toBeNull();

      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      let invalidRoleError: unknown;
      service.login({ email: 'test@example.com', password: 'secret' }).subscribe({
        error: err => {
          invalidRoleError = err;
        },
      });
      const invalidRoleReq = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
      invalidRoleReq.flush({
        token: createJwt({ exp: futureExp }),
        user: { ...createMockUser(), role: 'owner' },
      });
      expect(invalidRoleError).toBeTruthy();
      expect(service.getToken()).toBeNull();
    });

    it('writes user and expiresAt before token in setSession()', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 1800;
      const token = createJwt({ exp: futureExp });
      const user = createMockUser();
      const setKeys: string[] = [];
      vi.spyOn(service.localStorageService, 'setCustomToken').mockImplementation((key, value) => {
        setKeys.push(key);
        localStorage.setItem(key, value);
      });

      service.login({ email: 'test@example.com', password: 'secret' }).subscribe();
      const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
      req.flush({ token, user });

      expect(setKeys).toEqual(['user', 'expiresAt', 'token']);
    });
  });

  describe('cross-tab storage synchronization', () => {
    it('resets auth subjects without calling logout() when token is removed in another tab', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      const mockUser = createMockUser();
      service.localStorageService.setCustomToken('token', createJwt({ exp: futureExp }));
      service.localStorageService.setCustomToken('user', JSON.stringify(mockUser));
      service.checkAuthStatus();

      expect(service.currentUser?._id).toBe(mockUser._id);

      let isAuthenticated = true;
      const sub = service.isAuthenticated$.subscribe(val => {
        isAuthenticated = val;
      });

      const logoutSpy = vi.spyOn(service, 'logout');
      const removeSpy = vi.spyOn(service.localStorageService, 'removeCustomToken');

      localStorage.removeItem('token');
      window.dispatchEvent(new StorageEvent('storage', { key: 'token', newValue: null }));

      expect(service.currentUser).toBeNull();
      expect(isAuthenticated).toBe(false);
      expect(logoutSpy).not.toHaveBeenCalled();
      expect(removeSpy).not.toHaveBeenCalled();
      sub.unsubscribe();
    });

    it('calls checkAuthStatus() when token changes in another tab', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      const newToken = createJwt({ exp: futureExp, sub: 'user-2' });
      const newUser = { ...createMockUser(), _id: 'user-2', email: 'two@example.com' };

      service.localStorageService.setCustomToken('token', newToken);
      service.localStorageService.setCustomToken('user', JSON.stringify(newUser));

      const checkSpy = vi.spyOn(service, 'checkAuthStatus');

      window.dispatchEvent(new StorageEvent('storage', { key: 'token', newValue: newToken }));

      expect(checkSpy).toHaveBeenCalledTimes(1);
      expect(service.currentUser?._id).toBe('user-2');
    });

    it('calls checkAuthStatus() when user or expiresAt changes in another tab', () => {
      const checkSpy = vi.spyOn(service, 'checkAuthStatus').mockImplementation(() => {});

      window.dispatchEvent(new StorageEvent('storage', { key: 'user', newValue: '{}' }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'expiresAt', newValue: '12345' }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated', newValue: 'abc' }));

      expect(checkSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('activate() clears any stored token and user on success', () => {
    service.localStorageService.setCustomToken('token', 'old-token');
    service.localStorageService.setCustomToken('user', JSON.stringify(createMockUser()));

    service
      .activate({
        activationToken: 'act-token',
        email: 'test@example.com',
        password: 'Password1!',
      })
      .subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/activate`);
    req.flush({ status: true, message: 'Account activated' });

    expect(service.getToken()).toBeNull();
    expect(service.localStorageService.getCustomToken('user')).toBeNull();
  });

  it('logout() calls POST /auth/logout and clears local token and user even on 500', () => {
    service.localStorageService.setCustomToken('token', 'valid-token');
    service.localStorageService.setCustomToken('user', JSON.stringify(createMockUser()));

    service.logout();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/logout`);
    expect(req.request.method).toBe('POST');
    req.flush({ message: 'Logout failed' }, { status: 500, statusText: 'Server Error' });

    expect(service.getToken()).toBeNull();
    expect(service.localStorageService.getCustomToken('user')).toBeNull();
    expect(service.currentUser).toBeNull();
  });

  it('login() normalizes user.id from backend into user._id', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 1800;
    const token = createJwt({ exp: futureExp });

    service.login({ email: 'test@example.com', password: 'secret' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    req.flush({
      token,
      user: { id: 'backend-id-1', email: 'test@example.com', name: 'Test', role: 'employee' },
    });

    expect(service.currentUser?._id).toBe('backend-id-1');
  });
});
