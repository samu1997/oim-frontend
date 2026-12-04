import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { AuthService } from '../../services/auth/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/auth/login' } as RouterStateSnapshot;

  let authServiceMock: {
    getToken: ReturnType<typeof vi.fn>;
    isTokenExpired: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authServiceMock = {
      getToken: vi.fn(),
      isTokenExpired: vi.fn(),
    };
  });

  function setup(platformId: string): Router {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: platformId },
        { provide: AuthService, useValue: authServiceMock },
      ],
    });
    return TestBed.inject(Router);
  }

  it('should be created', () => {
    setup('browser');
    expect(executeGuard).toBeTruthy();
  });

  it('should not redirect during SSR (server platform)', () => {
    const router = setup('server');
    const navigateSpy = vi.spyOn(router, 'navigate');
    authServiceMock.getToken.mockReturnValue(null);

    const result = executeGuard(mockRoute, mockState);

    expect(result).toBe(false);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('should redirect to /dashboard in browser when user has valid token', () => {
    const router = setup('browser');
    authServiceMock.getToken.mockReturnValue('valid-token');
    authServiceMock.isTokenExpired.mockReturnValue(false);

    const result = executeGuard(mockRoute, mockState);

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
  });

  it('should allow access to auth routes when token is missing', () => {
    setup('browser');
    authServiceMock.getToken.mockReturnValue(null);

    const result = executeGuard(mockRoute, mockState);

    expect(result).toBe(true);
  });

  it('should allow access to auth routes when token is expired', () => {
    setup('browser');
    authServiceMock.getToken.mockReturnValue('expired-token');
    authServiceMock.isTokenExpired.mockReturnValue(true);

    const result = executeGuard(mockRoute, mockState);

    expect(result).toBe(true);
  });
});
