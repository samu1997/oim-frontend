import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

import { environment } from '../../../../environments/environments';
import { AuthService } from '../../services/auth/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const isApiRequest =
    req.url.startsWith(environment.apiUrl) &&
    !req.url.startsWith(`${environment.apiUrl}/auth/login`) &&
    !req.url.startsWith(`${environment.apiUrl}/auth/activate`);
  const token = isApiRequest ? authService.getToken() : null;

  if (token && !authService.isTokenExpired(token)) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req).pipe(
    catchError(error => {
      if (error.status === 401 && token && authService.getToken() === token) {
        authService.logout();
      }
      return throwError(() => error);
    }),
  );
};
