import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

/**
 * Extracts a safe, user-facing error message from an HTTP error response.
 * Reads `error.error.message` only, never `error.error.error` or `stack`.
 */
export function extractHttpErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 413) {
      return 'Payload too large (max 100KB)';
    }
    const body = err.error as { message?: unknown } | null | undefined;
    if (body && typeof body.message === 'string' && body.message.trim().length > 0) {
      return body.message;
    }
    if (err.status === 429) {
      return 'Too many requests';
    }
    return err.message || 'Request failed';
  }
  if (err instanceof Error) {
    return err.message || 'Request failed';
  }
  return 'Request failed';
}

export const errorHandlingInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError(error => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 429) {
          snackBar.open(extractHttpErrorMessage(error), 'Close', { duration: 5000 });
        } else if (error.status === 413) {
          snackBar.open('Payload too large (max 100KB)', 'Close', { duration: 5000 });
        }
      }
      return throwError(() => error);
    }),
  );
};
