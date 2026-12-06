import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  CanMatchFn,
  Data,
  provideRouter,
  Route,
  Router,
  RouterStateSnapshot,
  UrlSegment,
  UrlTree,
} from '@angular/router';
import { vi } from 'vitest';

import { User } from '../../models/user.model';
import { AuthService } from '../../services/auth/auth.service';
import { roleGuard, roleMatchGuard } from './role.guard';

describe('roleGuard & roleMatchGuard', () => {
  const executeActivateGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => roleGuard(...guardParameters));

  const executeMatchGuard: CanMatchFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => roleMatchGuard(...guardParameters));

  const mockState = { url: '/admin' } as RouterStateSnapshot;
  const mockSegments: UrlSegment[] = [];
  const mockMatchSnapshot = {} as Parameters<CanMatchFn>[2];

  let authServiceMock: {
    currentUser: User | null;
    isTokenExpired: ReturnType<typeof vi.fn>;
  };

  function makeUser(role: User['role']): User {
    return {
      _id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  function makeActivatedRoute(data?: Data): ActivatedRouteSnapshot {
    return { data: data ?? {} } as ActivatedRouteSnapshot;
  }

  function makeRoute(data?: Data): Route {
    return { path: 'admin', data };
  }

  function setup(currentUser: User | null, tokenExpired = false): Router {
    authServiceMock = {
      currentUser,
      isTokenExpired: vi.fn(() => tokenExpired),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: authServiceMock }],
    });
    return TestBed.inject(Router);
  }

  describe('roleGuard', () => {
    it('should be created', () => {
      setup(null);
      expect(executeActivateGuard).toBeTruthy();
    });

    it('allows admin users', () => {
      setup(makeUser('admin'));

      const result = executeActivateGuard(
        makeActivatedRoute({ roles: ['admin', 'superAdmin'] }),
        mockState,
      );

      expect(result).toBe(true);
    });

    it('allows superAdmin users', () => {
      setup(makeUser('superAdmin'));

      const result = executeActivateGuard(
        makeActivatedRoute({ roles: ['admin', 'superAdmin'] }),
        mockState,
      );

      expect(result).toBe(true);
    });

    it('defaults allowed roles to admin and superAdmin when route.data.roles is omitted', () => {
      setup(makeUser('admin'));

      const result = executeActivateGuard(makeActivatedRoute(), mockState);

      expect(result).toBe(true);
    });

    it('redirects employee users to /dashboard', () => {
      const router = setup(makeUser('employee'));

      const result = executeActivateGuard(
        makeActivatedRoute({ roles: ['admin', 'superAdmin'] }),
        mockState,
      );

      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
    });

    it('redirects unauthenticated users (null currentUser) to /auth/login', () => {
      const router = setup(null);

      const result = executeActivateGuard(
        makeActivatedRoute({ roles: ['admin', 'superAdmin'] }),
        mockState,
      );

      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login');
    });

    it('redirects to /auth/login when token is expired even if currentUser is present', () => {
      const router = setup(makeUser('admin'), true);

      const result = executeActivateGuard(
        makeActivatedRoute({ roles: ['admin', 'superAdmin'] }),
        mockState,
      );

      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login');
    });

    it('enforces custom route.data.roles when specified', () => {
      const router = setup(makeUser('admin'));

      const result = executeActivateGuard(makeActivatedRoute({ roles: ['superAdmin'] }), mockState);

      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
    });
  });

  describe('roleMatchGuard', () => {
    it('allows admin users', () => {
      setup(makeUser('admin'));

      const result = executeMatchGuard(
        makeRoute({ roles: ['admin', 'superAdmin'] }),
        mockSegments,
        mockMatchSnapshot,
      );

      expect(result).toBe(true);
    });

    it('allows superAdmin users', () => {
      setup(makeUser('superAdmin'));

      const result = executeMatchGuard(
        makeRoute({ roles: ['admin', 'superAdmin'] }),
        mockSegments,
        mockMatchSnapshot,
      );

      expect(result).toBe(true);
    });

    it('defaults allowed roles to admin and superAdmin when route.data.roles is omitted', () => {
      setup(makeUser('admin'));

      const result = executeMatchGuard(makeRoute(), mockSegments, mockMatchSnapshot);

      expect(result).toBe(true);
    });

    it('redirects employee users to /dashboard', () => {
      const router = setup(makeUser('employee'));

      const result = executeMatchGuard(
        makeRoute({ roles: ['admin', 'superAdmin'] }),
        mockSegments,
        mockMatchSnapshot,
      );

      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
    });

    it('redirects unauthenticated users (null currentUser) to /auth/login', () => {
      const router = setup(null);

      const result = executeMatchGuard(
        makeRoute({ roles: ['admin', 'superAdmin'] }),
        mockSegments,
        mockMatchSnapshot,
      );

      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login');
    });

    it('enforces custom route.data.roles when specified', () => {
      const router = setup(makeUser('admin'));

      const result = executeMatchGuard(
        makeRoute({ roles: ['superAdmin'] }),
        mockSegments,
        mockMatchSnapshot,
      );

      expect(result instanceof UrlTree).toBe(true);
      expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
    });
  });
});
