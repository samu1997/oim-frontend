import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';

import { errorHandlingInterceptor, extractHttpErrorMessage } from './error-handling.interceptor';

describe('errorHandlingInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let snackBarMock: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    snackBarMock = { open: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorHandlingInterceptor])),
        provideHttpClientTesting(),
        { provide: MatSnackBar, useValue: snackBarMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('surfaces rate-limit warning on 429 using backend message', () => {
    let capturedError: HttpErrorResponse | undefined;
    http.get('/api/test').subscribe({
      error: err => {
        capturedError = err;
      },
    });

    const req = httpMock.expectOne('/api/test');
    req.flush({ message: 'Too many requests' }, { status: 429, statusText: 'Too Many Requests' });

    expect(snackBarMock.open).toHaveBeenCalledWith('Too many requests', 'Close', {
      duration: 5000,
    });
    expect(capturedError?.status).toBe(429);
  });

  it('surfaces payload too large warning on 413', () => {
    let capturedError: HttpErrorResponse | undefined;
    http.post('/api/test', {}).subscribe({
      error: err => {
        capturedError = err;
      },
    });

    const req = httpMock.expectOne('/api/test');
    req.flush({}, { status: 413, statusText: 'Payload Too Large' });

    expect(snackBarMock.open).toHaveBeenCalledWith('Payload too large (max 100KB)', 'Close', {
      duration: 5000,
    });
    expect(capturedError?.status).toBe(413);
  });

  it('extractHttpErrorMessage reads error.error.message and never error.error.error or stack', () => {
    const err400 = new HttpErrorResponse({
      status: 400,
      statusText: 'Bad Request',
      error: { message: 'Validation failed', error: 'INTERNAL_OBJ', stack: 'trace' },
    });
    expect(extractHttpErrorMessage(err400)).toBe('Validation failed');

    const err500WithoutMessage = new HttpErrorResponse({
      status: 500,
      statusText: 'Server Error',
      error: { error: 'raw-db-error', stack: 'Error: boom' },
    });
    expect(extractHttpErrorMessage(err500WithoutMessage)).not.toContain('raw-db-error');
    expect(extractHttpErrorMessage(err500WithoutMessage)).not.toContain('Error: boom');
  });
});
