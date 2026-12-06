import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

import { environment } from '../../../../environments/environments';
import { AuthService } from '../../services/auth/auth.service';

function isProtectedApiRequest(reqUrl: string, apiUrl: string): boolean {
  const normalizedApi = apiUrl.replace(/\/+$/, '');

  try {
    const baseOrigin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost';
    const apiParsed = new URL(normalizedApi, baseOrigin);
    const reqParsed = new URL(reqUrl, baseOrigin);

    if (reqParsed.origin !== apiParsed.origin) {
      return false;
    }

    const apiPath = apiParsed.pathname.replace(/\/+$/, '');
    const reqPath = reqParsed.pathname;

    const matchesPrefix =
      apiPath === '' || reqPath === apiPath || reqPath.startsWith(`${apiPath}/`);
    if (!matchesPrefix) {
      return false;
    }

    const relativePath = reqPath.slice(apiPath.length);
    return relativePath !== '/auth/login' && relativePath !== '/auth/activate';
  } catch {
    const matchesBoundary =
      reqUrl === normalizedApi ||
      reqUrl.startsWith(`${normalizedApi}/`) ||
      reqUrl.startsWith(`${normalizedApi}?`);
    if (!matchesBoundary) {
      return false;
    }

    const suffix = reqUrl.slice(normalizedApi.length);
    const pathOnly = suffix.split(/[?#]/)[0];
    return pathOnly !== '/auth/login' && pathOnly !== '/auth/activate';
  }
}

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const isApiRequest = isProtectedApiRequest(req.url, environment.apiUrl);
  const token = isApiRequest ? authService.getToken() : null;

  if (token && !authService.isTokenExpired(token)) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req).pipe(
    catchError(error => {
      if (
        error.status === 401 &&
        token &&
        authService.getToken() === token &&
        !req.url.includes('/auth/logout')
      ) {
        authService.logout();
      }
      return throwError(() => error);
    }),
  );
};
