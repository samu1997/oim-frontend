import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../services/auth/auth.service';

export const authenticatedGuard: CanActivateFn = () => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) {
    return false;
  }

  const router = inject(Router);
  const authService = inject(AuthService);
  const token = authService.getToken();

  if (!token || authService.isTokenExpired()) {
    return router.createUrlTree(['/auth/login']);
  }

  return true;
};
