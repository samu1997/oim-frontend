import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, CanMatchFn, Data, Router, UrlTree } from '@angular/router';
import { AuthService } from '../../services/auth/auth.service';

const DEFAULT_ALLOWED_ROLES: readonly string[] = ['admin', 'superAdmin'];

function checkRole(data: Data | undefined): boolean | UrlTree {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return false;
  }

  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.currentUser;

  if (!user || authService.isTokenExpired()) {
    return router.createUrlTree(['/auth/login']);
  }

  const allowedRoles = (data?.['roles'] as string[] | undefined) ?? DEFAULT_ALLOWED_ROLES;
  return allowedRoles.includes(user.role) ? true : router.createUrlTree(['/dashboard']);
}

export const roleGuard: CanActivateFn = route => checkRole(route.data);

export const roleMatchGuard: CanMatchFn = route => checkRole(route.data);
