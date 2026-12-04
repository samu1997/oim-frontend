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
import { authenticatedGuard } from './authenticated.guard';

describe('authenticatedGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authenticatedGuard(...guardParameters));

  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/dashboard' } as RouterStateSnapshot;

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

  it('should not redirect to login during SSR (server platform)', () => {
    const router = setup('server');
    const navigateSpy = vi.spyOn(router, 'navigate');
    authServiceMock.getToken.mockReturnValue(null);
    authServiceMock.isTokenExpired.mockReturnValue(true);

    const result = executeGuard(mockRoute, mockState);

    expect(result).toBe(false);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('should allow navigation in browser when token is valid', () => {
    setup('browser');
    authServiceMock.getToken.mockReturnValue('valid-token');
    authServiceMock.isTokenExpired.mockReturnValue(false);

    const result = executeGuard(mockRoute, mockState);

    expect(result).toBe(true);
  });

  it('should redirect to /auth/login in browser when token is missing', () => {
    const router = setup('browser');
    authServiceMock.getToken.mockReturnValue(null);
    authServiceMock.isTokenExpired.mockReturnValue(true);

    const result = executeGuard(mockRoute, mockState);

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login');
  });

  it('should redirect to /auth/login in browser when token is expired', () => {
    const router = setup('browser');
    authServiceMock.getToken.mockReturnValue('expired-token');
    authServiceMock.isTokenExpired.mockReturnValue(true);

    const result = executeGuard(mockRoute, mockState);

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login');
  });
});
